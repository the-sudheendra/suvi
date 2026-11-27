// Verifies the subset fonts render every text run on the page exactly like the
// full fonts, in Chromium (HarfBuzz shaping) and WebKit (CoreText shaping, as on
// iPhone/iPad). Run after `npm run build`:  npm run verify:fonts
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { chromium, webkit } from 'playwright-core';
import { textRuns } from './lib/fontsubset.mjs';

const root = path.resolve('.');
const manifest = JSON.parse(await fs.readFile('dist/fonts/manifest.json', 'utf8'));
const runs = textRuns(await fs.readFile('dist/index.html', 'utf8')).filter((r) => !/^\d\d$/.test(r));
const work = await fs.mkdtemp(path.join(os.tmpdir(), 'verify-fonts-'));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const page = (fontUrl, items) =>
  `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:T;src:url("${fontUrl}")}` +
  `body{margin:8px;width:1100px;background:#fff;color:#000;font:22px/1.9 T}p{margin:0 0 6px}</style>` +
  items.map((r) => `<p>${esc(r)}</p>`).join('');

let failures = 0;
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  const tab = await browser.newPage({ viewport: { width: 1120, height: 800 } });
  const shot = async (html, name) => {
    const file = path.join(work, `${engine.name()}-${name}.html`);
    await fs.writeFile(file, html);
    await tab.goto('file://' + file);
    await tab.evaluate(() => document.fonts.ready);
    return tab.screenshot({ fullPage: true });
  };
  for (const [full, sub] of Object.entries(manifest)) {
    const fullUrl = 'file://' + path.join(root, 'public', full);
    const subUrl = 'file://' + path.join(root, 'dist', sub);
    const a = await shot(page(fullUrl, runs), 'full');
    const b = await shot(page(subUrl, runs), 'sub');
    const name = path.basename(full);
    if (a.equals(b)) {
      console.log(`✓ ${engine.name().padEnd(8)} ${name}`);
      continue;
    }
    // narrow down to the offending runs
    const bad = [];
    for (const r of runs) {
      const x = await shot(page(fullUrl, [r]), 'f1');
      const y = await shot(page(subUrl, [r]), 's1');
      if (!x.equals(y)) bad.push(r);
    }
    failures++;
    console.log(`✗ ${engine.name().padEnd(8)} ${name}: ${bad.length} run(s) differ`);
    bad.slice(0, 10).forEach((r) => console.log('    ·', r));
  }
  await browser.close();
}
await fs.rm(work, { recursive: true, force: true });
if (failures) {
  console.error(`\n${failures} font/engine combination(s) render differently from the full font.`);
  process.exit(1);
}
console.log('\nAll subset fonts render identically to the full fonts.');
