# Design Spec — Telugu "Wedding Muhurtham" invitation

Reference: `https://kalyana-mandapam.invitestory.in/` (inspected 2026-11-27).

## Evidence legend

Every statement is tagged with where it came from:

| Tag | Meaning |
|---|---|
| **[REA]** | Observed through REA's passive CDP inspection (`inspect_web_page`, `capture_web_screenshot`). Raw output is in `evidence/`. |
| **[SRC]** | Read directly from the site's public production bundle (`index-BcS--ptf.js`, `index-yVHCWpVH.css`). These are the exact values the site ships. |
| **[MEAS]** | Measured with `getComputedStyle` / `getBoundingClientRect` in a separate headless Chrome (not REA). Saved in `evidence/headless-layout-report.json`. |
| **[INF]** | Inferred by me. Not directly observed. |

---

## 1. Concept

[INF] A single, long, mobile-first scrolling page styled as a traditional South-Indian (Telugu) *kalyana mandapam* invitation:

- marigold toran garland across the top
- warm handmade-paper background
- maroon and antique-gold palette
- a cartoon couple (groom playing a *dolu* drum, bride playing a *sannai* / nadaswaram) under a golden mandapam
- marigold petals drifting down

The tone is festive and devotional. Each section opens with a Ganesha invocation or a small Telugu eyebrow label.

There is **no envelope, no "open invitation" gate, no music, no gallery and no RSVP** [SRC: none of these exist in the bundle] [REA: none in the DOM or accessibility tree].

## 2. Colour palette [SRC]

| Token (suggested name) | Hex | Used for |
|---|---|---|
| `paper` | `#f7efdb` | page background, `<meta theme-color>`, Events gradient ends |
| `paper-deep` | `#f1e2c2` | Events gradient middle |
| `paper-shade` | `#e8d5ac` | footer bottom wash (60% opacity) |
| `paper-glow` | `#e0c58f` | gradient behind the sticky footer couple (70% opacity) |
| `ivory` | `#fdf8ea` | card fill (`#fdf8ead1` ≈ 82% opacity), button text, outer card ring |
| `cream` | `#f3e3c3` | text on maroon |
| `maroon-900` | `#5a1010` | countdown gradient end |
| `maroon-800` | `#6d1717` | countdown middle, button gradient end, `.gold-num` gradient end |
| `maroon-700` | `#7b1e1e` | script headings, countdown start |
| `maroon-600` | `#8c2323` | blessing text, icons, accents, primary buttons |
| `gold-700` | `#9a6b1f` | eyebrow labels, "MUHURTHAM", gold button gradient end, outline text |
| `gold-500` | `#b98a2f` | hairlines, card borders, ❤ glyph, ornaments |
| `gold-400` | `#c99327` | gold button gradient start |
| `gold-300` | `#d9b36a` | hairline highlight, countdown eyebrow, glow blob |
| `ink` | `#3d2b1f` | primary body/display text |
| `ink-soft` | `#5a4632` | paragraph copy |
| `ink-muted` | `#6b543a` | secondary copy, addresses |
| petal 1/2/3 | `#e8961c`, `#d97706`, `#e5b32c` | falling petals |
| selection | `#b98a2f` at 35% (`#b98a2f59`) | `::selection` background |

## 3. Typography [SRC + MEAS]

| Role | Family | Weights | Notes |
|---|---|---|---|
| Script (`font-script`) | **Great Vibes** | 400 | All h1/h2 headings, names, "Bless us…" |
| Display (`font-display`) | **Marcellus** | 400 (600 is synthesised for the countdown and outline names) | Uppercase labels, dates, venue name |
| Body (`font-body`, default) | **Jost** | 300/400/500/600, plus italic 400 requested | Body copy and buttons. Only one variable woff2 file (latin) was actually downloaded [REA]. |
| Telugu | *none loaded* | — | Falls back to the system Telugu font (macOS: Kohinoor/Telugu Sangam MN, Android: Noto Sans Telugu). **[INF] It renders differently on each OS, so a subset Telugu web font is recommended.** |

Fonts load through a CSS `@import` of Google Fonts with `display=swap` [SRC]. That creates a render-blocking chain: CSS → Google CSS → woff2 [MEAS: Google CSS finished at 938 ms; FCP was 1652 ms on a cold mobile load].

### Type scale (mobile 390 px) [MEAS/SRC]

| Element | Size | Tracking | Line-height | Colour |
|---|---|---|---|---|
| Hero blessing `॥ శ్రీ మహాగణాధిపతయే నమః ॥` | 13px | 0.18em | 1.5 | `#8c2323` |
| Hero Telugu eyebrow `శుభ ముహూర్తం` | 11px uppercase | 0.42em | — | `#9a6b1f` |
| H1 "Wedding" (script) | `19vw` → 74.1px at 390 (`sm:` 96px / `text-8xl`) | normal | 1.05 | `#7b1e1e` |
| H1 sub "MUHURTHAM" (display) | `7.5vw` → 29.25px (`sm:` 30px) | 0.3em | — | `#9a6b1f` |
| Hero names (script) | `11vw` → 42.9px (`sm:` 60px) | — | 1 | `#3d2b1f`; ❤ is Marcellus `6vw` `#b98a2f` |
| Section eyebrow (Telugu) | 11px uppercase | 0.42em | — | `#9a6b1f` (`#d9b36a` on maroon) |
| Section H2 (script) | 48px (`text-5xl`) | — | 1 | `#7b1e1e` (`#f3e3c3` on maroon) |
| Card label (e.g. SUNDAY / VENUE) | 12px uppercase Marcellus | 0.35em | — | `#3d2b1f` |
| Card date | 18px uppercase Marcellus | 0.14em | — | `#3d2b1f` |
| Countdown digits | 30px (`sm:` 36px) Marcellus 600, tabular | — | 36px | gradient text `#8c2323→#6d1717` |
| Countdown unit label | 9px (`sm:` 10px) uppercase | 0.25em | — | `#9a6b1f` |
| Body copy | 15px | wide (0.025em) | relaxed (1.625) | `#5a4632` |
| Buttons | 12px (event buttons 10.5px) uppercase 600 | 0.22em (0.14em) | — | — |
| Footer outline names | `13.5vw` (`sm:` 10vw) Marcellus 600 uppercase, tracking-tight | −0.025em | 1 | transparent fill + 1.2px stroke `rgba(154,107,31,.6)` at 70% opacity |
| Fine print | 9–10.5px uppercase | 0.25–0.4em | — | `#6b543a` |

## 4. Surfaces and decorative primitives [SRC]

```css
.card-frame {               /* the signature "double-bordered paper card" */
  background: #fdf8ead1;
  border: 1px solid rgba(185,138,47,.45);
  box-shadow: 0 0 0 4px #fdf8ea80,      /* ivory mat */
              0 0 0 5px #b98a2f47,      /* outer gold hairline */
              0 18px 40px -18px #5a340c59; /* soft drop */
  backdrop-filter: blur(2px);
}
.hairline-gold { height:1px; background:linear-gradient(90deg,transparent,#b98a2f 30%,#d9b36a 50%,#b98a2f 70%,transparent); }
.gold-num { background:linear-gradient(180deg,#8c2323,#6d1717); background-clip:text; color:transparent; }
.text-outline-gold { color:transparent; -webkit-text-stroke:1.2px rgba(154,107,31,.6); }
```

- Card radii: `rounded-2xl` (16px) for the main cards and `rounded-xl` (12px) for countdown tiles.
- Pill buttons are `rounded-full`. Two variants:
  - **Gold primary:** `linear-gradient(#c99327→#9a6b1f)`, text `#fdf8ea`, shadow `0 10px 24px -10px rgba(154,107,31,.7)`.
  - **Maroon primary:** `#8c2323→#6d1717`, text `#f3e3c3`, shadow `0 10px 24px -10px rgba(109,23,23,.7)`.
- Outline pill: `1px #b98a2f` at 60% border, `#fdf8ea` at 70% fill, `#9a6b1f` text.
- Ornament divider: a 64px hairline, then a 20px gold "sparkle-drop" SVG, then another 64px hairline (`assets/icons/ornament-sparkle-drop.svg`).
- Hero vignette: `radial-gradient(ellipse at center, transparent 45%, rgba(120,72,20,.14) 100%)`.
- Map tint: `filter: sepia(.28) saturate(.85) contrast(.95)`, plus an inset 1px ring `#9a6b1f` at 30%.

## 5. Imagery [REA + SRC]

| Asset | Role | Natural size | Rendered (mobile 390) |
|---|---|---|---|
| `texture-bg.webp` | Paper texture with faint paisley watermarks. Used as an `<img object-cover>` behind Hero (100%), Invitation (80%), Venue (70%) and Footer (100%) | 1024×1536, opaque | full section |
| `garland-top.webp` | Marigold toran with banana/mango leaves, transparent | 1536×1024 | `w-[135%]` → 531×358, overflowing on both sides, top −4px; `sm:w-full` |
| `couple.webp` | Illustrated couple, transparent | 1024×1536 | Hero: `w-[58%] max-w-[250px]` → 198×298. Footer: `w-[68%] max-w-[330px]` → 265×398 |
| `mandap-footer.webp` | Golden carved mandapam with drapes and flower strings, transparent with large empty margins | 1536×1024 | Hero: `w-[128%]` → 438×292. Footer: `w-[128%]`, `sm:w-[105%]` |
| OSM iframe | Map, sepia-tinted | — | `h-64` (256px) inside a card with `p-2` |

[INF] The illustrations look AI-generated in a consistent "cute caricature" style. The texture has a lighter rectangle baked into its bottom-left corner (visible in `screenshots/` and the texture preview). Don't reproduce this artifact.

## 6. Layering (z-order) [SRC]

From back to front:

1. section texture `<img>`
2. vignette/gradient overlays
3. section content (`relative`)
4. garland (`z-10`)
5. hero content (`z-20`)
6. **Petals overlay, `position:fixed; inset:0; z-30; pointer-events:none`** (above all content, including buttons, but it doesn't block clicks)
7. Footer credits (`z-30`)
8. Footer sticky couple layer (`z-20`)

## 7. Spacing system [SRC]

- Page gutter is `px-6` (24px).
- Content column is `max-w-md` (448px), centred, on **every** breakpoint. The design never widens for desktop.
- Section vertical rhythm is `py-20` (80px). Venue uses `pt-20 pb-60` (80px / 240px) to make room for the sticky footer couple.
- Heading stack: eyebrow → `mt-2` H2 → `mt-5` hairline (or ornament `my-6`) → content `mt-8`/`mt-10`.
- Cards use `px-6 py-6` (Hero/Events) or `py-7` (Invitation names card). Gaps inside cards are `gap-1.5`, with dividers at `my-5`.

## 8. Defects observed in the reference (don't copy)

1. **Sticky footer couple overlaps Venue copy.** On mobile, "Bless us with your presence" is partly covered by the couple (`screenshots/mobile-390-scroll-04.png`). On desktop the `105vw`-wide mandapam covers the map and the "Get directions" button (`screenshots/sheet-desktop.png`).
2. **Footer outline names overflow.** "MEGHANA ♥ KARTHIK" is 546px wide in a 390px viewport and gets clipped to "GHANA ♥ KART" [MEAS].
3. **Telugu has no web font**, so it renders inconsistently across operating systems.
4. **No `prefers-reduced-motion` handling** in the site CSS. Petals, sway, float, the marquee and Lenis all run regardless of the setting [SRC].
5. **OG tags point to `https://YOUR-SITE.netlify.app/`** (template placeholder left in place) [SRC: index.html], so link previews won't show an image.
6. **The countdown has no "after the event" state.** It clamps to `00 00 00 00` [SRC: `Math.max(0, …)`].
7. **Unused shadcn/ui CSS** (accordion and caret keyframes, tokens) ships in the 88 KB stylesheet [SRC].
