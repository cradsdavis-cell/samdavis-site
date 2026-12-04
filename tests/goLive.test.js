// tests/goLive.test.js - what still has to be true before the Restless
// Optimist pages go public (the move of 5 Dec 2026). Each is a `todo`: it shows
// in the test output as not yet done without failing the run, and starts
// passing on its own once the work lands. Clear every one before
// restlessoptimist.co is switched on, then delete the `todo` flags.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const { servedHtml } = require('../scripts/served.js');

// certificates/index.html says "Certificates issued before [the date the site
// changes name] say Crads AI". The date is the day this goes live.
test('no served page carries an unfilled placeholder', { todo: 'set the switch date on the certificates page at go-live' }, () => {
  for (const rel of servedHtml()) {
    if (rel.startsWith('docs/')) continue;
    const m = read(rel).match(/\[the date [^\]]*\]|\bTODO\b|\bTK\b/);
    assert.ok(!m, `${rel}: ${m && m[0]}`);
  }
});

// Emails and sign-in links are built from BASE_URL; the booking emails in
// lib/email.js also name crads-ai.com pages that have moved.
test('the emails the site sends link the new addresses', { todo: 'point lib/email.js at restlessoptimist.co for the pages that moved' }, () => {
  const src = read('lib/email.js');
  const moved = src.match(/https:\/\/crads-ai\.com\/(book|guides|offer|membership|writing|newsletter)\b[^'"`\s]*/g) || [];
  assert.deepStrictEqual(moved, []);
});
