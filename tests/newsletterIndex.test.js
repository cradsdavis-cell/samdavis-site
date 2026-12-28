// tests/newsletterIndex.test.js - /newsletter is the home of the Thursday
// letter, Restless Optimism (Sam, 3 Nov 2026): the name, a sign-up, the newest
// issue in full, then every issue.
//
// 5 Dec 2026: the letter is published in two steps (_src/README.md). The issue
// pages as the second brain writes them, and the index this repo's
// scripts/build-newsletter-index.mjs writes from them, live in _src/newsletter/;
// scripts/ro/build.py puts each in the Restless Optimism shell at /newsletter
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
  assert.match(html, /<h1>Restless Optimism<\/h1>/);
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
    // a new issue is titled by its number and subject until it has a row in LETTER_SEARCH (scripts/ro/reading.py)
    assert.match(page, new RegExp(`<title>(No\\. ${n}: [^<]+ &middot; Restless Optimism, by Dr Sam Davis|AI news, [^<]+ &middot; Restless Optimism)</title>`));
    assert.match(page, /As it went out by email\./);
  }
});

// 29 Dec 2026: a letter shared its essay's title and nothing outside it said what news it carried.
test('the archive lists each issue\'s news, and the issue marks each story as a heading', () => {
  const plain = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").trim();
  const html = read('newsletter/index.html');
  const titles = new Set();
  for (const n of issueNumbers()) {
    const page = read(`newsletter/${n}/index.html`);
    const letter = page.slice(page.indexOf('<div class="newsletter-web">'), page.indexOf('id="letter"'));
    const stories = [...letter.matchAll(/<h2 style="[^"]*">([\s\S]*?)<\/h2>/g)].map((m) => plain(m[1]));
    assert.ok(stories.length >= 3, `No. ${n} has ${stories.length} stories`);
    const row = html.match(new RegExp(`<a href="/newsletter/${n}">[\\s\\S]*?<span class="news">([\\s\\S]*?)</span></a>`));
    assert.equal(plain(row[1]), stories.join(' · '), `No. ${n} in the archive`);
    const title = page.match(/<title>([^<]+)<\/title>/)[1].replace(/&middot;/g, '·');
    assert.ok(title.length <= 72, `${title.length}: ${title}`);
    assert.ok(page.match(/<meta name="description" content="([^"]*)"/)[1].length <= 160, `No. ${n}'s description is too long`);
    titles.add(title);
  }
  assert.equal(titles.size, issueNumbers().length, 'no two letters share a title');
});
