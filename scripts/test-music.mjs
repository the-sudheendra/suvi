// Music start reliability test in Chromium (Android) and WebKit (iPhone engine), with a
// strict "user gesture required" autoplay policy and real touch taps.
import { chromium, webkit } from 'playwright-core';
const url = process.argv[2] || 'http://127.0.0.1:4321/';
const scenarios = [
  ['tap during glimpse (0.8s)', 800],
  ['tap during envelope (4.6s)', 4600],
  ['tap after intro (9s)', 9000],
  ['scroll only, no tap', null],
];
for (const engine of [chromium, webkit]) {
  for (const [name, at] of scenarios) {
    const browser = await engine.launch(engine === chromium ? { args: ['--autoplay-policy=document-user-activation-required'] } : {});
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: engine === chromium });
    const page = await ctx.newPage();
    await page.goto(url);
    if (at !== null) { await page.waitForTimeout(at); await page.touchscreen.tap(195, 600); }
    else { await page.waitForTimeout(9000); await page.mouse.wheel(0, 1500); }
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => { const a = document.getElementById('bgm'); return { playing: !a.paused && a.currentTime > 0, t: +a.currentTime.toFixed(2) }; });
    console.log(`${engine.name().padEnd(8)} ${name.padEnd(30)} → ${r.playing ? 'PLAYING' : 'silent'} (t=${r.t})`);
    await browser.close();
  }
}
