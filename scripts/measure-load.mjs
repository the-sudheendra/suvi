// What a phone downloads to show the invitation: a 3x-DPI Android-sized screen with the
// phone autoplay policy (music waits for a tap). Run against `npm run preview`:
//   npm run measure [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] || 'http://127.0.0.1:4321/';
const b = await chromium.launch({ args: ['--autoplay-policy=document-user-activation-required'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
await cdp.send('Network.enable');
const sizes = new Map();
cdp.on('Network.loadingFinished', (e) => sizes.set(e.requestId, e.encodedDataLength));
const reqs = new Map();
cdp.on('Network.requestWillBeSent', (e) => reqs.set(e.requestId, { url: e.request.url, t: e.timestamp }));
let loadT = 0;
cdp.on('Page.loadEventFired', (e) => (loadT = e.timestamp));
await cdp.send('Page.enable');
const t0 = Date.now();
await p.goto(url, { waitUntil: 'load' });
const loadAt = Date.now() - t0;
const lcp = await p.evaluate(() => new Promise((r) => { new PerformanceObserver((l) => { const e = l.getEntries(); r(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => r(-1), 3000); }));
const beforeLoad = [...reqs].filter(([id, r]) => r.t <= loadT).map(([id, r]) => ({ url: r.url.replace(url, '/'), kb: (sizes.get(id) || 0) / 1024 }));
await p.waitForTimeout(4000);
const after = [...reqs].filter(([id, r]) => r.t > loadT).map(([id, r]) => ({ url: r.url.replace(url, '/'), kb: (sizes.get(id) || 0) / 1024 }));
const sum = (a) => a.reduce((s, x) => s + x.kb, 0).toFixed(0);
console.log(`load event ${loadAt} ms (local), LCP ${lcp} ms`);
console.log(`BEFORE load: ${beforeLoad.length} requests, ${sum(beforeLoad)} KB`);
beforeLoad.sort((a, b) => b.kb - a.kb).filter((r) => !r.url.startsWith('data:')).forEach((r) => console.log('  ', r.kb.toFixed(1).padStart(7), r.url.slice(0, 90)));
console.log(`AFTER load (4s): ${after.length} requests, ${sum(after)} KB`);
after.sort((a, b) => b.kb - a.kb).filter((r) => !r.url.startsWith('data:')).forEach((r) => console.log('  ', r.kb.toFixed(1).padStart(7), r.url.slice(0, 90)));
await b.close();
