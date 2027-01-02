// scripts/build-ai-endings-picture.js - the still picture that leads to the map, from the map's own drawings.
//
//   node scripts/build-ai-endings-picture.js
//
// Writes assets/ai-endings/eight.svg (all eight scenes, four across) and four.svg (a phone: two across).
// Run it again after scripts/build-ai-endings.py if the scenes change.
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(ROOT, 'ai-endings/index.html'), 'utf8');
const from = page.indexOf('/* boats */');
const open = page.indexOf('const S={', from);
const end = page.indexOf('};', open) + 2;
if (from < 0 || open < 0 || end < 2) throw new Error('the scenes have moved in ai-endings/index.html');
// the page is ours and built here; nothing in it comes from a visitor
const S = new Function(page.slice(from, end) + ';return S')();

const W = 480, H = 270, GAP = 16;
function sheet(file, ids, across) {
  const rows = Math.ceil(ids.length / across);
  const w = across * W + (across - 1) * GAP, h = rows * H + (rows - 1) * GAP;
  const cells = ids.map((id, i) => S[id]()
    .replace(/ role="img" aria-label="[^"]*"/, '')
    .replace(/ style="[^"]*"/g, '')
    .replace(/ class="[^"]*"/g, '')
    .replace('viewBox="0 0 480 300"', `x="${(i % across) * (W + GAP)}" y="${Math.floor(i / across) * (H + GAP)}" width="${W}" height="${H}" viewBox="0 22 480 ${H}"`));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Inter,Arial,sans-serif">${cells.join('')}</svg>\n`;
  const out = path.join(ROOT, 'assets/ai-endings', file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, svg);
  console.log(`wrote assets/ai-endings/${file} (${w} by ${h}, ${Math.round(svg.length / 1024)} KB)`);
}
sheet('eight.svg', ['shared', 'uneven', 'none', 'guardian', 'collapse', 'few', 'kept', 'replaced'], 4);
sheet('four.svg', ['shared', 'few', 'collapse', 'replaced'], 2);
