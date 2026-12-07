// tests/sitemap.test.js - each domain's sitemap must equal what
// scripts/build-sitemap.mjs would write. A page added or retired without
// `npm run sitemap` fails here. sitemap.xml is restlessoptimism.com;
// sitemap-crads-ai.xml is crads-ai.com (scripts/hosts.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { RO, CRADS, isProductUrl } = require('../scripts/hosts.js');

const ROOT = path.join(__dirname, '..');
const SITES = { ro: { file: 'sitemap.xml', origin: RO }, crads: { file: 'sitemap-crads-ai.xml', origin: CRADS } };

async function gen() {
  return import(pathToFileURL(path.join(ROOT, 'scripts', 'build-sitemap.mjs')).href);
}

function locs(site) {
  const xml = fs.readFileSync(path.join(ROOT, SITES[site].file), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

test('each sitemap lists exactly the generated URL set for its domain', async () => {
  const { expectedUrls, FILES } = await gen();
  for (const site of Object.keys(SITES)) {
    assert.strictEqual(FILES[site], SITES[site].file);
    const want = expectedUrls(site).map((u) => `${SITES[site].origin}${u}`).sort();
    assert.deepStrictEqual(locs(site).sort(), want, 'run `npm run sitemap`');
  }
});

test('every sitemap URL is absolute, on its own domain, indexable, and not a redirect source or the account portal', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  // host redirects (www to the bare domain, one domain to the other) move the host, not the page
  const gone = new Set((cfg.redirects || [])
    .filter((r) => !(r.has || []).some((h) => h.type === 'host'))
    .map((r) => r.source));
  for (const site of Object.keys(SITES)) {
    const { origin } = SITES[site];
    for (const loc of locs(site)) {
      assert.ok(loc.startsWith(origin + '/'), `absolute and on ${origin}: ${loc}`);
      const u = loc.slice(origin.length);
      assert.strictEqual(isProductUrl(u), site === 'crads' && u !== '/', `wrong domain for ${u}`);
      assert.ok(!gone.has(u), `redirect source in sitemap: ${u}`);
      assert.ok(!u.startsWith('/account'), `account portal in sitemap: ${u}`);
    }
  }
});

test('the product pages are in the crads-ai.com sitemap', () => {
  const have = new Set(locs('crads'));
  for (const u of ['/', '/download', '/docs', '/docs/first-hour', '/how-it-works']) {
    assert.ok(have.has(`${CRADS}${u}`), `expected ${u} in sitemap-crads-ai.xml`);
  }
});

test('the business pages are in the restlessoptimism.com sitemap', () => {
  const have = new Set(locs('ro'));
  for (const u of ['/', '/offer', '/book/roadmap', '/projects', '/websites', '/about', '/writing', '/guides', '/newsletter']) {
    assert.ok(have.has(`${RO}${u}`), `expected ${u} in sitemap.xml`);
  }
  assert.ok(!have.has(`${RO}/membership`), 'the membership is off the site (8 Dec 2026)');
});

test('robots.txt names both sitemaps, each on its own domain', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
  assert.ok(robots.includes(`Sitemap: ${RO}/sitemap.xml`));
  assert.ok(robots.includes(`Sitemap: ${CRADS}/sitemap-crads-ai.xml`));
});
