// tests/newsletterIndex.test.js - /newsletter is the home of the Thursday
// letter, Restless Optimist (Sam, 3 Nov 2026): the name, a sign-up, the newest
// issue in full, then every issue.
//
// 5 Dec 2026: the letter is published in two steps (_src/README.md). The issue
// pages as the second brain writes them, and the index this repo's
// scripts/build-newsletter-index.mjs writes from them, live in _src/newsletter/;
// scripts/ro/build.py puts each in the Restless Optimist shell at /newsletter
// (the live archive's wording, the home page's sign-up form, each email shown
// as it went out). This file checks both ends.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const issueNumbers = () => fs.readdirSync(path.join(ROOT, 'newsletter'))
  .filter((n) => /^\d+$/.test(n) && fs.existsSync(path.join(ROOT, 'newsletter', n, 'index.html')))
  .map(Number).sort((a, b) => b - a);

test('_src/newsletter/index.html is current (run `npm run newsletter`)', async () => {
  const { readIssues, renderIndex } = await import('../scripts/build-newsletter-index.mjs');
  assert.strictEqual(read('_src/newsletter/index.html'), renderIndex(readIssues()));
});

test('every issue page is stamped with its subject and date, and has its served page', async () => {
  const { readIssues } = await import('../scripts/build-newsletter-index.mjs');
  const issues = readIssues();
  assert.deepStrictEqual(issues.map((i) => i.number), issueNumbers(), 'the same issues in _src/ and at /newsletter');
  for (const i of issues) assert.ok(i.subject && i.date, `No. ${i.number} lacks data-subject or data-date`);
});

test('/newsletter: name, sign-up, the booking notice, latest issue in full, every issue listed', () => {
  const issues = issueNumbers();
  const html = read('newsletter/index.html');
  assert.match(html, /<h1>Restless Optimist<\/h1>/);
  assert.match(html, /<form class="letterform" novalidate>/, 'the sign-up form');
  assert.match(html, /every booking adds you, and every issue has a one-click unsubscribe/);
  assert.match(html, new RegExp(`Latest issue <span>No\\. ${issues[0]} `), 'the newest issue leads');
  assert.match(html, /As it went out by email\./, 'shown as it was sent');
  for (const n of issues) assert.ok(html.includes(`href="/newsletter/${n}"`), `No. ${n} is missing from the archive`);
});

test('every issue page is titled by its number, and no public copy carries a subscriber-only code', () => {
  const issues = issueNumbers();
  assert.ok(issues.length >= 3);
  for (const n of issues) {
    const page = read(`newsletter/${n}/index.html`);
    assert.ok(!/[?&]code=/.test(page), `No. ${n} publishes a booking code`);
    assert.match(page, new RegExp(`<title>No\\. ${n}: [^<]+ &middot; Restless Optimist, by Dr Sam Davis</title>`));
    assert.match(page, /As it went out by email\./);
  }
});
