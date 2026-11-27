# Interaction Spec

Tags: [REA] · [SRC] · [MEAS] · [INF]. See [design-spec.md](design-spec.md#evidence-legend).

## Observable sequence (cold visit on a phone)

1. **0 ms – ~1.65 s:** blank `#f7efdb`. The empty React shell waits for JS, CSS and Google Fonts [MEAS: FCP 1652 ms on a cold mobile load; 548–556 ms on the warm tablet/desktop passes].
2. **Mount:** the hero entrance timeline plays (garland drops in, then the text, names, couple and card stagger in over about 2.35 s). The petals are already mid-fall because of their negative delays. See [animation-spec.md §1](animation-spec.md).
3. Around 1.9 s, the illustrations finish downloading [MEAS: garland, couple and mandapam responseEnd ≈ 1.90–1.94 s] and pop in wherever their containers are already visible. **There's no placeholder or blur-up.**
4. **+2 s:** the "SCROLL ⌄" cue fades in and bounces.
5. **Scroll** (Lenis-smoothed on wheel/trackpad): each section's blocks fade up as they come into view (once only).
6. **Footer:** the page continues for 162svh. The couple and mandapam layer is `position: sticky; bottom: 0`, so they stay pinned to the bottom of the viewport while the marquee, outline names and the "We can't wait…" block scroll over or behind them. The page ends with the credits.

There's **no** landing gate, envelope, card-opening, music, gallery or RSVP [SRC + REA]. Nothing on the site needs a click to reveal content, so the passive capture plus the scroll screenshots cover every visual state.

## Controls

| Control | Element | Behaviour [SRC] |
|---|---|---|
| **Add to Calendar** (Hero card) | `<a target=_blank rel=noreferrer>` | Opens `https://calendar.google.com/calendar/render?action=TEMPLATE&text=Muhurtham — Meghana weds Karthik&dates=20261206T050500Z/20261206T070000Z&details=…&location=Sri Seetha Rama Kalyana Mandapam, Malakpet, Hyderabad, Telangana 500062&ctz=Asia/Kolkata` |
| **Google** (event card) | same link builder | Same as above, for that event |
| **Apple / ICS** (event card) | `<button>` | Builds a VCALENDAR (`PRODID:-//MuhurthamMandapam//Wedding//EN`, `UID:{id}-{Date.now()}@muhurtham-mandapam`, DTSTART/DTEND in UTC, SUMMARY, DESCRIPTION, LOCATION with an escaped comma) and downloads it as a `text/calendar` Blob named `Meghana-weds-Karthik-muhurtham.ics`. There's no VALARM. |
| **Get Directions** | `<a target=_blank>` | `https://www.google.com/maps/search/?api=1&query=Sri%20Kalyana%20Mandapam%20Malakpet%20Hyderabad` (a text search, not a place ID or coordinates) |
| **Venue map** | OSM `<iframe loading=lazy>` | Interactive OSM embed (pan and zoom inside the iframe). The marker is at 17.3753, 78.5184. |
| **Instagram credit** | `<a target=_blank>` | `https://www.instagram.com/invitestory.in/` |
| **Countdown** | live text | Ticks every second until `2026-12-06T10:35:00+05:30`, then shows 00 00 00 00 |

The calendar times are 10:35–12:30 IST, which is 05:05–07:00 UTC.

## Behaviours the rebuild should add (gaps in the reference) [INF]

- After the event, swap the countdown for a "Happily married · 6 Dec 2026" state.
- Give the ICS a `VALARM` (for example, 1 day before) and `TZID`-aware times. Use a deterministic UID.
- Point Get Directions at coordinates or a place ID (`?api=1&query=17.3753,78.5184`), or a Google `place_id`. That avoids landing on the wrong "Sri Kalyana Mandapam".
- Put a static map image (or styled SVG) behind the map and load the real map only on tap. This removes the 2nd-largest network cost and the third-party iframe from the initial load.
- Add a WhatsApp share button, the most common way these invitations get passed on [INF].
- Fix OG/Twitter meta so the WhatsApp preview shows the couple image.

## Unverified on real hardware (needs your help to confirm)

- Lenis feel on a real iPhone or Android, and whether it interferes with iOS rubber-banding.
- ICS download behaviour in iOS Safari (opens the Calendar sheet) and in in-app browsers (WhatsApp and Instagram webviews often block Blob downloads).
- Whether the sticky footer layer stutters on low-end Android while petals and the marquee run.

If you want these confirmed visually, open the site on your phone, tap **Apple / ICS** and **Get Directions**, and tell me what you see (or send screenshots).
