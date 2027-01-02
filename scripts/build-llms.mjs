// scripts/build-llms.mjs - llms.txt is GENERATED, never hand-edited.
//   node scripts/build-llms.mjs        writes llms.txt
//   import { render }                   what tests/llms.test.js pins
//
// llms.txt (https://llmstxt.org) is a plain-Markdown map of the site for AI
// assistants and answer engines: what Crads-AI is, in a few checkable lines,
// then every public page with its own title and meta description. The page
// list is the sitemap's (expectedUrls), so the two can never disagree; the
// summary at the top is the only hand-written part. Keep it to facts the site
// already states, and never "your data stays local" (it always talks to
// Claude, at Anthropic).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { expectedUrls } from './build-sitemap.mjs';

const require = createRequire(import.meta.url);
const { ROOT } = require('./served.js');
// One file, served on both domains, that lists both (scripts/hosts.js): the software's
// pages on crads-ai.com, then the business's on restlessoptimism.com.
const { RO, CRADS, HOME } = require('./hosts.js');
const HOST = CRADS;
const ORIGIN = { crads: CRADS, ro: RO };

const SUMMARY = `# Crads-AI

> Crads-AI is a free, open-source (AGPL-3.0) AI assistant built on Claude, for
> small-business owners and independent professionals. It runs on a server in
> your own hosting account (Hetzner or DigitalOcean), or on a server you
> already have (AWS, Google Cloud, Azure, or a machine you own), uses your own Claude
> subscription, keeps its memory as plain Markdown backed up to a private GitHub
> repository on your account, and connects to the tools you already use. It is
> made by Dr Sam Davis in Ffestiniog, Wales.

- The software is free. You pay for your own Claude subscription and your own
  hosting provider; nothing is paid to Crads-AI to use it.
- There is no Crads-AI account, central server or billing in the loop: the
  server, the SSH key and the accounts are yours.
- Paid help is optional: an AI roadmap, a walkthrough, a guided setup and
  ongoing support (see Setup and support below).
- Source code: https://github.com/cradsdavis-cell/crads-ai
- Desktop app (Windows and macOS): ${HOST}/download
`;

// The business's own copy (27 Dec 2026): restlessoptimism.com/llms.txt used to introduce the
// brand site as Crads-AI. vercel.json sends that host's /llms.txt here. Prices are the pages' own.
export const RO_FILE = 'llms-restless-optimism.txt';
const RO_SUMMARY = `# Restless Optimism

> Restless Optimism is the business of Dr Sam Davis, based in Ffestiniog, Wales.
> We work out where AI can help in a business, and build it with the people who
> run it. We take on work in the UK and Australia, across both time zones.
> Sam also writes about where AI is heading: essays built from his own ideas and
> stories, with Claude as a drafting partner, and a free letter every Thursday.

- Writing: essays on whether AI could end us, whether it can be conscious,
  whether we can trust it, and who it is for. ${RO}/writing
- The Thursday letter: one essay and three bits of AI news. ${RO}/newsletter
- AI roadmap: a 30-minute call on the pain points in your business, a written
  report on where AI could help, then a second 30-minute call to go through it.
  A$250. ${RO}/book/roadmap
- Projects: bring us the messy problem with a deadline. A fixed quote before any
  work starts. ${RO}/projects
- Charities and not-for-profits: projects on a fixed quote you can take to a
  funder. ${RO}/charities
- Websites: an updated version of your website, on the platform you already use,
  seen before you pay. £300, once. In Welsh: ${RO}/gwefannau
- We also make Crads-AI, a free, open-source AI assistant that runs on a server
  you own. It has its own site: ${CRADS}/llms.txt
- Contact: sam@restlessoptimism.com
`;

// [section, site, which of that site's URLs]
const SECTIONS = [
  ['Start here', 'crads', (u) => ['/', '/how-it-works', '/download', '/docs', '/docs/faq', '/docs/what-a-mineral-is', '/docs/self-hosted-claude', '/docs/what-an-ai-ea-is'].includes(u)],
  ['Docs', 'crads', (u) => u.startsWith('/docs/')],
  ['Setup and support', 'ro', (u) => u === '/offer' || u.startsWith('/book') || u === '/certificates'],
  ['Guides', 'ro', (u) => u === '/guides' || u.startsWith('/guides/')],
  ['About', 'ro', (u) => ['/', '/about', '/projects', '/charities', '/websites', '/gwefannau'].includes(u)],
  ['Writing', 'ro', (u) => u.startsWith('/writing') || u.startsWith('/newsletter') || u === '/ai-endings'],
];

const MANUAL = {
  '/download': ['Download Crads-AI', 'The Crads-AI desktop app for Windows and macOS: a setup wizard, a panel and a terminal for your assistant.'],
};

const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&amp;/g, '&');

function meta(url, site) {
  if (site === 'crads' && MANUAL[url]) return MANUAL[url];
  const rel = url === '/' ? HOME[site]
    : [url.slice(1) + '/index.html', url.slice(1) + '.html'].find((r) => fs.existsSync(path.join(ROOT, r)));
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const og = src.match(/<meta property="og:title" content="([^"]*)"/);
  const title = og ? og[1] : src.match(/<title>([^<]*)<\/title>/)[1];
  const desc = (src.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
  return [decode(title).replace(/&middot;/g, '·').replace(/ · (Crads-AI|Sam Davis|Restless Optimism, by Dr Sam Davis).*$/, ''), decode(desc)];
}

// only: 'ro' writes the business's copy, its own pages alone.
export function render(only) {
  const urls = { crads: only === 'ro' ? [] : expectedUrls('crads'), ro: expectedUrls('ro') };
  const placed = new Set();
  const out = [only === 'ro' ? RO_SUMMARY : SUMMARY];
  for (const [name, site, match] of SECTIONS) {
    const mine = urls[site].filter((u) => !placed.has(site + u) && match(u));
    if (!mine.length) continue;
    out.push(`## ${name}\n`);
    for (const u of mine) {
      placed.add(site + u);
      const [title, desc] = meta(u, site);
      out.push(`- [${title}](${ORIGIN[site]}${u === '/' ? '' : u})${desc ? `: ${desc}` : ''}`);
    }
    out.push('');
  }
  const rest = Object.keys(urls).flatMap((site) => urls[site].filter((u) => !placed.has(site + u)).map((u) => ORIGIN[site] + u));
  if (rest.length) throw new Error(`llms.txt has no section for: ${rest.join(', ')}`);
  return out.join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  fs.writeFileSync(path.join(ROOT, 'llms.txt'), render());
  fs.writeFileSync(path.join(ROOT, RO_FILE), render('ro'));
  console.log(`llms.txt: ${expectedUrls('crads').length + expectedUrls('ro').length} pages`);
}
