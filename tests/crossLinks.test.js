// tests/crossLinks.test.js - the two sites say what the other one is, on every page.
// Sam, 7 Dec 2026: crads-ai.com is the software, restlessoptimism.com is the business,
// and each should link to the other with a short explanation. The footers carry it,
// so no page can be without it. Wording approved by Sam the same day ("Yes, add them").
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml } = require('../scripts/served.js');
const { siteOf } = require('../scripts/hosts.js');
const { footerHTML } = require('../lib/site.js');

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const ABOUT_CRADS = '<p>We also make Crads-AI, a free, open-source AI assistant that runs on a server you own. '
  + 'It has its own site: <a href="https://crads-ai.com">crads-ai.com</a></p>';
const ABOUT_RO = '<div>Restless Optimism is his business: AI roadmaps and setups, projects, and essays. '
  + '<a href="https://restlessoptimism.com">restlessoptimism.com</a></div>';

test('every Restless Optimism page says what Crads-AI is and links to it, in the footer', () => {
  const pages = servedHtml().filter((rel) => siteOf(rel) === 'ro' && !/^(account|lib)\//.test(rel));
  assert.ok(pages.length >= 40, `expected the business pages, found ${pages.length}`);
  for (const rel of pages) {
    const html = read(rel);
    const foot = html.slice(html.lastIndexOf('<footer class="foot"'));
    assert.strictEqual(foot.split(ABOUT_CRADS).length, 2, `${rel}: the Crads-AI line, once, in the footer`);
    // under the email line, above the legal line
    assert.ok(foot.indexOf('mailto:sam@restlessoptimism.com') < foot.indexOf(ABOUT_CRADS), `${rel}: after the email`);
    assert.ok(foot.indexOf(ABOUT_CRADS) < foot.indexOf('Restless Optimism is run by'), `${rel}: before the legal line`);
  }
});

test('the software site\'s home page says the same thing about itself, so the footer line stays true', () => {
  assert.match(read('crads-ai/index.html'), /Crads-AI is a free, open-source AI assistant that runs on a server you own\./);
});

test('the Crads-AI footer says what Restless Optimism is and links to it', () => {
  const foot = footerHTML();
  assert.strictEqual(foot.split(ABOUT_RO).length, 2, 'the Restless Optimism line, once');
  assert.ok(foot.indexOf('Crads AI is made by Samuel Davis') < foot.indexOf(ABOUT_RO), 'under the line that says who makes it');
  // tests/navConsistency.test.js holds every software page to footerHTML(), byte for byte
  for (const rel of ['crads-ai/index.html', 'how-it-works/index.html']) {
    assert.ok(read(rel).includes(ABOUT_RO), `${rel}: run npm run nav`);
  }
});

test('the Crads-AI card on Projects links to the software site as well as GitHub', () => {
  const page = read('projects/index.html');
  const card = page.slice(page.indexOf('<li><h3>Crads-AI</h3>'), page.indexOf('</li>', page.indexOf('<li><h3>Crads-AI</h3>')));
  assert.match(card, /<a class="go" href="https:\/\/github\.com\/cradsdavis-cell\/crads-ai"[^>]*>GitHub /);
  assert.match(card, /<a class="go" href="https:\/\/crads-ai\.com">crads-ai\.com /);
});
