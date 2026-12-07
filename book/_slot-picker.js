// Carried over from the live samdavis-site book/_slot-picker.js (origin/main, 4 Dec); only the email, the form note about the letter and the pattern that finds the code note changed.
// book/_slot-picker.js — vanilla JS slot picker for /book/<sku> pages
// Window globals expected: SKU_SLUG (string), IS_PAID (boolean); optional EMPTY_SLOTS_HTML (string)
(function () {
  'use strict';
  const root = document.getElementById('slot-picker');
  const sku = window.SKU_SLUG;
  const isPaid = window.IS_PAID;

  function fmtDay(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function fmtTime(iso) {
    const d = new Date(iso);
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }
  // The day strip: "Wed" over "4 Nov".
  function fmtWeekday(iso) { return new Date(iso).toLocaleDateString(undefined, { weekday: 'short' }); }
  function fmtDayMonth(iso) { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  // The visitor's own zone. Slots come back from Cal in Sydney time; every
  // label, day heading and booking uses this zone instead.
  function visitorTimeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; }
  }
  // YYYY-MM-DD of the slot in the visitor's zone, so a slot that is Tuesday
  // in Sydney but Monday evening in London sits under Monday.
  function localDayKey(iso) {
    const d = new Date(iso);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }
  function zoneNote() {
    const tz = visitorTimeZone();
    let abbr = '';
    try {
      const part = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(new Date()).find(x => x.type === 'timeZoneName');
      abbr = part ? part.value : '';
    } catch (_) { /* label without the abbreviation */ }
    const place = tz ? tz.split('/').pop().replace(/_/g, ' ') : '';
    const label = place ? place + (abbr && abbr !== place ? ` (${abbr})` : '') : 'your local time';
    return `<p class="slot-zone">Times are shown in your time zone: ${label}.</p>`;
  }

  // A referral discount (2026-10-21): the crads_ref cookie is HttpOnly, so
  // /api/referral says whether it takes anything off this SKU. Never fails
  // the page: no answer means no discount shown, and checkout decides anyway.
  let refDiscount = null;
  const refReady = !isPaid ? Promise.resolve() : fetch(`/api/referral?sku=${encodeURIComponent(sku)}`)
    .then(r => (r.ok ? r.json() : {}))
    .then(j => { refDiscount = (j && j.discount) || null; })
    .catch(() => {})
    .then(() => codeReady)
    .then(showRefBanner);

  // A ?code= link (2026-11-04): /api/code says what the code takes off, so
  // the price pill reads "A$250" struck through, then "A$0", instead of a list price
  // the visitor was told they would not pay. A miss keeps the list price.
  let codeQuote = null;
  const linkCode = isPaid ? prefillCode() : '';
  const codeReady = !linkCode ? Promise.resolve() : fetch(`/api/code?sku=${encodeURIComponent(sku)}&code=${encodeURIComponent(linkCode)}`)
    .then(r => (r.ok ? r.json() : {}))
    .then(j => { codeQuote = (j && j.quote) || null; showCodePrice(); showPartnerLine(j && j.partner); })
    .catch(() => {});

  function showCodePrice() {
    const q = codeQuote;
    const panel = root.closest('.book-panel');
    const pill = panel && panel.querySelector('.book-panel-head .price');
    if (!q || !pill) return;
    // The list price struck through, then what they pay (Sam, 11 Nov): "A$250 A$0".
    const listed = pill.textContent.trim();
    const was = document.createElement('s');
    was.className = 'price-was';
    was.textContent = listed;
    pill.textContent = '';
    pill.append(was, ' ', `A$${q.pay_aud}`);
    pill.setAttribute('aria-label', `${listed}, A$${q.pay_aud} with your code`);
    pill.classList.add('price-coded');
    const note = panel.querySelector('.book-panel-head + .field-note');
    if (note) note.textContent = note.textContent.replace(/Got a code[^?]*\?.*$/, 'Your code is already in the booking form.');
    // A$0 with the code: Checkout takes no card (payment_method_collection if_required;
    // every A$0 roadmap checkout since Sep 2026 completed with no payment), and Stripe
    // sends no receipt for nothing paid (Sam, 23 Nov 2026).
    const policy = q.pay_aud === 0 && panel.querySelector('.book-policy');
    const first = policy && policy.firstChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace('Pay once. After payment you get a calendar invite, a receipt, and', 'No card needed with your code. After booking you get a calendar invite and');
  }

  // A partner's code (2026-11-11, lib/partners.js): one line naming who sent
  // the visitor, above the slots. The text comes from the server, set as text.
  function showPartnerLine(partner) {
    if (!partner || !partner.line) return;
    const p = document.createElement('p');
    p.className = 'ref-discount partner-line';
    // The logo path comes from lib/partners.js and is checked again here.
    if (partner.logo && /^\/lib\/img\/partners\/[a-z0-9-]+\.(svg|png)$/.test(partner.logo)) {
      const img = document.createElement('img');
      img.src = partner.logo;
      img.alt = partner.logo_alt || '';
      img.width = 44; img.height = 44;
      img.className = 'partner-logo';
      p.appendChild(img);
    }
    const span = document.createElement('span');
    span.textContent = partner.line;
    p.appendChild(span);
    root.parentNode.insertBefore(p, root);
  }
  function refLine() {
    const d = refDiscount;
    const who = d.name ? `A$${d.aud} off, thanks to ${d.name}` : `Referral discount: A$${d.aud} off`;
    const price = Number.isInteger(d.price_aud)
      ? `You pay A$${d.price_aud - d.aud} instead of A$${d.price_aud}, applied at checkout.`
      : 'Applied at checkout.';
    return `${who}. ${price}`;
  }
  function showRefBanner() {
    // Codes don't combine, so a link code that applies wins over the referral.
    if (!refDiscount || codeQuote) return;
    const p = document.createElement('p');
    p.className = 'ref-discount';
    p.textContent = refLine();
    root.parentNode.insertBefore(p, root);
  }

  async function loadSlots() {
    root.innerHTML = '<div class="slot-loading">Loading available slots…</div>';
    const now = new Date();
    const start = now.toISOString();
    const end = new Date(now.getTime() + 21 * 86400000).toISOString();
    // The link's code rides along: a partner's code shows only shared free times.
    const url = `/api/cal/availability?sku=${encodeURIComponent(sku)}&startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}${linkCode ? `&code=${encodeURIComponent(linkCode)}` : ''}`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      await refReady;
      renderSlots(data.slots);
    } catch (err) {
      root.innerHTML = `<div class="slot-error">Couldn't load slots: ${err.message}. Refresh or email sam@restlessoptimism.com.</div>`;
    }
  }

  // /api/cal/availability returns { date: [slots] } flat (unwrapped from Cal v2).
  // Handle that, plus legacy array + { data: ... } shapes defensively.
  function normaliseSlots(raw) {
    if (Array.isArray(raw)) return raw;
    if (!raw || typeof raw !== 'object') return [];
    const dateKeyPattern = /^\d{4}-\d{2}-\d{2}$/;
    const keys = Object.keys(raw);
    if (keys.length && dateKeyPattern.test(keys[0])) {
      const out = [];
      for (const [date, slots] of Object.entries(raw)) {
        if (!Array.isArray(slots)) continue;
        for (const s of slots) {
          const time = typeof s === 'string' ? s : s.time;
          if (typeof time !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(time)) continue;
          out.push({ time, date });
        }
      }
      return out;
    }
    if (raw.data) {
      const out = [];
      for (const [date, slots] of Object.entries(raw.data)) {
        if (!Array.isArray(slots)) continue;
        for (const s of slots) {
          const time = typeof s === 'string' ? s : s.time;
          if (typeof time !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(time)) continue;
          out.push({ time, date });
        }
      }
      return out;
    }
    return [];
  }

  function renderSlots(raw) {
    const slots = normaliseSlots(raw);
    if (slots.length === 0) {
      // A page may set its own empty-state line (the group walkthrough opens
      // only on cohort dates, so "no availability" reads wrong there).
      root.innerHTML = window.EMPTY_SLOTS_HTML || '<div class="slot-error">No availability in the next 3 weeks. Email sam@restlessoptimism.com to arrange.</div>';
      return;
    }
    const byDay = {};
    for (const s of slots) {
      const iso = s.time;
      const dayKey = localDayKey(iso);
      (byDay[dayKey] = byDay[dayKey] || []).push(iso);
    }
    const dayKeys = Object.keys(byDay).sort();
    // 2026-11-03: pick a day, then a time. Three weeks of every slot in one
    // column was a wall (Sam: "I don't like the layout of the booking pages").
    let html = zoneNote();
    html += '<div class="slot-days" role="group" aria-label="Choose a day">';
    for (const day of dayKeys) {
      const noon = day + 'T12:00:00';
      html += `<button type="button" class="slot-day-button" data-day="${day}" aria-pressed="false">`
        + `<span class="slot-day-wd">${fmtWeekday(noon)}</span><span class="slot-day-dm">${fmtDayMonth(noon)}</span></button>`;
    }
    html += '</div>';
    html += '<div class="slot-times" id="slot-times" aria-live="polite"></div>';
    html += renderForm();
    root.innerHTML = html;
    wireUp(byDay);
    showDay(byDay, dayKeys[0]);
  }

  function showDay(byDay, day) {
    document.querySelectorAll('.slot-day-button').forEach(b => {
      const on = b.dataset.day === day;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const box = document.getElementById('slot-times');
    let html = `<p class="slot-day-label">${fmtDay(day + 'T12:00:00')}</p><div class="slot-grid">`;
    for (const iso of byDay[day]) {
      html += `<button type="button" class="slot-button" data-iso="${iso}" aria-pressed="false">${fmtTime(iso)}</button>`;
    }
    box.innerHTML = html + '</div>';
    const form = document.getElementById('slot-form');
    if (form) form.style.display = 'none';
  }

  // ?code=XYZ on the booking page URL fills the discount field. Only
  // letters, digits and dashes survive, so nothing can be injected.
  function prefillCode() {
    try {
      const c = new URLSearchParams(window.location.search).get('code') || '';
      return /^[A-Za-z0-9-]{1,40}$/.test(c) ? c.toUpperCase() : '';
    } catch (_) { return ''; }
  }

  function renderForm() {
    return `
      <form id="slot-form" class="slot-form" style="display:none;">
        <p><strong>Selected:</strong> <span id="selected-label"></span></p>
        <div class="field"><label for="bk-name">Your name</label><input id="bk-name" type="text" name="name" autocomplete="name" required></div>
        <div class="field"><label for="bk-email">Email</label><input id="bk-email" type="email" name="email" autocomplete="email" required></div>
        <input type="hidden" name="slot_iso" id="slot-iso">
        ${isPaid ? `<div class="field"><label for="bk-code">Discount code (optional)</label><input id="bk-code" type="text" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" value="${prefillCode()}">${refDiscount ? `<p class="field-note">Codes don't combine: a code here replaces your A$${refDiscount.aud} referral discount.</p>` : ''}</div>` : ''}
        ${isPaid ? `<div class="field field-check"><label for="bk-terms"><input id="bk-terms" type="checkbox" name="agreed_terms" value="yes" required><span>I agree to the <a href="https://crads-ai.com/docs/terms" target="_blank" rel="noopener">terms of service</a>.</span></label></div>` : ''}
        <button class="book-cta" type="submit" id="submit-btn">
          ${isPaid ? 'Book + Pay →' : 'Book →'}
        </button>
        <p class="field-note list-note">Booking adds you to <a href="/newsletter" target="_blank" rel="noopener">the Thursday letter</a>, our weekly email. Every issue has a one-click unsubscribe.</p>
        <p id="submit-error" class="slot-error" style="display:none; margin-top:1rem;"></p>
      </form>`;
  }

  function wireUp(byDay) {
    const form = document.getElementById('slot-form');
    const slotInput = document.getElementById('slot-iso');
    const selectedLabel = document.getElementById('selected-label');
    root.addEventListener('click', (e) => {
      const dayBtn = e.target.closest('.slot-day-button');
      if (dayBtn) { e.preventDefault(); showDay(byDay, dayBtn.dataset.day); return; }
      const btn = e.target.closest('.slot-button');
      if (!btn) return;
      e.preventDefault();
      document.querySelectorAll('.slot-button').forEach(b => { b.classList.remove('selected'); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('selected');
      btn.setAttribute('aria-pressed', 'true');
      const iso = btn.dataset.iso;
      slotInput.value = iso;
      selectedLabel.textContent = `${fmtDay(iso)} at ${fmtTime(iso)}`;
      form.style.display = 'block';
      form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    form.addEventListener('submit', onSubmit);
  }

  async function onSubmit(e) {
    e.preventDefault();
    const errBox = document.getElementById('submit-error');
    errBox.style.display = 'none';
    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true; submitBtn.textContent = 'Submitting…';
    const fd = new FormData(e.target);
    const payload = {
      sku,
      slot_iso: fd.get('slot_iso'),
      name: fd.get('name'),
      email: fd.get('email'),
      agreed_terms: fd.get('agreed_terms') === 'yes',
      code: String(fd.get('code') || '').trim(),
      // The link's own tag (crads-ai.com/book/roadmap?utm_source=linkedin):
      // read from this page's address only, never stored (README, "Link tags").
      utm_source: new URLSearchParams(window.location.search).get('utm_source') || '',
      // So Cal's confirmation email and reminders are in the booker's time.
      time_zone: visitorTimeZone(),
    };
    try {
      if (!isPaid) {
        const res = await fetch('/api/checkout?free=1', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        window.location.href = '/thanks?type=discovery';
        return;
      }
      const res = await fetch('/api/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      window.location.href = json.checkout_url;
    } catch (err) {
      errBox.textContent = err.message === 'partner_busy'
        ? "The person who sent you joins this call, and they aren't free then. Pick another time."
        : err.message === 'invalid_code'
        ? "That discount code isn't valid, or it has been used up. Check it, or clear the box to book at the full price."
        : `Couldn't proceed: ${err.message}. Try a different slot or email sam@restlessoptimism.com.`;
      errBox.style.display = 'block';
      submitBtn.disabled = false; submitBtn.textContent = isPaid ? 'Book + Pay →' : 'Book →';
    }
  }

  loadSlots();
})();
