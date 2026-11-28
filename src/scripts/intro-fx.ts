// Golden sparkle particles and ornamental light trails behind the intro (red velvet stage).
//
// One canvas with additive blending ('lighter'), so overlapping gold glows bloom towards
// white like light. It runs only while the intro is on screen and stops itself once the
// stage is removed. The main inline script marks the start of the intro timeline with
// stage.dataset.runAt (performance.now()), which this file uses to time the trails.
//
// Layers (back to front): drifting diamond bokeh · twinkling dust · four corner flourishes
// drawn as dotted light trails, each led by a spark head · sparks following the pen
// while each name is written · a burst when the #SuVi monogram lands.

type Pt = { x: number; y: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number };
type Mote = { x: number; y: number; vx: number; vy: number; size: number; a: number; ph: number; sp: number };
type Trail = { pts: Pt[]; start: number; dur: number };

const stage = document.querySelector<HTMLElement>('.stage');
const canvas = stage?.querySelector<HTMLCanvasElement>('.stage__fx');
const ctx = canvas?.getContext('2d');
if (stage && canvas && ctx) run(stage, canvas, ctx);

function run(stage: HTMLElement, canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stage.classList.add('has-fx'); // the CSS dust (fallback) steps aside

  // ---------- sprites, rendered once ----------
  const sprite = (size: number, alpha: (dx: number, dy: number) => number, rgb: [number, number, number]) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    const img = g.createImageData(size, size);
    const h = size / 2;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        const a = Math.max(0, Math.min(1, alpha((x + 0.5 - h) / h, (y + 0.5 - h) / h)));
        // hot white core fading to gold
        const w = Math.min(1, a * a * 1.15);
        img.data[i] = rgb[0] + (255 - rgb[0]) * w;
        img.data[i + 1] = rgb[1] + (255 - rgb[1]) * w;
        img.data[i + 2] = rgb[2] + (245 - rgb[2]) * w;
        img.data[i + 3] = a * 255;
      }
    g.putImageData(img, 0, 0);
    return c;
  };
  // round glow: tight bright core + soft halo
  const DOT = sprite(64, (x, y) => { const d = Math.hypot(x, y); return Math.exp(-d * d * 60) + 0.55 * Math.max(0, 1 - d) ** 3; }, [255, 186, 64]);
  // soft golden diamond (the lens bokeh in the reference look)
  const DIAMOND = sprite(96, (x, y) => { const d = Math.abs(x) + Math.abs(y) * 0.92; return d < 0.5 ? 0.9 : Math.max(0, 1 - (d - 0.5) / 0.5) ** 1.6 * 0.9; }, [255, 196, 90]);
  // four-point glint
  const STAR = sprite(64, (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y);
    return Math.exp(-ay * 22) * (1 - ax) ** 2 + Math.exp(-ax * 22) * (1 - ay) ** 2 + Math.exp(-(x * x + y * y) * 40);
  }, [255, 214, 120]);

  // ---------- ornamental flourishes (designed for the top-left corner, ~240 units) ----------
  const FLOURISH = [
    // main vine: in from the edge, sweeps right and winds into a spiral
    'M -10 36 C 40 8 98 14 130 46 C 158 74 150 116 120 118 C 94 120 90 90 110 85 C 125 81 134 96 123 104',
    // upper branch with its own curl
    'M 70 22 C 100 0 150 -6 186 12 C 214 27 212 60 190 62 C 172 63 170 42 186 41',
    // long branch falling down the side
    'M 24 26 C 6 70 12 128 48 160 C 72 181 106 172 102 146 C 99 126 76 130 80 146',
    // tendrils
    'M 130 46 C 154 32 182 34 204 50',
    'M 30 96 C 52 100 66 116 64 134',
  ];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  stage.appendChild(svg);
  const paths = FLOURISH.map((d) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
    return p;
  });

  let W = 0, H = 0, dpr = 1, k = 1;
  let trails: Trail[] = [];
  let motes: Mote[] = [];
  let bokeh: Mote[] = [];
  const sparks: Spark[] = [];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  const layout = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    k = Math.max(0.6, Math.min(1.45, Math.min(W, H) / 455)); // left and right flourishes never meet
    // corners in drawing order: top-left, bottom-right, top-right, bottom-left
    const corners: [number, number][] = [[1, 1], [-1, -1], [-1, 1], [1, -1]];
    const spacing = 7.5 * Math.max(1, k * 0.8); // screen px between dots
    trails = [];
    corners.forEach(([sx, sy], c) => {
      paths.forEach((p, j) => {
        const len = p.getTotalLength();
        const n = Math.max(2, Math.floor((len * k) / spacing));
        const pts: Pt[] = [];
        for (let i = 0; i <= n; i++) {
          const q = p.getPointAtLength((i / n) * len);
          pts.push({ x: sx > 0 ? q.x * k : W - q.x * k, y: sy > 0 ? q.y * k : H - q.y * k });
        }
        trails.push({ pts, start: 0.2 + c * 0.38 + j * 0.2, dur: Math.max(0.6, (len * k) / 240) });
      });
    });
    const dustN = Math.min(150, Math.round((W * H) / 4200));
    motes = Array.from({ length: dustN }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-4, 4), vy: rnd(-16, -4), size: rnd(4, 11), a: rnd(0.25, 0.85), ph: rnd(0, 6.3), sp: rnd(1.5, 4) }));
    const bokehN = Math.round(8 + W / 90);
    bokeh = Array.from({ length: bokehN }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-3, 3), vy: rnd(-7, -2), size: rnd(18, 54) * Math.min(1.3, k + 0.25), a: rnd(0.2, 0.55), ph: rnd(0, 6.3), sp: rnd(0.4, 1.1) }));
  };

  const emit = (x: number, y: number, n: number, speed: number, life = 0.9) => {
    for (let i = 0; i < n && sparks.length < 420; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(0.2, 1) * speed;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.25, life: 0, max: rnd(0.45, 1) * life, size: rnd(5, 12) });
    }
  };

  const draw = (img: CanvasImageSource, x: number, y: number, s: number, a: number) => {
    if (a <= 0.01) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
  };

  const names = [...stage.querySelectorAll<HTMLElement>('.intro__name span')];
  const hash = stage.querySelector<HTMLElement>('.intro__hash');
  let burst = false;
  let last = performance.now();

  const frame = (now: number) => {
    if (!stage.isConnected) { removeEventListener('resize', layout); return; } // the intro is over
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const runAt = Number(stage.dataset.runAt || 0);
    const t = reduce ? 99 : runAt ? (now - runAt) / 1000 : -1; // seconds into the intro timeline
    const ts = now / 1000;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // bokeh
    for (const b of bokeh) {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -50) { b.y = H + 50; b.x = rnd(0, W); }
      draw(DIAMOND, b.x, b.y, b.size, b.a * (0.6 + 0.4 * Math.sin(ts * b.sp + b.ph)));
    }
    // dust
    for (const m of motes) {
      m.x += (m.vx + Math.sin(ts * 0.7 + m.ph) * 6) * dt; m.y += m.vy * dt;
      if (m.y < -10) { m.y = H + 10; m.x = rnd(0, W); }
      const tw = Math.sin(ts * m.sp + m.ph);
      draw(tw > 0.93 ? STAR : DOT, m.x, m.y, tw > 0.93 ? m.size * 2.4 : m.size, m.a * (0.45 + 0.55 * tw * tw));
    }
    // light trails
    for (const tr of trails) {
      if (t < tr.start) continue;
      const p = Math.min(1, (t - tr.start) / tr.dur);
      const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2; // ease in-out
      const head = e * (tr.pts.length - 1);
      const vis = Math.floor(head);
      // warm bloom around the drawn part of the vine
      for (let i = 0; i <= vis; i += 3) draw(DOT, tr.pts[i].x, tr.pts[i].y, 46 * k, 0.09);
      for (let i = 0; i <= vis; i++) {
        const q = tr.pts[i];
        const fresh = Math.max(0, 1 - (head - i) / 10); // dots just laid down glow hotter
        const tw = 0.5 + 0.5 * Math.sin(ts * 2.4 + i * 0.85);
        draw(DOT, q.x, q.y, (10 + 5 * tw) * Math.max(1, k * 0.85) + 16 * fresh, 0.6 + 0.35 * tw + 0.4 * fresh);
      }
      if (p < 1) {
        // the spark head, between two samples
        const a = tr.pts[vis], b = tr.pts[Math.min(vis + 1, tr.pts.length - 1)], f = head - vis;
        const hx = a.x + (b.x - a.x) * f, hy = a.y + (b.y - a.y) * f;
        draw(DOT, hx, hy, 46, 1);
        draw(STAR, hx, hy, 40, 0.9);
        if (!reduce) emit(hx, hy, 2, 38, 0.8);
      } else if (Math.random() < 0.012) {
        // an occasional glint along a finished flourish
        const q = tr.pts[(Math.random() * tr.pts.length) | 0];
        emit(q.x, q.y, 1, 10, 0.6);
        draw(STAR, q.x, q.y, 34, 0.9);
      }
    }
    // #SuVi lands: one burst
    if (!burst && hash && t > 0.95) {
      burst = true;
      const r = hash.getBoundingClientRect();
      for (let i = 0; i < 70; i++) emit(r.left + rnd(0, r.width), r.top + r.height / 2 + rnd(-r.height / 3, r.height / 3), 1, 120, 1.2);
    }
    // sparks follow the pen while each name is written (read the live clip-path of the wipe)
    if (t > 2 && t < 4.2) {
      for (const el of names) {
        const m = /inset\(\s*[^ ]+\s+([\d.]+)%/.exec(getComputedStyle(el).clipPath);
        const right = m ? parseFloat(m[1]) : 100;
        if (right > 0.5 && right < 99.5) {
          const r = el.getBoundingClientRect();
          const x = r.left + r.width * (1 - right / 100);
          for (let i = 0; i < 3; i++) emit(x, r.top + r.height * rnd(0.3, 0.75), 1, 70, 0.9);
          draw(DOT, x, r.top + r.height * 0.55, 40, 0.9);
        }
      }
    }
    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life >= s.max) { sparks.splice(i, 1); continue; }
      s.vx *= 1 - 1.6 * dt; s.vy = s.vy * (1 - 1.6 * dt) + 40 * dt; // drag + a gentle fall
      s.x += s.vx * dt; s.y += s.vy * dt;
      const f = 1 - s.life / s.max;
      draw(f > 0.8 && Math.random() < 0.3 ? STAR : DOT, s.x, s.y, s.size * (0.5 + f), f);
    }
    ctx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  };

  layout();
  addEventListener('resize', layout);
  requestAnimationFrame(frame);
}
