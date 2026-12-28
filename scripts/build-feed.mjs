// scripts/build-feed.mjs - writing/feed.xml is GENERATED, never hand-edited.
//   node scripts/build-feed.mjs           writes writing/feed.xml
//   import { feedItems, render }          what tests/writingFeed.test.js pins
//
// One RSS 2.0 item per writing/<slug>/index.html, read from the page's own
// metadata: the Article JSON-LD headline and datePublished, meta description and
// canonical URL. Newest first. Output is deterministic
// (lastBuildDate = newest datePublished), so the freshness test is stable.
// Each item also carries the full essay as <content:encoded> (scripts/syndicate.mjs:
// portable HTML, diagrams as PNGs, drafting note first), so feed readers and the
// Substack importer get the whole essay, not just the description.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syndicationHtml, essayLane } from './syndicate.mjs';

// Each item also says how the essay was written (<crads:lane>, the page's essay-lane
// meta), so the letter and the LinkedIn and Substack copies built from this feed can
// follow it. Feed readers ignore the unknown namespace.
export const LANE_NS = 'https://crads-ai.com/ns/writing';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WRITING = path.join(ROOT, 'writing');
// The essays live on restlessoptimism.com since 5 Dec 2026 (scripts/hosts.js). The old
// feed address on crads-ai.com redirects here, so readers keep their subscription.
const { RO: HOST, CRADS } = createRequire(import.meta.url)('./hosts.js');
// An essay published before the move keeps the guid it was first announced with,
// so no feed reader shows the back catalogue as new. That address still works: it redirects.
export const MOVED = '2026-12-05';
export const guidOf = (it) => (it.date < MOVED ? `${CRADS}/writing/${it.slug}` : it.link);
export const FEED_PATH = '/writing/feed.xml';

const unescapeHtml = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function pick(src, re, what, rel) {
  const m = src.match(re);
  if (!m) throw new Error(`${rel}: no ${what}`);
  return unescapeHtml(m[1].trim());
}

export function feedItems() {
  const items = [];
  for (const slug of fs.readdirSync(WRITING)) {
    const rel = `writing/${slug}/index.html`;
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    const src = fs.readFileSync(file, 'utf8');
    items.push({
      slug,
      // the headline, not <title>: a search title can say it another way (scripts/ro/reading.py, ESSAY_SEARCH)
      title: JSON.parse(pick(src, /"@type":"Article","headline":("(?:[^"\\]|\\.)*")/, 'headline', rel)),
      description: pick(src, /<meta name="description" content="([^"]*)"/, 'meta description', rel),
      link: pick(src, /<link rel="canonical" href="([^"]+)"/, 'canonical', rel),
      date: pick(src, /"datePublished":"(\d{4}-\d{2}-\d{2})"/, 'datePublished', rel),
      lane: essayLane(src, rel),
    });
    const it = items[items.length - 1];
    it.content = syndicationHtml(src, { slug, url: it.link, rel });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

// Midnight Sydney time on the publish day, written with its own offset so
// readers show the date the essay went up.
const rfc822 = (ymd) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  const [wd, dd, mon, yyyy] = d.toUTCString().replace(',', '').split(' ');
  return `${wd}, ${dd} ${mon} ${yyyy} 00:00:00 +1000`;
};

export function render() {
  const items = feedItems();
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:crads="${LANE_NS}">`,
    '<channel>',
    '  <title>Sam Davis · Writing</title>',
    `  <link>${HOST}/writing</link>`,
    `  <atom:link href="${HOST}${FEED_PATH}" rel="self" type="application/rss+xml"/>`,
    '  <description>Essays by Sam Davis on the questions underneath AI: what these systems will want, whose values they\'ll carry, and what we owe them.</description>',
    '  <language>en-au</language>',
  ];
  if (items.length) lines.push(`  <lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>`);
  for (const it of items) {
    lines.push(
      '  <item>',
      `    <title>${esc(it.title)}</title>`,
      `    <link>${esc(it.link)}</link>`,
      `    <guid isPermaLink="true">${esc(guidOf(it))}</guid>`,
      `    <pubDate>${rfc822(it.date)}</pubDate>`,
      '    <dc:creator>Sam Davis</dc:creator>',
      `    <crads:lane>${esc(it.lane)}</crads:lane>`,
      `    <description>${esc(it.description)}</description>`,
      `    <content:encoded><![CDATA[${it.content.replace(/]]>/g, ']]]]><![CDATA[>')}]]></content:encoded>`,
      '  </item>',
    );
  }
  lines.push('</channel>', '</rss>', '');
  return lines.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.writeFileSync(path.join(ROOT, FEED_PATH.slice(1)), render());
  console.log(`writing/feed.xml: ${feedItems().length} items`);
}
