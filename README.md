# సుధీంద్ర ♥ విధాత్రి — వివాహ ఆహ్వానము

A single-page Telugu wedding invitation. It's a static Astro site built for an instant load: pre-rendered HTML, inline CSS, about 2 KB of inline JS, and self-hosted subset fonts. The design is reconstructed from the reference spec in [docs/wedding-invitation/](docs/wedding-invitation/README.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server (full fonts, no optimisation) |
| `npm run build` | Production build to `dist/`. Runs Astro, then subsets fonts to the glyphs actually on the page. |
| `npm run preview` | Serve `dist/` locally |
| `npm run verify:fonts` | Checks that the subset fonts render pixel-identically to the full fonts in Chromium (HarfBuzz) and WebKit (CoreText, as on iPhone). Run after every content change. |
| `npm run art` | Re-encodes the artwork in `assets/` into AVIF/WebP sizes in `public/art/` and updates `src/data/art.json` |
| `ART_ONLY=couple,couple2 npm run art` | Same, for just those images (everything else stays byte-identical) |

## Editing content

All text, dates and places live in **`src/data/invitation.ts`**. Calendar files (`/muhurtham.ics`, `/vindu.ics`), Google Calendar links, directions and the countdown are all generated from it.

After any text change, run `npm run build && npm run verify:fonts`. Fonts are subset to the exact text, so this confirms nothing is missing.

## Artwork

The page uses the reference site's artwork: garland, mandapam, couple, paper texture, ornament, favicon and OG image.

The two couple illustrations are encoded at higher quality than the rest (`hq` in `scripts/optimize-art.mjs`: q68 vs q52, a light sharpen after downscaling, sizes up to their native width) and are marked `crisp` in `Pic.astro`, so 3x phones get a true 3x image instead of the downsized one the other art uses. A 3x phone downloads ~66 KB for the hero couple and ~190 KB for the footer couple (lazy-loaded).

To replace any piece, put the new file in `assets/` under the same name and run `npm run art`. Transparent PNG or WebP works for the illustrations.

- `assets/illustrations/suvi_pic.png` is the couple illustration. Its fake checkerboard background is converted to real transparency automatically by `npm run art`.
- `public/audio/wedding-song.m4a` is the background song (AAC, loops). It plays after the guest's first tap, or via the ♪ button, and isn't downloaded before then.
- `public/og.jpg` is the WhatsApp/Facebook preview image, 1200×630.

## The cinematic layer

Added on top of the original design, each piece only where it improves on a simpler technique:

| Piece | Where | Technique | Why not something simpler |
|---|---|---|---|
| Marigold / rose petals, showers | `src/scripts/blessings.ts` | Raw WebGL2, one instanced draw call | Real 3D tumbling, depth of field, light and scroll parallax in depth. CSS can't do this. |
| Parallax of garland, mandapam, couple | `src/scripts/depth.ts` + `.hero .toran__drop … translate` in `global.css` | CSS `translate` driven by 3 variables | The artwork is already layered; no 3D scene is needed. |
| Lamp-light halo, glints on the gold | `.halo`, `Glints.astro` | CSS | Static art + a little light. |
| Kolam mandala, temple borders | `.kolam`, `.temple` | SVG generated in `index.astro`, CSS stroke-draw | Zero JS. |
| Invitation corner flourishes | `.invite__corner` | CSS stroke-draw | Zero JS. |
| "Skip the intro" | `.stage__skip` | Button | Returning guests shouldn't wait 10 s. |

**Why not Three.js?** The smallest useful Three.js renderer (WebGLRenderer + instancing + ShaderMaterial) is ~130 KB gzipped. This whole page is ~250 KB. The petals are one quad drawn many times, so the shader is written directly: ~5 KB gzipped, loaded after the page has loaded. Reach for Three.js if a real 3D model (glTF) is ever added.

**Moments:** the petals fall during the intro; a shower begins the instant the card lands; reaching the footer showers the couple; tapping the couple (or "Shower your blessings") throws a burst from where you tapped.

**Safety nets** (all in `blessings.ts`): no WebGL2 → the original CSS petals stay; `prefers-reduced-motion` → no WebGL, no parallax, the kolam and corners show fully drawn; a slow device (average frame > 38 ms) halves the petals, and if still slow (> 45 ms) it removes itself and the CSS petals return. Petals dim over the central text column. `?softgl` in the URL lets headless/software browsers run the shader for testing.

## The envelope and opening

Sequence (all in `index.astro` + `global.css`; sparks in `src/scripts/intro-fx.ts`):

| Time | What |
|---|---|
| 0 – 3.9 s | Unchanged: #SuVi glimpse, the names written in gold, sparkle vines |
| 4.1 – 5.2 s | The envelope arrives from depth with a small overshoot, then floats on a breathing shadow |
| 5.2 s → | The seal pulses and "Tap to open" appears. **A tap anywhere opens it now; otherwise it opens by itself after 1.5 s** (Enter/Space also work; taps before this moment are ignored) |
| open | The wax seal cracks in two with a spark burst (and a short vibration on phones) → the flap turns over in real perspective, shaded by its angle, revealing a gold-patterned lining → light spills out, rays fan out, sparks rise along the opening → the card is drawn out of the pocket → it grows to become the page → petal shower |

The envelope is CSS 3D rather than WebGL on purpose: the card is live HTML (Telugu text, responsive artwork), which can't be a WebGL texture without a screenshotting library. The stacking order matters: back → light → card → pocket → flap → seal, in one stacking context, so the card can sit *inside* the envelope. That is why the idle float uses the `translate` property and the flap has a separate hinge element (`.env__hinge`): the entrance and opening use `transform`, and the two must not fight. "Skip the intro" and `prefers-reduced-motion` behave as before.

## Deploying

The site is static and deploys to GitHub Pages on every push to `main` (`.github/workflows/deploy.yml`); `dist/` also works on any static host.

Set the public URL at build time so link previews work:

```
SITE_URL=https://your-domain.example npm run build
```

## Performance

Measured on a cold load, Slow-4G with 4× CPU throttling, 390px phone:

| | Reference site | This build |
|---|---|---|
| First contentful paint | 1.6 s | **0.37 s** |
| Largest contentful paint | 8.4 s | **1.56 s** |
| Layout shift (CLS) | 0 | **0.001** |
| Transferred | 1464 KB | **251 KB** |
| JavaScript | 408 KB | **≈2 KB inline + ≈5 KB gzipped petal/parallax module, loaded after the page** |
