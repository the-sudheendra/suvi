import { chromium, webkit } from 'playwright-core';
const out = process.argv[2];
const configs = [
  ['c-320-light', chromium, 320, 700, 'light'],
  ['c-390-light', chromium, 390, 844, 'light'],
  ['c-390-dark', chromium, 390, 844, 'dark'],
  ['w-390-light', webkit, 390, 844, 'light'],
  ['c-768-light', chromium, 768, 1024, 'light'],
  ['c-1366-light', chromium, 1366, 768, 'light'],
  ['c-1366-dark', chromium, 1366, 768, 'dark'],
  ['c-1920-light', chromium, 1920, 1080, 'light'],
];
for (const [tag, engine, w, h, scheme] of configs) {
  const b = await engine.launch();
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/maps|google/i.test(m.text()) && errs.push(m.text()));
  await p.goto('http://127.0.0.1:4321/');
  await p.waitForTimeout(13000);
  await p.addStyleTag({ content: '.petals{display:none!important}' });
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 350) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(110); }
  await p.waitForTimeout(1500);
  const report = await p.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const wide = [];
    for (const el of document.querySelectorAll('main *, footer *')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > vw + 1 || r.left < -1) && !el.closest('.marquee, .toran, .petals, .outline-names, .foot__art, .hero__art')) wide.push(el.className || el.tagName);
    }
    const clipped = [];
    for (const el of document.querySelectorAll('main p, main h1, main h2, main h3, main span, footer p')) {
      const cs = getComputedStyle(el);
      if (cs.whiteSpace === 'nowrap' && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && !el.closest('.marquee')) clipped.push((el.className || el.tagName) + ':' + el.textContent.trim().slice(0, 30));
    }
    const fonts = [...document.fonts].map((f) => f.family + ':' + f.status).join(' ');
    return { hOverflow: document.documentElement.scrollWidth > vw, wide: [...new Set(wide)].slice(0, 8), clipped: clipped.slice(0, 8), fonts, velvet: document.documentElement.classList.contains('velvet') };
  });
  console.log(tag, JSON.stringify(report), errs.length ? 'ERR ' + errs.join(' | ') : '');
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: `${out}/${tag}.png`, fullPage: true });
  await b.close();
}
