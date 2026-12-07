// tests/noRetiredCopy.test.js - the v3 coaching ladder is retired (2026-09-09),
// the v4 Working session too (2026-09-11), and their prices, product names
// and instalment plan may not appear anywhere the site serves. (Until
// 2026-10-21 one marked "what is no longer offered" block on /offer was
// exempt; it is gone.) Docs pages are generated in the app repo and are gated
// there; they are skipped here.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedFiles } = require('../scripts/served.js');

const RETIRED = /A\$1,000|A\$1,100|A\$650|\$300 AUD|\$1,000 AUD|\$650|pay[- ]in[- ]4|plan=pay4|Continuation Retainer|Coaching Block|Group Block|EA Basic Build|4 × 90|Working session|working-session|2 × 60|90 min/;

// Pages and the two JS files that render public copy. lib/*.js server modules
// (journeyTracker, skus) legitimately name the retired products for clients
// who bought them; they are not public copy.
function scanned() {
  const pages = servedFiles().filter((f) => /\.(html|xml)$/.test(f) && !f.startsWith('docs/') && !f.startsWith('account/') && !f.startsWith('lib/content/'));
  return [...pages, 'lib/site.js', 'lib/downloadPage.js'];
}

test('no retired price or product name is served', () => {
  const bad = [];
  for (const rel of scanned()) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const m = src.match(RETIRED);
    if (m) bad.push(`${rel}: "${m[0]}"`);
  }
  assert.deepStrictEqual(bad, [], `retired copy:\n${bad.join('\n')}`);
});

// 2026-10-21: the "What is no longer offered" block left /offer (the roadmap
// front door). No page may carry a retired-offers block now.
test('no page carries a retired-offers block', () => {
  for (const rel of scanned()) {
    assert.ok(!/<!-- retired-offers -->/.test(fs.readFileSync(path.join(ROOT, rel), 'utf8')), `${rel} carries a retired-offers block`);
  }
});

// v5 (2026-09-11): A$350 walkthrough, A$700 guided setup, A$233 an hour after
// the 30 days, and the "about A$20 a month" server line (A$10 until 13 Oct, when Hetzner stopped selling its cheapest x86 servers and the wizard moved to Arm cax21, ~€10.49; then about €35 from 15 Oct, Sam's figure, once cax21 stopped selling and the Standard size came out near €35; then from about €6 from 16 Oct, once Standard dropped to 4 GB on cax11). 2026-09-28: plus the
// A$200 roadmap in front of them, A$250 from the same day. Nothing else.
// Membership (Sam, 3 Nov 2026): a setup's first month is month 1 of membership,
// then A$99 a month. The one-off hourly rate is on /offer: A$233 until
// 12 Nov 2026, then a round A$300 (Sam). A$300 was a retired session price
// before that, so it left the RETIRED list the same day.
// 8 Dec 2026 (Sam: "Take it off now"): the membership is off the site, so
// A$99 left the set; a setup comes with 30 days of support instead.
const V5_PRICES = new Set(['A$250', 'A$350', 'A$700', 'A$1,500', 'A$300']);
// Running costs, not prices (Sam, 23 Nov 2026): the server in A$ beside "about €6",
// Claude Pro in Australia, and the two together.
const RUNNING_COSTS = new Set(['A$11', 'A$34', 'A$45']);
// 5 Dec 2026 (Restless Optimism redesign): the home page moved to
// home/index.html (the root index.html is archived), and the new pages write
// the euro sign as &euro;, so the page is decoded before the server line is
// looked for.
const HOME = 'home/index.html';
test('the v5 prices are the only prices on the offer and book pages', () => {
  for (const rel of ['offer/index.html', HOME]) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/&euro;/g, '€').replace(/&nbsp;/g, ' ');
    // A comma counts only inside the number, so "A$700, then" reads as A$700.
    const prices = new Set([...src.matchAll(/A\$\d+(?:,\d{3})*(?!\d)/g)].map((m) => m[0]));
    for (const p of prices) assert.ok(V5_PRICES.has(p) || RUNNING_COSTS.has(p), `${rel}: unexpected price ${p}`);
    if (rel === HOME) {
      // 19 Nov 2026 (Sam): the homepage showed the roadmap, Done for you and guided setup.
      // 4 Dec 2026 (Sam approved the Restless Optimism home copy, "Yes, opening A"):
      // it shows the first step and the one after it, A$250 and A$700, and sends
      // the rest to Prices ("What those cost").
      // 5 Dec 2026 (design loop round 3, Sam: "Yes, apply it"): the first door's second line,
      // "Then a Guided Setup · A$700", became "After the report: stop there, set it up with us,
      // or have us build it." So the home page now shows the roadmap's price alone, and the
      // setups' prices are one click away on Prices.
      assert.deepStrictEqual([...prices].sort(), ['A$250'], `${rel}: the roadmap's price, nothing else`);
      assert.match(src, /href="\/offer">What those cost/, `${rel}: links the full prices`);
    } else {
      assert.ok(prices.has('A$250') && prices.has('A$700') && prices.has('A$350'), `${rel}: the roadmap and the two v5 prices expected`);
      assert.ok(prices.has('A$300'), `${rel}: the hourly rate expected`);
      assert.match(src, /from about €6 a month/, `${rel}: the server line says from about €6 a month`);
    }
    assert.ok(!/€35/.test(src), `${rel}: the retired €35 server price is gone`);
  }
});

// Em dashes: zero on every served site-owned page and in the shared JS
// (standing rule 2026-07-06; the last pages were swept 2026-09-09). Docs pages
// are gated in the app repo; lib/content/ is a client deliverable, not copy.
const NO_EM_DASH = () => [
  ...servedFiles().filter((f) => /\.html$/.test(f) && !f.startsWith('docs/') && !f.startsWith('account/') && !f.startsWith('lib/content/')),
  'lib/site.js', 'lib/downloadPage.js', 'README.md', 'archive/README.md',
];
test('served pages carry no em dashes', () => {
  for (const rel of NO_EM_DASH()) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const i = src.indexOf('—');
    assert.strictEqual(i, -1, `${rel} has an em dash near: ${src.slice(Math.max(0, i - 40), i + 40)}`);
  }
});
