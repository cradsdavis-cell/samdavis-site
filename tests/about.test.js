'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// 2026-12-05: the About page was redrawn for the Restless Optimism rebrand
// (new markup, /ro.css and /ro.js, masthead and footer written into the page,
// copy in "we / our founder"). Each test below keeps the intent it had on the
// old page; where the old structure is gone (accordion rows, sidebar, footer
// partial) the test now checks the new page's equivalent, and says so.

const ROOT = path.join(__dirname, '..');

function readAbout() {
  return fs.readFileSync(path.join(ROOT, 'about', 'index.html'), 'utf8');
}

// The new pages write typographic characters as entities. Compare on the text
// a reader sees, so a curly apostrophe or a middle dot never reads as a miss.
function decode(s) {
  return s
    .replace(/&rsquo;|&lsquo;|&#39;/g, "'")
    .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
    .replace(/&middot;/g, '·')
    .replace(/&hellip;/g, '...')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

// One <section> by its id, tags and all.
function section(html, id) {
  const m = html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?</section>`));
  return m ? m[0] : null;
}

// Was: the Crads-AI title plus /lib/site.css and /lib/site.js. The rebrand's
// shared files are /ro.css and /ro.js, and the canonical is the new domain.
test('about page has the canonical head', () => {
  const html = readAbout();
  assert.ok(html.includes('<title>About Dr Sam Davis · Restless Optimism</title>'),
    'expected canonical title');
  assert.ok(html.includes('<link rel="canonical" href="https://restlessoptimism.com/about">'),
    'expected the canonical link on the new domain');
  assert.ok(html.includes('href="/ro.css"'), 'expected shared CSS link');
  assert.ok(html.includes('src="/ro.js"'), 'expected shared JS link');
});

// 2026-08-16: this test asserted the retired FLAT nav, and had been failing on
// every run since the grouped-dropdown nav landed. What went wrong: it pinned
// exact markup strings ("<nav class=\"site-nav-bar\">", "<a href=\"/overview\">
// Overview</a>", class="current" as the whole class attribute), so an added
// aria-label, a renamed label and a second class name each read as a missing
// nav. Rule now: assert the DESTINATIONS and the current-marker, never the
// surrounding attributes or the visible label, which are the designer's to move.
//
// 2026-12-05: the nav is the masthead (<header class="mast">), the current
// marker is aria-current="page", and the destinations are the rebrand's four.
// lib/site.js NAV_ITEMS still describes the old nav, so they are listed here.
test('about page renders the canonical nav with About marked current', () => {
  const html = readAbout();
  const mast = html.match(/<header class="mast"[^>]*>[\s\S]*?<\/header>/);
  assert.ok(mast, 'expected the masthead');
  assert.match(mast[0], /<nav\b[^>]*>/, 'expected a nav inside the masthead');
  assert.match(mast[0], /<a[^>]*href="\/about"[^>]*aria-current="page"[^>]*>About<\/a>/,
    'expected About link marked current');
  assert.strictEqual((mast[0].match(/aria-current="page"/g) || []).length, 1,
    'only About is marked current');
  // the bar is the three streams and About since 6 Dec 2026; Websites is reached from the footer
  for (const href of ['/', '/offer', '/projects', '/writing', '/about']) {
    assert.ok(mast[0].includes(`href="${href}"`), `expected nav link to ${href}`);
  }
});

// Was: <h1>Dr Sam Davis</h1> in the sidebar. The h1 now reads "Meet our
// founder, Dr Sam Davis." and the full name leads the record rail.
test('about page has identity rail with name and title', () => {
  const html = readAbout();
  const h1s = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/g) || [];
  assert.strictEqual(h1s.length, 1, 'expected exactly one h1');
  assert.match(h1s[0], /Dr Sam Davis/, 'expected Dr Sam Davis in the h1');
  const rail = section(html, 'record');
  assert.ok(rail, 'expected the record rail');
  assert.ok(rail.includes('Samuel Caradog Davis'), 'expected full name in the rail');
});

// Was: "Hi, I'm Sam.", Experience, Education, Outside work, "Things I've
// built", "Every job I've had has been the same job", "You can check my work".
// The full-record accordion (Experience, Education, builds, Outside work) is
// not on the new page, so those four headings have no equivalent here. The
// proof section and the check-our-work section carried over, reworded.
test('about page has the four main section headings + intro heading', () => {
  const html = decode(readAbout());
  assert.match(html, /<h1\b[^>]*>Meet our founder, Dr Sam Davis\.<\/h1>/, 'expected intro heading');
  const h2s = [...html.matchAll(/<h2\b[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
  // 30 Dec 2026 (Sam: "Draft the fixes", after the outsider audit of About): "Four jobs" folded into the record
  // rail, "Three strands" went (its first two strands repeated the page; Wildly Calm is "Outside the business"),
  // and the series and the essays each got a short section of their own.
  const expected = [
    'In their words',
    'You can check our work',
    'Three rules we work by',
    'The series, planned for 2027',
    'The essays and the Thursday letter',
    'Why Restless Optimism',
    'Outside the business',
  ];
  for (const h of expected) assert.ok(h2s.includes(h), `expected section heading: ${h}`);
  assert.deepStrictEqual(h2s.filter((h) => expected.includes(h)), expected, 'sections in this order');
});

// Was: <footer class="site-footer wrap">. The rebrand footer is
// <footer class="foot">: a site nav and the legal line.
test('about page renders the canonical site-footer', () => {
  const html = decode(readAbout());
  const foot = html.match(/<footer class="foot"[^>]*>[\s\S]*?<\/footer>/);
  assert.ok(foot, 'expected canonical site-footer');
  assert.match(foot[0], /<nav\b[^>]*>/, 'expected the footer nav');
  for (const href of ['/', '/projects', '/websites', '/writing', '/about', '/offer']) {
    assert.ok(foot[0].includes(`href="${href}"`), `expected footer link to ${href}`);
  }
  // no "trading as" until a business name is registered (Sam, 5 Dec 2026)
  assert.match(foot[0], /Restless Optimism is run by Samuel Davis, a sole trader · ABN 26 929 349 775/,
    'expected the legal name line and ABN');
});

// 2026-10-08: the rail swapped self-labels (skills pills, Recognition) for
// checkable facts, so a stranger can verify who Sam is in ten seconds.
//
// 2026-12-05: the sidebar became the record rail (<section class="rail"
// id="record">) and lost its "At a glance" heading; the photo moved to the
// page head at /assets/about/sam-stage.jpg (the same on-stage photo).
test('identity rail renders the At a glance facts (Education now in main column)', () => {
  const html = decode(readAbout());
  const rail = section(html, 'record');
  assert.ok(rail, 'expected the record rail');
  assert.match(rail, /<section class="rail\b/, 'expected the rail');
  for (const fact of ['PhD · University of Sydney', 'European Space Agency', 'Alan Turing Institute']) {
    assert.ok(rail.includes(fact), `expected rail fact: ${fact}`);
  }
  // Real photo, not the placeholder illustration
  assert.ok(html.includes('src="/assets/about/sam-stage.jpg"'),
    'expected the real photo on the page');
  assert.ok(fs.statSync(path.join(ROOT, 'assets', 'about', 'sam-stage.jpg')).size > 5000,
    'expected the photo file to be shipped');
  assert.ok(!/sam-illustration/.test(html), 'no placeholder illustration');
  // Recognition rule: Pik Perseverance framed as team member
  assert.match(html, /part of the British Alpine Club team that made the first ascent/i,
    'Kyrgyzstan must be framed as team member, never expedition leader');
  // Education should NOT be a headed block in the rail
  assert.ok(!/<h[1-6][^>]*>Education<\/h[1-6]>/.test(rail),
    'Education should have been moved out of sidebar');
  // The client count is a checkable fact, and this test pins it. Seven on the
  // 8 Oct page; eight since the 4 Dec 2026 About copy, counted from the Leads
  // Tracker Pipeline tab (Roger and Ari paid after 8 Oct; the count is listed
  // name by name in second-brain drafts/restless-optimist-about-websites-2026-12-04.md).
  assert.ok(rail.includes('Eight paying clients'), 'expected rail fact: Eight paying clients');
});

// Was 'education renders 4 accordion rows' (ids edu-1 to edu-4: Sydney,
// Manchester, Coleg Meirion Dwyfor, Ysgol y Moelwyn). The accordion is gone.
// What the new page keeps of it is the two degrees, as facts in the rail.
test('education shows as the two degrees in the record rail', () => {
  const rail = section(decode(readAbout()), 'record');
  assert.ok(rail, 'expected the record rail');
  assert.match(rail, /<strong>PhD · University of Sydney<\/strong><span>[^<]*awarded 2026<\/span>/,
    'expected the PhD, with the year it was awarded');
  assert.match(rail, /<strong>First Class MPhys · Manchester<\/strong><span>Maths and Physics[^<]*<\/span>/,
    'expected the Manchester degree');
});

// Was: <section class="about-intro"> with the Welsh line, the throughline
// ("taking something technical and making it work for the people in the
// room") and links to /offer and /how-it-works. The intro is now the page
// head, in the third person. The old throughline sentence and the
// /how-it-works link are not on the new page; the siblings it points to now
// are /offer, /projects and /writing.
test('about page intro section renders with sibling-page pointers', () => {
  const h = decode(readAbout());
  const intro = section(h, 'top');
  assert.ok(intro, 'expected intro section');
  // 30 Dec 2026: the first screen says what he is about (the audit found the page read as a CV for four screens
  // before it said so); the Welsh line and the scientist line open the record, straight under it.
  assert.match(intro, /He runs Restless Optimism, where he helps purpose-led businesses get more out of AI/,
    'the line under the heading is about him, in his own LinkedIn sentence');
  assert.match(intro, /He sits in the middle, and that tension is what Restless Optimism is all about, hopeful but realistic\./,
    'the first screen carries the tension');
  const record = section(h, 'record');
  assert.match(record, /He's Welsh \(Caradog is his middle name\)/,
    'expected the Welsh identity line');
  assert.match(record, /He trained as a scientist first\./, 'expected the scientist-first line');
  const body = h.slice(h.indexOf('</header>'), h.indexOf('<footer'));
  assert.match(body, /href="\/offer"/, 'expected /offer sibling link');
  assert.match(body, /href="\/projects"/, 'expected /projects sibling link');
  assert.match(body, /href="\/writing"/, 'expected /writing sibling link');
});

// The quotes now sit after the intro and the record rail (which was a sidebar
// beside the intro before), and still ahead of the career record.
test('the proof strip sits straight after the intro, and the CTA goes to the roadmap', () => {
  const h = readAbout();
  const intro = h.indexOf('</section>', h.indexOf('id="top"'));
  const strip = h.indexOf('<section class="words"');
  const record = h.indexOf('id="check"'); // the Four jobs ledger sat here until 30 Dec 2026
  assert.ok(intro > -1 && strip > -1 && record > -1, 'intro, quotes and the check-our-work section all exist');
  assert.ok(intro < strip && strip < record, 'testimonials must come after the intro and the record, and before the rest');
  const between = h.slice(intro, strip).match(/<section\b[^>]*>/g) || [];
  assert.ok(between.length <= 1 && between.every((s) => /id="record"/.test(s)),
    'only the record rail may sit between the intro and the quotes');
  assert.ok(!h.includes('/book/discovery'), 'About books the roadmap, not discovery');
  assert.ok(h.includes('href="/book/roadmap"'), 'expected roadmap CTA');
});

// Was: a data-testimonials anchor filled in by /lib/testimonialsRender.js. The
// quotes are now written into the page, so the honesty rule is checked here
// directly: every client in the renderer's list is quoted (Sam, 12 Nov 2026:
// every testimonials section lists all of them), and every quote on the page
// is that client's own words, sentence for sentence, under their own role.
test('about page renders the real-testimonials proof strip anchor', () => {
  const h = readAbout();
  const render = fs.readFileSync(path.join(ROOT, 'lib', 'testimonialsRender.js'), 'utf8');
  const start = render.indexOf('[', render.indexOf('var TESTIMONIALS'));
  const real = vm.runInNewContext(`(${render.slice(start, render.indexOf('];', start) + 1)})`);
  assert.ok(real.length >= 5, 'the canonical testimonials were read');

  const strip = section(h, 'words');
  assert.ok(strip, 'expected testimonials section');
  const shown = [...strip.matchAll(/<blockquote>([\s\S]*?)<\/blockquote>[\s\S]*?<b>([^<]+)<\/b>([^<]*)</g)]
    .map((m) => ({ quote: decode(m[1]), name: m[2], role: decode(m[3]) }));
  assert.deepStrictEqual(shown.map((s) => s.name).sort(), Array.from(real, (t) => t.name).sort(),
    'every real testimonial is quoted, and nobody else');
  const flat = (s) => s.replace(/\s+/g, ' ').trim();
  for (const s of shown) {
    const src = real.find((t) => t.name === s.name);
    assert.strictEqual(s.role, src.role, `${s.name}: role as in the canonical list`);
    const words = flat(s.quote.replace(/^"|"$/g, '').replace(/\.\.\./g, ' '));
    for (const sentence of words.split(/(?<=[.!?])\s+/)) {
      assert.ok(flat(src.quote).includes(sentence), `${s.name}: not their words: "${sentence}"`);
    }
  }
});

// 2026-09-09: the per-page nav-destination loop that lived here moved to
// tests/navConsistency.test.js, which pins every served page's static nav to
// lib/site.js navHTML() byte for byte (NAV_ITEMS is the one list).

// Was 'experience renders 9 accordion rows in reverse-chronological order'
// (Building Crads-AI, SEAF / UWA, AMME USYD, DARE ARC, Turing, Satellite
// Applications Catapult, Apadmi, ESA, Harrow Bangkok). The accordion is gone;
// the career record on the new page is the Four jobs ledger, oldest first.
// The fuller record moved to /projects.
//
// 30 Dec 2026 (Sam: "Draft the fixes"): the audit found the same facts two and three times over (the space
// agency in the intro, in the rail and in the ledger). The ledger folded into the rail, so there is one record:
// each job once, with what came of it, and the pointer to the fuller record on /projects.
test('the record is one list: each job once, with what came of it', () => {
  const h = decode(readAbout());
  assert.strictEqual(section(h, 'same'), null, 'the Four jobs ledger is gone');
  const rail = section(h, 'record');
  const facts = [...rail.matchAll(/<li><strong>([^<]+)<\/strong>/g)].map((m) => m[1]);
  assert.deepStrictEqual(facts, ['Samuel Caradog Davis', 'PhD · University of Sydney', 'First Class MPhys · Manchester',
    'European Space Agency', 'Alan Turing Institute', 'University of Sydney', 'Eight paying clients', 'Crads-AI']);
  assert.match(rail, /The team asked him to write his method up as a paper/);
  assert.match(rail, /for Cefas, the UK government's fisheries science agency/);
  assert.match(rail, /wrote the full exam/);
  assert.match(rail, /after eight founders in The Impact Collab's Expert Pod in 2025/);
  assert.match(rail, /The free, open-source AI assistant he built/, 'the tile says what Crads-AI is');
  assert.match(rail, /href="\/projects"/, 'the record points to the fuller record on /projects');
  const body = h.slice(h.indexOf('</header>'), h.indexOf('<footer'));
  for (const once of ['European Space Agency', 'Alan Turing Institute', 'ight paying clients']) {
    assert.strictEqual(body.split(once).length - 1, 1, `${once}: said once on the page`);
  }
});

// Was: Wildly Calm in an accordion row carrying a "Side practice" badge
// (class side-practice-label). It is now the third strand; what the badge
// said is said in a sentence: it runs separately, with its own site.
// 30 Dec 2026: the strands section went; Wildly Calm and the climbing are "Outside the business".
test('side practice block contains Wildly Calm with label', () => {
  const row = section(decode(readAbout()), 'outside');
  assert.ok(row, 'expected the Outside the business section');
  assert.match(row, /He co-founded Wildly Calm in Sydney in 2025: small outdoor retreats for men\./, 'expected Wildly Calm');
  assert.match(row, /It runs separately, with its own site\./, 'expected it marked as separate from the business');
  assert.match(row, /href="https:\/\/wildlycalm\.org\/?"/, 'expected the link to its own site');
});

// 2026-10-08 (Sam): shipped builds get rows; concepts are named in one line
// underneath, and the page carries no headline build count.
//
// 2026-12-05: the builds list left About for /projects ("Things our founder
// has built"), and About points there. The ruling is checked where the list
// now lives: shipped builds are rows, no page carries a headline count, and a
// concept that was never built is never a row. The one-line list of concepts
// (TrailMate and the rest) is on neither page now.
test('builds lists shipped work as rows and concepts as one line', () => {
  const about = decode(readAbout());
  const projects = decode(fs.readFileSync(path.join(ROOT, 'projects', 'index.html'), 'utf8'));
  assert.match(about, /href="\/projects"/, 'About points to the Projects page');
  for (const [name, h] of [['about', about], ['projects', projects]]) {
    assert.ok(!/\b(\d+|five|six|seven|eight|nine|ten) (AI )?(builds|systems)\b|7 in 12 months|in 12 months/i.test(h),
      `${name}: no headline build count`);
  }
  const at = projects.indexOf('id="built"'); // headed "Things we've built" since 6 Dec 2026
  assert.ok(at > -1, 'expected the builds list on /projects');
  const built = projects.slice(at, projects.indexOf('</section>', at));
  for (const b of ['Crads-AI', 'Derwen']) {
    assert.ok(built.includes(b), `expected build: ${b}`);
  }
  for (const concept of ['TrailMate', 'The Calm and the Storm', 'Waste2Wattage', 'Sasha', 'Owls Eat Rats', 'Wildlife Monitoring']) {
    assert.ok(!built.includes(concept), `${concept} was specced, never built: not a row`);
  }
});

// 2026-12-05 (design loop, round 3): a test visitor tapped the link that reads
// "crads-ai.com" and landed on this site's own home page. The publishing step
// sends a bare crads-ai.com address to the business home; a link that names the
// software site in its own text has to go there.
test('a link that reads crads-ai.com goes to crads-ai.com', () => {
  const pages = ['about/index.html', 'newsletter/index.html', 'home/index.html', 'offer/index.html'];
  for (const p of pages) {
    const html = fs.readFileSync(path.join(ROOT, p), 'utf8');
    for (const m of html.matchAll(/<a href="([^"]*)"[^>]*>crads-ai\.com<\/a>/g)) {
      assert.match(m[1], /^https:\/\/crads-ai\.com\/?$/, `${p}: "crads-ai.com" links to ${m[1]}`);
    }
  }
  assert.match(readAbout(), /<a href="https:\/\/crads-ai\.com">crads-ai\.com<\/a>/, 'the About page names the software site and links to it');
});

// 6 Dec 2026 (Sam: "Crads-AI"): the software's name carries its hyphen on this
// site, in the rename note too. The Certificates page still says what issued
// certificates say ("Crads AI"), so it is not checked here.
test('the software is spelt Crads-AI on the hand-built pages', () => {
  for (const rel of ['home/index.html', 'offer/index.html', 'about/index.html', 'projects/index.html', 'ro-renamed.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
    assert.ok(!/Crads AI\b/.test(src), `${rel}: "Crads-AI", with the hyphen`);
  }
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'about/index.html'), 'utf8'), /We used to be called Crads-AI\./);
});

// 6 Dec 2026 (Sam: "B, off Projects"): the home hero is the talk photo with
// its slide replaced, so the untouched photo is not shown on Projects or as
// the Writing thumbnail. The essay it belongs to keeps it, as written.
test('the untouched talk photo is not on Projects or the Writing list', () => {
  const projects = fs.readFileSync(path.join(__dirname, '..', 'projects/index.html'), 'utf8');
  const writing = fs.readFileSync(path.join(__dirname, '..', 'writing/index.html'), 'utf8');
  assert.ok(!/xylo-dare-talk/.test(projects), 'Projects: "Who you\'d work with" is text only');
  assert.ok(!/what-comes-after-agents-480\.jpg/.test(writing), 'Writing: the row uses the lectern crop');
  assert.match(writing, /what-comes-after-agents-lectern-480\.jpg/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets/writing/what-comes-after-agents-lectern-480.jpg')));
});

// 29 Dec 2026: About is the page Google shows most for Sam's name, and it linked to no essay.
test('About asks the same four questions as the Writing page, each linked to the same first essay', () => {
  const plain = (s) => s.replace(/<[^>]+>/g, '').trim();
  const about = fs.readFileSync(path.join(__dirname, '..', 'about/index.html'), 'utf8');
  const writing = fs.readFileSync(path.join(__dirname, '..', 'writing/index.html'), 'utf8');
  const start = writing.match(/<section class="start wrap"[\s\S]*?<\/section>/)[0];
  const asks = [...about.matchAll(/<li><span>([^<]+)<\/span><a href="\/writing\/([a-z-]+)">([^<]+)<\/a><\/li>/g)];
  assert.equal(asks.length, 4);
  const questions = [...start.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => plain(m[1]));
  assert.deepEqual(asks.map((m) => m[1]), questions);
  const firsts = [...start.matchAll(/Start with[\s\S]*?writing\/([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(asks.map((m) => m[2]), firsts);
});

// 30 Dec 2026 (Sam: "Don't say 'We' if it is just me"): on About, "we" is for what the business does with clients.
// The series, the essays and his life outside the business are his, so those sections say "he".
test('About says "we" only for the business', () => {
  const h = decode(readAbout());
  for (const id of ['series', 'essays', 'outside']) {
    // the four essay questions say "we" for all of us ("Can we trust it?"); they are not about him
    // (the close and the footer sit inside the last section, and speak for the business)
    const text = section(h, id).split('<div class="close">')[0].replace(/<ul class="asks">[\s\S]*?<\/ul>/, ' ').replace(/<[^>]+>/g, ' ');
    assert.deepStrictEqual(text.match(/\b(we|we've|we're|our(?! founder))\b/gi) || [], [], `${id}: nothing of his alone is said as "we"`);
  }
  assert.ok(!/we're planning/.test(h), 'the series is his plan');
});

// 30 Dec 2026: Home's first rule was reworded that day and About's was not. The three rules are one list.
test('the three rules on About are the three under the prices on Home, word for word', () => {
  const rules = (html) => [...html.matchAll(/<li>([^<]*(?:never hold its data|before you hire|sign off)[^<]*)<\/li>/g)].map((m) => m[1]);
  const about = rules(readAbout());
  assert.strictEqual(about.length, 3);
  assert.deepStrictEqual(about, rules(fs.readFileSync(path.join(ROOT, 'home', 'index.html'), 'utf8')));
});

// 30 Dec 2026: the page closed on the roadmap alone, after four sections for the reader who came for the writing.
test('About has a way out for each reader: the roadmap, and the Thursday letter', () => {
  const h = readAbout();
  assert.match(section(h, 'essays'), /<p id="letter">[\s\S]*?<form class="letterform"/, 'the letter can be joined on the page');
  const close = h.slice(h.indexOf('<div class="close">'), h.indexOf('<footer'));
  assert.match(close, /href="\/book\/roadmap"/);
  assert.match(close, /href="#letter"/);
  assert.match(section(h, 'series'), /The Thursday letter will say when the first episode is out\./, 'the series says how to follow it');
  assert.match(section(h, 'check'), /in September 2026 he made it free and open source/, 'the date carries its year');
});
