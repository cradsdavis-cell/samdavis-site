// tests/roPages.test.js - the pages that come from a script (essays, guides, the
// Thursday letter, certificates) are published in two steps since the move to
// restlessoptimism.com (5 Dec 2026): the page's own script writes it to _src/,
// then scripts/ro/build.py carries the words into the Restless Optimist shell
// at the served address (_src/README.md). These tests hold the two together.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, servedFiles, servedHtml } = require('../scripts/served.js');
const { siteOf } = require('../scripts/hosts.js');

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(path.relative(path.join(ROOT, '_src'), p));
  }
  return out;
};
const sources = () => walk(path.join(ROOT, '_src')).filter((f) => f.endsWith('.html')).sort();

test('every served script-made page is what `npm run ro` writes from _src/', () => {
  let out = '';
  try {
    out = execFileSync('python3', [path.join(ROOT, 'scripts', 'ro', 'build.py'), '--check'], { encoding: 'utf8', stdio: 'pipe' });
  } catch (e) {
    assert.fail(`${e.stdout || ''}${e.stderr || ''}`.trim() || String(e));
  }
  assert.match(out, /every generated Restless Optimist page is current/);
});

test('_src/ is never served, and every page in it has its served copy', () => {
  assert.deepStrictEqual(servedFiles().filter((f) => f.startsWith('_src/')), [], '_src/ is in .vercelignore');
  const src = sources();
  assert.ok(src.length >= 25, `expected the essays, guides, letter and certificates, found ${src.length}`);
  for (const rel of src) assert.ok(fs.existsSync(path.join(ROOT, rel)), `${rel} has a source in _src/ and no served page: run npm run ro`);
});

test('every served page in a script-made family has its source in _src/', () => {
  const src = new Set(sources());
  const family = /^(writing\/[a-z0-9-]+\/index\.html|guides\/.*\.html|newsletter\/.*\.html|certificates\/.*\.html)$/;
  for (const rel of servedHtml().filter((f) => family.test(f))) {
    assert.ok(src.has(rel), `${rel} is served with no source in _src/: a hand-made page here would be lost at the next npm run ro`);
  }
});

// The loud failure for the one mistake the old habit invites: a script (or a
// person) writing a page straight to its served address in the old markup.
test('no served business page is in the pre-rebrand markup', () => {
  for (const rel of servedHtml()) {
    if (siteOf(rel) !== 'ro' || /^(account|lib)\//.test(rel)) continue;
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/href="\/lib\/site\.css"|<nav class="site-nav-bar"|<main class="newsletter-web"/.test(html),
      `${rel} is in the old markup: its script should write to _src/, then npm run ro`);
  }
});

test('every essay with a source is listed on the Writing page and in the feed', () => {
  const writing = fs.readFileSync(path.join(ROOT, 'writing', 'index.html'), 'utf8');
  const feed = fs.readFileSync(path.join(ROOT, 'writing', 'feed.xml'), 'utf8');
  const slugs = fs.readdirSync(path.join(ROOT, '_src', 'writing'));
  assert.ok(slugs.length >= 8);
  for (const slug of slugs) {
    assert.ok(writing.includes(`href="/writing/${slug}"`), `${slug} is not on the Writing page`);
    assert.ok(feed.includes(`/writing/${slug}</link>`), `${slug} is not in the feed (npm run feed)`);
  }
});

// The letter tool writes an issue's canonical link from the issue's web_url; with
// none set it writes the word "undefined", which would ship as the page's address.
test('no served page carries an address written as "undefined"', () => {
  for (const rel of servedHtml()) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/(?:href|content|src)="undefined"/.test(html), `${rel} has an "undefined" address`);
  }
});
