// tests/index.test.js - the two home pages.
//
// 5 Dec 2026: Restless Optimism is the brand of everything Sam does, and
// Crads-AI is the software only. So there are two home pages in this repo:
//   home/index.html      served at restlessoptimism.com/  (the business)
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

test('the head names Restless Optimism and its own address', () => {
  assert.ok(head.includes('<title>Restless Optimism: putting AI to work, by Dr Sam Davis</title>'), 'title (Sam, 3 Dec 2026: the brand and the byline; 5 Dec: and what we do, between them)');
  assert.ok(head.includes('<link rel="canonical" href="https://restlessoptimism.com">'));
  const desc = head.match(/<meta name="description" content="([^"]*)">/)[1];
  assert.match(desc, /^We help purpose-led businesses get more out of AI\./, 'the first half of the headline, as on the page (Sam, 6 Dec 2026; the headline itself changed 30 Dec 2026)');
  assert.match(desc, /[Oo]ur founder, Dr Sam Davis/, 'the site says "we", and Sam is "our founder" (Sam, 4 Dec 2026)');
  assert.ok(!/coach/i.test(desc), 'no coaching framing in the description');
  assert.ok(!/crads-ai\.com/.test(head), 'nothing in the head points at the old address');
});

test('the opening says what we do with a business and what we write, and keeps prices off the doors', () => {
  const start = section('start');
  // Sam, 6 Dec 2026, after Brian Lamy's read: the 4 Dec sentence with its two vague phrases made concrete,
  // and no founder CV on the first screen (it lives on About).
  // Sam, 30 Dec 2026 (the vision he confirmed that day): the headline names purpose-led businesses, and the line
  // under it says what we do with an owner and that we think AI is moving too fast, before the three ways in.
  assert.match(start, /<h1[^>]*>We help <span class="nb">purpose-led<\/span> businesses get more out of AI, and we write about where it(?:'|’|&rsquo;)s all heading\.<\/h1>/);
  // 30 Dec 2026, later (Sam: "way too wordy", and "Don't say 'We' if it is just me"): the sentence about AI moving too
  // fast went; it was his own view said as "we".
  assert.match(text(start), /go through what(?:'|’)s eating their week\. Start with two short calls and a written report, bring us a project, or just read along\./);
  assert.ok(!/We also think/.test(start), 'no view of our founder\'s said as "we"');
  // 30 Dec 2026 (Sam: "Fix the phone first"): on a phone only the last sentence shows, so the first door is not pushed down.
  assert.match(start, /<p class="lede"><span class="more">Most of the owners[\s\S]*?<\/span> Start with two short calls/);
  assert.match(html, /@media \(max-width:900px\)\{[\s\S]*?\.lede \.more\{display:none\}/);
  // 30 Dec 2026: two labels group the doors, the paid work and the writing.
  assert.match(start, /<p class="grp eyebrow">Using AI in your work<\/p>\s*<article class="door">/);
  assert.match(start, /<p class="grp grp-b eyebrow">Where it(?:'|’|&rsquo;)s all heading<\/p>\s*<article class="door">\s*<h2>Worried about AI, or just curious\?<\/h2>/);
  assert.ok(!/trained as a scientist/.test(start), 'the founder CV is not on the first screen');
  // The roadmap as it runs (public-copy-claims): everything that's slow or stuck, never one thing.
  // 30 Dec 2026 (outsider audit): "an hour" beside "two 30-minute calls" read as two different things, and nothing on
  // the first screen said what a roadmap is. The door now names it in one line.
  assert.match(text(start), /The AI roadmap: two 30-minute calls and a written report on everything that's slow or stuck\./);
  assert.ok(!/Start with an hour/.test(start), 'no "an hour" beside the two 30-minute calls');
  assert.ok(!/pick one thing/i.test(html), 'never "pick one thing"');
  // 5 Dec 2026 (design loop round 3, Sam's yes): the opening names its reader, the door says what the
  // hour is, and the line under the price is the no-pressure one (it used to announce the next sale).
  // 6 Dec 2026: Sam took the reader label off again ("cluttered and not really true"); the bar's three
  // stream labels now say who each part is for.
  assert.ok(!/For small businesses, charities/.test(start), 'no reader label above the headline');
  // 13 Dec 2026: the doors' signs became the reader's own questions, with who each is for underneath (test below);
  // the bar keeps the three stream labels.
  assert.match(start, /<span class="for">If you are curious<\/span>/, 'the bar still says who the writing is for');
  // Sam, 13 Dec 2026: "don't include prices anywhere on these cards". The roadmap's price is in the order form.
  assert.match(start, /<b>two 30-minute calls and a written report<\/b>/);
  const cards = start.slice(start.indexOf('<div class="doorset">'));
  assert.ok(!/A\$|£|&pound;|\$\d/.test(cards), 'no price on any door');
  assert.match(text(section('order')), /A\$250/, 'the price is in plain sight further down');
  // 13 Dec 2026 (Sam: the doors "could all look a lot cleaner and more obvious"): each door is who it is for, where
  // it goes, one line and one button. The no-pressure line stays on the page, in the order form (pinned below).
  assert.match(text(section('order')), /After the report: stop there, set it up with us, or have us build it\./);
  assert.ok(!/Then a Guided Setup/.test(start), 'the first door does not announce the next sale');
  assert.match(start, /href="\/book\/roadmap"/, 'the business door books the roadmap');
  assert.ok(!/href="[^"]*\/download"/.test(start), 'the software download is not an opening button');
});

// Sam, 13 Dec 2026: "The Projects CTA should first take people to the projects page"; the curious door is "a door on
// its own" to the Writing page (essays, the letter, a podcast placeholder), not a sign-up box; and a fourth, smaller
// door for websites: "Don't include the price on the websites card, just a link."
test('four doors on the first screen: three boxes that each go to their own page, and a slim one for websites', () => {
  const start = section('start');
  const doors = [...start.matchAll(/<article class="door">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  assert.strictEqual(doors.length, 3);
  // Sam, 13 Dec 2026, the questions: "Not sure where to start?" and "Have a clear project but no time?", then
  // "Keep these questions but be clear underneath who it's for too", then "Maybe 'Not sure where AI can help?'
  // 'Have a clear project?'".
  const want = [['Not sure where AI can help?', 'For business owners', '/book/roadmap'], ['Have a clear project?', 'For teams and organisations', '/projects'], ['Worried about AI, or just curious?', 'For everyone', '/writing']];
  doors.forEach((d, i) => {
    assert.ok(d.includes(`<h2>${want[i][0]}</h2>`), `door ${i + 1} is headed by the reader's question`);
    const who = d.indexOf(`<p class="who eyebrow">${want[i][1]}</p>`);
    assert.ok(who > d.indexOf('</h2>'), `door ${i + 1} says who it is for, straight under the question`);
    const links = [...d.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    assert.deepStrictEqual(links, [want[i][2]], `door ${i + 1} has one button`);
  });
  assert.ok(!/<form/.test(start), 'no sign-up box on the first screen: the letter is on the Writing page and in the order form');
  const side = start.match(/<a class="sidedoor" href="\/websites">([\s\S]*?)<\/a>/);
  assert.ok(side, 'the websites door links to /websites');
  assert.match(side[1], /Website could do with a revamp\?/);
  assert.match(side[1], /For any business with a website/);
  assert.ok(!/£|&pound;|\$\d/.test(side[1]), 'no price on the websites door');
  assert.match(section('order'), /<form class="letterform"/, 'the order form still takes a letter sign-up');
});

// "Three ways in" was cut on 5 Dec 2026 (Sam): it repeated the first screen's three doors.
// 30 Dec 2026 (Sam: "Draft the fixes", after the outsider audit): the deck of eight prints was 77% of the page and the
// prices sat eleven screens down. Now: why we exist and the series straight under the first screen, the clients' words,
// the range as one strip that links to Projects, then the order form (last, because the footer sits inside it).
test('five sections, in order', () => {
  const ids = ['start', 'why', 'voices', 'strip', 'order'];
  const order = ids.map((id) => body.indexOf(`<section class="${id}`));
  assert.ok(order.every((i) => i > -1), `a section is missing: ${order}`);
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order, 'sections out of order');
  assert.strictEqual((body.match(/<section\b/g) || []).length, 5, 'five sections, no more');
  const why = section('why');
  assert.match(why, /He sits in the middle, and that tension is what Restless Optimism is all about\./, 'the About opening, cut down');
  assert.match(text(why), /nine questions about what makes people happy/, 'the series has its own place');
  assert.match(why, /planned for 2027/, 'the series is not promised sooner than it is');
  assert.ok(!/id="ways"|href="#ways"/.test(html), 'nothing points at the cut section');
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
// The Restless Optimism page adds Wildly Calm, which Sam co-founded. Partner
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

test('the order form: prices in plain sight, and the full list one click away', () => {
  const order = section('order');
  const t = text(order);
  assert.match(t, /Two 30-minute calls, and a written report within 3 business days of the first/);
  assert.match(t, /You keep the report\./);
  assert.match(t, /After the report: stop there, set it up with us, or have us build it\./, 'the catch, named: no obligation after the report');
  assert.match(t, /A\$250 ?free with a code from a partner or our founder's LinkedIn/);
  assert.match(order, /<a class="go" href="\/book\/roadmap">Book a roadmap/);
  assert.match(order, /href="\/offer">What those cost/, 'the setups and their prices live on /offer');
  assert.match(t, /Quoted per project/);
  // 16 Nov 2026 ruling: charities pay through grant-ready work, no discount.
  assert.ok(!/discount/i.test(html), 'no discount anywhere on the page');
});

test('three rules we work by, in the safe data wording', () => {
  const order = section('order');
  assert.match(order, /Terms: three rules we work by/, 'Sam, 23 Nov 2026: "Three rules I work by"; "we" since 4 Dec');
  const rules = [...order.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]).filter((r) => /never hold its data|before you hire|sign off/.test(r));
  assert.strictEqual(rules.length, 3);
  // 6 Dec 2026 (Sam: "Yes, narrow it"): the rule is about the assistant's data; the roadmap
  // call's transcript, the report and booking details are kept, so "your data" said too much.
  // 30 Dec 2026 (outsider audit): "your assistant" was the first mention of an assistant on the page, so the rule now
  // says where one comes from. Still narrowed to the assistant's data, as on 6 Dec.
  assert.match(rules[0], /^If we set up an AI assistant for you, we never hold its data\./);
  // The client's line beside the prices is the sentence about the price; her first sentence is in the row of quotes above.
  assert.strictEqual((html.match(/told him to put his price up/g) || []).length, 1, 'the same quote is not on the page twice');
  assert.match(rules[0], /what you type goes to Claude, on Anthropic's servers\./);
  assert.strictEqual(rules[1], 'AI before you hire, never instead of hiring.');
  assert.strictEqual(rules[2], 'You sign off everything that goes out in your name.');
  // public-copy-claims: never "your data stays with you"; what you type goes to Claude.
  assert.ok(!/data stays with you|stays local|never leaves/i.test(html));
});

test('every booking button on the page books the roadmap', () => {
  const books = [...body.matchAll(/href="(\/book\/[^"]*)"/g)].map((m) => m[1]);
  assert.strictEqual(books.length, 2, 'the first door and the order form');
  for (const b of books) assert.strictEqual(b, '/book/roadmap');
});

test('the home page counts its views and loads nothing from the old design', () => {
  assert.match(head, /<script defer src="\/lib\/analytics\.js"><\/script>/);
  assert.ok(!/\/lib\/site\.(css|js)/.test(html), 'the software nav and stylesheet stay on crads-ai.com');
});

test('structured data: the site, the roadmap service and Sam', () => {
  const blocks = ldBlocks(html);
  const site = blocks.find((b) => b['@type'] === 'WebSite');
  assert.ok(site && site.name === 'Restless Optimism' && site.url === 'https://restlessoptimism.com');
  const svc = blocks.find((b) => b['@type'] === 'Service');
  assert.ok(svc, 'Service block');
  assert.strictEqual(svc.offers.price, '250');
  assert.strictEqual(svc.offers.priceCurrency, 'AUD');
  assert.strictEqual(svc.url, 'https://restlessoptimism.com/book/roadmap');
  const sam = blocks.find((b) => b['@type'] === 'Person');
  assert.ok(sam, 'Person block kept');
  assert.strictEqual(sam['@id'], 'https://restlessoptimism.com/#sam-davis', 'the id the essays point their author at');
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
  assert.match(soft, /href="https:\/\/restlessoptimism\.com\/book\/roadmap"/, 'a setup is booked on the business site');
  assert.match(soft, /href="https:\/\/restlessoptimism\.com\/offer"/);
  const app = ldBlocks(soft).find((b) => b['@type'] === 'SoftwareApplication');
  assert.ok(app && app.isAccessibleForFree === true && app.offers.price === '0', 'the software is still free');
  assert.strictEqual(app.url, 'https://crads-ai.com');
  // public-copy-claims: what users type goes to Claude on Anthropic's servers.
  assert.ok(!/data stays with you|stays local|never leaves/i.test(soft));
  assert.ok(!/A\$\d/.test(soft), 'no service prices on the software page: they live on restlessoptimism.com/offer');
  assert.ok(!soft.includes('—'), 'no em dashes');
});
