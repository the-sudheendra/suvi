// Post-build font optimiser.
//
// Telugu fonts are huge after a normal unicode subset because HarfBuzz's layout
// closure keeps every conjunct the used letters *could* form. Instead we:
//   1. collect every visible text run from dist/*.html (+ countdown digits),
//   2. shape each run with HarfBuzz (the engine Chrome/Android use) per font,
//   3. subset to exactly those glyph ids (+ cmap for the used characters),
//      with layout closure disabled but all GSUB/GPOS lookups kept,
//   4. write hashed woff2 files and rewrite the references in the HTML.
// scripts/verify-fonts.mjs checks the result renders pixel-identically in
// Chromium and WebKit (CoreText) against the full fonts.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { textRuns, glyphsFor, subsetByGlyphs, closureGlyphs } from './lib/fontsubset.mjs';

const dist = path.resolve(process.argv[2] || 'dist');
const fontDir = path.join(dist, 'fonts');
const keepTtf = process.argv.includes('--keep-ttf');

// ---------- 4. run ----------
// og-card is a dev-only render target for the link-preview image; never deploy it.
await fs.rm(path.join(dist, 'og-card'), { recursive: true, force: true });
await fs.rm(path.join(dist, 'og-card.html'), { force: true });

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    out.push(...(e.isDirectory() ? await walk(p) : [p]));
  }
  return out;
}

const files = await walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const runs = new Set();
for (const f of htmlFiles) textRuns(await fs.readFile(f, 'utf8')).forEach((r) => runs.add(r));

const ttfs = (await fs.readdir(fontDir)).filter((f) => f.endsWith('.ttf'));
// Guest names (?guest=) are only known in the browser, so the font that draws them
// keeps all of Latin-1, not just the letters already on the page.
const anyName = Array.from({ length: 224 }, (_, i) => String.fromCharCode(i + 32)).filter((c) => !/\p{Cc}/u.test(c)).concat('’', '‘', '–', '—');
const map = {};
let total = 0;
for (const f of ttfs) {
  const src = await fs.readFile(path.join(fontDir, f));
  const { gids, units } = glyphsFor(src, f === 'cormorant-italic.ttf' ? [...runs, ...anyName] : [...runs]);
  for (const g of await closureGlyphs(src, units)) gids.add(g); // Indic shaper probe glyphs
  const woff2 = await subsetByGlyphs(src, gids, units);
  const hash = crypto.createHash('sha256').update(woff2).digest('hex').slice(0, 10);
  const name = f.replace(/\.ttf$/, `.${hash}.woff2`);
  await fs.writeFile(path.join(fontDir, name), woff2);
  if (!keepTtf) await fs.unlink(path.join(fontDir, f));
  map[`/fonts/${f}`] = `/fonts/${name}`;
  total += woff2.length;
  console.log(`font  ${f.padEnd(26)} ${(src.length / 1024).toFixed(0).padStart(4)} KB → ${(woff2.length / 1024).toFixed(1).padStart(5)} KB  (${gids.size} glyphs)  ${name}`);
}
for (const f of htmlFiles) {
  let html = await fs.readFile(f, 'utf8');
  for (const [from, to] of Object.entries(map)) html = html.split(from).join(to);
  html = html.replaceAll('type="font/ttf"', 'type="font/woff2"');
  await fs.writeFile(f, html);
}
await fs.writeFile(path.join(fontDir, 'manifest.json'), JSON.stringify(map, null, 1));
console.log(`fonts total ${(total / 1024).toFixed(1)} KB from ${runs.size} text runs`);
