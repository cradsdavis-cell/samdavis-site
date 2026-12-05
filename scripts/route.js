// scripts/route.js - what vercel.json does with a request, for the tests and
// for scripts/dev-server.js. It reads the same vercel.json Vercel does and
// follows Vercel's order: redirects first, then a file if one exists, then
// rewrites. It understands the two source shapes this repo uses (an exact
// path, and a prefix ending in /:path*, plus /:name segments in rewrites) and
// `has` conditions of type host. Anything else throws, so a new kind of rule
// cannot slip past the tests unnoticed.
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, servedFiles } = require('./served.js');

const config = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

function hostOk(rule, host) {
  for (const h of rule.has || []) {
    if (h.type !== 'host') throw new Error(`route.js: unsupported has type ${h.type}`);
    if (h.value !== host) return false;
  }
  if (rule.missing) throw new Error('route.js: "missing" is not supported');
  return true;
}

// returns the named params when `source` matches `pathname`, else null
function match(source, pathname) {
  const names = [];
  const re = source.split('/').map((seg) => {
    const m = seg.match(/^:([a-z]+)(\*)?$/i);
    if (!m) {
      if (/[:*(]/.test(seg)) throw new Error(`route.js: unsupported source ${source}`);
      return seg.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
    names.push(m[1]);
    // "/x/:path*" is taken to need at least one segment after /x. In production Vercel's
    // "/:path*" did not match the bare "/" (www.crads-ai.com/, Nov 2026), so every prefix
    // rule in vercel.json is paired with an exact rule for the prefix itself, and this
    // model refuses to lean on the pattern for it.
    return m[2] ? '(.+)' : '([^/]+)';
  }).join('/');
  const hit = pathname.match(new RegExp(`^${re}$`));
  if (!hit) return null;
  const params = {};
  names.forEach((n, i) => { params[n] = hit[i + 1] || ''; });
  return params;
}

function fill(destination, params) {
  let out = destination;
  for (const [k, v] of Object.entries(params)) {
    out = out.replace(`:${k}*`, v).replace(`:${k}`, v);
  }
  return out;
}

// cleanUrls: /about is about.html or about/index.html. Only what Vercel serves counts
// (scripts/served.js), plus the functions under api/.
let served = null;
function fileFor(pathname) {
  if (!served) served = new Set(servedFiles());
  const rel = pathname.replace(/^\//, '').replace(/\/$/, '');
  const tries = rel === '' ? ['index.html'] : [rel, `${rel}.html`, `${rel}/index.html`];
  for (const t of tries) if (served.has(t)) return t;
  if (rel.startsWith('api/')) {
    for (const t of [`${rel}.js`, `${rel}/index.js`]) if (fs.existsSync(path.join(ROOT, t))) return t;
  }
  return null;
}

// { redirect: url } | { file: rel } | { rewrite: destination } | { notFound: true }
function resolve(host, pathname, cfg = config()) {
  for (const r of cfg.redirects || []) {
    if (!hostOk(r, host)) continue;
    const params = match(r.source, pathname);
    if (params) return { redirect: fill(r.destination, params), permanent: r.permanent !== false };
  }
  const file = fileFor(pathname);
  if (file) return { file };
  for (const r of cfg.rewrites || []) {
    if (!hostOk(r, host)) continue;
    const params = match(r.source, pathname);
    if (params) return { rewrite: fill(r.destination, params) };
  }
  return { notFound: true };
}

// follow redirects across both domains until something is served
function land(url, cfg = config(), hops = 0) {
  const u = new URL(url);
  const res = resolve(u.host, u.pathname, cfg);
  if (!res.redirect) return { url: u.origin + u.pathname, hops, ...res };
  if (hops > 5) throw new Error(`redirect loop at ${url}`);
  return land(new URL(res.redirect, u.origin).href, cfg, hops + 1);
}

module.exports = { resolve, land, match, fill, fileFor };
