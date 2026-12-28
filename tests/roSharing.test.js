// Share cards and structured data on the Restless Optimism reading pages (7 Dec 2026):
// the guides, the letter and its issues show the wordmark card, not the software's; every
// reference between structured-data entries resolves; each letter issue is an Article.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RO = 'https://restlessoptimism.com';
const CARD = RO + '/assets/og-restless-optimism.jpg';
const PUBLISHER = { '@type': 'Organization', '@id': RO + '/#organization', name: 'Restless Optimism', url: RO, logo: RO + '/assets/leaf-mark.svg' };
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const head = (p) => read(p).split('</head>')[0];
const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const entries = (html) => blocks(html).flatMap((b) => b['@graph'] || [b]);

const guides = fs.readdirSync(path.join(ROOT, 'guides'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `guides/${d.name}/index.html`);
const issues = fs.readdirSync(path.join(ROOT, 'newsletter'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `newsletter/${d.name}/index.html`);

test('the wordmark card exists and is the share picture of the guides and the two index pages', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/og-restless-optimism.jpg')));
  assert.ok(guides.length >= 3 && issues.length >= 5);
  for (const p of ['guides/index.html', 'newsletter/index.html', ...guides]) {
    const h = head(p);
    assert.match(h, new RegExp(`<meta property="og:image" content="${CARD}">`), p);
    assert.match(h, /<meta property="og:image:alt" content="Restless Optimism, by Dr Sam Davis">/, p);
    assert.doesNotMatch(h, /lib\/img\/og-card\.png|what-comes-after-agents\/og\.jpg/, `${p}: an old share picture is left`);
  }
});

// 29 Dec 2026: a letter goes out with an essay of the same name and shares that essay's picture, because
// Google asks for a picture of the piece, not a brand card.
test('each letter shares the picture of the essay it went out with', () => {
  for (const p of issues) {
    const h = head(p);
    const picture = h.match(/<meta property="og:image" content="([^"]*)">/)[1];
    const slug = read(p).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const has = fs.existsSync(path.join(ROOT, `writing/${slug}/og.jpg`));
    assert.equal(picture, has ? `${RO}/writing/${slug}/og.jpg` : CARD, p);
    assert.equal(entries(h).find((e) => e['@type'] === 'Article').image, picture, p);
    const tw = h.match(/<meta name="twitter:image" content="([^"]*)">/);
    if (tw) assert.equal(tw[1], picture, p);
    if (has) assert.equal(h.match(/<meta property="og:image:alt" content="([^"]*)">/)[1], read(`writing/${slug}/index.html`).match(/<meta property="og:image:alt" content="([^"]*)">/)[1], p);
  }
});

// 29 Dec 2026: Search Console called About's profile invalid because it pointed at Sam's entry by @id
// alone, and that entry sits on the home page. Google reads one page at a time, so each page spells out
// whoever it names. The software's docs come from the ai-os repo and aren't covered.
test('no Restless Optimism page points at an entry that only another page defines', () => {
  const skip = /^(archive|node_modules|docs|_src|crads-ai|tests|account)\//;
  const pages = fs.readdirSync(ROOT, { recursive: true }).map(String).filter((p) => p.endsWith('.html') && !skip.test(p));
  assert.ok(pages.length >= 30, `${pages.length} pages`);
  let seen = 0;
  for (const p of pages) {
    const refs = [];
    const defined = new Set();
    const walk = (o) => {
      if (Array.isArray(o)) o.forEach(walk);
      else if (o && typeof o === 'object') {
        if (o['@id']) { if (Object.keys(o).length === 1) refs.push(o['@id']); else defined.add(o['@id']); }
        Object.values(o).forEach(walk);
      }
    };
    walk(blocks(read(p)));
    seen += defined.size;
    for (const id of refs) assert.ok(defined.has(id), `${p} points at ${id} without saying who that is`);
  }
  assert.ok(seen > 0);
});

test('every page lets Google show a large picture, which its Discover feed asks for', () => {
  const all = JSON.parse(read('vercel.json')).headers.find((h) => h.source === '/(.*)');
  assert.equal(all.headers.find((h) => h.key === 'X-Robots-Tag').value, 'max-image-preview:large');
});

test('the home page names the business, and every structured-data reference on the site resolves', () => {
  const home = entries(read('home/index.html'));
  const org = home.find((e) => e['@type'] === 'Organization');
  assert.ok(org, 'an Organization entry');
  assert.equal(org['@id'], RO + '/#organization');
  assert.equal(org.name, 'Restless Optimism');
  assert.deepEqual(org.founder, { '@id': RO + '/#sam-davis' });
  assert.ok(fs.existsSync(path.join(ROOT, org.logo.replace(RO + '/', ''))), 'the logo file is served');
  const defined = new Set(home.map((e) => e['@id']).filter(Boolean));
  const pages = ['home/index.html', 'about/index.html', 'offer/index.html', 'writing/index.html', 'guides/index.html', ...guides, ...issues];
  const refs = (o, out = []) => {
    if (Array.isArray(o)) o.forEach((v) => refs(v, out));
    else if (o && typeof o === 'object') {
      if (o['@id'] && Object.keys(o).length === 1) out.push(o['@id']);
      Object.values(o).forEach((v) => refs(v, out));
    }
    return out;
  };
  for (const p of pages) for (const id of refs(blocks(read(p)))) assert.ok(defined.has(id), `${p} points at ${id}, which no page defines`);
});

test('each letter issue is an Article with its subject, date, author and publisher', () => {
  for (const p of issues) {
    const html = read(p);
    const article = entries(html).find((e) => e['@type'] === 'Article');
    assert.ok(article, p);
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    assert.equal(article.headline, h1, p);
    assert.match(article.datePublished, /^2\d{3}-\d{2}(-\d{2})?$/, p);
    assert.equal(article.mainEntityOfPage, RO + '/' + p.replace('/index.html', ''), p);
    assert.deepEqual(article.publisher, PUBLISHER, p);
    assert.equal(article.author['@id'], RO + '/#sam-davis', p);
  }
});

test('a guide names its publisher, not the software it used to be filed under', () => {
  for (const p of guides) {
    const article = entries(read(p)).find((e) => e['@type'] === 'Article');
    assert.deepEqual(article.publisher, PUBLISHER, p);
    assert.equal(article.about, undefined, p);
  }
});

// Sam, 7 Dec 2026: three essays had a one-line standfirst (55 to 72 characters) doing duty as
// the search description. They keep the standfirst on the page and carry a longer description
// in the tags a search result and a link preview read.
test('every essay has a search description of a useful length, the same in all four tags', () => {
  const essays = fs.readdirSync(path.join(ROOT, 'writing'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `writing/${d.name}/index.html`);
  assert.ok(essays.length >= 8);
  const plain = (s) => s.replace(/&#x27;/g, "'").replace(/&rsquo;/g, '’').replace(/&amp;/g, '&');
  for (const p of essays) {
    const h = head(p);
    const desc = (h.match(/<meta name="description" content="([^"]*)">/) || [])[1];
    assert.ok(desc, `${p}: a description`);
    const n = plain(desc).length;
    assert.ok(n >= 80 && n <= 160, `${p}: the description is ${n} characters (want 80 to 160)`);
    assert.ok(h.includes(`<meta property="og:description" content="${desc}">`), `${p}: og:description`);
    assert.ok(h.includes(`<meta name="twitter:description" content="${desc}">`), `${p}: twitter:description`);
    const article = entries(read(p)).find((e) => e['@type'] === 'Article');
    assert.equal(article.description, plain(desc), `${p}: the Article description`);
    assert.doesNotMatch(desc, /—/, p);
  }
});

test('the three essays with a longer search description keep their own standfirst on the page', () => {
  const kept = {
    'when-should-you-turn-back': 'On wisdom, and whether a machine can know when to stop.',
    'snowball-or-napoleon': 'Animal Farm’s windmill, and what more intelligence is for.',
    'nice-or-kind': 'On trust, masks, and what it would take to trust a mind smarter than us.',
  };
  for (const [slug, dek] of Object.entries(kept)) {
    const page = read(`writing/${slug}/index.html`);
    assert.ok(page.includes(`<p class="essay-dek">${dek}</p>`), `${slug}: the standfirst`);
    assert.ok(!head(`writing/${slug}/index.html`).includes(`content="${dek}"`), `${slug}: the standfirst is no longer the description`);
  }
});

// Sam, 29 Dec 2026: an essay's search title says what it is about; the headline on the page, in
// the share title and in the feed stays his own.
test('an essay’s search title fits a result, and its headline is the same everywhere else', async () => {
  const text = (s) => s.replace(/&middot;/g, '·').replace(/&#x27;/g, "'").replace(/&rsquo;/g, '’').replace(/&amp;/g, '&');
  const { feedItems } = await import(require('url').pathToFileURL(path.join(ROOT, 'scripts', 'build-feed.mjs')).href);
  const own = new Set();
  for (const it of feedItems()) {
    const p = `writing/${it.slug}/index.html`;
    const page = read(p);
    const title = text(page.match(/<title>([^<]*)<\/title>/)[1]);
    const h1 = text(page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '')).trim();
    assert.equal(it.title, h1, `${p}: the feed carries the headline`);
    assert.ok(text(page.match(/<meta property="og:title" content="([^"]*)">/)[1]).startsWith(h1), `${p}: the share title carries the headline`);
    if (title.endsWith(' · Restless Optimism')) {
      assert.ok(title.length <= 70, `${p}: the title is ${title.length} characters`);
      own.add(it.slug);
    }
  }
  assert.ok(own.size >= 8, `${own.size} essays carry a search title of their own`);
});

// Sam, 7 Dec 2026: a guide's search title is the one its own page carries (the words of its share
// title), with the short name after it. With the on-page heading and the full byline the three
// ran 88 to 116 characters. The heading on the page is not touched.
test('a guide’s search title is its own share title, 70 characters or fewer, and its heading stays', () => {
  const text = (s) => s.replace(/&middot;/g, '·').replace(/&#x27;/g, "'").replace(/&rsquo;/g, '’').replace(/&amp;/g, '&');
  for (const p of guides) {
    const page = read(p);
    const title = text(page.match(/<title>([^<]*)<\/title>/)[1]);
    const share = text(page.match(/<meta property="og:title" content="([^"]*)">/)[1]);
    const h1 = text(page.match(/<h1>([^<]*)<\/h1>/)[1]);
    const own = text(read('_src/' + p).match(/<title>([^<]*) · Crads-AI<\/title>/)[1]);
    assert.equal(title, share, `${p}: the search title and the share title say the same`);
    assert.equal(title, `${own} · Restless Optimism`, `${p}: the guide's own title`);
    assert.ok(title.length <= 70, `${p}: the title is ${title.length} characters`);
    assert.ok(h1.length > 0 && !title.startsWith(h1), `${p}: the heading is the page's, not the title`);
  }
});

// Sam, 29 Dec 2026: "Start here" on the Writing page sorts the essays under four questions, for someone
// new to them. A title or a reading time there has to match the essay's own.
test('Start here on the Writing page: four questions, each essay once, titles and reading times as on the essay', () => {
  const text = (s) => s.replace(/&middot;/g, '·').replace(/&#x27;/g, "'").replace(/&rsquo;/g, '’').replace(/&amp;/g, '&');
  const start = read('writing/index.html').match(/<section class="start wrap"[\s\S]*?<\/section>/)[0];
  assert.equal((start.match(/<h3>/g) || []).length, 4, 'four questions');
  const links = [...start.matchAll(/<a href="\/writing\/([a-z0-9-]+)">([^<]*)<\/a>(?: <span class="min">&middot; (\d+) min<\/span>)?/g)];
  assert.equal(new Set(links.map((m) => m[1])).size, links.length, 'no essay twice');
  assert.equal(links.filter((m) => m[3]).length, 4, 'one essay to read first on each');
  for (const [, slug, name, min] of links) {
    const page = read(`writing/${slug}/index.html`);
    assert.equal(text(name), text(page.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '')).trim(), slug);
    if (min) assert.ok(page.includes(`${min} min read`), `${slug}: ${min} min`);
  }
});

// 29 Dec 2026: an essay found from elsewhere says who wrote it, on the page and in its structured data.
test('every essay names its author under the text, links to About, and names its publisher', () => {
  const essays = fs.readdirSync(path.join(__dirname, '..', 'writing')).map((s) => `writing/${s}/index.html`)
    .filter((p) => fs.existsSync(path.join(__dirname, '..', p)));
  assert.ok(essays.length >= 9);
  for (const p of essays) {
    const page = read(p);
    assert.equal((page.match(/<aside class="author"/g) || []).length, 1, p);
    assert.match(page, /<h2 id="a-h">About the author<\/h2>[\s\S]*?<a href="\/about">More about Sam<\/a>/, p);
    const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(ld.publisher['@id'], 'https://restlessoptimism.com/#organization', p);
    assert.equal(ld.author['@id'], 'https://restlessoptimism.com/#sam-davis', p);
  }
});
