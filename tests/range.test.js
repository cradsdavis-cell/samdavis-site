// tests/range.test.js - the range (the proof slides) is one thing shown on two pages.
//
// Sam, 13 Dec 2026: the Projects page "should also include the proof slides again somewhere".
// The eight prints sit on the home page and on Projects, word for word; their styles and
// script live once, in /range.css and /range.js. If the two copies drift, or a page stops
// loading the shared files, this fails.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const PAGES = ['home/index.html', 'projects/index.html'];
const range = (html) => {
  const a = html.indexOf('<section class="range" id="range"');
  assert.ok(a > -1, 'the range section is missing');
  return html.slice(a, html.indexOf('</section>', a));
};

test('the range is the same on the home page and on Projects', () => {
  const [home, projects] = PAGES.map((p) => range(read(p)));
  assert.strictEqual(projects, home);
  assert.strictEqual((home.match(/<figure class="rf"/g) || []).length, 8, 'eight prints');
});

test('both pages load the one stylesheet and the one script, in the order the range needs', () => {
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
