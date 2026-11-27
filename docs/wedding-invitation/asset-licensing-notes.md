# Asset Licensing Notes

> This is not legal advice. Being publicly accessible does **not** mean an asset is licensed for reuse or redistribution.

## Site-level signals (observed)

- `robots.txt` on the reference origin declares `Content-Signal: search=yes, ai-train=no, use=reference`. It also disallows a long list of AI crawlers (including ClaudeBot and anthropic-ai) for all paths.
  - This investigation was a one-off, user-directed inspection for design reference. It was not crawling or training.
  - The `use=reference` signal is consistent with using the site as a **design reference**. It isn't consistent with copying its content into a product.
- There's no licence statement, terms link or copyright notice on the page. The footer credits "Crafted with ♥ · InviteStory" and links to `@invitestory.in` on Instagram.
- No access controls, logins or anti-bot challenges were met or bypassed. All files were served with HTTP 200 to plain requests.

## Per-asset status

| Asset(s) | Likely rights holder | Licence found | Can we ship it? |
|---|---|---|---|
| `couple.webp`, `garland-top.webp`, `mandap-footer.webp`, `og-image.jpg` | InviteStory and/or their client (the couple depicted) | None | **No.** Reference only. Commission or create original artwork, or get written permission or a licence from InviteStory. The couple illustration depicts real people, so it's especially off-limits. |
| `texture-bg.webp` | InviteStory (or an unknown stock source) | None | **No.** Replace with original or properly licensed stock (CC0 paper textures are widely available), or generate procedurally. |
| `favicon.ico` | InviteStory | None | **No.** Make your own. |
| Great Vibes, Marcellus, Jost (`*.woff2`) | Their respective type designers (Google Fonts) | **SIL Open Font License 1.1** | **Yes.** Self-hosting and subsetting are allowed. Keep the OFL notice in the repo, and don't sell the fonts on their own. |
| Lucide icons (`lucide-*.svg`) | Lucide contributors | **ISC licence** (with some icons under MIT from Feather) | **Yes.** Include the licence notice. |
| `ornament-sparkle-drop.svg` | Site author | None | Treat it as **not licensed**. Draw an original ornament. |
| OpenStreetMap tiles/embed | OSM contributors | **ODbL** (data) and tile usage policy | **Yes**, with "© OpenStreetMap contributors" attribution, within OSM tile usage limits. A static image needs attribution too. |
| Texts (invitation wording, Telugu phrases) | Generic religious/traditional phrases plus the couple's own text | — | Write your own couple's wording. Standard phrases like `శ్రీ మహాగణాధిపతయే నమః` are traditional and free to use. |
| Layout, colour palette, animation timings | — | Not copyrightable as ideas, but the overall "look and feel" can raise trade-dress concerns | Reconstructing the *style* is fine. The rebuild should be original in artwork, copy and exact composition. |

## What this means for the rebuild

- The downloaded files in `assets/` are kept **only as local reference material**.
- Don't commit the InviteStory images to a public repo. Don't deploy them.
- Before implementation, decide on one of these:
  1. You have your own illustrations (preferred).
  2. I build with neutral placeholders so the art can be dropped in later.
  3. You contact InviteStory for a licence.
