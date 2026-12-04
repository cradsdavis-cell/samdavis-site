// tests/index.test.js - the two home pages.
//
// 5 Dec 2026: Restless Optimist is the brand of everything Sam does, and
// Crads-AI is the software only. So there are two home pages in this repo:
//   home/index.html      served at restlessoptimist.co/  (the business)
//   crads-ai/index.html  served at crads-ai.com/         (the software)
// vercel.json picks one by domain (tests/hosts.test.js). The Crads-AI home page
// these tests used to pin (21 Oct to 3 Dec 2026) is in
// archive/2026-12-05-pre-rebrand/index.html.
//
// The business home page's copy is Sam's of 4 Dec 2026 ("Yes, opening A";
// second-brain client-deliverables/website-demos/builds/restless-optimist/COPY.md).
// What is pinned here is what he ruled, old and new: who it speaks to, the
// roadmap as it runs, prices in plain sight, real quotes only, partners with no
// codes, the three rules in the safe wording, and nothing retired coming back.
// Assert destinations and wording, never markup detail.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const decode = (s) => s
  .replace(/&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&middot;/g, '·')
  .replace(/&rarr;/g, '→').replace(/&euro;/g, '€').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const html = decode(fs.readFileSync(path.join(ROOT, 'home', 'index.html'), 'utf8'));
const head = html.slice(0, html.indexOf('</head>'));
const body = html.slice(html.indexOf('<body'));

function section(id) {
  const start = body.indexOf(`id="${id}"`);
  assert.ok(start > -1, `section #${id} is missing`);
  return body.slice(start, body.indexOf('</section>', start));
}
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const ldBlocks = (src) => [...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('there is no root index.html: each domain has its own home page', () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'index.html')), 'a root index.html would be served at / on both domains, ahead of the rewrites');
  assert.ok(fs.existsSync(path.join(ROOT, 'crads-ai', 'index.html')));
});

test('the head names Restless Optimist and its own address', () => {
  assert.ok(head.includes('<title>Restless Optimist, by Dr Sam Davis</title>'), 'title (Sam, 3 Dec 2026: the brand and the byline)');
  assert.ok(head.includes('<link rel="canonical" href="https://restlessoptimist.co">'));
  const desc = head.match(/<meta name="description" content="([^"]*)">/)[1];
  assert.match(desc, /put AI to work/);
  assert.match(desc, /our founder, Dr Sam Davis/, 'the site says "we", and Sam is "our founder" (Sam, 4 Dec 2026)');
  assert.ok(!/coach/i.test(desc), 'no coaching framing in the description');
  assert.ok(!/crads-ai\.com/.test(head), 'nothing in the head points at the old address');
});

test('the opening says who we help, who Sam is, and gives the roadmap its price', () => {
  const start = section('start');
  assert.match(start, /<h1[^>]*>We help businesses and organisations put AI to work, and help everyone else make sense of it\.<\/h1>/);
  assert.match(text(start), /Our founder, Dr Sam Davis, trained as a scientist/);
  // The roadmap as it runs (public-copy-claims): everything that's slow or stuck, never one thing.
  assert.match(start, /Start with an hour on everything that's slow or stuck\./);
  assert.ok(!/pick one thing/i.test(html), 'never "pick one thing"');
  assert.match(text(start), /Roadmap call and report · A\$250/);
  assert.match(start, /href="\/book\/roadmap"/, 'the business door books the roadmap');
  assert.ok(!/href="[^"]*\/download"/.test(start), 'the software download is not an opening button');
});

test('five sections, in order', () => {
  const ids = ['start', 'voices', 'ways', 'range', 'order'];
  const order = ids.map((id) => body.indexOf(`<section class="${id}`));
  assert.ok(order.every((i) => i > -1), `a section is missing: ${order}`);
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order, 'sections out of order');
  assert.strictEqual((body.match(/<section\b/g) || []).length, 5, 'five sections, no more');
});

// Sam, 4 Nov to 24 Nov 2026: public quotes are real, named and consented
// (Abbey and Nim: "Yes, with my name"; Alex and Samantha: the published set;
// Aarti by email 24 Nov); the two anonymous quotes are held back (23 Nov).
// tests/testimonialsAll.test.js checks every sentence against the published set.
test('in their words: five named clients, no anonymous quote', () => {
  const voices = section('voices');
  const names = [...voices.matchAll(/<div class="who">[\s\S]*?<b>([^<]+)<\/b>/g)].map((m) => m[1]);
  assert.deepStrictEqual(names, ['Nim Zappert', 'Alex Mills', 'Aarti Soni', 'Abbey Pantano', 'Samantha Philpot']);
  assert.strictEqual((voices.match(/<blockquote>/g) || []).length, 5);
  for (const m of voices.matchAll(/src="(\/assets\/faces\/[a-z-]+\.jpg)"/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, m[1])), `${m[1]} is shipped`);
  }
});

// Sam, 25 Nov 2026: "list Tap4Change and Pitch Club as partners on my website.
// Include their logos". 30 Nov: The Impact Collab, with their own
// light-background logo (Abbey's yes). 3 Dec: Climate Action Crew (Cesar's OK),
// their mark beside the name in house type, unlinked because they have no site.
// The Restless Optimist page adds Wildly Calm, which Sam co-founded. Partner
// booking codes are private, so none appears on the page.
test('partners: under the quotes, linked to their own sites, no codes', () => {
  const voices = section('voices');
  const p = voices.slice(voices.indexOf('class="partners"'));
  assert.ok(voices.indexOf('class="partners"') > voices.lastIndexOf('</blockquote>'), 'partners sit under the quotes');
  const alts = [...p.matchAll(/<img [^>]*alt="([^"]*)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(alts, ['Tap4Change', 'The Pitch Club', 'The Impact Collab', '', 'Wildly Calm']);
  assert.match(p, /href="https:\/\/tap4change\.org\/brands\/crads-ai"/);
  assert.match(p, /href="https:\/\/pitchclub\.au\/"/);
  assert.match(p, /href="https:\/\/impactcollab\.com\.au\/"/);
  assert.match(p, /href="https:\/\/wildlycalm\.org\/"/);
  assert.match(p, /<img src="\/assets\/partners\/climate-action-crew-mark\.svg" alt=""[^>]*><span class="cac">Climate Action<br>Crew<\/span>/, 'the Crew mark, decorative beside its name, unlinked');
  const ic = fs.readFileSync(path.join(ROOT, 'assets/partners/impact-collab.svg'), 'utf8');
  assert.ok(!/#fffcf8/i.test(ic), 'the light-background logo, not the white reverse one');
  for (const m of p.matchAll(/src="(\/assets\/partners\/[a-z0-9-]+\.(?:svg|png))"/g)) {
    assert.ok(fs.existsSync(path.join(ROOT, m[1])), m[1]);
    if (m[1].endsWith('.svg')) {
      assert.ok(!/<script|\son[a-z]+=/i.test(fs.readFileSync(path.join(ROOT, m[1]), 'utf8')), 'no script in ' + m[1]);
    }
  }
  assert.ok(!/PITCHCLUB|TAP4ROADMAP|TAP4NEWS|CREW26|LINKEDIN26/.test(html), 'no booking code on the public page');
});

test('three ways in: the roadmap as it runs, a project, the letter', () => {
  const ways = section('ways');
  const heads = [...ways.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1]);
  assert.deepStrictEqual(heads, [
    "Start with an hour on everything that's slow or stuck.",
    'Bring us the messy problem with a deadline.',
    'Or read along, one letter every Thursday.',
  ]);
  const t = text(ways);
  // The roadmap as it runs: the whole business on a first call, a written report, a second call.
  assert.match(t, /You walk us through the whole business for 30 minutes/);
  assert.match(t, /then go through it with you on a second call/);
  assert.match(t, /You keep the report, and you can stop there\./, 'the catch, named: no obligation after the report');
  // A project: no price promised before it is scoped.
  assert.match(t, /you get a fixed quote in writing before any work starts/);
  assert.match(t, /we'll tell you whether AI is even the right tool\. Sometimes it isn't\./);
  assert.match(t, /Free, and one click to leave\./);
});

test('the order form: prices in plain sight, and the full list one click away', () => {
  const order = section('order');
  const t = text(order);
  assert.match(t, /Two 30-minute calls, and a written report within three working days of the first/);
  assert.match(t, /A\$250 ?free if a partner gave you a code/);
  assert.match(order, /<a class="go" href="\/book\/roadmap">Book a time/);
  assert.match(order, /href="\/offer">What those cost/, 'the setups and their prices live on /offer');
  assert.match(t, /Quoted per project/);
  // 16 Nov 2026 ruling: charities pay through grant-ready work, no discount.
  assert.ok(!/discount/i.test(html), 'no discount anywhere on the page');
});

test('three rules we work by, in the safe data wording', () => {
  const order = section('order');
  assert.match(order, /Terms: three rules we work by/, 'Sam, 23 Nov 2026: "Three rules I work by"; "we" since 4 Dec');
  const rules = [...order.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).filter((r) => /hold your data|before you hire|sign off/.test(r));
  assert.strictEqual(rules.length, 3);
  assert.match(rules[0], /^We never hold your data\./);
  assert.match(rules[0], /what you type goes to Claude, on Anthropic's servers\./);
  assert.strictEqual(rules[1], 'AI before you hire, never instead of hiring.');
  assert.strictEqual(rules[2], 'You sign off everything that goes out in your name.');
  // public-copy-claims: never "your data stays with you"; what you type goes to Claude.
  assert.ok(!/data stays with you|stays local|never leaves/i.test(html));
});

test('every booking button on the page books the roadmap', () => {
  const books = [...body.matchAll(/href="(\/book\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(books.length >= 3, 'the opening, the first door and the order form');
  for (const b of books) assert.strictEqual(b, '/book/roadmap');
});

test('the home page counts its views and loads nothing from the old design', () => {
  assert.match(head, /<script defer src="\/lib\/analytics\.js"><\/script>/);
  assert.ok(!/\/lib\/site\.(css|js)/.test(html), 'the software nav and stylesheet stay on crads-ai.com');
});

test('structured data: the site, the roadmap service and Sam', () => {
  const blocks = ldBlocks(html);
  const site = blocks.find((b) => b['@type'] === 'WebSite');
  assert.ok(site && site.name === 'Restless Optimist' && site.url === 'https://restlessoptimist.co');
  const svc = blocks.find((b) => b['@type'] === 'Service');
  assert.ok(svc, 'Service block');
  assert.strictEqual(svc.offers.price, '250');
  assert.strictEqual(svc.offers.priceCurrency, 'AUD');
  assert.strictEqual(svc.url, 'https://restlessoptimist.co/book/roadmap');
  const sam = blocks.find((b) => b['@type'] === 'Person');
  assert.ok(sam, 'Person block kept');
  assert.strictEqual(sam['@id'], 'https://restlessoptimist.co/#sam-davis', 'the id the essays point their author at');
  assert.match(sam.homeLocation.name, /^Ffestiniog/, 'Ffestiniog since 3 Dec 2026; Coogee retired');
  assert.ok(!JSON.stringify(blocks).includes('crads-ai.com'), 'nothing in the business data points at the software domain');
});

test('nothing retired comes back', () => {
  assert.ok(!/book\/working-session/.test(html), 'the working session is retired');
  assert.ok(!/book\/discovery/.test(html), 'the discovery call is off the home page (Sam, 3 Nov 2026); the roadmap is the front door');
  assert.ok(!/on your own computer|Same price either way/.test(html), 'local mode is retired (13 Oct 2026)');
  assert.ok(!/four sessions|4 sessions|retainer/i.test(html), 'no session arc or retainer copy');
  assert.ok(!/one specific problem|two or three ways/i.test(html), 'the roadmap is no longer one specific problem');
  assert.ok(!/seven AI systems/i.test(html), 'no build count (Sam, 3 Nov 2026)');
  assert.ok(!/forgets you/.test(html), 'no "a chat that forgets you" (Sam, 4 Nov 2026)');
  assert.ok(!html.includes('—'), 'no em dashes');
});

// ---------------------------------------------------------------- the software
const soft = decode(fs.readFileSync(path.join(ROOT, 'crads-ai', 'index.html'), 'utf8'));

test('the software home page: what it is, the download, and the way across to a setup', () => {
  assert.ok(soft.includes('<link rel="canonical" href="https://crads-ai.com">'));
  assert.match(soft, /<title>Crads-AI: [^<]*<\/title>/);
  assert.match(text(soft), /free, open-source AI assistant that runs on a server you own/);
  assert.match(soft, /href="\/download"/, 'the download is the first button here');
  assert.match(soft, /href="\/docs\/first-hour"/);
  assert.match(soft, /href="https:\/\/restlessoptimist\.co\/book\/roadmap"/, 'a setup is booked on the business site');
  assert.match(soft, /href="https:\/\/restlessoptimist\.co\/offer"/);
  const app = ldBlocks(soft).find((b) => b['@type'] === 'SoftwareApplication');
  assert.ok(app && app.isAccessibleForFree === true && app.offers.price === '0', 'the software is still free');
  assert.strictEqual(app.url, 'https://crads-ai.com');
  // public-copy-claims: what users type goes to Claude on Anthropic's servers.
  assert.ok(!/data stays with you|stays local|never leaves/i.test(soft));
  assert.ok(!/A\$\d/.test(soft), 'no service prices on the software page: they live on restlessoptimist.co/offer');
  assert.ok(!soft.includes('—'), 'no em dashes');
});
