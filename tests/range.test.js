// tests/range.test.js - the range (the proof slides) is one thing shown on two pages.
//
// Sam, 13 Dec 2026: the Projects page "should also include the proof slides again somewhere".
// The eight prints sat on the home page and on Projects, word for word, until 30 Dec 2026
// (Sam: "Draft the fixes"): on the home page the deck was 77% of the scroll, so home now
// shows them as one strip of eight small prints that links to the full deck on Projects.
// The strip takes its labels and titles from the deck; if they drift, this fails.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const PAGES = ['projects/index.html'];
const range = (html) => {
  const a = html.indexOf('<section class="range" id="range"');
  assert.ok(a > -1, 'the range section is missing');
  return html.slice(a, html.indexOf('</section>', a));
};

test('Projects carries the eight prints, and the home strip names the same eight in the same words', () => {
  const deck = range(read('projects/index.html'));
  assert.strictEqual((deck.match(/<figure class="rf"/g) || []).length, 8, 'eight prints');
  const home = read('home/index.html');
  assert.ok(!home.includes('<section class="range" id="range"'), 'the pinned deck is not on the home page');
  const a = home.indexOf('<section class="strip" id="strip"');
  assert.ok(a > -1, 'the strip is missing');
  const strip = home.slice(a, home.indexOf('</section>', a));
  const pairs = (html, re) => [...html.matchAll(re)].map((m) => `${m[1]}|${m[2].trim()}|${m[3].trim()}`);
  const inDeck = pairs(deck, /<p class="stop"><i>(\d+)<\/i>([^<]*)<\/p>\s*<h3>([^<]*)<\/h3>/g);
  const inStrip = pairs(strip, /<span class="stop"><i>(\d+)<\/i>([^<]*)<\/span><b>([^<]*)<\/b>/g);
  assert.strictEqual(inDeck.length, 8);
  assert.deepStrictEqual(inStrip, inDeck);
  assert.match(strip, /href="\/projects#range"/, 'the strip links to the deck');
  assert.match(strip, /Pictures 2, 3, 5, 6 and 7 are generated images\./, 'generated pictures are still labelled');
  assert.ok(!home.includes('/range.css') || !home.includes('<link rel="stylesheet" href="/range.css">'), 'home no longer loads the deck\'s stylesheet');
  assert.ok(!home.includes('<script src="/range.js"></script>'), 'home no longer loads the deck\'s script');
});

test('Projects loads the one stylesheet and the one script, in the order the range needs', () => {
  for (const rel of PAGES) {
    const html = read(rel);
    assert.ok(html.includes('<link rel="stylesheet" href="/range.css">'), `${rel} links /range.css`);
    const rm = html.indexOf("r.classList.add('rm')"), mount = html.indexOf('ScrollCraft.mount(document.body)'), js = html.indexOf('<script src="/range.js"></script>');
    assert.ok(rm > -1 && mount > -1 && js > -1, `${rel} has the reduced-motion switch, the mount and /range.js`);
    assert.ok(rm < mount, `${rel}: reduced motion is set before ScrollCraft mounts, so the range does not pin`);
    assert.ok(mount < js, `${rel}: /range.js runs after the mount`);
    assert.ok(!/\.rstage\{/.test(html), `${rel} carries no copy of the range's styles`);
    assert.ok(!/THE RANGE\. Eight photographs/.test(html), `${rel} carries no copy of the range's script`);
  }
  assert.match(read('range.css'), /\.rstage\{/);
  assert.match(read('range.js'), /getElementById\('range'\)/);
});

test('on Projects the range sits between how a project runs and the problems we have solved', () => {
  const html = read('projects/index.html');
  const at = ['id="how"', '<section class="range" id="range"', 'id="work"'].map((s) => html.indexOf(s));
  assert.ok(at.every((i) => i > -1), `a section is missing: ${at}`);
  assert.deepStrictEqual([...at].sort((a, b) => a - b), at);
});
