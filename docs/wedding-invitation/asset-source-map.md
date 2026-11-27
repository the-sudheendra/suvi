# Asset Source Map

How each asset was discovered, where it's used, and how the rebuild should treat it. File-level metadata (MIME type, dimensions, size, sha256) is in [asset-inventory.csv](asset-inventory.csv).

## Discovery method

1. **REA `inspect_web_page`**, first with the default same-origin policy, then with these origins explicitly allowed: `media.invitestory.in`, `fonts.googleapis.com`, `fonts.gstatic.com`, `www.openstreetmap.org`, `tile.openstreetmap.org`. This recorded 10 resources. 1 resource stayed excluded by origin policy (most likely the OSM iframe's own subresources or the Cloudflare beacon) [REA: `evidence/rea-inspect-web-page.json`].
2. **Static read of the bundle** for every URL literal: 4 image URLs, the Google Fonts `@import`, the OSM embed, plus the Google Calendar, Maps and Instagram link builders.
3. **Probes** of paths referenced in `index.html` (`/assets/og-image.jpg`, which exists) and the browser default `/favicon.ico` (exists). `/favicon.svg` returned 404.
4. **Headless Performance API** listed the runtime requests, adding `static.cloudflareinsights.com/beacon.min.js` and `/cdn-cgi/rum` (analytics, not assets).

All downloads went through `curl` with a generic `asset-inventory/1.0` user agent, one request per file, no auth, no cookies and no retries. The page/JS/CSS reference fetch used a desktop Chrome UA string. Files were saved byte-for-byte, with no re-encoding.

## Map

| Local file | Source | Used in (component → element) | Rebuild treatment [INF] |
|---|---|---|---|
| `assets/backgrounds/texture-bg.webp` | `kalyana-mandapam.invitestory.in/assets/` (same origin) | `Hero`, `Invitation` (80%), `Venue` (70%), `Footer` → absolute `<img object-cover>` | **Replace** with an original paper texture, ideally a small tileable texture (≤ 25 KB AVIF) used as a CSS background, or a CSS/SVG `feTurbulence` grain (0 KB). |
| `assets/illustrations/garland-top.webp` | `media.invitestory.in/kalyana-mandapam/assets/` | `Hero` → swaying toran | **Replace** with your own artwork. Ship AVIF and WebP at 640/1024/1536w via `srcset`, and trim it. |
| `assets/illustrations/couple.webp` | `media.invitestory.in/...` | `Hero` and `Footer` sticky layer | **Replace** with your own couple illustration (this one depicts the reference couple). Ship as AVIF/WebP with `srcset`. |
| `assets/illustrations/mandap-footer.webp` | `media.invitestory.in/...` | `Hero` and `Footer` sticky layer | **Replace** or license. Crop the transparent margins (≈30% of the canvas) before encoding. |
| `assets/images/og-image.jpg` | same origin | (intended) OG/Twitter preview | **Replace.** Generate one from your own couple art at 1200×630. |
| `assets/icons/favicon.ico` | same origin | Browser tab | **Replace** with your own monogram favicon/SVG. |
| `assets/fonts/*.woff2` | `fonts.gstatic.com` | Global type | **Reuse is permitted** (SIL OFL). Self-host and subset to the glyphs you use. |
| `assets/icons/lucide-*.svg` | Inline in the JS bundle (Lucide library) | Buttons and cards | **Reuse is permitted** (Lucide ISC licence). Inline only the 7 icons you use. |
| `assets/icons/ornament-sparkle-drop.svg` | Inline in the JS bundle (custom path) | Invitation divider | [INF] A trivial geometric shape, but authored by the site owner. Draw your own ornament. |
| OSM embed (not downloaded) | `openstreetmap.org` | `Venue` map | Use a static map image or tap-to-load iframe, and keep the "© OpenStreetMap contributors" attribution. |

## Not present (checked)

- **Audio / music:** no `<audio>`, `new Audio`, or `.mp3/.m4a/.ogg` in the bundle, and no media requests [SRC + REA].
- **Lottie / video / animated images:** none [SRC + REA]. All motion is CSS keyframes plus Framer Motion.
- **Gallery photos:** none.
- **Source maps:** none declared (`source_map_url: null`) [REA].
