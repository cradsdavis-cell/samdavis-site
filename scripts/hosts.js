// scripts/hosts.js - the one definition of "which domain answers which page".
//
// One deployment serves two domains (5 Dec 2026, Sam: Restless Optimism is the
// brand of everything; Crads AI is the software only):
//   restlessoptimism.com  the business: home, services and booking, prices,
//                        membership, writing, guides, the letter, projects,
//                        websites, about, certificates, referrals.
//   crads-ai.com         the software: its home page, How it works, the docs
//                        (generated from the app repo) and the download page.
// The account portal (/account) and the functions (/api) answer on both.
//
// vercel.json holds the redirects that enforce this (tests/hosts.test.js keeps
// the two in step). Every script that writes an absolute URL (sitemap, feed,
// llms.txt) and every test that asks "where does this page live" reads here.
'use strict';

const RO = 'https://restlessoptimism.com';
const CRADS = 'https://crads-ai.com';

// URL prefixes that belong to the software site. Everything else is the business.
const PRODUCT = ['/docs', '/how-it-works', '/download'];

// "/" is a different page on each domain, so neither home page can sit at the
// root as index.html (Vercel serves a file before it looks at rewrites). Each
// lives in its own folder and vercel.json rewrites "/" to it by host.
const HOME = { ro: 'home/index.html', crads: 'crads-ai/index.html' };
// The address vercel.json rewrites "/" to. With cleanUrls on, Vercel routes a page by
// its clean address, so the destination is /home, never /home/index.html: the file
// path as a destination answered 404 in production (7 Dec 2026).
const homeUrl = (rel) => '/' + rel.replace(/\/index\.html$/, '');

function isProductUrl(url) {
  return PRODUCT.some((p) => url === p || url.startsWith(p + '/'));
}

// file path -> 'ro' or 'crads'
function siteOf(rel) {
  if (rel === HOME.crads) return 'crads';
  if (rel === HOME.ro) return 'ro';
  const url = '/' + rel;
  return PRODUCT.some((p) => url === p + '.html' || url.startsWith(p + '/')) ? 'crads' : 'ro';
}

const originOf = (site) => (site === 'crads' ? CRADS : RO);

module.exports = { RO, CRADS, PRODUCT, HOME, homeUrl, isProductUrl, siteOf, originOf };
