// Re-encodes the reference artwork for fast delivery:
// trims transparent margins, resizes to the widths the layout needs, and writes
// AVIF + WebP to public/art/. Also writes src/data/art.json (sizes for width/height
// attributes so nothing shifts while images load).
// Usage: npm run art
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const out = 'public/art';
await fs.mkdir(out, { recursive: true });

const jobs = [
  { name: 'garland', src: 'assets/illustrations/garland-top.webp', widths: [640, 1080, 1536], trim: true, q: 40 },
  // the couple's own illustration; its 'transparent' background is a checkerboard baked into the pixels
  { name: 'couple', src: 'assets/illustrations/suvi_pic.png', widths: [360, 560, 760], trim: true, keyChecker: true },
  { name: 'mandap', src: 'assets/illustrations/mandap-footer.webp', widths: [520, 800, 1041], trim: true },
  // crop off the bottom strip, which has a lighter rectangle baked into the corner
  { name: 'texture', src: 'assets/backgrounds/texture-bg.webp', widths: [720], crop: { top: 0, left: 0, width: 1024, height: 1340 } },
];

const meta = {};
let total = 0;
for (const j of jobs) {
  let img = j.keyChecker ? await removeChecker(j.src) : sharp(j.src);
  if (j.crop) img = img.extract(j.crop);
  if (j.trim) img = img.trim({ threshold: 1 });
  const base = await img.toBuffer({ resolveWithObject: true });
  const { width, height } = base.info;
  meta[j.name] = { width, height, widths: [] };
  for (const w of j.widths) {
    const tw = Math.min(w, width);
    const r = sharp(base.data).resize({ width: tw });
    const avif = await r.clone().avif({ quality: j.q ?? 52, effort: 7 }).toBuffer();
    const webp = await r.clone().webp({ quality: 74, effort: 6, alphaQuality: 80 }).toBuffer();
    await fs.writeFile(path.join(out, `${j.name}-${tw}.avif`), avif);
    await fs.writeFile(path.join(out, `${j.name}-${tw}.webp`), webp);
    meta[j.name].widths.push(tw);
    total += avif.length;
    console.log(`${j.name.padEnd(8)} ${String(tw).padStart(5)}w  avif ${(avif.length / 1024).toFixed(1).padStart(6)} KB  webp ${(webp.length / 1024).toFixed(1).padStart(6)} KB`);
  }
}
// Ivory card paper: a lifted crop of the paper texture. Light surfaces are painted with
// real paper images (not CSS colours) because forced-dark browser filters darken CSS
// colours but leave photographic images alone.
await sharp('assets/backgrounds/texture-bg.webp')
  .extract({ left: 200, top: 300, width: 600, height: 600 }).resize(480, 480)
  .modulate({ brightness: 1.055, saturation: 0.7 }).webp({ quality: 85 })
  .toFile(path.join(out, 'paper-ivory.webp'));
await fs.writeFile('src/data/art.json', JSON.stringify(meta, null, 2) + '\n');
console.log(`wrote ${out}/ and src/data/art.json`);

// Turns a baked-in transparency checkerboard into real alpha.
// Background = neutral (channel spread <= 10) light (min >= 190) pixels that are
// connected to the image border, plus enclosed neutral patches that contain both
// checker tones (~220 grey and ~255 white), e.g. gaps between arm and body.
// Drawn outlines stop the fill, and warm creams/whites in the art are kept.
async function removeChecker(src) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const N = W * H;
  const isBg = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn <= 10 && mn >= 190) isBg[i] = 1;
  }
  const label = new Int32Array(N); // 0 = unvisited
  const clear = new Uint8Array(N);
  const stack = new Int32Array(N);
  let next = 0;
  for (let start = 0; start < N; start++) {
    if (!isBg[start] || label[start]) continue;
    next++;
    let sp = 0, size = 0, grey = 0, white = 0, border = false;
    const members = [];
    stack[sp++] = start; label[start] = next;
    while (sp) {
      const i = stack[--sp];
      members.push(i); size++;
      const v = data[i * 3];
      if (v < 235) grey++; else if (v >= 248) white++;
      const x = i % W, y = (i / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
        if (n >= 0 && isBg[n] && !label[n]) { label[n] = next; stack[sp++] = n; }
      }
    }
    const checker = size > 150 && grey / size > 0.15 && white / size > 0.15;
    if (border || checker) for (const i of members) clear[i] = 1;
  }
  const rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    rgba[i * 4] = data[i * 3]; rgba[i * 4 + 1] = data[i * 3 + 1]; rgba[i * 4 + 2] = data[i * 3 + 2];
    rgba[i * 4 + 3] = clear[i] ? 0 : 255;
  }
  // soften the hard key edge by one pixel
  const alpha = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extractChannel(3).blur(0.6).raw().toBuffer();
  for (let i = 0; i < N; i++) rgba[i * 4 + 3] = Math.min(rgba[i * 4 + 3], alpha[i]);
  const png = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  await fs.writeFile(src.replace(/\.png$/, '.cutout.png'), png); // for inspection
  return sharp(png);
}
