// tests/goLive.test.js - what still has to be true before the Restless
// Optimist pages go public (the move of 5 Dec 2026). Each is a `todo`: it shows
// in the test output as not yet done without failing the run, and starts
// passing on its own once the work lands. Clear every one before
// restlessoptimism.com is switched on, then delete the `todo` flags.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const { servedHtml } = require('../scripts/served.js');

// The certificates page once carried "[the date the site changes name]"; its
// note now names no date (5 Dec 2026). Kept as a guard against the next one.
test('no served page carries an unfilled placeholder', () => {
  for (const rel of servedHtml()) {
    if (rel.startsWith('docs/')) continue;
    const m = read(rel).match(/\[the date [^\]]*\]|\bTODO\b|\bTK\b/);
    assert.ok(!m, `${rel}: ${m && m[0]}`);
  }
});

// Emails and sign-in links are built from BASE_URL; the booking emails in
// lib/email.js also name crads-ai.com pages that have moved.
test('the emails the site sends link the new addresses', { todo: 'point lib/email.js at restlessoptimism.com for the pages that moved' }, () => {
  const src = read('lib/email.js');
  const moved = src.match(/https:\/\/crads-ai\.com\/(book|guides|offer|membership|writing|newsletter)\b[^'"`\s]*/g) || [];
  assert.deepStrictEqual(moved, []);
});
