// scripts/dev-server.js - the site on this machine, both domains.
//   node scripts/dev-server.js [port]     (default 4600)
// Then open http://restlessoptimist.localhost:4600 and http://crads-ai.localhost:4600
// (browsers resolve *.localhost to this machine). The host name picks the domain,
// and scripts/route.js applies vercel.json to it: redirects, clean URLs, rewrites.
// Redirects to the other domain come back to this server. The functions under /api
// are not run: they answer 501, so pages that call them show their own error state.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./served.js');
const { resolve } = require('./route.js');

const PORT = Number(process.argv[2]) || 4600;
const HOSTS = { 'restlessoptimist.localhost': 'restlessoptimism.com', 'crads-ai.localhost': 'crads-ai.com' };
const LOCAL = Object.fromEntries(Object.entries(HOSTS).map(([local, real]) => [real, local]));
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript',
  json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  ico: 'image/x-icon', xml: 'application/xml', txt: 'text/plain; charset=utf-8', mp4: 'video/mp4', webm: 'video/webm',
  woff2: 'font/woff2', pdf: 'application/pdf' };

function toLocal(url) {
  const u = new URL(url, 'http://x');
  if (!LOCAL[u.host]) return url;
  return `http://${LOCAL[u.host]}:${PORT}${u.pathname}${u.search}`;
}

function send(res, rel, status = 200) {
  const abs = path.join(ROOT, rel);
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(rel).slice(1)] || 'application/octet-stream' });
  fs.createReadStream(abs).pipe(res);
}

http.createServer((req, res) => {
  const local = (req.headers.host || '').split(':')[0];
  const host = HOSTS[local] || 'preview.vercel.app';
  const u = new URL(req.url, 'http://x');
  let pathname = decodeURIComponent(u.pathname);
  if (pathname.startsWith('/api/')) { res.writeHead(501, { 'Content-Type': 'application/json' }); return res.end('{"error":"no functions on the dev server"}'); }
  // cleanUrls and trailingSlash:false, as Vercel applies them
  const clean = pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
  const bare = clean.length > 1 ? clean.replace(/\/$/, '') : clean;
  if (bare !== pathname) { res.writeHead(308, { Location: bare + u.search }); return res.end(); }
  const r = resolve(host, pathname);
  if (r.redirect) { res.writeHead(r.permanent ? 308 : 307, { Location: toLocal(r.redirect) + (r.redirect.includes('?') ? u.search.replace(/^\?/, '&') : u.search) }); return res.end(); }
  if (r.file) return send(res, r.file);
  if (r.rewrite) {
    const dest = r.rewrite.split('?')[0];
    if (dest.startsWith('/api/')) { res.writeHead(501, { 'Content-Type': 'text/plain' }); return res.end('a function answers this address on the live site'); }
    const rel = dest.replace(/^\//, '');
    return send(res, path.extname(rel) ? rel : rel + '/index.html'); // a clean address names a folder's page
  }
  send(res, '404.html', 404);
}).listen(PORT, () => console.log(`http://restlessoptimist.localhost:${PORT}  http://crads-ai.localhost:${PORT}`));
