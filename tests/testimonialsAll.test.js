// Every testimonials section lists every testimonial (Sam, 12 Nov 2026:
// "Whenever you see a What clients say section, ALL of the testimonials need
// to be listed"). The rendered strips take the whole set from
// lib/testimonialsRender.js; the home page's list is static, so it is checked
// against that set by name and by wording.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml } = require('../scripts/served.js');

const render = fs.readFileSync(path.join(ROOT, 'lib', 'testimonialsRender.js'), 'utf8');
const allNames = [...render.matchAll(/^\s*name: "([^"]+)"/gm)].map((m) => m[1]);

test('no strip picks a subset of the quotes', () => {
  assert.ok(!/data-pick/.test(render), 'the renderer has no per-page pick');
  for (const rel of servedHtml()) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!/data-pick=/.test(src), `${rel} picks a subset of the testimonials`);
  }
});

// 5 Dec 2026: the business home page is home/index.html (Restless Optimism),
// and "In their words" there is a static list with each client's face. It
// still names every client in the published set, and every sentence shown is
// that client's own, word for word (an excerpt may be shorter, never reworded).
const decode = (t) => t.replace(/<[^>]+>/g, '').replace(/&rsquo;|&lsquo;|\u2019/g, "'").replace(/&ldquo;|&rdquo;|&hellip;/g, '').trim();
test('the home page quotes: every client in the published set, in their own words', () => {
  const html = fs.readFileSync(path.join(ROOT, 'home/index.html'), 'utf8');
  const voices = html.slice(html.indexOf('id="voices"'), html.indexOf('</section>', html.indexOf('id="voices"')));
  const items = [...voices.matchAll(/<li><blockquote>([\s\S]*?)<\/blockquote>[\s\S]*?<b>([^<]+)<\/b>/g)];
  assert.deepStrictEqual(items.map((m) => m[2]).sort(), [...allNames].sort(), 'every named client, and nobody else');
  const plain = render.replace(/\u2019/g, "'");
  for (const [, quote, name] of items) {
    const own = plain.slice(plain.lastIndexOf('quote:', plain.indexOf(`name: "${name}"`)), plain.indexOf(`name: "${name}"`));
    for (const sentence of decode(quote).split(/(?<=[.!?])\s+/)) {
      assert.ok(own.includes(sentence.replace(/\.$/, '')), `${name}: not in their published quote: "${sentence}"`);
    }
  }
  assert.strictEqual((voices.match(/<blockquote>/g) || []).length, items.length, 'no quote without a name');
});

test('every rendered strip is the homepage carousel (Sam, 12 Nov 2026)', () => {
  assert.match(render, /class="t-carousel" data-carousel><div class="t-track">/, 'strips render as a carousel');
  assert.match(render, /class="t-carousel-toggle"/, 'with the Pause button');
  assert.match(render, /window\.cradsInitCarousel\(\)/, 'and start it once drawn');
  assert.ok(!/class="grid"/.test(render), 'no static grid of quotes any more');
  const site = fs.readFileSync(path.join(ROOT, 'lib', 'site.js'), 'utf8');
  assert.match(site, /window\.cradsInitCarousel = /);
  assert.match(site, /data-carousel-ready/, 'a carousel is set up once, however often it is called');
});
