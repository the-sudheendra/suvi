// Gives the layered artwork (garland, mandapam, couple) real parallax. No 3D needed: the art is
// already separate transparent layers, so each layer is nudged by a different amount with the
// CSS `translate` property (which composes with the existing sway/float animations).
//
//   desktop   the pointer
//   Android   a gentle tilt of the phone (iOS asks permission for motion; we never prompt)
//   all       scrolling past the opening section
//
// Writes only three CSS variables (--px, --py, --sy); global.css decides how far each layer moves.
// Runs only while its section is on screen, and not at all under prefers-reduced-motion.

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const hero = document.querySelector<HTMLElement>('main .hero');
  const foot = document.querySelector<HTMLElement>('.foot__art');
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const live = new Set<HTMLElement>();
  let tx = 0, ty = 0, x = 0, y = 0, sy = -1, raf = 0;

  const paint = () => {
    raf = 0;
    x += (tx - x) * 0.07;
    y += (ty - y) * 0.07;
    const s = clamp(scrollY / innerHeight, 0, 1.2);
    for (const el of live) {
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
    }
    if (hero && live.has(hero) && s !== sy) { hero.style.setProperty('--sy', s.toFixed(3)); sy = s; }
    if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) kick();
  };
  const kick = () => { if (!raf && live.size) raf = requestAnimationFrame(paint); };

  const io = new IntersectionObserver((es) => {
    for (const e of es) (e.isIntersecting ? live.add(e.target as HTMLElement) : live.delete(e.target as HTMLElement));
    kick();
  });
  [hero, foot].forEach((el) => el && io.observe(el));
  addEventListener('scroll', kick, { passive: true });

  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
      kick();
    }, { passive: true });
  } else if (matchMedia('(pointer: coarse)').matches && typeof (DeviceOrientationEvent as any)?.requestPermission !== 'function') {
    // tilt is measured against a slowly re-centring baseline, so holding the phone differently never drifts the art
    let bg: number | null = null, bb = 0;
    addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (bg === null) { bg = e.gamma; bb = e.beta; }
      bg += (e.gamma - bg) * 0.01;
      bb += (e.beta - bb) * 0.01;
      tx = clamp((e.gamma - bg) / 14, -1, 1);
      ty = clamp((e.beta - bb) / 14, -1, 1);
      kick();
    }, { passive: true });
  }
}
