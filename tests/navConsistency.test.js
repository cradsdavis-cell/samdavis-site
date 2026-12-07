// tests/navConsistency.test.js - every served page of the software's site
// (crads-ai.com: its home page, How it works and the docs) carries exactly one
// nav and it is the nav lib/site.js renders (NAV_ITEMS is the only list).
// 5 Dec 2026: the business pages moved to restlessoptimism.com with their own
// masthead and footer, written into each page; the last test here holds those
// to one footer menu. So NAV_ITEMS is now the software's nav: how it works, the
// docs, the download, the code, and one button across to a roadmap. The static
// copy is the no-JS fallback; site.js swaps it at runtime, and because both
// come from navHTML() the swap is invisible. Regenerate with `npm run nav`.
//
// Docs pages (docs/**) are generated in the app repo; its shell copies
// navHTML('/docs') verbatim, so they are checked here too.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml, urlOf } = require('../scripts/served.js');
const { NAV_ITEMS, FOOTER_GROUPS, navHTML, footerHTML, normalisePath } = require('../lib/site.js');

const INCLUDE_DOCS = true;   // flipped 2026-09-09: the app repo's shell emits navHTML() verbatim
// 2026-10-21: the nav changed here first (the roadmap front door), and the docs
// pages were held to one nav, not to byte identity, until the app repo's shell
// caught up. 2026-11-03: the shell now renders navHTML() and footerHTML() for
// each page's path (ai-os PR 10) and the docs carry them, so byte identity is
// back on. If the nav changes here again, update the shell's copy and
// republish, or set this false until that lands.
const DOCS_BYTE_IDENTICAL = true;
const NAV_RE = /<nav class="site-nav-bar"[^>]*>[\s\S]*?<\/nav>/g;

function pages() {
  return servedHtml().filter((rel) => INCLUDE_DOCS || !rel.startsWith('docs/'));
}

// Every href the bar reaches: top-level items and the links in each menu.
const allNavHrefs = () => NAV_ITEMS.flatMap((i) => [i.href, ...(i.children || []).map((c) => c.href)]);
const FOOTER_RE = /<footer class="site-footer[^"]*"[^>]*>[\s\S]*?<\/footer>/g;

const RO = 'https://restlessoptimism.com';

test('NAV_ITEMS is the software nav, with one button across to a roadmap', () => {
  const hrefs = allNavHrefs();
  for (const h of ['/how-it-works', '/docs', '/download', 'https://github.com/cradsdavis-cell/crads-ai']) assert.ok(hrefs.includes(h), `nav lacks ${h}`);
  const cta = NAV_ITEMS.filter((i) => /\bnav-cta\b/.test(i.cls || ''));
  assert.deepStrictEqual(cta.map((i) => i.href), [`${RO}/book/roadmap`], 'the one filled button books a roadmap, on the business site');
  assert.ok(!hrefs.includes('/account/login'), 'Sign in is not in the nav');
  assert.ok(!hrefs.includes('/coaching') && !hrefs.includes('/system'), 'coaching-era hubs are not in the nav');
  // Everything that moved is linked at its new address, never through a redirect.
  for (const h of hrefs) assert.ok(!/^\/(offer|book|membership|writing|guides|newsletter|about)\b/.test(h), `${h} moved to restlessoptimism.com`);
});

test('the footer keeps the software links here and sends the paid offer across', () => {
  const footerHrefs = FOOTER_GROUPS.flatMap((g) => g.links.map((l) => l.href));
  for (const h of ['/download', '/docs', '/docs/faq', '/how-it-works']) assert.ok(footerHrefs.includes(h), `footer lacks ${h}`);
  for (const h of [`${RO}/book/roadmap`, `${RO}/offer`, RO]) assert.ok(footerHrefs.includes(h), `footer lacks ${h}`);
  assert.ok(!footerHrefs.some((h) => /\/membership\b/.test(h)), 'the membership is off the site (8 Dec 2026)');
  assert.ok(!footerHrefs.some((h) => /\/book$/.test(h)), '"All booking options" is retired (12 Nov 2026): /offer lists every offer');
  assert.match(footerHTML(), /<div class="location">Ffestiniog, Wales\.<\/div>/, 'Ffestiniog since 3 Dec 2026');
});

test('unlisted pages stay out of the nav and footer', () => {
  const footerHrefs = FOOTER_GROUPS.flatMap((g) => g.links.map((l) => l.href));
  for (const h of ['/book/group-walkthrough', '/referrals']) {
    assert.ok(!allNavHrefs().some((x) => x.endsWith(h)), `${h} is unlisted but in the nav`);
    assert.ok(!footerHrefs.some((x) => x.endsWith(h)), `${h} is unlisted but in the footer`);
  }
});

test('navHTML marks the right item current', () => {
  const current = (href) => new RegExp(`href="${href.replace(/\//g, '\\/')}" class="[^"]*\\bcurrent\\b`);
  assert.match(navHTML('/how-it-works'), current('/how-it-works'));
  assert.match(navHTML('/docs'), current('/docs'));
  assert.match(navHTML('/docs/faq'), current('/docs'), 'every docs page marks Docs current');
  assert.match(navHTML('/docs/first-hour'), current('/docs'));
  assert.match(navHTML('/download'), current('/download'));
  assert.doesNotMatch(navHTML('/'), /\bcurrent\b/);
  assert.strictEqual((navHTML('/docs/faq').match(/\bcurrent\b/g) || []).length, 1, 'one current item');
  assert.strictEqual(normalisePath('/offer/index.html'), '/offer');
  assert.strictEqual(normalisePath('/thanks.html'), '/thanks');
});

test('every menu has a caret button and every group trigger links somewhere real', () => {
  const html = navHTML('/');
  const groups = NAV_ITEMS.filter((i) => i.children);
  assert.strictEqual((html.match(/class="nav-group"/g) || []).length, groups.length);
  assert.strictEqual((html.match(/class="nav-caret"/g) || []).length, groups.length);
  for (const g of groups) assert.ok(g.children.some((c) => c.href === g.href), `${g.label}: trigger href is not one of its own items`);
});

test('every footer-bearing site page carries footerHTML() and the nav pages load site.js', () => {
  let seen = 0;
  for (const rel of pages()) {
    if (rel.startsWith('docs/')) continue;
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const footers = src.match(FOOTER_RE) || [];
    if (footers.length) {
      seen++;
      assert.strictEqual(footers.length, 1, `${rel}: ${footers.length} footers`);
      assert.strictEqual(footers[0], footerHTML(), `${rel}: static footer differs from footerHTML(); run npm run nav`);
    }
    if (/class="nav-toggle"/.test(src)) assert.ok(src.includes('src="/lib/site.js"'), `${rel}: has the menu button but not the script that opens it`);
  }
  assert.ok(seen >= 2, `expected the software home page and How it works to carry the footer, saw ${seen}`);
});

test('every nav-bearing page carries exactly one nav, byte-identical to navHTML()', () => {
  let seen = 0;
  for (const rel of pages()) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const navs = src.match(NAV_RE) || [];
    if (navs.length === 0) continue;
    seen++;
    assert.strictEqual(navs.length, 1, `${rel}: ${navs.length} navs (double nav)`);
    if (rel.startsWith('docs/') && !DOCS_BYTE_IDENTICAL) continue;
    assert.strictEqual(navs[0], navHTML(urlOf(rel)), `${rel}: static nav differs from navHTML(); run npm run nav`);
  }
  assert.ok(seen >= 60, `expected the software pages (home, How it works, the docs) to carry a nav, saw ${seen}`);
});

test('no page links the account portal from its nav or footer', () => {
  for (const rel of pages()) {
    if (rel.startsWith('account/')) continue;
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const block of [...(src.match(NAV_RE) || []), ...(src.match(/<footer[\s\S]*?<\/footer>/g) || [])]) {
      assert.ok(!block.includes('/account/login'), `${rel}: Sign in link still present`);
    }
  }
});

// The business pages (restlessoptimism.com) carry their own footer, written
// into each page. One menu on every one of them, so no page drifts.
test('every restlessoptimism.com page carries the one footer menu', () => {
  const { siteOf } = require('../scripts/hosts.js');
  const strip = (f) => f.replace(/ aria-current="page"/g, '').replace(/\s+/g, ' ');
  const ro = servedHtml().filter((rel) => siteOf(rel) === 'ro' && !/^(account|lib)\//.test(rel));
  assert.ok(ro.length >= 40, `expected the business pages, found ${ro.length}`);
  let first = null;
  for (const rel of ro) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const feet = src.match(/<footer class="foot"[\s\S]*?<\/footer>/g) || [];
    assert.strictEqual(feet.length, 1, `${rel}: ${feet.length} footers`);
    assert.strictEqual((src.match(NAV_RE) || []).length, 0, `${rel}: carries the software nav`);
    if (first === null) first = strip(feet[0]);
    assert.strictEqual(strip(feet[0]), first, `${rel}: its footer differs from the others`);
  }
});
