// tests/deadLinks.test.js - no served page links to a URL this deploy does not
// answer. Before 2026-09-09 nothing checked /docs at all: a docs page could be
// retired in the app repo and every marketing link to it would 404 in silence.
//
// Since 5 Dec 2026 one deploy answers two domains (scripts/hosts.js), so a link is
// followed the way a browser would follow it: from the domain its page lives on,
// through vercel.json (scripts/route.js), to a served file, a rewrite or a function.
// Redirects must land in one hop and never chain. A page kept in this repo links
// straight to where the page is; only the docs, which are generated in the app
// repo, may still link through a redirect. Nav items never point at a redirect.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml } = require('../scripts/served.js');
const { RO, CRADS, siteOf, originOf } = require('../scripts/hosts.js');
const { resolve, land } = require('../scripts/route.js');
const { NAV_ITEMS, FOOTER_GROUPS } = require('../lib/site.js');

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

// where a link on a page of `site` ends up: { url, hops, file | rewrite | notFound }
function follow(url, site) {
  const clean = url.split('#')[0].split('?')[0] || '/';
  return land(new URL(clean, originOf(site)).href, cfg);
}

function linksIn(html) {
  const out = [];
  // inline scripts build URLs from fragments ('/docs/' + slug); only markup counts
  // commented-out markup (e.g. a photo slot waiting for its file) is not a link either
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const re = /\b(?:href|src|poster)="(\/[^"]*)"/g;
  let m;
  while ((m = re.exec(markup))) {
    const v = m[1];
    if (v.startsWith('//')) continue; // protocol-relative external
    out.push(v);
  }
  return out;
}

test('every site-relative link on every served page resolves', () => {
  const bad = [];
  for (const rel of servedHtml()) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const url of new Set(linksIn(html))) {
      if (follow(url, siteOf(rel)).notFound) bad.push(`${rel} -> ${url}`);
    }
  }
  assert.deepStrictEqual(bad, [], `dead internal links:\n${bad.join('\n')}`);
});

test('a page kept in this repo links straight to the page, never through a redirect', () => {
  // The docs are generated in the app repo and catch up when it republishes; the
  // account portal and the unlisted client materials are not part of either site.
  const skip = (rel) => rel.startsWith('docs/') || rel.startsWith('account/') || rel.startsWith('lib/');
  const bad = [];
  for (const rel of servedHtml().filter((r) => !skip(r))) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const url of new Set(linksIn(html))) {
      const end = follow(url, siteOf(rel));
      if (end.hops) bad.push(`${rel} -> ${url} (redirects to ${end.url})`);
    }
  }
  assert.deepStrictEqual(bad, [], `links that go through a redirect:\n${bad.join('\n')}`);
});

test('same-page fragment targets exist', () => {
  const bad = [];
  for (const rel of servedHtml()) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of html.matchAll(/\bhref="#([^"]+)"/g)) {
      if (!ids.has(m[1])) bad.push(`${rel} -> #${m[1]}`);
    }
  }
  assert.deepStrictEqual(bad, [], `dangling fragments:\n${bad.join('\n')}`);
});

// Host redirects move a request to the same path on another host: www to the bare
// domain (2026-11-25), and since 5 Dec 2026 each domain's pages to the domain they
// live on. Two entries per www host, because Vercel's "/:path*" did not match the
// bare "/" in production (www.crads-ai.com/ still answered 200 after #168 went live).
const isHostRedirect = (r) => (r.has || []).some((h) => h.type === 'host');

test('www goes to the bare domain, home page included, on both domains', () => {
  for (const [www, bare] of [['www.crads-ai.com', CRADS], ['www.restlessoptimism.com', RO]]) {
    const has = [{ type: 'host', value: www }];
    const mine = (cfg.redirects || []).filter((r) => (r.has || []).some((h) => h.value === www));
    assert.deepStrictEqual(mine, [
      { source: '/', has, destination: `${bare}/`, permanent: true },
      { source: '/:path*', has, destination: `${bare}/:path*`, permanent: true },
    ]);
  }
});

test('a redirect between the two domains keeps the path, and every prefix rule has an exact twin', () => {
  const cross = (cfg.redirects || []).filter((r) => isHostRedirect(r) && !/^www\./.test(r.has[0].value));
  assert.ok(cross.length > 20, `expected the domain split's redirects, saw ${cross.length}`);
  const sources = new Set(cross.map((r) => `${r.has[0].value} ${r.source}`));
  for (const r of cross) {
    const host = r.has[0].value;
    assert.ok(['crads-ai.com', 'restlessoptimism.com'].includes(host), `unexpected host ${host}`);
    const other = host === 'crads-ai.com' ? RO : CRADS;
    if (r.source === '/sitemap.xml') continue; // crads-ai.com's own sitemap, same host
    if (r.source === '/llms.txt') continue; // restlessoptimism.com's own llms.txt, same host (tests/llms.test.js)
    // The two home pages' file names: on either domain they go to the right
    // home page (tests/hosts.test.js); on a preview they open as files.
    if (r.source === '/home' || r.source === '/crads-ai') continue;
    // An old crads-ai.com page address arrives marked, so ro-renamed.js can say once
    // that the business changed its name. Not where a payment, an invite or a
    // referral link comes back, and never on the way to the software's pages.
    const QUIET = ['/thanks', '/booking-failed', '/membership/:path*', '/r/:path*'];
    const mark = host === 'crads-ai.com' && !QUIET.includes(r.source) ? '?from=crads-ai' : '';
    assert.strictEqual(r.destination, other + r.source + mark, `${host}${r.source} must keep its path`);
    assert.strictEqual(r.permanent, true);
    if (r.source.endsWith('/:path*')) {
      const base = r.source.slice(0, -'/:path*'.length);
      const exact = sources.has(`${host} ${base}`) || resolve(host, base, cfg).redirect;
      assert.ok(exact, `${host}${base} itself is not redirected: "/:path*" does not match the bare prefix`);
    }
  }
});

test('redirects land on real pages and never chain', () => {
  for (const r of (cfg.redirects || [])) {
    if (/:/.test(r.source)) continue; // prefix rules: tests/hosts.test.js walks every page through them
    const hosts = isHostRedirect(r) ? [r.has[0].value] : ['crads-ai.com', 'restlessoptimism.com'];
    for (const host of hosts) {
      const end = land(`https://${host}${r.source}`, cfg);
      assert.ok(!end.notFound, `${host}${r.source} -> ${end.url} does not resolve`);
      assert.strictEqual(end.hops, 1, `${host}${r.source} takes ${end.hops} hops to reach ${end.url}`);
    }
  }
});

test('nav and footer items resolve and are not redirect sources', () => {
  // lib/site.js is the software site's nav: a relative href is on crads-ai.com
  const hrefs = [...NAV_ITEMS.map((i) => i.href), ...FOOTER_GROUPS.flatMap((g) => g.links.map((l) => l.href))];
  for (const href of hrefs) {
    if (/^https:\/\/github\.com\//.test(href)) continue;
    const end = land(new URL(href, CRADS).href, cfg);
    assert.ok(!end.notFound, `nav ${href} does not resolve`);
    assert.strictEqual(end.hops, 0, `nav ${href} is a redirect source`);
  }
});
