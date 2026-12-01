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
  // `hq`: the couples are the heart of the card. Measured at 3x zoom: a file pre-shrunk to the exact
  // display size looks soft (even at q90), because the browser has nothing left to downscale; a file
  // ~1.5x larger than it is drawn stays crisp. So these get sizes up to native width, q76-78, no
  // sharpening, and Pic.astro asks for 1.5x the display size (`crisp`).
  { name: 'couple', src: 'assets/illustrations/suvi_pic.png', widths: [480, 720, 960], trim: true, keyChecker: true, hq: true, q: 78 },
  // second couple illustration (seated on the swing-sofa) for the footer; also a baked-in checkerboard
  { name: 'couple2', src: 'assets/illustrations/couple2.png', widths: [560, 840, 1200], trim: true, keyChecker: true, hq: true, q: 76 },
  // small deity images under the invocation. Shiva–Parvati–Ganapathi was cut out of its painted
  // background with macOS Vision: swift scripts/tools/vision-cutout.swift image.png shiva-family.subject.png
  { name: 'shiva-family', src: 'assets/illustrations/shiva-family.subject.png', widths: [128, 192, 256], trim: true },
  // Narasimha sits on opaque white, keyed out from the border
  // Sri Venkateswara Swamy with Sridevi and Bhudevi: 'venkateswara swami.jpeg' cut out of its white
  // background with macOS Vision (swift scripts/tools/vision-cutout.swift), garlands intact
  { name: 'venkateswara', src: 'assets/illustrations/venkateswara.subject.png', widths: [128, 192, 256], trim: true },
  { name: 'narasimha', src: 'assets/illustrations/laxmi narashima.png', widths: [96, 144], trim: true, keyWhite: true },
  { name: 'mandap', src: 'assets/illustrations/mandap-footer.webp', widths: [520, 800, 1041], trim: true },
  // crop off the bottom strip, which has a lighter rectangle baked into the corner
  { name: 'texture', src: 'assets/backgrounds/texture-bg.webp', widths: [720], crop: { top: 0, left: 0, width: 1024, height: 1340 }, formats: ['webp'] }, // CSS background: WebP only
];

// ART_ONLY=couple,couple2 npm run art  → regenerate just those (everything else stays byte-identical)
const only = process.env.ART_ONLY ? process.env.ART_ONLY.split(',') : null;
const meta = only ? JSON.parse(await fs.readFile('src/data/art.json', 'utf8')) : {};
let total = 0;
for (const j of jobs) {
  if (only && !only.includes(j.name)) continue;
  let img = j.keyChecker ? await removeChecker(j.src) : j.keyWhite ? await removeChecker(j.src, { light: 238, spread: 18, enclosed: false }) : sharp(j.src);
  if (j.crop) img = img.extract(j.crop);
  if (j.trim) img = img.trim({ threshold: 1 });
  if (j.fadeBottom) img = await fadeBottom(img, j.fadeBottom);
  const base = await img.toBuffer({ resolveWithObject: true });
  const { width, height } = base.info;
  meta[j.name] = { width, height, widths: [] };
  for (const w of j.widths) {
    const tw = Math.min(w, width);
    const r = sharp(base.data).resize({ width: tw });
    const formats = j.formats ?? ['avif', 'webp'];
    const avif = formats.includes('avif') ? await r.clone().avif({ quality: j.q ?? 52, effort: 7, ...(j.hq ? { chromaSubsampling: '4:4:4' } : {}) }).toBuffer() : Buffer.alloc(0);
    const webp = await r.clone().webp({ quality: j.hq ? 84 : 74, effort: 6, alphaQuality: j.hq ? 92 : 80, ...(j.hq ? { smartSubsample: true } : {}) }).toBuffer();
    if (avif.length) await fs.writeFile(path.join(out, `${j.name}-${tw}.avif`), avif);
    await fs.writeFile(path.join(out, `${j.name}-${tw}.webp`), webp);
    meta[j.name].widths.push(tw);
    total += avif.length;
    console.log(`${j.name.padEnd(8)} ${String(tw).padStart(5)}w  avif ${(avif.length / 1024).toFixed(1).padStart(6)} KB  webp ${(webp.length / 1024).toFixed(1).padStart(6)} KB`);
  }
}
// Small illustrated medallions for the event cards (Muhurtham / Reception), composed from the
// artwork generated above, so they always match the couple illustrations and cost no extra source files.
const medallions = [
  {
    // the couple standing under the golden mandapam, laid out exactly as in the opening section
    name: 'event-wedding',
    build: async () => {
      const m = await sharp('public/art/mandap-1041.webp').toBuffer({ resolveWithObject: true });
      const { width: W, height: H } = m.info;
      const couple = await sharp('public/art/couple-939.webp').resize({ width: Math.round(W * 0.53) }).toBuffer({ resolveWithObject: true });
      const left = Math.round((W - couple.info.width) / 2);
      const top = Math.round(H - couple.info.height - H * 0.03);
      return sharp(m.data).ensureAlpha().composite([{ input: couple.data, left, top }]);
    },
  },
  {
    // the couple seated on the royal sofa: the faces and upper bodies, centred
    name: 'event-reception',
    build: async () => sharp('public/art/couple2-1199.webp').extract({ left: 70, top: 0, width: 1060, height: 1060 }),
  },
];
for (const md of medallions) {
  if (only && !only.includes(md.name)) continue;
  const size = 320;
  const base = await (await md.build()).png().toBuffer(); // flatten the composite first: sharp would otherwise resize before compositing
  const square = await sharp(base).trim({ threshold: 1 }).resize({ width: size, height: size, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  meta[md.name] = { width: size, height: size, widths: [] };
  for (const w of [160, 240, 320]) {
    const r = sharp(square).resize({ width: w });
    const avif = await r.clone().avif({ quality: 70, effort: 7 }).toBuffer();
    const webp = await r.clone().webp({ quality: 82, effort: 6 }).toBuffer();
    await fs.writeFile(path.join(out, `${md.name}-${w}.avif`), avif);
    await fs.writeFile(path.join(out, `${md.name}-${w}.webp`), webp);
    meta[md.name].widths.push(w);
    console.log(`${md.name.padEnd(16)} ${String(w).padStart(4)}w  avif ${(avif.length / 1024).toFixed(1).padStart(5)} KB  webp ${(webp.length / 1024).toFixed(1).padStart(5)} KB`);
  }
}
// Ivory card paper: a lifted crop of the paper texture. Light surfaces are painted with
// real paper images (not CSS colours) because forced-dark browser filters darken CSS
// colours but leave photographic images alone.
if (!only) await sharp('assets/backgrounds/texture-bg.webp')
  .extract({ left: 200, top: 300, width: 600, height: 600 }).resize(480, 480)
  .modulate({ brightness: 1.055, saturation: 0.7 }).webp({ quality: 85 })
  .toFile(path.join(out, 'paper-ivory.webp'));
await fs.writeFile('src/data/art.json', JSON.stringify(meta, null, 2) + '\n');
console.log(`wrote ${out}/ and src/data/art.json`);

// Multiplies alpha by a ramp so the bottom `frac` of the image fades to transparent.
async function fadeBottom(img, frac) {
  const buf = await img.png().toBuffer();
  const { width: W, height: H } = await sharp(buf).metadata();
  const start = Math.round(H * (1 - frac));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="${start / H}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g)"/></svg>`;
  return sharp(await sharp(buf).composite([{ input: Buffer.from(svg), blend: 'dest-in' }]).png().toBuffer());
}

// Turns a baked-in transparency checkerboard into real alpha.
// Background = neutral (channel spread <= 10) light (min >= 190) pixels that are
// connected to the image border, plus enclosed neutral patches that contain both
// checker tones (~220 grey and ~255 white), e.g. gaps between arm and body.
// Drawn outlines stop the fill, and warm creams/whites in the art are kept.
async function removeChecker(src, { light = 190, spread = 10, enclosed = true } = {}) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const N = W * H;
  const isBg = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn <= spread && mn >= light) isBg[i] = 1;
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
    const checker = enclosed && size > 150 && grey / size > 0.15 && white / size > 0.15;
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
  if (enclosed) await fs.writeFile(src.replace(/\.png$/, '.cutout.png'), png); // for inspection
  return sharp(png);
}
