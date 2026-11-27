# Wedding Invitation: Reconstruction Blueprint (Phase 5 report)

- **Reference:** https://kalyana-mandapam.invitestory.in/ ("Meghana ❤ Karthik — Shubha Muhurtham")
- **Inspected:** 2026-11-27 with REA 6.10.1 (`rea-agents`, CDP provider) attached to a dedicated Chrome 158 profile on `127.0.0.1:9222`. Supplemented by a static read of the production bundle and a separate headless-Chrome measurement pass.
- **Status:** investigation and specification complete. **No implementation has started.**

| Doc | Contents |
|---|---|
| [design-spec.md](design-spec.md) | Palette, type scale, surfaces, imagery, layering, spacing, reference defects |
| [page-structure.md](page-structure.md) | Architecture, recovered source tree, data model, section inventory, accessibility tree |
| [interaction-spec.md](interaction-spec.md) | Load sequence, every control and the URLs it builds, gaps to fix |
| [animation-spec.md](animation-spec.md) | Hero timeline, ambient loops, petal maths, reveals, countdown roll, Lenis |
| [responsive-spec.md](responsive-spec.md) | Breakpoints, measured heights at 390/768/1440, overflow bugs, rebuild rules |
| [asset-inventory.csv](asset-inventory.csv) | 20 files plus 3 "not present / not downloaded" rows, with URL, MIME type, dimensions, bytes, sha256 |
| [asset-source-map.md](asset-source-map.md) | Discovery method, usage and rebuild treatment for each asset |
| [asset-licensing-notes.md](asset-licensing-notes.md) | What can and can't ship |
| `screenshots/` | REA viewport capture plus 8 mobile scroll states, 6 intro frames, and tablet/desktop contact sheets |
| `evidence/` | REA `inspect_web_page` JSON, REA accessibility text dump, headless layout/perf report |

---

## 1. Overall architecture (reference)

- A client-rendered **React 19.2.3 SPA** built by Vite, with Tailwind (plus an unused shadcn/ui layer), **Framer Motion**, **Lenis 1.3.25** and Lucide.
- One route. The HTML is an empty `#root`.
- Six section components sit under a fixed petal overlay.
- All content is hard-coded in a config object, which makes it a template ("PER-CUSTOMER" comments in `index.html`).
- Hosting is on Cloudflare. Illustrations come from `media.invitestory.in`, fonts from Google, the map from OSM.

**Cost of that architecture** [MEAS, cold mobile]: about **1.86 MB** transferred, **FCP 1.65 s**, and illustrations not loaded until about 1.9 s. In order of impact:
1. Nothing renders until the 408 KB JS bundle has run.
2. Fonts are chained through an `@import`.
3. Images are 1536px originals with no `srcset`.

## 2. Section inventory

1. **Petal overlay** (global, fixed)
2. **Hero:** garland, blessing, "Wedding / MUHURTHAM", names, couple in mandapam, details card with Add to Calendar, scroll cue
3. **Countdown:** maroon band with 4 rolling tiles
4. **The Invitation:** families, wording, names card
5. **The Celebrations:** event card(s) with Google and ICS buttons
6. **The Venue:** sepia OSM map, Get Directions, "Bless us…"
7. **Footer:** marquee, outline names, closing words, sticky couple and mandapam, credits

**Not present:** envelope or opening gate, music, gallery, RSVP, Lottie or video.

## 3. Asset extraction results

20 files saved under `assets/`. The 9 files the site loads total 1.42 MB; the other 11 are icons re-serialised from the bundle.

- **backgrounds/**
  - `texture-bg.webp` (1024×1536, 92.8 KB)
- **illustrations/** (all with alpha)
  - `garland-top.webp` (1536×1024, 568 KB)
  - `couple.webp` (1024×1536, 290 KB)
  - `mandap-footer.webp` (1536×1024, 298 KB)
- **images/**
  - `og-image.jpg` (1200×630, 63 KB)
- **fonts/** (latin subsets)
  - Jost variable (26.6 KB)
  - Marcellus (14.3 KB)
  - Great Vibes (29.6 KB)
- **icons/**
  - `favicon.ico`
  - 10 Lucide SVGs
  - 1 custom ornament SVG
- **animations/** and **audio/** are empty, because nothing like that exists on the site (verified; a README in each says so).

**Licensing:** fonts (OFL), Lucide (ISC) and OSM (ODbL, with attribution) are reusable. **The illustrations, texture, favicon and OG image are not licensed for us and must not ship.** robots.txt says `use=reference, ai-train=no`.

## 4. Interaction and animation breakdown (summary)

- **Load:** the hero is staggered over 0 → 1.25 s with `cubic-bezier(.22,1,.36,1)`:
  - garland drops 40px
  - text fades up 18px
  - names scale up from .94
  - art and card rise 24px
  - scroll cue at 2 s
- **Ambient:**
  - garland sway ±1.4° (7s, alternate)
  - couple float 10px (6s)
  - countdown glow pulse (4.5s)
  - marquee (26s)
  - 14 deterministic CSS petals in the left and right edge bands (9–16 s falls)
- **Scroll:** a fade-up reveal (28px, 0.85 s, once, −60px margin) with per-block delays of 0–0.25 s. Lenis smooth wheel (lerp 0.09). The footer couple is a sticky bottom layer across a 162svh footer.
- **Countdown:** 1 s tick, digit roll ±18px over 0.35 s.
- **Controls:**
  - Google Calendar template link
  - client-side ICS download
  - Google Maps text-search link
  - OSM iframe
  - Instagram credit

## 5. Technical implementation recommendation (decided)

The brief is **instant load, zero perceived latency**. Nothing on this page needs a runtime framework: every animation is either a CSS keyframe or a one-shot reveal. So:

**Astro 5 (static output) + vanilla TypeScript + plain CSS. No React, Framer Motion, GSAP or Lenis at runtime.**

Astro builds on Vite, gives component and data-driven authoring (events array, couple config), and outputs plain pre-rendered HTML with **zero JS by default**.

| Concern | Reference | Rebuild |
|---|---|---|
| First paint | waits for 408 KB JS | **HTML is pre-rendered, critical CSS inlined**, so it paints on the first round trip |
| JS shipped | 408 KB (134 KB gz) | **≈ 2–3 KB**: countdown, IntersectionObserver reveals, ICS builder, map tap-to-load |
| Animations | Framer Motion | **CSS keyframes** with identical timings and easing. Reveals toggle a class from one IntersectionObserver. Countdown roll uses a CSS transition on a 2-slot digit stack. |
| Smooth scroll | Lenis | **Native scroll.** Lenis costs main-thread time on low-end Android and fights iOS; the effect is nearly invisible on phones. |
| Fonts | Google `@import` chain | **Self-hosted, subset to used glyphs** (script ≈ 8–12 KB), `<link rel=preload>` for the two hero fonts, `font-display: swap` plus `size-adjust` fallbacks (no layout shift). Add a **subset Telugu font** (e.g. Noto Serif Telugu, only the ~25 glyphs used). |
| Images | 1536px WebP originals, ~1.15 MB | **AVIF with WebP fallback via `<picture>` + `srcset` (480/768/1080w)**, transparent margins trimmed. Hero couple and garland get `fetchpriority=high` + preload. Everything else is `loading=lazy`. Target ≤ 140 KB for above-the-fold art on mobile. |
| Image pop-in | none (blank until loaded) | Tiny inline blurred placeholders (LQIP, about 300 B each) or dominant-colour boxes with fixed `aspect-ratio`. **CLS = 0.** |
| Paper texture | 93 KB image ×4 | A small tileable AVIF (≤ 20 KB) as a CSS background, or an SVG noise filter (0 KB) |
| Map | OSM iframe at load | Static styled map image (or SVG) with a "Tap to open map" button; load the iframe only on tap |
| Third parties at load | Google Fonts, media CDN, OSM, Cloudflare RUM | **None.** Everything is same-origin. |
| Reduced motion | ignored | `@media (prefers-reduced-motion: reduce)` turns off loops and reveals |
| Hosting | — | Cloudflare Pages or Netlify: Brotli, HTTP/3, `Cache-Control: immutable` on hashed assets. Optional service worker for repeat opens. |

**Performance budget (mobile, Slow-4G profile):**
- HTML + inline CSS ≤ 20 KB
- critical fonts ≤ 45 KB
- above-the-fold images ≤ 140 KB
- JS ≤ 5 KB
- FCP < 0.8 s, LCP < 1.5 s, CLS 0, TBT ≈ 0
- Lighthouse mobile performance ≥ 98

This will be verified with Lighthouse and WebPageTest after the build.

## 6. Unavailable resources and unresolved questions

**Unavailable or incomplete evidence:**
- The REA capture is attach-window only: activity before attachment, and the network/console from the initial page load, weren't observable through REA. The headless Performance API filled that gap.
- One resource stayed excluded by REA's origin policy, probably an OSM subresource or the Cloudflare beacon.
- The Framer Motion version isn't in the bundle. Its default transition values for the blessing and scroll cue are inferred.
- Not verified on real devices: Lenis on iOS, ICS download in iOS Safari and in-app webviews, sticky-layer smoothness on low-end Android (see interaction-spec).

**Questions for you before implementation:**
1. **Artwork:** do you have your own couple illustration, garland and mandapam art? If not, should I build with clearly marked placeholders?
2. **Content:** couple names, families, date and muhurtham time, venue and coordinates, Telugu text, and whether there are more events (Haldi, Pellikuthuru, Reception…).
3. **Extras that the reference lacks:**
   - background music toggle
   - photo gallery
   - RSVP
   - WhatsApp share
   - post-event "Just married" state

   Each one adds weight. Music in particular should only load after a tap.
4. **Language:** English with Telugu accents (as in the reference), or a full Telugu/English toggle?
