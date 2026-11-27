// Music start test in Chromium (Android/desktop engine) and WebKit (iPhone engine).
// "allowed" = a browser that permits autoplay with sound (e.g. laptops); "phone" = strict
// policy where sound needs a touch. The card must always open by itself.
import { chromium, webkit } from 'playwright-core';
const url = process.argv[2] || 'http://127.0.0.1:4321/';
const scenarios = [
  ['allowed', 'no touch (laptop) — at 1.5s', null, 1500],
  ['phone', 'touch during #SuVi (0.8s)', 800, 2000],
  ['phone', 'touch during envelope (5s)', 5000, 6500],
  ['phone', 'touch after card opened (12s)', 12000, 13500],
  ['phone', 'no touch at all — at 12s', null, 12000],
];
for (const engine of [chromium, webkit]) {
  for (const [policy, name, touchAt, checkAt] of scenarios) {
    if (engine === webkit && policy === 'allowed') continue; // WebKit has no autoplay override switch
    const args = engine === chromium ? [policy === 'allowed' ? '--autoplay-policy=no-user-gesture-required' : '--autoplay-policy=document-user-activation-required'] : [];
    const browser = await engine.launch({ args });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: engine === chromium });
    const page = await ctx.newPage();
    const t0 = Date.now();
    await page.goto(url);
    if (touchAt !== null) { await page.waitForTimeout(Math.max(0, touchAt - (Date.now() - t0))); await page.touchscreen.tap(195, 420); }
    await page.waitForTimeout(Math.max(0, checkAt - (Date.now() - t0)));
    const r = await page.evaluate(() => { const a = document.getElementById('bgm'); return { playing: !a.paused && a.currentTime > 0, t: a.currentTime.toFixed(1), opened: !document.querySelector('.stage'), hint: document.documentElement.classList.contains('needs-tap') && !document.documentElement.classList.contains('music-started') }; });
    console.log(`${engine.name().padEnd(8)} ${policy.padEnd(7)} ${name.padEnd(32)} → ${r.playing ? `PLAYING (${r.t}s in)` : 'silent'}${r.opened ? ' | card opened' : ''}${r.hint ? ' | hint shown' : ''}`);
    await browser.close();
  }
}
