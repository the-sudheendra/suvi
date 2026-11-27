# Responsive Spec

Tags: [REA] · [SRC] · [MEAS] · [INF]. See [design-spec.md](design-spec.md#evidence-legend).

## Strategy in the reference [SRC]

The design is mobile-first, with **one Tailwind breakpoint in use, `sm:` (≥ 640px)**. Everything else scales through `vw`/`svh` units. The content column is `max-w-md` (448px) at every width, so desktop is simply the phone layout centred on a wider paper background, with the illustrations scaled up.

The viewport meta is `width=device-width, initial-scale=1.0, viewport-fit=cover` [SRC]. No safe-area padding is applied, though [SRC: no `env(safe-area-inset-*)`].

## Breakpoint behaviour

| Element | < 640px | ≥ 640px (`sm:`) |
|---|---|---|
| Garland | `w-[135%]`, overflows and is clipped by `overflow-hidden` | `w-full` |
| H1 "Wedding" | `19vw` | `text-8xl` (96px) |
| "MUHURTHAM" | `7.5vw` | `text-3xl` (30px) |
| Hero names | `11vw`; ❤ `6vw` | `text-6xl` (60px); ❤ `text-3xl` |
| Hero content offset | `mt-[26svh]` | same |
| Countdown tile | `w-[4.4rem]` (70.4px), `py-3`, digits `text-3xl`, window `h-9` | `w-20` (80px), `py-4`, `text-4xl`, `h-11` |
| Countdown gap | `gap-2.5` | `gap-4` |
| Unit label | 9px | 10px |
| Footer mandapam | `w-[128%]` | `w-[105%]` (of the viewport, so it's **huge on desktop**) |
| Footer outline names | `13.5vw` | `10vw` |

## Measured section heights [MEAS]

| Section | 390×844 (mobile) | 768×1024 (tablet) | 1440×900 (desktop) |
|---|---|---|---|
| Hero | 1223 | 1388 | 1356 |
| Countdown | 446 | 464 | 464 |
| Invitation | 718 | 670 | 670 |
| Events | 538 | 518 | 518 |
| Venue | 1056 | 1028 | 1028 |
| Footer (162svh) | 1367 | 1659 | 1458 |
| **Document** | **5348** | **5725** | **5492** |

Rendered image sizes at 390px [MEAS]:
- garland 531×358
- hero mandapam 438×292
- hero couple 198×298
- footer couple 265×398
- footer mandapam 499×333

## Observed problems by viewport [MEAS + screenshots]

- **Mobile 390:**
  - The footer outline names overflow (546px wide) and are cropped to "GHANA ♥ KART".
  - The sticky couple covers part of "Bless us with your presence" in the Venue section (`screenshots/mobile-390-scroll-04.png`).
- **Tablet 768:** the sticky mandapam overlaps the "Get Directions" button area as the footer approaches (`sheet-tablet.png`, scroll-03).
- **Desktop 1440:** the mandapam is about 1512px wide and covers the map and buttons. The content column looks small and lost (`sheet-desktop.png`). The hero garland at `w-full` crops its leaves nicely.

## Rebuild recommendations [INF]

1. Keep the **mobile-first single column** (`max-w-[28rem]`). It matches the reference and the audience, who will mostly open it from WhatsApp on a phone.
2. Use **`clamp()`** instead of raw `vw` for display type so it can't blow up or overflow. For example:
   - H1: `clamp(3.5rem, 19vw, 6rem)`
   - outline names: fit to width with `clamp()` and a max, or use SVG `textLength`
3. **Desktop ≥ 1024px:** frame the phone column as a "card on a table", with the paper texture full-bleed, the garland full width, and the mandapam capped (`max-width: 720px`). Don't scale illustrations by viewport width past about 640px.
4. Reserve the footer's sticky illustration space with real padding equal to the illustration height, measured with `aspect-ratio`, instead of a magic `pb-60`. Or only make the couple sticky inside the footer (start the sticky container at the footer, not 100svh earlier).
5. Apply `padding-bottom: env(safe-area-inset-bottom)` to the credits, and `top` insets for the garland.
6. Test at 320, 360, 390, 414, 768, 1024, 1440 and in landscape phone orientation (844×390). In landscape, `mt-[26svh]` and `100svh` sticky layers get very short [INF, not measured].
