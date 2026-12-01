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
type Trail = { pts: Pt[]; start: number; dur: number; w: number };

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
  // golden diamond light: a bright rhombus core inside a warm halo (the bokeh lights of the look)
  const DIAMOND = sprite(128, (x, y) => {
    const d = Math.abs(x) + Math.abs(y);
    const core = d < 0.3 ? 1 : Math.max(0, 1 - (d - 0.3) / 0.08);
    const halo = 0.45 * Math.max(0, 1 - Math.hypot(x, y)) ** 2.2;
    return Math.min(1, core + halo);
  }, [255, 200, 60]);
  // four-point glint
  const STAR = sprite(64, (x, y) => {
    const ax = Math.abs(x), ay = Math.abs(y);
    return Math.exp(-ay * 22) * (1 - ax) ** 2 + Math.exp(-ax * 22) * (1 - ay) ** 2 + Math.exp(-(x * x + y * y) * 40);
  }, [255, 214, 120]);

  // ---------- ornamental flourishes ----------
  // Designed for one corner in edge coordinates: u runs ALONG the edge from the corner, v runs
  // INWARD. Each vine grows slowly out of its corner: a long main stem along the edge that ends
  // in a large spiral, with curling branches and fine tendrils sprouting off it as it passes.
  // [path, start (s after the corner begins), base thickness]
  const FLOURISH: [string, number, number][] = [
    // main stem: in from the corner, waving along the edge, winding into a big spiral
    ['M -12 28 C 40 8 82 62 132 50 C 180 38 202 8 252 18 C 304 28 324 74 292 94 C 264 112 236 88 249 67 C 259 52 281 60 277 76', 0, 1],
    // branch near the corner, turning inward and curling
    ['M 22 22 C 14 70 30 122 72 150 C 98 167 124 156 118 135 C 113 117 92 122 97 137', 0.5, 0.8],
    // mid branch: dips inward and coils
    ['M 124 52 C 112 92 132 132 168 129 C 198 126 200 95 179 88 C 164 84 156 101 167 109', 1.4, 0.72],
    // fine tendril off the inner branch
    ['M 42 112 C 20 122 12 152 30 166 C 45 177 60 162 51 152', 2.1, 0.55],
    // small curl flicking toward the edge
    ['M 202 20 C 206 4 226 -3 240 6 C 250 13 244 26 235 22', 2.5, 0.5],
    // long fine tendril extending the stem along the edge
    ['M 252 18 C 284 2 322 -4 366 6', 3.6, 0.45],
  ];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden');
  stage.appendChild(svg);
  const paths = FLOURISH.map(([d]) => {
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
    // vines run along the LONGER edges, so they have room to extend; scale so that along the
    // edge they fill under half its length and inward they stay clear of the names in the middle
    const portrait = H > W;
    const along = portrait ? H : W, across = portrait ? W : H;
    k = Math.max(0.5, Math.min(1.4, (along * 0.46) / 366, (across * 0.3) / 170));
    const spacing = 5.6 * Math.max(1, k * 0.8); // screen px between dots
    // corners in growth order: top-left, bottom-right, top-right, bottom-left
    const corners: [number, number][] = [[1, 1], [-1, -1], [-1, 1], [1, -1]];
    trails = [];
    corners.forEach(([sx, sy], c) => {
      paths.forEach((p, j) => {
        const len = p.getTotalLength();
        const n = Math.max(2, Math.floor((len * k) / spacing));
        const pts: Pt[] = [];
        for (let i = 0; i <= n; i++) {
          const q = p.getPointAtLength((i / n) * len);
          const [x, y] = portrait ? [q.y, q.x] : [q.x, q.y]; // u along the edge, v inward
          pts.push({ x: sx > 0 ? x * k : W - x * k, y: sy > 0 ? y * k : H - y * k });
        }
        // slow, steady growth (~95 design units a second), corners a beat apart
        trails.push({ pts, start: 0.25 + c * 0.35 + FLOURISH[j][1], dur: Math.max(0.8, len / 95), w: FLOURISH[j][2] });
      });
    });
    const dustN = Math.min(110, Math.round((W * H) / 5600));
    motes = Array.from({ length: dustN }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-4, 4), vy: rnd(-14, -3), size: rnd(3, 9), a: rnd(0.2, 0.7), ph: rnd(0, 6.3), sp: rnd(1.5, 4) }));
    const bokehN = Math.round(6 + W / 140);
    const kb = Math.min(1.3, Math.max(0.8, k + 0.3));
    bokeh = Array.from({ length: bokehN }, () => ({ x: rnd(0, W), y: rnd(0, H), vx: rnd(-2, 2), vy: rnd(-5, -1.5), size: rnd(22, 58) * kb, a: rnd(0.45, 0.9), ph: rnd(0, 6.3), sp: rnd(0.35, 0.9) }));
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

  // The envelope opens (events sent by the inline script in index.astro):
  //   suvi:seal   the wax seal cracks: a burst of sparks from it
  //   suvi:mouth  the flap lifts: sparks rise along the envelope's open edge, and a line of light flashes
  let mouth: { x: number; y: number; w: number; t: number } | null = null;
  const rise = (x: number, y: number, n: number) => {
    for (let i = 0; i < n && sparks.length < 420; i++)
      sparks.push({ x: x + rnd(-6, 6), y: y + rnd(-4, 4), vx: rnd(-34, 34), vy: -rnd(90, 300), life: 0, max: rnd(0.8, 1.6), size: rnd(6, 15) });
  };
  addEventListener('suvi:seal', ((e: CustomEvent<{ x: number; y: number }>) => emit(e.detail.x, e.detail.y, 40, 190, 1)) as EventListener);
  addEventListener('suvi:mouth', ((e: CustomEvent<{ x: number; y: number; w: number }>) => {
    const { x, y, w } = e.detail;
    mouth = { x, y, w, t: performance.now() / 1000 };
    for (let i = 0; i < 70; i++) rise(x + rnd(0, w), y, 1);
  }) as EventListener);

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
    // light trails: dotted golden vines growing out of the corners
    const dk = Math.max(1, k * 0.85);
    for (const tr of trails) {
      if (t < tr.start) continue;
      const p = Math.min(1, (t - tr.start) / tr.dur);
      const e = Math.sin((p * Math.PI) / 2); // ease-out: a gentle, organic slowing as it extends
      const head = e * (tr.pts.length - 1);
      const vis = Math.floor(head);
      const n = tr.pts.length - 1;
      // warm orange bloom along the drawn vine
      for (let i = 0; i <= vis; i += 2) draw(DOT, tr.pts[i].x, tr.pts[i].y, 38 * dk * tr.w, 0.075);
      for (let i = 0; i <= vis; i++) {
        const q = tr.pts[i];
        const taper = 1 - 0.6 * (i / n); // thick at the root, fine at the tip
        const fresh = Math.max(0, 1 - (head - i) / 8); // dots just laid down glow hotter
        const tw = 0.5 + 0.5 * Math.sin(ts * 2.2 + i * 0.9);
        draw(DOT, q.x, q.y, (8.5 + 3.5 * tw) * dk * tr.w * taper + 12 * fresh, 0.65 + 0.3 * tw + 0.4 * fresh);
      }
      if (p < 1) {
        // the glowing growth tip, between two samples, shedding a few sparks
        const a = tr.pts[vis], b = tr.pts[Math.min(vis + 1, n)], f = head - vis;
        const hx = a.x + (b.x - a.x) * f, hy = a.y + (b.y - a.y) * f;
        draw(DOT, hx, hy, 40 * tr.w + 8, 1);
        draw(STAR, hx, hy, 34 * tr.w + 8, 0.85);
        if (!reduce && Math.random() < 0.6) emit(hx, hy, 1, 26, 1);
      } else if (Math.random() < 0.01) {
        // an occasional glint along a finished vine
        const q = tr.pts[(Math.random() * tr.pts.length) | 0];
        emit(q.x, q.y, 1, 10, 0.6);
        draw(STAR, q.x, q.y, 30, 0.9);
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
    // a line of light along the envelope's mouth as the flap lifts
    if (mouth) {
      const k = 1 - (ts - mouth.t) / 1.1;
      if (k <= 0) mouth = null;
      else for (let i = 0; i <= 14; i++) draw(DOT, mouth.x + (mouth.w * i) / 14, mouth.y, 70 * k + 24, 0.55 * k);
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
