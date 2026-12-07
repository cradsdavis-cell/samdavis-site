// Every offer's outcome line says the same thing everywhere it appears.
//
// The lines come from the offers one-pager's "You end with" row (second-brain
// client-deliverables/crads-offers/offers-one-pager.html), Sam's source of
// truth for the offers since 12 Nov 2026. Each line shows on the /offer card,
// in the /offer comparison table and as the booking page's lede. (The /book
// index that also carried them was retired 12 Nov 2026.) Change the one-pager first, then every place this test names.
//
// 5 Dec 2026 (Restless Optimism redesign): /offer has no data-sku cards and no
// comparison table any more. Each offer is a block carrying id="<sku>" (the
// roadmap a <section>, the three setups <li class="opt">), and its outcome
// line is <p class="short">. The table leg of the check went with the table;
// the card and the booking page still have to agree. Bespoke is the
// "Something bigger" block and support (30 days, since the membership left
// the site on 8 Dec 2026) the "After the first month" section.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 4 Dec 2026 (Sam approved the Restless Optimism Prices copy, "Yes, build
// them"; second-brain drafts/restless-optimist-offer-membership-2026-12-04.md):
// on /offer the roadmap block has its price and what you get but no outcome
// line, and Bespoke became "Something bigger", described in one paragraph. So
// the roadmap's line is checked on its booking page only, and Bespoke has none.
//
// 5 Dec 2026 (Sam, "Yes, apply all", round 3 of the design loop): the roadmap
// booking page's lede became a sentence on what happens ("We go through
// everything that's slow or stuck in your business, then write up where AI
// could help and the steps to do each one yourself."), held by
// tests/roadmapFrontDoor.test.js. The one-pager's "You end with" row covers
// the four setups and has no roadmap line, so nothing there differs. The old
// line ("Know where AI fits, and what to do first.") is no longer checked.
const OUTCOMES = {
  roadmap: { line: 'Know where AI fits, and what to do first.', onOffer: false },
  walkthrough: { line: 'Set up, and you can drive it.', page: 'book/walkthrough.html' },
  'guided-setup': { line: 'Working in your inbox and calendar.', page: 'book/guided-setup.html' },
  'done-for-you': { line: 'Built and working. Your part: one form, two calls.', page: 'book/done-for-you.html' },
};

const offer = read('offer/index.html');

// One offer's block on /offer: from the tag carrying id="<sku>" to where the
// next block starts. Two blocks have no sku id on the redesigned page, so they
// are also found by the markup they have today.
const OPENERS = {
  bespoke: /<div class="bigger"[^>]*>/,
  support: /<section\b[^>]*\bid="month"[^>]*>/,
};
function blockStart(sku) {
  const byId = new RegExp(`<(?:section|li|div|article)\\b[^>]*\\bid="${sku}"[^>]*>`).exec(offer);
  const m = byId || (OPENERS[sku] && OPENERS[sku].exec(offer));
  return m ? m.index : -1;
}
function block(sku) {
  const start = blockStart(sku);
  if (start < 0) return null;
  const from = offer.indexOf('>', start) + 1;
  const end = offer.slice(from).search(/<li class="opt"|<\/ol>|<div class="bigger"|<div class="close"|<\/section>/);
  return offer.slice(start, end < 0 ? offer.length : from + end);
}

for (const [sku, o] of Object.entries(OUTCOMES)) {
  test(`${sku}: the outcome line matches on every page`, () => {
    const card = block(sku);
    assert.ok(card, `/offer has a ${sku} card`);
    if (o.onOffer !== false) assert.ok(card.includes(`<p class="short">${o.line}</p>`), `/offer ${sku} card carries its outcome line`);
    if (o.page) assert.ok(read(o.page).includes(`<p class="book-lede">${o.line}</p>`), `${o.page} leads with the outcome`);
  });
}

test('the walkthrough connects no tools and builds no skills (Sam, 12 Nov 2026)', () => {
  const card = block('walkthrough');
  assert.ok(card, '/offer has a walkthrough card');
  for (const html of [card, read('book/walkthrough.html')]) {
    assert.ok(!/CRIT|real problem/.test(html), 'no CRIT, no "solve one real problem"');
    assert.match(html, /private GitHub/, 'the backup to GitHub is part of it');
  }
});

test('the done for you form is not called short', () => {
  for (const rel of ['offer/index.html', 'book/done-for-you.html']) {
    assert.ok(!/short form/.test(read(rel)), `${rel} still says "short form"`);
  }
});

// 24 Nov 2026 (Sam): the form went from 64 questions to 20, about 25 minutes,
// and the call is recorded with the client's OK. Both pages say so.
test('the done for you form is the 25-minute one, and the call is recorded only with an OK', () => {
  const card = block('done-for-you');
  assert.ok(card, '/offer has a done-for-you card');
  for (const [where, text] of [['the /offer card', card], ['book/done-for-you.html', read('book/done-for-you.html')]]) {
    assert.match(text, /about 25 minutes/i, `${where} gives the form's time`);
    assert.ok(!/about an hour/.test(text), `${where} still describes the hour-long form`);
    // "I record it" became "we record it" with the redesign's voice.
    assert.match(text, /recorded with your OK|With your OK (I|we) record it/, `${where} says the call is recorded only with an OK`);
  }
});

// The comparison table and its "Download the one-pager" link went with the
// 4 Dec 2026 Prices page (Sam's approved copy has neither). The file stays at
// its address: it has been sent to people as a link.
test('the one-pager PDF is still shipped at its address', () => {
  assert.ok(fs.statSync(path.join(ROOT, 'lib/offers-one-pager.pdf')).size > 10000);
});

// 12 Nov 2026 (Sam): every offer was a closed, expandable card. 4 Dec 2026
// (Sam approved the Restless Optimism Prices page): the detail is in the open,
// "You end with" and "How it runs" under each setup, with no folds. What still
// holds from both: the ruled order (19 Nov: Done for you straight after the
// roadmap), and each setup showing its outcome, its price and its button.
test('/offer: the offers in the ruled order, each setup with its outcome, price and button', () => {
  const skus = ['roadmap', 'done-for-you', 'guided-setup', 'walkthrough', 'bespoke', 'support'];
  const starts = skus.map(blockStart);
  assert.ok(starts.every((i) => i > -1), `an offer is missing: ${skus.filter((_, i) => starts[i] < 0)}`);
  assert.deepStrictEqual([...starts].sort((a, b) => a - b), starts, 'the offers in the ruled order');
  for (const sku of ['done-for-you', 'guided-setup', 'walkthrough']) {
    const c = block(sku);
    assert.match(c, /<p class="short">[^<]+<\/p>/, `${sku}: the outcome line`);
    assert.match(c, /<p class="amt">A\$[\d,]+<\/p>/, `${sku}: the price`);
    assert.match(c, new RegExp(`<a class="(btn|go)[^"]*" href="/book/${sku}"`), `${sku}: the button books it`);
  }
  const road = block('roadmap');
  assert.match(road, /<p class="price">A\$250<\/p>/, 'the roadmap shows its price');
  assert.match(offer.slice(blockStart('roadmap'), blockStart('done-for-you')), /href="\/book\/roadmap"/, 'and its booking link');
  assert.match(block('bespoke'), /<h3>Something bigger<\/h3>/);
  assert.match(block('bespoke'), /fixed quote in writing before/, 'a quote in writing before any work');
});
