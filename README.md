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

## Editing content

All text, dates and places live in **`src/data/invitation.ts`**. Calendar files (`/muhurtham.ics`, `/vindu.ics`), Google Calendar links, directions and the countdown are all generated from it.

After any text change, run `npm run build && npm run verify:fonts`. Fonts are subset to the exact text, so this confirms nothing is missing.

## Artwork

The page uses the reference site's artwork: garland, mandapam, couple, paper texture, ornament, favicon and OG image.

To replace any piece, put the new file in `assets/` under the same name and run `npm run art`. Transparent PNG or WebP works for the illustrations.

- `assets/illustrations/suvi_pic.png` is the couple illustration. Its fake checkerboard background is converted to real transparency automatically by `npm run art`.
- `public/audio/wedding-song.m4a` is the background song (AAC, loops). It plays after the guest's first tap, or via the ♪ button, and isn't downloaded before then.
- `public/og.jpg` is the WhatsApp/Facebook preview image, 1200×630.

## Deploying

The site is static: deploy `dist/` to Cloudflare Pages, Netlify or any static host. `public/_headers` sets the cache rules on Cloudflare Pages and Netlify.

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
| JavaScript | 408 KB | **≈2 KB inline** |
