// Renders the link-preview card public/og-card.jpg (1200×630, under 300 KB) from the
// invitation text, artwork and fonts. WhatsApp's small thumbnail crops to the centre
// square, so the couple sits in the middle.  Usage: npm run og
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { invitation as inv } from '../src/data/invitation.ts';

const file = (p) => pathToFileURL(path.resolve('public', p)).href;
const font = (name, f, extra = '') => `@font-face{font-family:${name};src:url("${file('fonts/' + f)}");${extra}}`;

const html = `<!doctype html><meta charset="utf-8"><style>
${font('Krushna', 'sree-krushnadevaraya.ttf')}${font('Tiro', 'tiro-telugu.ttf')}${font('Vibes', 'great-vibes.ttf')}
${font('Marcellus', 'marcellus.ttf')}${font('Cormorant', 'cormorant-italic.ttf', 'font-style:italic;font-weight:300 700')}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;text-align:center;color:#3d2b1f;
  background:radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(120,72,20,.16)),url("${file('art/texture-720.webp')}") #f7efdb}
img{position:absolute;display:block}
.garland{top:-50px;left:0;width:1200px;-webkit-mask:linear-gradient(#000 150px,transparent 232px)}
.mandap{left:390px;bottom:6px;width:420px}
.couple{left:489px;bottom:18px;width:222px}
.col{position:absolute;top:190px;bottom:20px;width:380px;display:flex;flex-direction:column;justify-content:center;align-items:center}
.left{left:14px}.right{right:14px}
.te{font:22px/1.8 Tiro;color:#7a1f1f}
.title{font:italic 600 62px/1.08 Cormorant;color:#6e1414;margin:14px 0 16px}
.bene{font:18px/1.8 Tiro;color:#8a5f14}
.name{font:60px/1.15 Vibes;color:#6e1414}
.amp{font:36px/1 Vibes;color:#a97c22}
.rule{width:170px;height:1px;background:#b8903c;margin:20px 0 18px}
.date{font:25px/1.5 Marcellus;letter-spacing:.06em;text-transform:uppercase}
.time{font:22px/1.5 Marcellus;color:#7a1f1f}
.place{font:19px/1.5 Marcellus;margin-top:14px}
</style>
<img class="garland" src="${file('art/garland-1536.webp')}">
<img class="mandap" src="${file('art/mandap-1041.webp')}">
<img class="couple" src="${file('art/couple-939.webp')}">
<div class="col left">
  <p class="te">${inv.invocation}</p>
  <p class="title">Wedding<br>Invitation</p>
  <p class="bene">${inv.benediction.join(' ♦ ')}</p>
</div>
<div class="col right">
  <p class="name">${inv.groom.latin}</p><p class="amp">&amp;</p><p class="name">${inv.bride.latin}</p>
  <div class="rule"></div>
  <p class="date">${inv.muhurtham.weekday} · ${inv.muhurtham.date.replace('December', 'Dec')}</p>
  <p class="time">Muhurtham · ${inv.muhurtham.time}</p>
  <p class="place">${inv.venue.name}<br>${inv.venue.address}</p>
</div>`;

const work = await fs.mkdtemp(path.join(os.tmpdir(), 'og-card-'));
await fs.writeFile(path.join(work, 'card.html'), html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(path.join(work, 'card.html')).href);
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot();
await browser.close();
await fs.rm(work, { recursive: true, force: true });

let jpg;
for (let quality = 90; quality >= 60; quality -= 4) {
  jpg = await sharp(png).jpeg({ quality, mozjpeg: true }).toBuffer();
  if (jpg.length < 300_000) break;
}
if (jpg.length >= 300_000) throw new Error(`og-card.jpg is ${jpg.length} bytes, over 300 KB`);
await fs.writeFile('public/og-card.jpg', jpg);
console.log(`public/og-card.jpg 1200×630, ${(jpg.length / 1000).toFixed(0)} KB`);
