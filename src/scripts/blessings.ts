// Marigold petals for the whole page: raw WebGL2, one instanced draw call, no dependencies.
//
// Why not Three.js: the smallest useful renderer is ~130 KB gzipped, this whole site is ~250 KB.
// What we need is one quad drawn many times, so the petals are quads whose shape, shading and
// 3D tumble all live in the shader. The CPU only updates a handful of uniforms per frame.
//
//  · depth      near petals are large, fast and softly out of focus (bokeh); far ones small and hazy
//  · scroll     petals sit at different depths, so they slide at different speeds as you scroll
//  · wind       a gust follows scroll speed; nearer petals are pushed further
//  · light      one warm key light: petals darken edge-on, glow when backlit, and flash a sheen
//  · shower     the card landing, reaching the footer, or tapping the couple throws a shower
//  · text       petals dim over the central text column so nothing is ever hard to read
//
// Falls back to the CSS petals (Petals.astro) when WebGL2 is missing or software-rendered,
// and does nothing under prefers-reduced-motion. It also steps itself down on slow devices.

const FLOATS = 16; // 4 × vec4 per instance
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(init, { timeout: 1500 }) : setTimeout(init, 300));
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
}

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aC;   // quad corner, -1..1
layout(location=1) in vec4 iA;   // x0 (0..1), depth (0 far..1 near), seed, birth
layout(location=2) in vec4 iB;   // fall speed, size, life, mode (0 ambient loop, 1 shower)
layout(location=3) in vec4 iC;   // shower origin xy, launch velocity xy
layout(location=4) in vec4 iD;   // scroll position at birth
uniform vec2 uRes;
uniform float uT, uScroll, uWind, uScale, uHalf;
out vec2 vUv;
out vec3 vN;
out vec4 vP;

mat3 rot(vec3 a) {
  vec3 c = cos(a), s = sin(a);
  mat3 rx = mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x);
  mat3 ry = mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y);
  mat3 rz = mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.);
  return rz * ry * rx;
}

void main() {
  float d = iA.y, sd = iA.z;
  float age = uT - iA.w;
  float k = mix(.12, 1.25, d);           // how far this depth slides when the page scrolls
  const float M = 90.;
  vec2 pos; float vis;
  if (iB.w < .5) {
    float Hm = uRes.y + 2. * M, Wm = uRes.x + 2. * M;
    float y = mod(age * iB.x * (.55 + .9 * d) + sd * Hm - uScroll * k, Hm) - M;
    float x = mod(iA.x * uRes.x + sin(age * .55 + sd * 40.) * (14. + 34. * d) + uWind * (.35 + .9 * d) + M, Wm) - M;
    pos = vec2(x, y);
    vis = smoothstep(-M, -M * .35, y) * (1. - smoothstep(uRes.y + M * .35, uRes.y + M, y));
  } else {
    float a = max(age, 0.);
    float tau = .85, e = 1. - exp(-a / tau);   // launch velocity bleeds off into a slow flutter fall
    pos = iC.xy + iC.zw * tau * e + vec2(0., iB.x) * (a - tau * e);
    pos.x += sin(a * 1.9 + sd * 40.) * (10. + 22. * d) * smoothstep(0., 1.5, a);
    pos.y -= (uScroll - iD.x) * k;
    vis = step(0., age) * step(age, iB.z) * smoothstep(0., .18, a) * (1. - smoothstep(.75 * iB.z, iB.z, a));
  }
  if (vis < .003) { gl_Position = vec4(2., 2., 2., 1.); return; }

  // a petal flutters: it rocks about x and z and slowly turns about y
  float spin = .35 + fract(sd * 13.7) * .9;
  vec3 ang = vec3(sin(age * 1.1 + sd * 30.) * 1.2, age * spin + sd * 17., sin(age * .5 + sd * 9.) * .9 + sd * 6.2832);
  mat3 R = rot(ang);
  float sz = iB.y * mix(.6, 1.7, d) * uScale * (fract(sd * 7.31) < .10 ? 1.35 : 1.);  // marigold blooms are bigger than single petals
  vec3 q = R * vec3(aC, 0.) * sz * .5;
  vec2 sp = pos + q.xy;
  gl_Position = vec4(sp.x / uRes.x * 2. - 1., 1. - sp.y / uRes.y * 2., 0., 1.);
  vUv = aC;
  vN = R * vec3(0., 0., 1.);

  float blur = smoothstep(.68, 1., d) + (1. - smoothstep(0., .18, d)) * .5;
  float c = abs(pos.x - uRes.x * .5) / uHalf;                       // 0 at the middle of the text column
  float guard = mix(.5, 1., smoothstep(.8, 1.2, c));               // keep the reading column calm
  float haze = mix(.78, 1., smoothstep(0., .35, d));
  vP = vec4(vis * guard * haze * mix(1., .62, blur), blur, sd, d);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vN;
in vec4 vP;
out vec4 o;

void main() {
  float al = vP.x, bl = vP.y, sd = vP.z;
  if (al < .004) discard;
  vec2 p = vUv;
  float soft = .05 + .5 * bl;                 // out-of-focus petals have soft edges
  float h = fract(sd * 7.31), v = fract(sd * 3.77);

  float back = step(vN.z, 0.);                // seeing the underside
  vec3 N = normalize(vN);
  if (N.z < 0.) N = -N;
  vec3 L = normalize(vec3(-.45, -.55, .7));   // warm key light, upper left, towards the viewer
  float lit = max(dot(N, L), 0.);
  float spec = pow(max(reflect(-L, N).z, 0.), 16.);

  float cov; vec3 base;
  if (h < .10) {                              // a whole marigold bloom
    float r = length(p), th = atan(p.y, p.x);
    float edge = .80 + .09 * cos(th * 13. + sd * 20.) + .05 * cos(th * 26.);
    cov = 1. - smoothstep(edge - soft, edge + soft, r);
    base = mix(vec3(1., .76, .08), vec3(.95, .46, .02), smoothstep(.15, .85, r));
    base *= (.9 + .1 * cos(th * 26. + r * 9.)) * (.86 + .14 * cos(r * 34. - 1.5));
    base = mix(vec3(.55, .22, .02), base, smoothstep(.05, .2, r));
    spec *= .35;
  } else {                                    // a single petal
    float t = clamp(p.y * .5 + .5, 0., 1.);
    float hw = .74 * sin(3.14159 * pow(t, .85));
    cov = 1. - smoothstep(-soft, soft, abs(p.x) - hw);
    vec3 a, b;
    if (v < .70)      { a = vec3(.92, .42, .02); b = vec3(1., .78, .08); }    // marigold
    else if (v < .86) { a = vec3(.86, .28, .02); b = vec3(1., .56, .06); }    // saffron
    else              { a = vec3(.80, .16, .30); b = vec3(.98, .58, .68); }   // rose, as on the mandapam
    base = mix(a, b, smoothstep(0., .85, t));
    base *= 1. - .2 * exp(-p.x * p.x * 60.) * smoothstep(0., .6, t);       // midrib
    base *= .96 + .04 * sin(p.x * 36. + sd * 10.);                          // fine veins
  }
  // petals are translucent: the lit side is bright, the far side keeps a warm glow, and an
  // edge-on petal lights up as the light passes through it
  float glow = (1. - abs(vN.z)) * .35 + back * .12;
  vec3 col = base * (.8 + .32 * lit - .06 * back) + vec3(1., .62, .14) * glow * .5 + vec3(1., .9, .62) * spec * .6;
  col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, 1.2);   // keep the colour rich
  float a = al * cov;
  o = vec4(col * a, a);                       // premultiplied
}`;

function init() {
  const root = document.documentElement;
  const cv = document.createElement('canvas');
  cv.className = 'bless-canvas';
  cv.setAttribute('aria-hidden', 'true');
  // failIfMajorPerformanceCaveat: software rendering (no GPU) keeps the cheap CSS petals instead.
  // `?softgl` lets us exercise the shader in headless test browsers.
  const gl = cv.getContext('webgl2', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'low-power', failIfMajorPerformanceCaveat: !/[?&]softgl\b/.test(location.search),
  });
  if (!gl) return;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uT = U('uT'), uScroll = U('uScroll'), uWind = U('uWind'), uScale = U('uScale'), uHalf = U('uHalf');

  const narrow = innerWidth < 700;
  let amb = narrow ? 20 : 38;
  const POOL = narrow ? 80 : 140; // shower petals; instance order is [shower pool][ambient]
  const total = POOL + amb;
  const data = new Float32Array(total * FLOATS);
  const NEVER = 1e9;

  const depth = () => { const r = Math.random(); return r < 0.25 ? rand(0, 0.3) : r < 0.8 ? rand(0.3, 0.7) : rand(0.75, 1); };
  const set = (i: number, v: number[]) => data.set(v, i * FLOATS);
  for (let i = 0; i < POOL; i++) set(i, [0, 0.5, Math.random(), NEVER, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  for (let i = 0; i < amb; i++) {
    const r = Math.random();
    const x0 = narrow ? (r < 0.5 ? rand(0, 0.22) : r < 0.9 ? rand(0.78, 1) : Math.random()) : Math.random();
    set(POOL + i, [x0, depth(), Math.random(), 0, rand(38, 62), rand(15, 23), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  for (let a = 0; a < 4; a++) {
    gl.enableVertexAttribArray(a + 1);
    gl.vertexAttribPointer(a + 1, 4, gl.FLOAT, false, FLOATS * 4, a * 16);
    gl.vertexAttribDivisor(a + 1, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  let W = 0, H = 0, sm = scrollY;
  const t0 = performance.now();
  const now = () => (performance.now() - t0) / 1000;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.5); // soft petals do not need more
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(uRes, W, H);
    gl.uniform1f(uScale, clamp(W / 420, 0.85, 1.3));
    gl.uniform1f(uHalf, Math.min(W, 448) / 2);
  };
  let rz: number;
  addEventListener('resize', () => { clearTimeout(rz); rz = window.setTimeout(size, 150); });

  // ---------- showers ----------
  let ring = 0;
  const upload = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, POOL * FLOATS));
  };
  const emit = (n: number, make: (d: number) => number[]) => {
    for (let i = 0; i < Math.min(n, POOL); i++) {
      const d = depth();
      set(ring, make(d));
      ring = (ring + 1) % POOL;
    }
    upload();
  };
  const rain = (n: number) => {
    const t = now();
    emit(n, (d) => {
      const vt = rand(120, 210) * (0.65 + 0.6 * d);
      return [0, d, Math.random(), t + rand(0, 2.8), vt, rand(15, 24), (H + 220) / vt, 1, rand(-0.05, 1.05) * W, -rand(30, 180), rand(-25, 25), rand(120, 280), sm, 0, 0, 0];
    });
  };
  const burst = (ox: number, oy: number, n = 46) => {
    const t = now();
    emit(n, (d) => {
      const ang = -Math.PI / 2 + rand(-1.15, 1.15), sp = rand(180, 620) * (0.6 + 0.5 * d);
      const vt = rand(90, 160) * (0.65 + 0.6 * d);
      return [0, d, Math.random(), t, vt, rand(15, 24), clamp((H - oy) / vt + 2.5, 4, 11), 1, ox, oy, Math.cos(ang) * sp, Math.sin(ang) * sp, sm, 0, 0, 0];
    });
  };
  const flare = () => {
    document.querySelectorAll('.halo').forEach((h) => {
      h.classList.remove('flare');
      void (h as HTMLElement).offsetWidth;
      h.classList.add('flare');
      setTimeout(() => h.classList.remove('flare'), 1200);
    });
  };

  // ---------- frame loop ----------
  let raf = 0, last = performance.now(), prevS = scrollY, gust = 0, wind = 0;
  let frames = 0, acc = 0, n = 0, stage = 0; // stage 0: measuring, 1: re-measuring after a cut, 2: settled
  const stop = () => { cancelAnimationFrame(raf); cv.remove(); root.classList.remove('gl-petals'); };
  const frame = (ms: number) => {
    raf = requestAnimationFrame(frame);
    const raw = ms - last;
    const dt = Math.min(0.05, raw / 1000);
    last = ms;
    // slow device: halve the ambient petals once; if it is still slow, give up and let the CSS petals return
    if (stage < 2 && ++frames > 20) {
      acc += raw;
      if (++n === 120) {
        const avg = acc / n;
        n = 0; acc = 0;
        if (stage === 0 && avg > 38) { amb = Math.max(6, amb >> 1); stage = 1; }
        else if (stage === 1 && avg > 45) return stop();
        else stage = 2;
      }
    }
    const sy = scrollY;
    sm += (sy - sm) * (1 - Math.exp(-dt * 7)); // petals lag the page slightly: that lag is the depth
    const vel = dt > 0 ? (sy - prevS) / dt : 0;
    prevS = sy;
    gust += (clamp(vel * 0.035, -70, 70) - gust) * (1 - Math.exp(-dt * 3));
    wind += (7 + gust) * dt;
    gl.uniform1f(uT, now());
    gl.uniform1f(uScroll, sm);
    gl.uniform1f(uWind, wind);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, POOL + amb);
  };
  const run = () => { cancelAnimationFrame(raf); last = performance.now(); prevS = scrollY; raf = requestAnimationFrame(frame); };
  document.addEventListener('visibilitychange', () => (document.hidden ? cancelAnimationFrame(raf) : run()));

  // ---------- go ----------
  document.body.appendChild(cv);
  size();
  run();
  requestAnimationFrame(() => {
    cv.classList.add('on');
    setTimeout(() => root.classList.add('gl-petals'), 900); // CSS petals step aside once these have faded in
  });

  addEventListener('suvi:landed', () => rain(narrow ? 64 : 100)); // the card lands: a shower from above
  const end = document.querySelector('.foot__art');
  if (end) {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); rain(narrow ? 56 : 90); flare(); }
    }, { threshold: 0.55 });
    io.observe(end);
  }
  document.querySelectorAll<HTMLElement>('.bless-btn').forEach((b) =>
    b.addEventListener('click', (e) => {
      // the footer pill throws from the couple above it; the couple itself throws from the tap
      // (a keyboard "click" has no position, so it throws from the middle)
      const art = b.classList.contains('bless-pill') ? document.querySelector('.foot__art') : null;
      const r = (art || b).getBoundingClientRect();
      const fromMiddle = e.detail === 0 || !!art;
      burst(fromMiddle ? r.left + r.width / 2 : e.clientX, fromMiddle ? r.top + r.height * 0.6 : e.clientY, narrow ? 40 : 56);
      flare();
      navigator.vibrate?.(10);
    })
  );
}
