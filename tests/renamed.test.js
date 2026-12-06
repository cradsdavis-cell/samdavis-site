// tests/renamed.test.js - the one-time line that tells a returning visitor the
// business changed its name (ro-renamed.js; wording approved by Sam, 5 Dec 2026).
// vercel.json marks the old crads-ai.com page addresses with ?from=crads-ai
// (tests/deadLinks.test.js pins which); the script takes the marker out of the
// address and shows the line once per browser.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, servedHtml } = require('../scripts/served.js');
const { siteOf } = require('../scripts/hosts.js');

const SRC = fs.readFileSync(path.join(ROOT, 'ro-renamed.js'), 'utf8');

// a browser small enough to run the script in
function visit(url, stored) {
  const u = new URL(url);
  const store = Object.assign({}, stored);
  const inserted = [];
  const bar = { setAttribute() {}, querySelector: () => ({ addEventListener() {} }), set innerHTML(v) { this.html = v; } };
  const mast = { parentNode: { insertBefore: (el) => inserted.push(el) }, nextSibling: null };
  const win = {
    location: { search: u.search, pathname: u.pathname, hash: u.hash },
    URLSearchParams,
    history: { replaceState: (a, b, to) => { win.address = to; } },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } },
    document: { readyState: 'complete', querySelector: (sel) => (sel === '.mast' ? mast : null), createElement: () => bar },
    address: u.pathname + u.search + u.hash,
  };
  vm.runInNewContext(SRC, win);
  return { shown: inserted.length, html: bar.html || '', address: win.address, store };
}

test('an arrival from an old address sees the line once, and the marker leaves the address', () => {
  const first = visit('https://restlessoptimism.com/offer?from=crads-ai');
  assert.strictEqual(first.shown, 1);
  assert.strictEqual(first.address, '/offer');
  assert.match(first.html, /Crads-AI’s services are now Restless Optimist\. Same business, same prices\./);
  assert.match(first.html, /still at <a href="https:\/\/crads-ai\.com">crads-ai\.com<\/a>\./);
  const again = visit('https://restlessoptimism.com/about?from=crads-ai', first.store);
  assert.strictEqual(again.shown, 0, 'shown once per browser');
  assert.strictEqual(again.address, '/about');
});

test('everything else in the address survives: codes, invites, anchors', () => {
  const v = visit('https://restlessoptimism.com/book/roadmap?code=LINKEDIN26&from=crads-ai#pick');
  assert.strictEqual(v.address, '/book/roadmap?code=LINKEDIN26#pick');
  const m = visit('https://restlessoptimism.com/membership?invite=abc.def&from=crads-ai');
  assert.strictEqual(m.address, '/membership?invite=abc.def');
});

test('no marker, no line: an ordinary visit is left alone', () => {
  for (const url of ['https://restlessoptimism.com/offer', 'https://restlessoptimism.com/offer?from=linkedin', 'https://restlessoptimism.com/thanks?session_id=x']) {
    const v = visit(url);
    assert.strictEqual(v.shown, 0, url);
    assert.strictEqual(v.address, new URL(url).pathname + new URL(url).search, url);
    assert.deepStrictEqual(v.store, {}, url);
  }
});

test('every restlessoptimism.com page loads the script, and no crads-ai.com page does', () => {
  for (const rel of servedHtml()) {
    if (rel.startsWith('account/') || rel.startsWith('lib/')) continue;
    const has = fs.readFileSync(path.join(ROOT, rel), 'utf8').includes('<script defer src="/ro-renamed.js"></script>');
    assert.strictEqual(has, siteOf(rel) === 'ro', `${rel}: ${has ? 'loads' : 'does not load'} ro-renamed.js`);
  }
});
