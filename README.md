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
| `npm run og` | Re-renders the link-preview card `public/og-card.jpg` from `invitation.ts` and the artwork |
| `ART_ONLY=couple,couple2 npm run art` | Same, for just those images (everything else stays byte-identical) |

## Editing content

All text, dates and places live in **`src/data/invitation.ts`**. Calendar files (`/muhurtham.ics`, `/vindu.ics`), Google Calendar links, directions and the countdown are all generated from it.

After any text change, run `npm run build && npm run verify:fonts`. Fonts are subset to the exact text, so this confirms nothing is missing.

## Artwork

The page uses the reference site's artwork: garland, mandapam, couple, paper texture, ornament, favicon and OG image.

The two couple illustrations are the heart of the card, so they are shipped for clarity rather than minimum bytes (`hq` in `scripts/optimize-art.mjs`, `crisp` in `Pic.astro`). Measured at 3x zoom: a file shrunk to exactly the size it is drawn looks soft even at q90, because the browser has nothing left to downscale; a file ~1.5x larger stays crisp. So `Pic` asks the browser for 1.5x the display size, sizes go up to the artwork's native width, and the 3x-phone downsizing the other art uses is switched off. A 3x phone downloads ~127 KB for the hero couple and ~360 KB for the footer couple (lazy-loaded); lower `q` in the script if bytes matter more.

To replace any piece, put the new file in `assets/` under the same name and run `npm run art`. Transparent PNG or WebP works for the illustrations.

- `assets/illustrations/suvi_pic.png` is the couple illustration. Its fake checkerboard background is converted to real transparency automatically by `npm run art`.
- `public/audio/wedding-song.m4a` is the background song (AAC, loops). It plays after the guest's first tap, or via the ♪ button, and isn't downloaded before then.
- `public/og-card.jpg` is the WhatsApp/Facebook/X preview image, 1200×630 (`npm run og`).

## The cinematic layer

Added on top of the original design, each piece only where it improves on a simpler technique:

| Piece | Where | Technique | Why not something simpler |
|---|---|---|---|
| A few marigold / rose petals | `src/scripts/blessings.ts` | Raw WebGL2, one instanced draw call | Real 3D tumbling, soft depth of field and light. Deliberately sparse: 7 on phones, 12 on laptops (the original had 14). |
| Parallax of garland, mandapam, couple | `src/scripts/depth.ts` + `.hero .toran__drop … translate` in `global.css` | CSS `translate` driven by 3 variables | The artwork is already layered; no 3D scene is needed. |
| Lamp-light halo, glints on the gold | `.halo`, `Glints.astro` | CSS | Static art + a little light. |
| Temple-cornice edge on the countdown band | `.temple` | CSS | A thin, static gold edge. |
| Light sweeping over the countdown silk | `.sec--maroon::before` | CSS (transform + opacity) | One soft highlight every ~14 s, resting in between; static under reduced motion. |
| Invitation corner flourishes | `.invite__corner` | CSS stroke-draw | Zero JS. |

**Why not Three.js?** The smallest useful Three.js renderer (WebGLRenderer + instancing + ShaderMaterial) is ~130 KB gzipped. This whole page is ~250 KB. The petals are one quad drawn many times, so the shader is written directly: ~5 KB gzipped, loaded after the page has loaded. Reach for Three.js if a real 3D model (glTF) is ever added.

**Petals:** a few drift down, softer over the text column. They are the only thing in the engine; nothing is tapped or thrown.

**Safety nets** (all in `blessings.ts`): no WebGL2 → the original CSS petals stay; `prefers-reduced-motion` → no WebGL, no parallax; a slow device (average frame > 38 ms) halves the petals, and if still slow (> 45 ms) it removes itself and the CSS petals return. Petals dim over the central text column. `?softgl` in the URL lets headless/software browsers run the shader for testing.

## Deploying

The site is static and deploys to GitHub Pages on every push to `main` (`.github/workflows/deploy.yml`); `dist/` also works on any static host.

Link previews use the absolute `SHARE_URL` in `src/data/invitation.ts`; change it there if the site moves.

## Personalised links

`?guest=Name` (or `?g=Name`) shows "Warmly inviting Name" in the opening section. The preview card is the same for every guest.

## Performance

Measured on a cold load, Slow-4G with 4× CPU throttling, 390px phone:

| | Reference site | This build |
|---|---|---|
| First contentful paint | 1.6 s | **0.37 s** |
| Largest contentful paint | 8.4 s | **1.56 s** |
| Layout shift (CLS) | 0 | **0.001** |
| Transferred | 1464 KB | **251 KB** |
| JavaScript | 408 KB | **≈2 KB inline + ≈5 KB gzipped petal/parallax module, loaded after the page** |
