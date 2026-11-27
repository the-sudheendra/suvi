# Page Structure

Tags: [REA] passive CDP · [SRC] production bundle · [MEAS] headless measurement · [INF] inferred. See [design-spec.md](design-spec.md#evidence-legend).

## 1. Architecture of the reference [SRC + REA]

- **Stack:**
  - Vite build
  - React **19.2.3** (`createRoot`, `StrictMode`)
  - React Router (`BrowserRouter`, a single `/` route)
  - Tailwind CSS (with an unused shadcn/ui token layer)
  - Framer Motion (`motion.*`, `AnimatePresence mode="popLayout"`, `whileInView`)
  - **Lenis 1.3.25** smooth scroll (`lerp: 0.09, smoothWheel: true`, driven by its own rAF loop)
  - Lucide icons
- **Shell:** `index.html` is an empty `<div id="root">`, so **nothing paints until 408 KB of JS (134 KB over the wire) has downloaded and run** [SRC + MEAS].
- **Hosting:** Cloudflare (with `static.cloudflareinsights.com` RUM beacon). Illustrations come from `media.invitestory.in`, fonts from Google Fonts, the map from openstreetmap.org [MEAS].
- **Source tree** (recovered from the `code-path` attributes in the bundle):

```
src/main.tsx            → <StrictMode><BrowserRouter><App/></BrowserRouter></StrictMode>
src/App.tsx             → <Routes><Route path="/" element={<Home/>}/></Routes>
src/pages/Home.tsx      → Lenis init + <main> with sections below
src/components/Petals.tsx    (fixed overlay, 14 petals)
src/components/Reveal.tsx    (whileInView fade-up wrapper)
src/components/Countdown.tsx (ticking tiles)
src/sections/Hero.tsx
src/sections/CountdownSection.tsx
src/sections/Invitation.tsx
src/sections/Events.tsx
src/sections/Venue.tsx
src/sections/Footer.tsx
+ data module: `at` (couple/venue config) and `k0` (events array), plus calendar helpers
```

## 2. Data model [SRC]

```ts
couple = {
  bride: "Meghana", groom: "Karthik", hashtag: "#MeghanaWedsKarthik",
  blessing: "॥ శ్రీ మహాగణాధిపతయే నమః ॥", occasionTelugu: "శుభ ముహూర్తం",
  weekdayLabel: "Sunday", dateLabel: "December 6th, 2026",
  muhurthamTimeLabel: "Muhurtham at 10:35 AM", muhurthamISO: "2026-12-06T10:35:00+05:30",
  venueName: "Sri Seetha Rama Kalyana Mandapam",
  venueLine1: "Hyderabad", venueLine2: "Telangana – 500062, India",
  venueAddress: "Malakpet, Hyderabad, Telangana 500062",
  mapsQuery: "Sri Kalyana Mandapam Malakpet Hyderabad",
  osmEmbed: "https://www.openstreetmap.org/export/embed.html?bbox=…&marker=17.3753,78.5184",
  brideFamily: "The Lakshminarayana Family", groomFamily: "The Venkateswarlu Family",
  inviteLine1, inviteLine2
}
events = [{ id:"muhurtham", title:"Muhurtham", telugu:"ముహూర్తం",
  dateLabel:"Sunday, 6th December 2026", timeLabel:"10:35 AM sharp",
  startISO:"2026-12-06T10:35:00+05:30", endISO:"2026-12-06T12:30:00+05:30",
  note:"The sacred ceremony — please be seated by 10:00 AM.", icon:"fire" }]
```

The events array supports several events, each with an icon from `flower | hands | fire | sparkles`. Only one event is configured here. The `id === "muhurtham"` card gets a "Main Ceremony" ribbon and a maroon ring.

## 3. Section inventory (top → bottom)

Section heights are [MEAS] at 390 / 768 / 1440 px widths. Total document height: 5348 / 5725 / 5492 px.

### 0. Global overlays
- **Petals:** a `fixed inset-0 z-30` layer with 14 CSS-animated petals (see [animation-spec.md](animation-spec.md#petals)).
- **Lenis:** smooth scroll is attached to the window.

### 1. Hero — `Hero.tsx` · 1223 / 1388 / 1356 px
`section.relative.min-h-[100svh].flex-col.items-center.overflow-hidden.px-6.pb-16`
1. Texture `<img>` (cover) and a radial vignette.
2. **Garland** (`absolute top-0`, `z-10`, `w-[135%]`, swaying).
3. Content column (`mt-[26svh]`, `max-w-md`, `z-20`):
   1. Blessing line (Telugu, maroon)
   2. Eyebrow `శుభ ముహూర్తం`, then `<h1>` "Wedding" (script) with "MUHURTHAM" (display, gold) as a block span
   3. Names row: *Meghana* ❤ *Karthik*
   4. Illustration block: mandapam (`absolute`, bottom-anchored, `w-[128%]`) behind the couple (`w-[58%] max-w-[250px]`, floating)
   5. **Details card** (`card-frame`, `mt-8`):
      - calendar icon, SUNDAY, DECEMBER 6TH, 2026, "Muhurtham at 10:35 AM"
      - gold hairline
      - map-pin icon, VENUE, HYDERABAD, "Telangana – 500062, India"
      - **Add to Calendar** button (gold pill, opens Google Calendar in a new tab)
4. Scroll cue (`absolute bottom-6`): "SCROLL" plus a bouncing chevron.

### 2. Countdown — `CountdownSection.tsx` · 446 / 464 / 464 px
Maroon vertical gradient `#7b1e1e → #6d1717 → #5a1010`, `py-20`, centred.
- A pulsing gold glow blob (`h-72 w-72`, `bg-[#d9b36a]/15`, `blur-3xl`) sits in the centre.
- Eyebrow `ముహూర్తానికి`, H2 "Counting the moments" (cream), then "until Meghana & Karthik tie the sacred knot" (cream at 70%).
- 4 tiles (`card-frame`, `w-[4.4rem]`/`sm:w-20`, `gap-2.5`/`sm:gap-4`): DAYS · HOURS · MINS · SECS.
- Short hairline, then "SUNDAY · DECEMBER 6TH, 2026".

### 3. Invitation — `Invitation.tsx` · 718 / 670 / 670 px
Texture at 80% opacity, `py-20`, `max-w-md` centred.
- Eyebrow `ఆహ్వానం`, H2 "The Invitation", ornament divider.
- inviteLine1, then the families ("The Lakshminarayana Family *&* The Venkateswarlu Family", Marcellus 20px with a script ampersand), then inviteLine2.
- Names card: *Meghana* weds *Karthik* (script 36px, with "weds" in Marcellus gold), then "SUNDAY · DECEMBER 6TH, 2026".

### 4. Celebrations / Events — `Events.tsx` · 538 / 518 / 518 px
Paper gradient `#f7efdb → #f1e2c2 → #f7efdb`.
- Eyebrow `వేడుకలు`, H2 "The Celebrations", 128px hairline.
- One event card per event. Each card has:
  - a maroon circular icon (48px)
  - Telugu label, title (Marcellus 20px), date (maroon), time, note
  - a "MAIN CEREMONY" corner ribbon (top-right, `rounded-bl-xl`, maroon)
  - two outline pills: **Google** (link) and **Apple / ICS** (button that downloads a `.ics` file)

### 5. Venue — `Venue.tsx` · 1056 / 1028 / 1028 px
Texture at 70% opacity, `pt-20 pb-60`.
- Eyebrow `వేదిక`, H2 "The Venue", venue name (Marcellus 18px uppercase), address.
- Map card: an OSM iframe (`h-64`, `loading=lazy`, sepia filter).
- **Get Directions** (maroon pill, opens a Google Maps search in a new tab).
- Closing block: hairline, "Bless us with your presence" (script 36px), a sentence, then a map-pin and "Hyderabad, Telangana – 500062, India".

### 6. Footer — `Footer.tsx` · 1367 / 1659 / 1458 px (`height: 162svh`)
- Background: texture plus a gradient `#f7efdb → transparent → #e8d5ac/60`.
- A **marquee strip** (`mt-10`, gold borders top and bottom, ivory 60% fill): "#MEGHANAWEDSKARTHIK ✦ DECEMBER 6TH, 2026 ✦" repeated 6× in each of 2 copies.
- **Outline names** "MEGHANA ♥ KARTHIK" (`13.5vw`, gold stroke).
- Closing block (`mt-auto mb-[50svh]`): blessing, "We can't wait to celebrate with you" (script 41.6px), hairline, "WITH LOVE · THE LAKSHMINARAYANA FAMILY", "THE VENKATESWARLU FAMILY", hashtag.
- **Sticky couple layer** (`sticky bottom-0`, `-mt-[100svh]`, `h-[100svh]`, items-end): a gold glow gradient (h-28), mandapam (`w-[128%]`/`sm:w-[105%]`) and couple (`w-[68%] max-w-[330px]`, floating).
- Credits (`absolute bottom-3/1`): "CRAFTED WITH ♥ · INVITESTORY" and "@INVITESTORY.IN ON INSTAGRAM" (link).

## 4. Accessibility observations [REA]

- The accessibility tree exposes:
  - heading "Wedding MUHURTHAM" (h1)
  - h2s "Counting the moments", "The Invitation", "The Celebrations", "The Venue"
  - h3 "Muhurtham"
  - links: Add to calendar, Google, Get directions, Instagram
  - button: "Apple / ICS"
  - iframe: "Venue map"
- The couple images have the alt text "Meghana and Karthik". Decorative images have `alt=""`.
- Countdown digits are plain text with no `aria-live` (good, since a live region would be noisy). The tiles have no grouping label [INF: could add `role="timer"` plus a label].
- Telugu strings sit inside an `<html lang="en">` document without `lang="te"` [SRC], so screen readers may mispronounce them.
