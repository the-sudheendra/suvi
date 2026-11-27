# Animation Spec

Tags: [REA] · [SRC] · [MEAS] · [INF]. See [design-spec.md](design-spec.md#evidence-legend).

The shared easing is `cubic-bezier(0.22, 1, 0.36, 1)` [SRC], an "easeOutQuint-like" curve. Below it's called **`--ease-out`**.

## 1. Hero entrance timeline (on page load, runs once) [SRC]

All values come from the Framer Motion `initial`/`animate`/`transition` props. The clock starts at React mount, which happens only *after* the JS bundle has loaded and run.

| t (s) | Element | From → To | Duration | Ease |
|---|---|---|---|---|
| 0.00 | Garland | `y:-40, opacity:0` → `y:0, opacity:1` | 1.4 | `--ease-out` |
| 0.50 | Blessing line | `opacity 0 → 1` | 1.0 | default (Framer `easeOut`-like) [INF] |
| 0.70 | Eyebrow + H1 "Wedding / Muhurtham" | `y:18, opacity:0` → `0, 1` | 0.9 | `--ease-out` |
| 1.00 | Names row | `scale:.94, opacity:0` → `1, 1` | 1.0 | `--ease-out` |
| 1.10 | Mandapam + couple block | `y:24, opacity:0` → `0, 1` | 1.0 | `--ease-out` |
| 1.25 | Details card | `y:24, opacity:0` → `0, 1` | 0.9 | `--ease-out` |
| 2.00 | Scroll cue | `opacity 0 → 1` | Framer default (~0.3s) [INF] | default |

Everything has settled by about **2.35 s** after mount.

Frame captures (`screenshots/sheet-mobile-intro.png`), measured from navigation start in headless Chrome [MEAS]:
- **100 ms:** garland and heading visible, names still hidden, couple not visible.
- **500 ms onward:** the full hero is visible.

## 2. Continuous ambient loops [SRC]

| Class | Keyframes | Duration / timing | Applied to |
|---|---|---|---|
| `.anim-sway` | `rotate(-1.4deg) → rotate(1.4deg)`, `transform-origin: top center` | 7s ease-in-out infinite **alternate** | Hero garland |
| `.anim-float` | `translateY(0) → (-10px) → (0)` | 6s ease-in-out infinite | Couple (hero and footer) |
| `.anim-glow` | `opacity .5, scale 1 → opacity .9, scale 1.06 → back` | 4.5s ease-in-out infinite | Countdown glow blob |
| `.anim-scroll-cue` | `0%: y0, opacity 1 → 70%: y10px, opacity 0 → 100%: y0, opacity 0` | 1.8s ease-out infinite | Chevron under "SCROLL" |
| `marquee` | `translate(0) → translate(-50%)` | 26s linear infinite | Footer hashtag strip (2 identical copies, `w-max`) |

## 3. Petals

[SRC] `Petals.tsx`, 14 petals in a fixed overlay above all content (`z-30`, `pointer-events:none`).

Each petal is a `<span>`:
- `width: size`, `height: size × 1.25`
- `border-radius: 60% 40% 55% 45% / 70% 65% 35% 30%`
- `box-shadow: 0 1px 2px rgba(120,60,0,.25)`
- `background: radial-gradient(circle at 35% 30%, colorA, colorB)`

The parameters are deterministic, with index `c` running 0–13:

```
left     = (c*97 + 13) % 100   (%)
delay    = -((c*1.37) % 9)     (s; negative, so petals are already mid-fall on load)
duration = 9 + (c*2.13) % 7    (s)
size     = 9 + (c*5) % 9       (px)
colour   = palette[c%3] → palette[(c+1)%3]   palette = #e8961c, #d97706, #e5b32c
```

| # | left | delay | duration | size (w×h px) | gradient |
|---|---|---|---|---|---|
| 0 | 13% | 0s | 9.00s | 9×11.25 | #e8961c→#d97706 |
| 1 | 10% | -1.37s | 11.13s | 14×17.5 | #d97706→#e5b32c |
| 2 | 7% | -2.74s | 13.26s | 10×12.5 | #e5b32c→#e8961c |
| 3 | 4% | -4.11s | 15.39s | 15×18.75 | #e8961c→#d97706 |
| 4 | 1% | -5.48s | 10.52s | 11×13.75 | #d97706→#e5b32c |
| 5 | 98% | -6.85s | 12.65s | 16×20 | #e5b32c→#e8961c |
| 6 | 95% | -8.22s | 14.78s | 12×15 | #e8961c→#d97706 |
| 7 | 92% | -0.59s | 9.91s | 17×21.25 | #d97706→#e5b32c |
| 8 | 89% | -1.96s | 12.04s | 13×16.25 | #e5b32c→#e8961c |
| 9 | 86% | -3.33s | 14.17s | 9×11.25 | #e8961c→#d97706 |
| 10 | 83% | -4.70s | 9.30s | 14×17.5 | #d97706→#e5b32c |
| 11 | 80% | -6.07s | 11.43s | 10×12.5 | #e5b32c→#e8961c |
| 12 | 77% | -7.44s | 13.56s | 15×18.75 | #e8961c→#d97706 |
| 13 | 74% | -8.81s | 15.69s | 11×13.75 | #d97706→#e5b32c |

[INF] Because of the `97·c mod 100` stepping, petals fall only in the **left 1–13% and right 74–98% bands**, keeping the centre text clear. This is consistent with every screenshot. Keep this property.

`@keyframes petal-fall`, linear, infinite:

```
0%   translate3d(0,-8vh,0)     rotate(0)      opacity 0
8%                                            opacity .9
50%  translate3d(3.5vw,46vh,0) rotate(180deg)
92%                                           opacity .85
100% translate3d(-2vw,104vh,0) rotate(340deg) opacity 0
```

## 4. Scroll-triggered reveals [SRC]

`Reveal.tsx` wraps blocks in `motion.div`:
- `initial {opacity:0, y:28}` → `whileInView {opacity:1, y:0}`
- `viewport {once:true, margin:"-60px"}` (it triggers when the element is 60px inside the viewport)
- `transition {duration:.85, delay, ease:--ease-out}`

| Section | Block | delay |
|---|---|---|
| Countdown | heading group | 0 |
|  | tiles | 0.15 |
|  | date line | 0.25 |
| Invitation | heading + ornament | 0 |
|  | invite copy | 0.10 |
|  | names card | 0.20 |
| Events | heading | 0 |
|  | event card *i* | 0.08 × i |
| Venue | heading | 0 |
|  | map + button | 0.12 |
|  | "Bless us" block | 0.20 |

The Hero and Footer don't use Reveal. Footer content is static, apart from the marquee and floats.

## 5. Countdown digit roll [SRC]

- Updates every `setInterval(1000)`, computed as `max(0, target − now)`, so it clamps to zero after the event.
- Each tile wraps its 2-digit string in `AnimatePresence mode="popLayout" initial={false}`. The value is the key, so when it changes:
  - the outgoing digit exits to `y:-18, opacity:0`
  - the incoming digit enters from `y:18, opacity:0` to `y:0, opacity:1`
  - duration 0.35s, `easeOut`
- The tile window is `h-9` (`sm:h-11`) with `overflow:hidden`, so the digits roll vertically.

## 6. Smooth scrolling [SRC]

- **Lenis** `{ lerp: 0.09, smoothWheel: true }` with a manual rAF loop. It's destroyed on unmount.
- `html { scroll-behavior: auto }`.
- [INF] Lenis affects only wheel and trackpad input. On touch devices, native scrolling is kept (Lenis default `syncTouch:false`).

## 7. Micro-interactions [SRC]

- All buttons and links: `transition-transform active:scale-95`.
- Instagram credit link: colour moves from `#9a6b1f` at 80% to 100% on hover.
- No hover states on cards. No cursor effects. No parallax beyond the sticky footer layer.

## 8. Reduced motion

[SRC] The site's own CSS has **no `prefers-reduced-motion` rules**. Framer Motion respects it only if `MotionConfig reducedMotion="user"` is set, and it isn't.

[INF] Requirement for the rebuild:
- Disable petals, sway, float, glow and marquee.
- Turn reveals into instant opacity changes.
- Keep the countdown, but without the roll.
