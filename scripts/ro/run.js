// scripts/ro/run.js - run the Restless Optimist page build from a Node script.
// The scripts that write a page into _src/ call this when they finish, so the
// served page (the same words in the Restless Optimist shell) is never left behind.
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');

function buildRo({ quiet = false } = {}) {
  execFileSync('python3', [path.join(__dirname, 'build.py')], { stdio: quiet ? 'pipe' : 'inherit' });
}

module.exports = { buildRo };
