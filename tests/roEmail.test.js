// tests/roEmail.test.js - each site shows its own address.
// Sam, 8 Dec 2026 ("Yes, switch it"): the Restless Optimism pages show
// sam@restlessoptimism.com; the software pages keep sam@crads-ai.com. Both reach the
// same inbox (Cloudflare Email Routing forwards each domain), so this is about what a
// visitor reads, and the two must not drift back together.
//
// Left on the old address on purpose: the client sign-in area (/account, still titled
// Crads-AI and answering on both domains) and the addresses mail is sent from
// (lib/email.js, lib/newsletter.js), which need the new domain verified at Resend first.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, servedHtml } = require('../scripts/served.js');
const { siteOf } = require('../scripts/hosts.js');
const { footerHTML } = require('../lib/site.js');

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const RO_MAIL = 'sam@restlessoptimism.com';
const CRADS_MAIL = 'sam@crads-ai.com';
// any address at either domain, so a second mailbox cannot slip in unnoticed
const addresses = (text) => [...new Set(text.match(/[a-z0-9._-]+@(?:restlessoptimism|crads-ai)\.com/gi) || [])];

test('every Restless Optimism page gives sam@restlessoptimism.com and no crads-ai.com address', () => {
  const pages = servedHtml().filter((rel) => siteOf(rel) === 'ro' && !/^(account|lib)\//.test(rel));
  assert.ok(pages.length >= 40, `expected the business pages, found ${pages.length}`);
  for (const rel of pages) {
    assert.deepStrictEqual(addresses(read(rel)), [RO_MAIL], `${rel}: run make-live.py, then npm run ro`);
  }
});

test('the scripts those pages load say the same address in their messages', () => {
  // ro.js: the letter sign-up; thanks.js: after paying; the picker: choosing a time
  for (const rel of ['ro.js', 'thanks.js', 'book/_slot-picker.js']) {
    assert.deepStrictEqual(addresses(read(rel)), [RO_MAIL], rel);
  }
});

test('the software pages keep sam@crads-ai.com', () => {
  assert.deepStrictEqual(addresses(footerHTML()), [CRADS_MAIL], 'lib/site.js footerHTML()');
  const pages = servedHtml().filter((rel) => siteOf(rel) === 'crads');
  assert.ok(pages.length >= 60, `expected the software pages, found ${pages.length}`);
  for (const rel of pages) {
    assert.deepStrictEqual(addresses(read(rel)), [CRADS_MAIL], rel);
  }
});

test('one 404 file, two sites: the page itself gives the business address, the script adds none', () => {
  // on crads-ai.com lib/crads-404.js swaps the body and lib/site.js fills the footer
  assert.deepStrictEqual(addresses(read('404.html')), [RO_MAIL]);
  assert.deepStrictEqual(addresses(read('lib/crads-404.js')), []);
});
