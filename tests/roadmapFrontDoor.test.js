// tests/roadmapFrontDoor.test.js - the AI roadmap is the front door (bd
// session, 21 Oct 2026): /roadmap is its short URL, /book and /offer list it
// first, and its page describes it as it runs. It stays listed at A$250 with
// Stripe checkout and the code field, because partners give it free by code.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SITE = 'https://restlessoptimism.com';

test('/roadmap redirects to the booking page (Vercel carries ?code= and utm tags across)', () => {
  const cfg = JSON.parse(read('vercel.json'));
  const r = cfg.redirects.find((x) => x.source === '/roadmap');
  assert.ok(r, '/roadmap redirect exists');
  // 5 Dec 2026: with the move to restlessoptimism.com the destination may be
  // written in full on the new domain. Either way it is this site's own
  // /book/roadmap, and nowhere else.
  const dest = new URL(r.destination, SITE);
  assert.strictEqual(dest.origin, SITE, 'the destination stays on this site');
  assert.strictEqual(dest.pathname, '/book/roadmap');
  assert.ok(!r.destination.includes('?'), 'no query on the destination, so the incoming query string passes through untouched');
});

test('/book/roadmap describes the roadmap as it runs, and stays paid with a code field', () => {
  const html = read('book/roadmap.html');
  // 5 Dec 2026 (Restless Optimism redesign): the h1 gained an id, and "what
  // I'd start with" became "what we'd start with". Nothing else here moved.
  assert.match(html, /<h1\b[^>]*>AI roadmap<\/h1>/);
  // As it runs, in three steps (layout v5, 3 Nov 2026): call, report, call.
  assert.match(html, /<h2>Call one, 30 minutes<\/h2><p>We go through all the pain points in your business and get properly into the weeds\./);
  assert.match(html, /<h2>The report, within 3 business days<\/h2><p>Where AI could help and what (I|we)(?:'|&rsquo;)d start with/);
  assert.match(html, /<h2>Call two, 30 minutes<\/h2><p>We go through it together\./);
  assert.match(html, /<li>A\$250<\/li>/);
  assert.ok(!/one specific problem|two or three ways/i.test(html), 'the one-problem framing is gone');
  assert.match(html, /window\.SKU_SLUG='roadmap';window\.IS_PAID=true;/, 'still goes through Stripe checkout');
  assert.match(read('book/_slot-picker.js'), /Discount code \(optional\)/, 'the code field is still on paid booking forms');
  // 4 Dec 2026 (Sam, "Yes, all four"): the page no longer says "Up to 10 a
  // week" (the facts row and the description both lost it).
  assert.ok(!/10 a week/i.test(html), 'no weekly cap on the page');
});

// 5 Dec 2026 (Sam, "Yes, apply all", round 3 of the design loop): the line under
// the heading says what happens, the proof sits straight under it (it was at the
// foot of the page), and the booking box states the terms' section 10 as it
// reads since 0.12: a booking moves with 24 hours' notice, cancelling is not refunded.
test('/book/roadmap opens with what happens and the proof; paid booking pages say move, not refund', () => {
  const html = read('book/roadmap.html');
  assert.match(html, /<p class="book-lede">We go through everything that&rsquo;s slow or stuck in your business, then write up where AI could help and the steps to do each one yourself\.<\/p>\s*<p class="book-proof">Six of the last ten owners we did this with wanted more of the right clients before anything else\.<\/p>/);
  assert.equal(html.split('Six of the last ten').length - 1, 1, 'the proof appears once');
  assert.ok(!/Know where AI fits/.test(html.split('</head>')[1]), 'the old line is gone from the page');
  for (const slug of ['roadmap', 'walkthrough', 'group-walkthrough', 'guided-setup', 'done-for-you']) {
    const page = read(`book/${slug}.html`);
    assert.ok(!/24h cancellation/.test(page), `${slug}: no "24h cancellation policy"`);
    assert.match(page, /With 24 hours&rsquo; notice you can move a booking to a new time, as often as you need\. No refunds for cancelling: see the <a href="[^"]*\/docs\/terms#10-paid-sessions-cancelling-and-refunds">terms of service<\/a>\./, slug);
  }
});

test('/book is retired: it redirects to /offer, the one page that lists every offer (Sam, 12 Nov 2026)', () => {
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'book', 'index.html')), 'book/index.html is archived, not served');
  const cfg = JSON.parse(read('vercel.json'));
  // 5 Dec 2026: the destination may be written in full on the new domain.
  assert.ok(cfg.redirects.some((r) => {
    if (r.source !== '/book') return false;
    const dest = new URL(r.destination, SITE);
    return dest.origin === SITE && dest.pathname === '/offer' && !dest.search;
  }));
});

test('/offer: roadmap, Done for you, guided setup, walkthrough, by the hour; nothing about retired offers', () => {
  const html = read('offer/index.html');
  // 19 Nov 2026 (Sam): Done for you straight after the roadmap.
  // 5 Dec 2026 (Restless Optimism redesign): the offers are blocks carrying
  // id="<sku>" (they were data-sku cards), and the hourly rate is plain text.
  const order = [' id="roadmap"', ' id="done-for-you"', ' id="guided-setup"', ' id="walkthrough"', 'A$300 an hour']
    .map((s) => html.indexOf(s));
  assert.ok(order.every((i) => i > -1), `an offer is missing: ${order}`);
  assert.deepStrictEqual([...order].sort((a, b) => a - b), order);
  assert.ok(!/What is no longer offered/.test(html));
  assert.ok(!/href="\/book\/discovery"/.test(html), 'the discovery call is off the site (3 Nov 2026)');
  assert.ok(!/one specific problem|two or three ways/i.test(html));
});

// 5 Dec 2026 (Sam, "Yes, apply all", round 3): one phrase per fact. The report
// takes "3 business days" on every page, as in the terms and the booking email
// (Home and Prices said "three working days"); the home order form's link reads
// "Book a roadmap" like every other button to this page; Referrals writes
// "guided setup" in lower case like Prices, Membership and the booking pages.
test('one phrase per fact: 3 business days, Book a roadmap, guided setup', () => {
  for (const rel of ['home/index.html', 'offer/index.html', 'book/roadmap.html']) {
    const page = read(rel);
    assert.ok(!/working days/i.test(page), `${rel}: no "working days"`);
    assert.match(page, /3 business days/, rel);
  }
  assert.ok(!/>Book a time\b/.test(read('home/index.html')), 'home: the roadmap link says "Book a roadmap"');
  const referrals = read('referrals/index.html');
  assert.ok(!/Guided Setup/.test(referrals), 'referrals: "guided setup" in lower case');
  assert.match(referrals, /they buy a guided setup, they get A\$100 off/);
});

// 8 Dec 2026 (Sam: "Take it off now"): the membership is off the site and the
// Thursday hour ends after 17 Dec. A setup comes with 30 days of Slack support,
// and /membership goes to Prices (not permanently, in case it comes back). The
// page and its checkout are in archive/2026-12-08-membership-retired/. Docs pages
// are generated in the app repo; site.js swaps their footer at runtime.
test('the membership is off the site: a setup comes with 30 days of support', () => {
  const pages = ['offer/index.html', 'book/walkthrough.html', 'book/group-walkthrough.html',
    'book/guided-setup.html', 'book/done-for-you.html'];
  for (const rel of pages) {
    const page = read(rel);
    assert.ok(!/membership|Thursday hour|drop-in|A\$99/i.test(page), `${rel}: no membership`);
    assert.match(page, /30 days of support/, rel);
  }
  const { servedHtml } = require('../scripts/served.js');
  for (const rel of servedHtml()) {
    if (rel.startsWith('docs/')) continue;
    assert.ok(!/href="[^"]*\/membership\b/.test(read(rel)), `${rel}: no link to /membership`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'membership')), 'the membership page is archived');
  const cfg = JSON.parse(read('vercel.json'));
  for (const source of ['/membership', '/membership/:path*']) {
    const r = cfg.redirects.find((x) => x.source === source);
    assert.ok(r && !r.has && r.destination === `${SITE}/offer` && r.permanent === false, `${source} goes to Prices, on both domains`);
  }
});

// 5 Dec 2026 (Sam: "No, drop the channel"): the guided setup page promises a
// morning brief each day and names no channel for it.
test('booking pages name no channel for the morning brief', () => {
  for (const slug of ['roadmap', 'walkthrough', 'group-walkthrough', 'guided-setup', 'done-for-you']) {
    assert.ok(!/Telegram/i.test(read(`book/${slug}.html`)), `${slug}: no Telegram`);
  }
  assert.match(read('book/guided-setup.html'), /from the Claude app on your phone, with a morning brief each day\./);
});

// 6 Dec 2026 (Sam: "A, add the reason"): the booking page says why a code
// exists and that the roadmap is the same either way. The picker still swaps
// the whole note when a code arrives in the link.
test('/book/roadmap says why a code exists', () => {
  const html = read('book/roadmap.html');
  assert.match(html, /Partners and our founder&rsquo;s LinkedIn readers get codes, and the code tells us who sent you\. It&rsquo;s the same two calls and the same report either way\./);
  const m = /replace\((\/Got a code[^,]*\/),/.exec(read('book/_slot-picker.js'));
  assert.ok(m, 'the picker still looks for the code note');
});

// 6 Dec 2026 (Brian Lamy's feedback; Sam: "I don't like order form", likes
// "What do you need?"): the home page's price section asks the reader.
test('home: the price section is headed "What do you need?"', () => {
  const home = read('home/index.html');
  assert.match(home, /<h2[^>]*id="order-h"[^>]*>What do you need\?<\/h2>/);
  assert.match(home, /<p class="eyebrow">Three ways to start, with prices<\/p>/);
  assert.ok(!/Order form/.test(home), 'no "Order form" label');
});

// Sam, 6 Dec 2026: this line heads the writing side (the letter, the essays, the channels, a podcast later), never the front page.
test('the writing side is headed by the AI conversation line, and Home keeps it to the third door', () => {
  const writing = read('writing/index.html');
  assert.match(writing, /<h1[^>]*id="w-h"[^>]*>Let(?:'|’|&rsquo;)s go deep into the AI conversation: technically, economically, politically and philosophically\.<\/h1>/);
  const home = read('home/index.html');
  // 13 Dec 2026 (Sam): the third door is a door to the Writing page, not a sign-up box, so it carries the line in short.
  // 30 Dec 2026 (Sam): the door now says what we write about and that we want to ask people what they'd want; the
  // podcast and the filmed series are both named as not out yet.
  // Later on 30 Dec: the series got its own card under the first screen, so the door went back to one short line.
  assert.match(home, /<p class="price">Essays and a <b>free<\/b> letter every Thursday on where AI is heading and what happens to jobs\. A podcast is on the way\.<\/p>/);
  assert.match(writing, /<aside class="pod" id="series"[^>]*>\s*<p class="eyebrow">The series<\/p>\s*<h2 id="sr-h">Planned for 2027\.<\/h2>/, 'the filmed series has its own place, beside the podcast, and no date');
  assert.match(writing, /<aside class="pod" id="podcast"[^>]*>\s*<p class="eyebrow">The podcast<\/p>\s*<h2 id="p-h">Coming soon\.<\/h2>/, 'the Writing page holds a place for the podcast (Sam, 13 Dec 2026)');
  const h1 = home.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.ok(!/AI conversation/.test(h1), 'not the front page headline');
});

// Sam, 6 Dec 2026 ("Yes, match it"): the letter box under every essay and guide repeats Home's third door.
// (Home's third door became a link to the Writing page on 13 Dec 2026; the boxes keep these words.)
test('the letter box on essays and guides says what Home\'s third door says', () => {
  for (const rel of ['writing/nice-or-kind/index.html', 'writing/snowball-or-napoleon/index.html']) {
    const page = read(rel);
    assert.match(page, /<h2 id="l-h">Or go deep into the AI conversation with us, every Thursday\.<\/h2>/, rel);
    assert.match(page, /One essay and three bits of AI news: the technical, the economic, the political and the philosophical\. Free, and one click to leave\./, rel);
    assert.ok(!/Or read along/.test(page), rel);
  }
  assert.match(read('writing/index.html'), /<h2 id="l-h">One letter, every Thursday\.<\/h2>/, 'the Writing page keeps its own box beside the heading');
});

// Sam, 6 Dec 2026 ("Yes, all three"), after Brian Lamy's note that the headings were generic labels.
test('Websites heads its sections with what the section says', () => {
  const web = read('websites/index.html');
  assert.match(web, /<h2[^>]*id="how-h"[^>]*>You see the new page before you decide\.<\/h2>/);
});

// Sam, 6 Dec 2026: "Make it clear that there are 3 streams and that whoever you are, you'll know
// immediately which stream is for you." Design A, with his third label ("If you are curious").
test('every Restless Optimism page carries the three-stream bar', () => {
  const pages = ['home/index.html', 'offer/index.html', 'projects/index.html', 'charities/index.html', 'websites/index.html', 'writing/index.html',
    'about/index.html', 'book/roadmap.html', 'referrals/index.html', '404.html', 'thanks.html',
    'writing/nice-or-kind/index.html', 'guides/index.html', 'newsletter/2/index.html', 'certificates/index.html'];
  const streams = [['/offer', 'If you run a business', 'The AI roadmap'], ['/projects', 'If you have a project', 'Projects'],
    ['/writing', 'If you are curious', 'Writing']];
  for (const rel of pages) {
    const mast = read(rel).match(/<(header|div) class="mast[^"]*"[^>]*>[\s\S]*?<\/\1>/);
    assert.ok(mast, `${rel}: masthead`);
    for (const [href, who, name] of streams) {
      assert.match(mast[0], new RegExp(`<a class="s" href="${href}"[^>]*><span class="for">${who}</span><span class="to">${name}</span></a>`), `${rel}: ${name}`);
    }
    assert.match(mast[0], /<a class="about" href="\/about"[^>]*>About<\/a>/, `${rel}: About`);
    const bar = mast[0].match(/<nav aria-label="Site">[\s\S]*?<\/nav>/)[0];
    assert.strictEqual((bar.match(/<a /g) || []).length, 4, `${rel}: three streams and About, nothing else`);
    assert.ok(!/rather read|Websites/.test(mast[0]), `${rel}: no old labels in the bar`);
    assert.ok((mast[0].match(/aria-current="page"/g) || []).length <= 1, `${rel}: at most one stream marked`);
  }
  const mark = (rel) => (read(rel).match(/<nav aria-label="Site">[\s\S]*?<\/nav>/)[0].match(/href="([^"]+)" aria-current="page"/) || [])[1];
  assert.strictEqual(mark('offer/index.html'), '/offer');
  assert.strictEqual(mark('projects/index.html'), '/projects');
  assert.strictEqual(mark('websites/index.html'), '/projects', 'Websites sits in the project stream');
  assert.strictEqual(mark('guides/index.html'), '/writing');
  assert.match(read('projects/index.html'), /<footer class="foot">[\s\S]*href="\/websites"/, 'Websites stays in the footer menu');
});

// Sam, 6 Dec 2026: the proof on Projects is headed "Problems we've solved", with a small way past its six entries.
test('Projects: the proof heading, and a skip button past the six entries', () => {
  const page = read('projects/index.html');
  assert.match(page, /<h2 class="h-serif" id="work-h">Problems we(?:'|’|&rsquo;)ve solved<\/h2>/);
  assert.ok(!/Work our founder has done for others|>Work for others</.test(page), 'the old heading and its short label are gone');
  assert.match(page, /<a class="skip" href="#built">Skip these six /);
  assert.match(page, /<section[^>]*id="built"/, 'the skip button has somewhere to land');
  assert.strictEqual((page.match(/<ol class="ledger">[\s\S]*?<\/ol>/)[0].match(/<li>/g) || []).length, 6, 'six entries, as the button says');
});

// Sam, 6 Dec 2026: "Don't say he. Just say we." Projects carries no he / his / him outside a client's own words.
test('Projects says "we", never "he"', () => {
  const page = read('projects/index.html');
  const main = page.slice(page.indexOf('<main'), page.indexOf('<footer')).replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
  assert.deepStrictEqual(main.match(/\b(he|his|him|he&rsquo;s)\b/gi) || [], []);
  assert.match(page, /We facilitated the 10-person team/);
  assert.match(page, /id="built-h">Things we(?:'|’|&rsquo;)ve built<\/h2>/);
  assert.match(page, /Our founder does the work himself\./);
});

// Sam, 6 Dec 2026: "we" on Home and Websites as on Projects; About stays "he" ("Yes, leave About").
test('Home and Websites say "we" outside clients\' own words; About keeps "he"', () => {
  const home = read('home/index.html');
  // 30 Dec 2026 (Sam: "Don't say 'We' if it is just me", of "we've sat in between tech and impact"): "we" is for what
  // the business does with clients; his own history, views and plans are "our founder" and "he". The deck left the home
  // page the same day (it is on Projects), and the "why" block that took its place is about him, so it says "he".
  const why = home.slice(home.indexOf('<section class="why'), home.indexOf('</section>', home.indexOf('<section class="why')));
  assert.deepStrictEqual(why.replace(/<[^>]+>/g, ' ').replace(/&rsquo;/g, '’').match(/\b(we|we’ve|we’re|our(?! founder))\b/gi) || [], [], 'nothing about him alone is said as "we"');
  assert.match(why, /Our founder has sat in between tech and impact for the last five years\./);
  const projects = read('projects/index.html');
  assert.match(projects, /We taught ourselves the physics/);
  assert.match(projects, /Our job was keeping five teams of AI people/);
  const web = read('websites/index.html');
  const who = web.slice(web.indexOf('id="who"'), web.indexOf('</section>', web.indexOf('id="who"')));
  assert.deepStrictEqual(who.replace(/<[^>]+>/g, ' ').match(/\b(he|his|him)\b/gi) || [], [], 'Websites, who builds it');
  assert.match(who, /builds each site himself, using Claude\. <a href="\/about">More about our founder<\/a>\./);
  assert.match(read('about/index.html'), /He trained as a scientist first\./, 'About is his bio and stays third person');
});

// Sam, 6 Dec 2026: Websites is off the bar, so Projects carries a line that points to it.
test('Projects points to the Websites offer from its body', () => {
  const page = read('projects/index.html');
  const how = page.slice(page.indexOf('id="how"'), page.indexOf('</section>', page.indexOf('id="how"')));
  assert.match(how, /If the job is your website, that one already has a fixed price: an updated version of your site for (?:£|&pound;)300\. <a class="go" href="\/websites">See Websites /);
  assert.match(read('websites/index.html'), /(?:£|&pound;)300/, 'the price the pointer quotes is the one on Websites');
});


// Sam, 6 Dec 2026 ("Yes, email only"): the old crads-ai.com footer gave an email and a phone
// number on every page; the rebrand dropped both without a ruling. The email comes back, the phone doesn't.
test('every Restless Optimism footer gives the email address, and no phone number', () => {
  const pages = ['home/index.html', 'offer/index.html', 'projects/index.html', 'charities/index.html', 'websites/index.html', 'writing/index.html',
    'about/index.html', 'book/roadmap.html', 'book/group-walkthrough.html',
    'referrals/index.html', '404.html', 'thanks.html', 'booking-failed.html', 'writing/nice-or-kind/index.html',
    'guides/index.html', 'guides/ai-social-media-posts/index.html', 'newsletter/2/index.html', 'certificates/index.html',
    'certificates/CA-XW884A.html'];
  for (const rel of pages) {
    const html = read(rel);
    const foot = html.slice(html.lastIndexOf('<footer'));
    assert.match(foot, /<p>Email <a href="mailto:sam@restlessoptimism\.com">sam@restlessoptimism\.com<\/a><\/p>/, `${rel}: footer email`);
    assert.doesNotMatch(html, /0493|tel:/, `${rel}: no phone number`);
  }
});
