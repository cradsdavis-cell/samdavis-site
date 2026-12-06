// tests/analytics.test.js - what the site sends to Vercel Web Analytics is
// exactly what the privacy policy says: page views, plus two conversion clicks
// carrying only the from/to paths, and never the thanks page's payment reference.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
// Two files carry the analytics code: site.js (the software's pages, with the
// nav) and analytics.js (the restlessoptimism.com pages, which have their own
// masthead). Both must behave the same.
const SOURCES = {
  'lib/site.js': fs.readFileSync(path.join(ROOT, 'lib', 'site.js'), 'utf8'),
  'lib/analytics.js': fs.readFileSync(path.join(ROOT, 'lib', 'analytics.js'), 'utf8'),
};

function runSiteJs(href, SITE_JS) {
  const sent = [];
  const clickHandlers = [];
  const doc = {
    head: { appendChild() {} },
    body: { insertBefore() {}, firstChild: null },
    createElement() { return { content: { firstElementChild: null } }; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { if (type === 'click') clickHandlers.push(fn); },
    getElementById() { return null; },
    readyState: 'complete',
  };
  const win = { location: new URL(href), va: (...a) => sent.push(a) };
  win.document = doc;
  const sandbox = { window: win, document: doc, URL, console, setTimeout, module: undefined };
  try { vm.runInNewContext(SITE_JS, sandbox); } catch (e) { /* nav/other inits may need a real DOM */ }
  // site.js registers other click listeners too (the nav); call every one, as the browser would.
  const click = (href2) => {
    const ev = { target: { closest: () => ({ getAttribute: () => href2 }) } };
    for (const fn of clickHandlers) { try { fn(ev); } catch (e) { /* a nav listener on a fake DOM */ } }
  };
  return { sent, click, hasHandler: () => clickHandlers.length > 0 };
}

for (const [name, src] of Object.entries(SOURCES)) {
  test(`${name}: a click into booking or the download sends one event with from/to paths only`, () => {
    const r = runSiteJs('https://crads-ai.com/docs/faq?utm_source=linkedin', src);
    assert.ok(r.hasHandler(), 'registers a click listener');
    r.click('/book/roadmap?code=X');
    r.click('https://crads-ai.com/download');
    r.click('/docs/first-hour');
    r.click('https://example.com/book');
    // The business moved to restlessoptimism.com (5 Dec 2026): a booking click
    // from a software page crosses domains and still counts, path only.
    r.click('https://restlessoptimism.com/book/roadmap?code=X');
    // JSON round-trip: objects built inside the vm sandbox have that realm's prototypes.
    const events = JSON.parse(JSON.stringify(r.sent.filter((a) => a[0] === 'event')));
    assert.deepStrictEqual(events, [
      ['event', { name: 'Book click', data: { from: '/docs/faq', to: '/book/roadmap' } }],
      ['event', { name: 'Download click', data: { from: '/docs/faq', to: '/download' } }],
      ['event', { name: 'Book click', data: { from: '/docs/faq', to: '/book/roadmap' } }],
    ]);
  });
}

test('every restlessoptimism.com page counts its views: it loads lib/analytics.js', () => {
  const { servedFiles } = require('../scripts/served.js');
  const { siteOf } = require('../scripts/hosts.js');
  // The client portal (/account) and the handout under /lib/content never carried
  // analytics; they stay as they were.
  const pages = servedFiles().filter((f) => f.endsWith('.html') && siteOf(f) === 'ro' && !/^(account|lib)\//.test(f));
  assert.ok(pages.length >= 40, `expected the business pages, found ${pages.length}`);
  const missing = pages.filter((f) => {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    return !html.includes('src="/lib/analytics.js"') && !html.includes('src="/lib/site.js"') && !html.includes('/_vercel/insights/script.js');
  });
  assert.deepStrictEqual(missing, []);
});

test('the thanks page strips the payment reference before anything is recorded', () => {
  const html = fs.readFileSync(path.join(ROOT, 'thanks.html'), 'utf8');
  const i = html.indexOf("window.va('beforeSend'");
  assert.ok(i > -1, 'thanks.html registers beforeSend');
  assert.ok(i < html.indexOf('/_vercel/insights/script.js'), 'beforeSend is queued before the analytics script loads');
});
