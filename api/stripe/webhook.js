// api/stripe/webhook.js — Stripe webhook → Cal booking
// Idempotency strategy:
//   1. Authoritative: cal_booking_id stashed on PaymentIntent metadata after success
//   2. Backstop: lib/cal.findBookingByStripeSession (client-side metadata filter on last 100)
'use strict';

const { constructWebhookEvent, refundSession, retrievePaymentIntent, updatePaymentIntentMetadata } = require('../../lib/stripe');
const { findBookingByStripeSession, createBooking } = require('../../lib/cal');
const { partnerForCode, partnerGuestEmail } = require('../../lib/partners');

// A roadmap booked on a partner's code invites the partner too (2026-11-11),
// so they get the calendar invite and the Meet link for the call they join.
function partnerGuests(sku, promoCode) {
  if (sku !== 'roadmap') return [];
  const e = partnerGuestEmail(partnerForCode(promoCode));
  return e ? [e] : [];
}
const { sendRaceLossEmail, sendRoadmapConfirmationEmail, sendSamAlert, getResendClient } = require('../../lib/email');
const { createsAccount } = require('../../lib/skus');
const { createOrUpdateUser } = require('../../lib/createOrUpdateUser');
const { defaultKv } = require('../../lib/kv');
const { planReferral, customFieldText, normCode, WINDOW_SECONDS } = require('../../lib/referrals');
const { heardFromValue, cleanUtmSource } = require('../../lib/attribution');

// Disable Vercel body parsing — Stripe needs raw bytes for signature verification
module.exports.config = { api: { bodyParser: false } };

async function readRawBody(req) {
  if (req.rawBody) {
    return Buffer.isBuffer(req.rawBody) ? req.rawBody : Buffer.from(req.rawBody);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function safeAlert(subject, body) {
  try { await sendSamAlert({ subject, body }); } catch (_) { /* swallow; never let alert failure mask the real error */ }
}

// Best-effort user-record create/update + welcome magic link send. Never fails the webhook —
// Stripe must still 200 even if KV write or welcome-email send fails (Sam can recover manually).
async function safeCreateOrUpdateUser({ session, sku, customerEmail, slotIso }) {
  try {
    await createOrUpdateUser({
      kv: defaultKv(),
      resend: getResendClient(),
      email: customerEmail,
      name: session.customer_details && session.customer_details.name,
      stripeCustomerId: session.customer,
      sku,
      stripeSessionId: session.id,
      stripeSubscriptionId: session.subscription || null,
      slotIso: slotIso || null,
    });
  } catch (userErr) {
    console.error('createOrUpdateUser failed:', userErr && userErr.message);
    await safeAlert(
      `createOrUpdateUser failed for ${customerEmail}`,
      `User record create/update failed for ${customerEmail} (session ${session.id}, sku ${sku}): ${userErr && userErr.message}. Booking/payment unaffected; manually create the account if needed.`,
    );
  }
}

// Roadmap buyers get no account: one short confirmation email instead. Best-
// effort like the account path: a failed send alerts Sam, never fails the webhook.
async function safeRoadmapConfirmation({ customerEmail, name, slotIso, stripeSessionId, timeZone, promoCode }) {
  try {
    await sendRoadmapConfirmationEmail({ to: customerEmail, name, slotIso, ...(timeZone ? { timeZone } : {}), ...(promoCode ? { promoCode } : {}) });
  } catch (err) {
    await safeAlert(
      `roadmap confirmation email FAILED for ${customerEmail}`,
      `Booking and payment went through (session ${stripeSessionId}, slot ${slotIso}) but the confirmation email failed: ${err && err.message}. Send it manually.`,
    );
  }
}

// Partner referrals (2026-10-16, lib/referrals.js). After a booking lands:
// a roadmap remembers its referrer against the buyer's email for the rest of
// the 90 days; a guided setup writes the A$100 referral record. Best effort
// like the account path, but a failure alerts Sam: a lost record is money a
// partner is owed.
async function safeRecordReferral({ session, sku, customerEmail, name, slotIso }) {
  const meta = session.metadata || {};
  const text = customFieldText(session);
  try {
    const kv = defaultKv();
    const attr = await kv.getRefAttribution(customerEmail);
    // A host's code (ref_code:<CODE>) credits the host when no link did.
    const codeRef = await kv.getRefCode(normCode(meta.promo_code));
    const nowIso = new Date().toISOString();
    const plan = planReferral({
      sku, meta: { ref: meta.ref, ref_at: meta.ref_at, ref_discount_aud: meta.ref_discount_aud, promo_code: meta.promo_code }, text, attr, codeRef,
      sessionId: session.id, email: customerEmail, name, slotIso, nowIso,
    });
    if (plan.attribution) {
      const ageS = Math.max(0, Math.floor((Date.now() - Date.parse(plan.attribution.at)) / 1000));
      const ttl = Math.max(60, WINDOW_SECONDS - ageS);
      await kv.setRefAttributionIfAbsent(customerEmail, plan.attribution, ttl);
    }
    if (plan.record) {
      const added = await kv.addReferralIfAbsent(plan.record.id, plan.record);
      if (added) {
        const who = plan.record.referrer || `"${plan.record.referrer_text}" (needs review)`;
        const off = plan.record.buyer_discount_aud ? ` The buyer got A$${plan.record.buyer_discount_aud} off at checkout.` : '';
        await safeAlert(
          `referral recorded: ${who} sent ${customerEmail}`,
          `Guided setup bought by ${customerEmail} (${name}), session ${session.id}. Referrer: ${who}. Status ${plan.record.status}; A$${plan.record.amount_aud} becomes owed after session 1 (${slotIso}).${off} It shows on the cockpit Referrals card.`,
        );
      }
    }
  } catch (err) {
    console.error('referral record failed:', err && err.message);
    await safeAlert(
      `referral record FAILED for ${customerEmail}`,
      `Could not record a possible referral for session ${session.id} (sku ${sku}, ref ${meta.ref || '-'}, who sent you "${text}"): ${err && err.message}. Booking and payment unaffected. Check by hand.`,
    );
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed' }); return; }

  // Verify signature
  let event;
  try {
    const sig = req.headers['stripe-signature'];
    const rawBody = await readRawBody(req);
    event = constructWebhookEvent(rawBody, sig);
  } catch (err) {
    // Don't echo SDK error message back to caller (LOW-2)
    res.status(400).json({ error: 'invalid_signature' });
    return;
  }

  if (event.type !== 'checkout.session.completed') {
    res.status(200).json({ received: true, no_op: true });
    return;
  }

  const session = event.data.object;

  // Stripe payment links (the A$150/mo membership, 2026-10-22) book nothing:
  // no slot, no Cal event. The cockpit's slack-renewals job reads the
  // subscription from Stripe directly. Without this, every membership payment
  // tripped the missing-metadata alert below.
  if (session.payment_link) {
    res.status(200).json({ received: true, no_op: true, source: 'payment_link' });
    return;
  }
  // The same for /membership's own checkout (api/membership.js, archived
  // 8 Dec 2026 with the membership): a
  // subscription, no slot. The receipt comes from Stripe and the welcome from
  // Sam; the cockpit reads the subscription from Stripe.
  if (session.metadata && session.metadata.kind === 'membership') {
    res.status(200).json({ received: true, no_op: true, source: 'membership' });
    return;
  }
  const { id: stripeSessionId, amount_total, payment_intent: paymentIntentId, metadata = {} } = session;
  const { sku, slot_iso, name, cal_event_type_id } = metadata;

  // C3: customer_email can be null on Stripe Checkout (Link autofill, existing customer).
  // Prefer customer_details.email (Stripe collects this during Checkout itself).
  const customerEmail = session.customer_details?.email || session.customer_email;

  // H4: required metadata defensive: bad metadata won't succeed on Stripe retries either,
  // so acknowledge (200) to stop the retry storm + alert Sam for manual recovery.
  // Every paid SKU books a Cal slot (v4: the sentinel-0 no-Cal retainer path is gone).
  const eventTypeIdInt = parseInt(cal_event_type_id, 10);
  if (!sku || !name || !customerEmail || !(eventTypeIdInt > 0) || !slot_iso) {
    await safeAlert(
      `webhook payload missing required fields for ${stripeSessionId}`,
      `One or more required fields missing/invalid: sku=${sku} slot_iso=${slot_iso} name=${name} email=${customerEmail} eventTypeId=${cal_event_type_id}. Manual recovery required.`,
    );
    res.status(200).json({ received: true, error: 'invalid_metadata' });
    return;
  }
  // C1/C2: Idempotency check via PaymentIntent metadata first (O(1), unbounded retention)
  if (paymentIntentId) {
    try {
      const pi = await retrievePaymentIntent(paymentIntentId);
      if (pi.metadata?.cal_booking_id) {
        res.status(200).json({ received: true, duplicate: true, source: 'pi_metadata' });
        return;
      }
    } catch (_) { /* fall through to backstop scan */ }
  }

  // Backstop idempotency check (Cal-side scan of recent bookings)
  try {
    const existing = await findBookingByStripeSession(stripeSessionId);
    if (existing.ok && existing.body?.data?.length > 0) {
      // Try to backfill PI metadata so future retries hit O(1) path
      if (paymentIntentId) {
        const bookingId = existing.body.data[0].id || existing.body.data[0].uid;
        try { await updatePaymentIntentMetadata(paymentIntentId, { cal_booking_id: String(bookingId) }); } catch (_) {}
      }
      res.status(200).json({ received: true, duplicate: true, source: 'cal_scan' });
      return;
    }
  } catch (_) { /* fall through to create booking */ }

  // Create the booking
  const booking = await createBooking({
    eventTypeId: eventTypeIdInt,
    slotIso: slot_iso,
    name,
    email: customerEmail,
    stripeSessionId,
    sku,
    ...(metadata.time_zone ? { timeZone: metadata.time_zone } : {}),
    ...(partnerGuests(sku, metadata.promo_code).length ? { guests: partnerGuests(sku, metadata.promo_code) } : {}),
    ...(metadata.ref ? { ref: metadata.ref } : {}),
    ...(heardFromValue(session) ? { heardFrom: heardFromValue(session) } : {}),
    ...(cleanUtmSource(metadata.utm_source) ? { utmSource: cleanUtmSource(metadata.utm_source) } : {}),
  });

  if (booking.ok) {
    // Stash cal_booking_id on PI for future O(1) idempotency
    const bookingId = booking.body?.data?.id || booking.body?.data?.uid;
    if (paymentIntentId && bookingId) {
      try { await updatePaymentIntentMetadata(paymentIntentId, { cal_booking_id: String(bookingId) }); } catch (_) {}
    }
    if (createsAccount(sku)) {
      await safeCreateOrUpdateUser({ session, sku, customerEmail, slotIso: slot_iso });
    } else {
      await safeRoadmapConfirmation({ customerEmail, name, slotIso: slot_iso, stripeSessionId, timeZone: metadata.time_zone, promoCode: metadata.promo_code });
    }
    await safeRecordReferral({ session, sku, customerEmail, name, slotIso: slot_iso });
    res.status(200).json({ received: true, booked: true });
    return;
  }

  // Race-loss: Cal says slot unavailable
  if (booking.status === 409 || (booking.body && booking.body.error === 'slot_unavailable')) {
    // C4/M6: refund FAILURES must trigger Stripe retry so we don't strand the customer.
    // Email failures are best-effort — log + alert Sam, but don't 500 on email-only failure
    // (refund landed, customer's money is safe, email is recoverable manually).
    // A 100%-off promotion code leaves nothing to refund (no PaymentIntent):
    // refunding would throw and 500 into a retry loop. Alert Sam to rebook by hand.
    if (!paymentIntentId || !(amount_total > 0)) {
      await safeAlert(
        `free booking lost its slot: ${customerEmail}`,
        `Customer ${customerEmail} (${name}) booked ${sku} with a free code, but slot ${slot_iso} was taken first. Nothing was charged, so nothing to refund. Email them a new time. Stripe session: ${stripeSessionId}`,
      );
      res.status(200).json({ received: true, race_loss: true, refunded: false, free: true });
      return;
    }
    let refunded = false;
    let refundError = null;
    try {
      await refundSession(stripeSessionId);
      refunded = true;
    } catch (err) {
      refundError = err.message;
      await safeAlert(
        `URGENT: race-loss refund FAILED for ${customerEmail} session ${stripeSessionId}`,
        `Refund failed: ${err.message}. Customer paid but slot taken AND refund failed. Manual Stripe refund required IMMEDIATELY. Will 500 so Stripe retries the webhook.`,
      );
      // Return 500 → Stripe retries → next attempt may succeed
      res.status(500).json({ error: 'refund_failed' });
      return;
    }
    // Refund succeeded → attempt customer email + Sam alert (best-effort)
    try {
      await sendRaceLossEmail({
        to: customerEmail,
        name,
        sku,
        refundAmount: (amount_total / 100).toFixed(2),
      });
    } catch (err) {
      await safeAlert(
        `race-loss customer email FAILED for ${customerEmail}`,
        `Refund succeeded for ${stripeSessionId} but customer email failed: ${err.message}. Customer doesn't know about the refund. Please reach out manually.`,
      );
      // Don't 500 — refund succeeded; Stripe shouldn't retry the refund path
    }
    await safeAlert(
      `race-loss + refund issued for ${sku}`,
      `Customer ${customerEmail} (${name}) lost race on slot ${slot_iso}. Refund issued for $${(amount_total / 100).toFixed(2)}. Stripe session: ${stripeSessionId}`,
    );
    res.status(200).json({ received: true, race_loss: true, refunded });
    return;
  }

  // Cal returned some other error → return 500 so Stripe retries
  await safeAlert(
    `webhook 500 — Cal upstream error for ${stripeSessionId}`,
    `Cal returned ${booking.status}: ${JSON.stringify(booking.body).slice(0, 500)}. Stripe will retry.`,
  );
  res.status(500).json({ error: 'cal_upstream' });
};
