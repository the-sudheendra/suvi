// Shape-aware font subsetting helpers (HarfBuzz via harfbuzzjs).
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import * as hb from 'harfbuzzjs';

const require = createRequire(import.meta.url);
const fontverter = require('fontverter');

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
export function glyphsFor(fontBuf, runs) {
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
      // Indic shaping passes through intermediate glyphs (half/below-base forms)
      // that never appear in the final output; the trace exposes every step, and
      // those glyphs must be kept or the substitution chains get pruned.
      for (const step of hb.shapeWithTrace(font, buf, [], 0, 0)) {
        if (step.glyphs) for (const g of step.t) gids.add(g.g);
      }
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
const HB_SUBSET_FLAGS_RETAIN_GIDS = 0x2;
const HB_SUBSET_FLAGS_NO_LAYOUT_CLOSURE = 0x200;
const tag = (s) => [...s].reduce((a, c) => (a << 8) + c.charCodeAt(0), 0) >>> 0;

// HarfBuzz's Indic shaper classifies consonants (below-base / post-base / reph)
// by *probing* the font with would_substitute() for these features. The probed
// glyphs never show up in a shaping trace, yet without them the syllable is
// reordered differently and ligatures such as క్ష (akhn) stop matching.
export const INDIC_PROBE_FEATURES = ['blwf', 'pstf', 'pref', 'rphf', 'half', 'vatu'];

async function runSubset(fontBuf, { units = [], gids = [], features = null, closure = false, retainGids = false }) {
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
  if (features) for (const f of features) w.hb_set_add(feats, tag(f));
  else w.hb_set_invert(feats); // keep all layout features
  let flags = w.hb_subset_input_get_flags(input);
  if (!closure) flags |= HB_SUBSET_FLAGS_NO_LAYOUT_CLOSURE;
  if (retainGids) flags |= HB_SUBSET_FLAGS_RETAIN_GIDS;
  w.hb_subset_input_set_flags(input, flags);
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
  return out;
}

// Glyph ids reachable from `units` through the given GSUB features only.
export async function closureGlyphs(fontBuf, units, features = INDIC_PROBE_FEATURES) {
  const ttf = await runSubset(fontBuf, { units, features, closure: true, retainGids: true });
  const font = new hb.Font(new hb.Face(new hb.Blob(ttf), 0));
  const kept = new Set();
  const n = numGlyphs(ttf);
  for (let g = 0; g < n; g++) if (font.glyphToPath(g)) kept.add(g);
  return kept;
}

// read maxp.numGlyphs from a TrueType/OpenType table directory
function numGlyphs(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const numTables = v.getUint16(4);
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    if (String.fromCharCode(buf[rec], buf[rec + 1], buf[rec + 2], buf[rec + 3]) === 'maxp') return v.getUint16(v.getUint32(rec + 8) + 4);
  }
  throw new Error('maxp table not found');
}

export async function subsetByGlyphs(fontBuf, gids, units) {
  const ttf = await runSubset(fontBuf, { units, gids });
  return fontverter.convert(ttf, 'woff2');
}

