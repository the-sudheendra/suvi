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
import { createRequire } from 'node:module';
import * as hb from 'harfbuzzjs';

const require = createRequire(import.meta.url);
const fontverter = require('fontverter');

const dist = path.resolve(process.argv[2] || 'dist');
const fontDir = path.join(dist, 'fonts');
const keepTtf = process.argv.includes('--keep-ttf');

// ---------- 1. text runs ----------
const decode = (s) =>
  s
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

export function textRuns(html) {
  const runs = new Set();
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, (m) => {
      // string literals inside inline scripts may be rendered (e.g. iframe titles)
      for (const [, s] of m.matchAll(/'([^'\n]*[ఀ-౿][^'\n]*)'/g)) runs.add(s);
      return ' ';
    })
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  for (const [, t] of body.matchAll(/>([^<]+)</g)) {
    const s = decode(t).replace(/\s+/g, ' ').trim();
    if (s) runs.add(s);
  }
  for (const [, , v] of body.matchAll(/\s(alt|title|aria-label|content)="([^"]*)"/g)) runs.add(decode(v));
  // live countdown values
  for (let i = 0; i < 100; i++) runs.add(String(i).padStart(2, '0'));
  return [...runs];
}

// split mixed runs roughly like a browser's script itemisation
const segment = (s) => s.match(/[ఀ-౿‌‍।॥]+(?:[\s.,:;()\-–—'"!?&·]+[ఀ-౿‌‍।॥]+)*|[^ఀ-౿]+/g) || [];

// ---------- 2. shape ----------
function glyphsFor(fontBuf, runs) {
  const blob = new hb.Blob(fontBuf);
  const face = new hb.Face(blob, 0);
  const font = new hb.Font(face);
  const gids = new Set([0]);
  const units = new Set();
  for (const run of runs) {
    const pieces = [run, ...segment(run), ...run.split(/\s+/)];
    for (const piece of pieces) {
      if (!piece) continue;
      for (const ch of piece) units.add(ch.codePointAt(0));
      const buf = new hb.Buffer();
      buf.addText(piece);
      buf.guessSegmentProperties();
      hb.shape(font, buf);
      for (const g of buf.getGlyphInfos()) gids.add(g.codepoint);
    }
  }
  return { gids, units };
}

// ---------- 3. subset by glyph id ----------
let wasm;
async function subsetWasm() {
  if (wasm) return wasm;
  const bytes = await fs.readFile(require.resolve('harfbuzzjs/dist/harfbuzz-subset.wasm'));
  const { instance } = await WebAssembly.instantiate(bytes);
  wasm = instance.exports;
  wasm._initialize();
  return wasm;
}
const HB_SUBSET_SETS_LAYOUT_FEATURE_TAG = 6;
const HB_SUBSET_FLAGS_NO_LAYOUT_CLOSURE = 0x200;

async function subsetByGlyphs(fontBuf, gids, units) {
  const w = await subsetWasm();
  const heap = () => new Uint8Array(w.memory.buffer);
  const input = w.hb_subset_input_create_or_fail();
  const ptr = w.malloc(fontBuf.byteLength);
  heap().set(new Uint8Array(fontBuf), ptr);
  const blob = w.hb_blob_create(ptr, fontBuf.byteLength, 2, 0, 0);
  const face = w.hb_face_create(blob, 0);
  w.hb_blob_destroy(blob);

  const feats = w.hb_subset_input_set(input, HB_SUBSET_SETS_LAYOUT_FEATURE_TAG);
  w.hb_set_clear(feats);
  w.hb_set_invert(feats); // keep all layout features
  w.hb_subset_input_set_flags(input, w.hb_subset_input_get_flags(input) | HB_SUBSET_FLAGS_NO_LAYOUT_CLOSURE);
  const uset = w.hb_subset_input_unicode_set(input);
  for (const u of units) w.hb_set_add(uset, u);
  const gset = w.hb_subset_input_glyph_set(input);
  for (const g of gids) w.hb_set_add(gset, g);

  const sub = w.hb_subset_or_fail(face, input);
  w.hb_subset_input_destroy(input);
  if (!sub) throw new Error('hb_subset_or_fail failed');
  const outBlob = w.hb_face_reference_blob(sub);
  const data = w.hb_blob_get_data(outBlob, 0);
  const len = w.hb_blob_get_length(outBlob);
  const out = Buffer.from(heap().slice(data, data + len));
  w.hb_blob_destroy(outBlob);
  w.hb_face_destroy(sub);
  w.hb_face_destroy(face);
  w.free(ptr);
  return fontverter.convert(out, 'woff2');
}

// ---------- 4. run ----------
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
const map = {};
let total = 0;
for (const f of ttfs) {
  const src = await fs.readFile(path.join(fontDir, f));
  const { gids, units } = glyphsFor(src, [...runs]);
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
