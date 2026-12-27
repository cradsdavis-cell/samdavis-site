// 2026-10-13: local mode ("On this computer") was retired from Crads-AI. Every
// mineral lives on a server in the member's own hosting account, and the
// public copy says one thing. This pins the retirement on the hand-written
// pages so a stray "or on your own computer" cannot drift back in. The docs
// pages are generated from ai-os and pinned there.
//
// 2026-10-14: brought back HIDDEN (Sam: "I want to definitely prioritise people
// using their own servers over anything else"). The one allowed place is the
// closed "More options" fold on /offer, after the "Where it lives" note. The
// fold carries two options: a folder on your own computer, and (added the same
// day, after the cloud test passed) Claude's own cloud.
// Everywhere else, including the rest of /offer, stays server-only.
//
// 2026-10-15: local becomes the LAST, plainer option beside the server (Sam:
// the local option sits with the hosting choices "as a less attractive offer,
// despite it being free"), and members can move between the two in the app.
// Allowed places: the /offer "Where it lives" note (after the server, with its
// downsides) and the last item of the how-it-works "Where it lives" list. The
// More options fold now carries only Claude's own cloud.
//
// 2026-10-22 (site second pass): /offer is for business owners and says the
// server only. The computer stays in one place on the site: the last item of
// the how-it-works "Where it lives" list, in the software detail.
//
// 2026-12-05 (Restless Optimism): on /offer the "Where it lives" note is now
// the "What else you pay for" section (id="costs"), and the home page lives at
// home/index.html, so that is the home page scanned below. The Prices copy Sam
// approved on 4 Dec 2026 (second-brain
// drafts/restless-optimist-offer-membership-2026-12-04.md) writes the
// Claude's-own-cloud option into that section in the open, with its limits,
// where the 14 Oct page kept it in a closed "More options" fold. The test now
// asks for what the approved copy says: the server first, then the cloud
// option with its honest limits, and no computer.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PAGES = [
  'home/index.html', 'offer/index.html', 'how-it-works/index.html', 'about/index.html',
  'book/walkthrough.html', 'book/guided-setup.html', 'lib/downloadPage.js', 'llms.txt',
  'guides/claude-remember-your-business/index.html', 'guides/ai-social-media-posts/index.html',
  'guides/ai-proposals-and-quotes/index.html',
  'guides/ai-grant-applications/index.html',
  'guides/claude-for-nonprofits-australia/index.html',
];
const LOCAL = /on this computer|on your own computer|or your own computer|local or hosted|hosted or local|same price either way|only awake when you are|free to run|if it lives on a server/i;

// The hosting note: the first paragraph of the "What else you pay for" section.
const COSTS = /<section\b[^>]*\bid="costs"[\s\S]*?<\/section>/;
const WHERE = /<p>[\s\S]*?<\/p>/;

// The new pages write typographic characters as entities.
const decode = (s) => s.replace(/&euro;/g, '€').replace(/&rsquo;|&#39;/g, "'").replace(/&nbsp;/g, ' ');
const whereNote = (body) => {
  const costs = body.match(COSTS);
  const p = costs && costs[0].match(WHERE);
  return p ? p[0] : null;
};
const LIVES_LOCAL = /<li><strong>Or on this computer, last on the list\.<\/strong>[^<]*<\/li>/;

test('offer/index.html: Where it lives names the server only', () => {
  const body = decode(fs.readFileSync(path.join(ROOT, 'offer/index.html'), 'utf8'));
  const where = whereNote(body);
  assert.ok(where, 'the Where it lives note');
  // Was "On a small server in your own hosting account". The redesign says
  // the same two things in other words: a server, billed by your own host
  // and kept in your name.
  assert.match(where, /the server bill, paid to your host/);
  assert.match(where, /Both stay in your name/);
  assert.match(where, /from about €6 a month/);
  assert.doesNotMatch(where, /computer|laptop/i, 'no local option on /offer');
  // The whole section, not only its first paragraph, stays clear of it.
  assert.doesNotMatch(body.match(COSTS)[0], /computer|laptop/i, 'no local option anywhere in the section');
});

test('offer/index.html: Claude\'s own cloud comes after the server, with its honest limits', () => {
  const body = decode(fs.readFileSync(path.join(ROOT, 'offer/index.html'), 'utf8'));
  const costs = body.match(COSTS)[0];
  const cloud = costs.indexOf("It can also run on Claude's own cloud");
  assert.ok(cloud > -1, 'the Claude-hosted option is named (tested 2026-10-14)');
  assert.ok(costs.indexOf('the server bill, paid to your host') < cloud, 'the server comes first');
  assert.match(costs.slice(cloud), /scheduled jobs, like the morning brief, then run at most once an hour/, 'its limit: hourly at most');
  assert.match(costs.slice(cloud), /your files sit with Anthropic/, 'and where the files sit');
  assert.doesNotMatch(costs, /your own computer/);
});

test('how-it-works/index.html lists the computer LAST in Where it lives', () => {
  const body = fs.readFileSync(path.join(ROOT, 'how-it-works/index.html'), 'utf8');
  const list = body.match(/<ul class="lives-list">[\s\S]*?<\/ul>/);
  assert.ok(list, 'the lives list');
  const items = list[0].match(/<li>[\s\S]*?<\/li>/g);
  assert.match(items[items.length - 1], LIVES_LOCAL, 'the computer is the last item');
  assert.match(items[items.length - 1], /no schedule, no phone, and it stops when your laptop sleeps/);
});

for (const rel of PAGES) {
  test(`${rel} carries no local-mode copy`, () => {
    const body = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(LIVES_LOCAL, '');
    const m = body.match(LOCAL);
    assert.ok(!m, `${rel}: found "${m && m[0]}"`);
  });
}
