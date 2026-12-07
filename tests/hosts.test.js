// tests/hosts.test.js - one deployment, two domains (scripts/hosts.js). The
// redirects in vercel.json must send every page to the domain it lives on, in
// one hop, and never trap a page in a loop. Sam, 5 Dec 2026: Restless Optimism
// is the brand of everything; crads-ai.com keeps the software's manual.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml, urlOf } = require('../scripts/served.js');
const { RO, CRADS, HOME, homeUrl, siteOf, originOf } = require('../scripts/hosts.js');
const { resolve, land } = require('../scripts/route.js');

const host = (origin) => new URL(origin).host;
const PORTAL = (rel) => rel.startsWith('account/') || rel.startsWith('lib/');
const UTILITY = new Set(['404.html']);
const pages = servedHtml().filter((rel) => !PORTAL(rel) && !UTILITY.has(rel));

test('every page is served on its own domain without a redirect', () => {
  for (const rel of pages) {
    const origin = originOf(siteOf(rel));
    const res = resolve(host(origin), urlOf(rel));
    const want = rel === HOME.ro || rel === HOME.crads ? { rewrite: homeUrl(rel) } : { file: rel };
    assert.deepStrictEqual(res, want, `${origin}${urlOf(rel)}`);
  }
});

test('every page asked for on the other domain lands on its own, in one hop', () => {
  for (const rel of pages) {
    if (rel === HOME.ro || rel === HOME.crads) continue; // "/" is a real page on both
    const own = originOf(siteOf(rel));
    const other = own === RO ? CRADS : RO;
    const end = land(other + urlOf(rel));
    assert.strictEqual(end.url, own + urlOf(rel), `${other}${urlOf(rel)}`);
    assert.strictEqual(end.hops, 1, `${other}${urlOf(rel)} took ${end.hops} hops`);
  }
});

test('"/" is the business on restlessoptimism.com and the software on crads-ai.com', () => {
  assert.deepStrictEqual(resolve('restlessoptimism.com', '/'), { rewrite: homeUrl(HOME.ro) });
  assert.deepStrictEqual(resolve('crads-ai.com', '/'), { rewrite: homeUrl(HOME.crads) });
  // a preview deployment, or the vercel.app address, has neither host: it shows the business
  assert.deepStrictEqual(resolve('crads-ai.vercel.app', '/'), { rewrite: homeUrl(HOME.ro) });
  for (const rel of [HOME.ro, HOME.crads]) assert.ok(fs.existsSync(path.join(ROOT, rel)), `${rel} is missing`);
  // the folders the two home pages sit in are never addresses of their own
  assert.strictEqual(land(RO + '/home').url, RO + '/');
  assert.strictEqual(land(CRADS + '/crads-ai').url, CRADS + '/');
  assert.strictEqual(land(CRADS + '/home').url, RO + '/');
  assert.strictEqual(land(RO + '/crads-ai').url, CRADS + '/');
  // On a preview address (neither domain) both home pages can be opened by
  // their file names, so each can be looked at before the domains are switched.
  assert.strictEqual(resolve('some-preview.vercel.app', '/home').file, 'home/index.html');
  assert.strictEqual(resolve('some-preview.vercel.app', '/crads-ai').file, 'crads-ai/index.html');
});

test('www goes to the bare domain on both', () => {
  assert.strictEqual(land('https://www.restlessoptimism.com/offer').url, RO + '/offer');
  assert.strictEqual(land('https://www.crads-ai.com/docs/faq').url, CRADS + '/docs/faq');
});

test('old crads-ai.com links still arrive: sent emails, PDFs, certificates, partner codes', () => {
  const cases = {
    '/book/roadmap': RO + '/book/roadmap',
    '/offer': RO + '/offer',
    '/writing/which-love': RO + '/writing/which-love',
    '/newsletter/3': RO + '/newsletter/3',
    '/certificates/CA-33CBPY': RO + '/certificates/CA-33CBPY',
    '/guides/claude-remember-your-business': RO + '/guides/claude-remember-your-business',
    '/thanks': RO + '/thanks',
    '/roadmap': RO + '/book/roadmap',
    '/coaching': RO + '/offer',
    '/docs/first-hour': CRADS + '/docs/first-hour',
    '/how-it-works': CRADS + '/how-it-works',
    '/system': CRADS + '/how-it-works',
  };
  for (const [from, to] of Object.entries(cases)) {
    const end = land(CRADS + from);
    assert.strictEqual(end.url, to, `crads-ai.com${from}`);
    assert.ok(end.hops <= 1, `crads-ai.com${from} took ${end.hops} hops`);
  }
  // a partner code keeps its slug and is read on the domain that takes the booking
  assert.deepStrictEqual(resolve('crads-ai.com', '/r/somecode'), { redirect: RO + '/r/somecode', permanent: true });
  assert.deepStrictEqual(resolve('restlessoptimism.com', '/r/somecode'), { rewrite: '/api/r?slug=somecode' });
});

test('the account portal and the download page answer where they always did', () => {
  assert.deepStrictEqual(resolve('crads-ai.com', '/account/login'), { file: 'account/login.html' });
  assert.deepStrictEqual(resolve('restlessoptimism.com', '/account/login'), { file: 'account/login.html' });
  assert.deepStrictEqual(resolve('restlessoptimism.com', '/account'), { rewrite: '/api/account' });
  assert.deepStrictEqual(resolve('crads-ai.com', '/download'), { rewrite: '/api/download' });
  assert.strictEqual(land(RO + '/download').url, CRADS + '/download');
});

test('each domain has its own sitemap', () => {
  assert.deepStrictEqual(resolve('restlessoptimism.com', '/sitemap.xml'), { file: 'sitemap.xml' });
  assert.deepStrictEqual(resolve('crads-ai.com', '/sitemap.xml'),
    { redirect: CRADS + '/sitemap-crads-ai.xml', permanent: true });
});
