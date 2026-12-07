// tests/notFound.test.js - one 404 file, two sites.
// A static deployment has a single /404.html and it answers on both domains. Until
// 7 Dec 2026 a wrong address on crads-ai.com showed the Restless Optimism page. The
// file now loads lib/crads-404.js, which turns it into the software's own page on
// crads-ai.com and does nothing anywhere else (scripts/ro/notfound.py adds the tag).
// These checks keep the two halves apart.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
const source = fs.readFileSync(path.join(ROOT, 'lib', 'crads-404.js'), 'utf8');
const { HOSTS, TITLE, PAGE, HEAD } = require('../lib/crads-404.js');
const { originOf } = require('../scripts/hosts.js');
const { land } = require('../scripts/route.js');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

const TAG = '<!-- crads-404 -->\n<script src="/lib/crads-404.js"></script>\n<!-- /crads-404 -->\n';

test('404.html loads the script once: last in <head>, and not deferred', () => {
  assert.strictEqual(html.split('/lib/crads-404.js').length, 2, 'one tag (run npm run ro)');
  // last in <head>, so every stylesheet it takes out has been parsed by the time it runs;
  // no defer or async, so it runs before the first paint and may write into the <head>
  assert.ok(html.includes(TAG + '</head>'), 'the tag is the last thing in <head>, with no defer or async');
});

test('the switch fires on crads-ai.com and nowhere else', () => {
  for (const h of ['crads-ai.com', 'www.crads-ai.com', 'crads-ai.localhost']) assert.ok(HOSTS.test(h), h);
  for (const h of ['restlessoptimism.com', 'www.restlessoptimism.com', 'restlessoptimist.localhost', 'crads-ai.vercel.app',
    'crads-ai.com.evil.example', 'notcrads-ai.com']) assert.ok(!HOSTS.test(h), h);
});

// Run the file the way a browser would, against a page that records what is done to it.
function visit(hostname) {
  const log = { removed: [], written: '', inserted: '', scripts: [], listeners: {} };
  const node = (name) => ({ name, remove() { log.removed.push(name); } });
  const head = [node('link:fonts'), node('link:ro.css'), node('style'), node('link:icon')];
  const document = {
    readyState: 'loading',
    title: 'Page not found · Restless Optimism, by Dr Sam Davis',
    documentElement: { className: '' },
    head: { appendChild(el) { log.scripts.push(el.src); } },
    body: { insertAdjacentHTML(where, markup) { log.inserted += `${where}:${markup}`; } },
    querySelectorAll(sel) { return sel.startsWith('body') ? [node('main')] : head; },
    write(markup) { log.written += markup; },
    createElement() { return {}; },
    addEventListener(name, fn) { log.listeners[name] = fn; },
  };
  vm.runInNewContext(source, { document, location: { hostname } });
  return { log, document };
}

test('on crads-ai.com the page becomes the software one', () => {
  const { log, document } = visit('crads-ai.com');
  assert.strictEqual(document.title, TITLE);
  assert.match(document.documentElement.className, /\bcrads-404\b/);
  assert.deepStrictEqual(log.removed, ['link:fonts', 'link:ro.css', 'style', 'link:icon'], 'the business stylesheets go');
  assert.strictEqual(log.written, HEAD);
  assert.strictEqual(log.inserted, '', 'nothing is put in the body before it exists');
  log.listeners.DOMContentLoaded();
  assert.ok(log.removed.includes('main'), 'the business page body goes');
  assert.strictEqual(log.inserted, `beforeend:${PAGE}`);
  assert.deepStrictEqual(log.scripts, ['/lib/site.js'], 'the menu and footer script loads');
});

test('on restlessoptimism.com the script touches nothing', () => {
  for (const host of ['restlessoptimism.com', 'restlessoptimist.localhost', 'crads-ai-abc123.vercel.app']) {
    const { log, document } = visit(host);
    assert.deepStrictEqual(log, { removed: [], written: '', inserted: '', scripts: [], listeners: {} }, host);
    assert.strictEqual(document.title, 'Page not found · Restless Optimism, by Dr Sam Davis');
    assert.strictEqual(document.documentElement.className, '');
  }
});

test('the software page is the software only, and its links land without a redirect', () => {
  assert.strictEqual(TITLE, 'Page not found · Crads-AI');
  assert.match(PAGE, /<nav class="site-nav-bar" aria-label="Primary"><\/nav>/, 'the menu is a shell lib/site.js fills');
  assert.match(PAGE, /<footer class="site-footer wrap"><\/footer>/, 'the footer is a shell lib/site.js fills');
  assert.strictEqual(PAGE.split('<main').length, 2, 'one <main>');
  assert.doesNotMatch(PAGE + HEAD, /Restless Optimis|leaf-mark|ro\.css/);
  assert.match(HEAD, /<link rel="stylesheet" href="\/lib\/site\.css">/);
  const hrefs = [...(PAGE + HEAD).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(hrefs.slice(0, 3), ['/', '/docs', '/download']);
  // tests/deadLinks.test.js reads markup in served pages; these links live in a script, so follow them here
  for (const href of hrefs) {
    const end = land(new URL(href, originOf('crads')).href, cfg);
    assert.ok(!end.notFound, `${href} is a dead link on crads-ai.com`);
    assert.ok(!end.hops, `${href} goes through a redirect on crads-ai.com (to ${end.url})`);
  }
});

test('the script itself is served on both domains', () => {
  for (const site of ['crads', 'ro']) {
    const end = land(new URL('/lib/crads-404.js', originOf(site)).href, cfg);
    assert.ok(end.file && !end.hops, `${site}: /lib/crads-404.js`);
  }
});

test('with the tag taken out, 404.html is the Restless Optimism page and nothing else', () => {
  const business = html.replace(TAG, '');
  assert.match(business, /<title>Page not found · Restless Optimism, by Dr Sam Davis<\/title>/);
  assert.match(business, /<link rel="stylesheet" href="\/ro\.css">/);
  assert.strictEqual(business.split('<main').length, 2, 'one <main>');
  assert.doesNotMatch(business, /crads-404|site-nav-bar|lib\/site\.(css|js)/);
});
