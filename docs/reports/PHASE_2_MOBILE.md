# Phase 2 — phone check (4 Dec 2026)

Jithin: "mobile responsiveness is bad". Two parts.

- **A.** Phones (≤ 768 px) get a fixed bottom action bar instead of the floating WhatsApp button.
- **B.** Every built page checked on a phone.

## How it was checked

- **Pages:** all 19 built pages, plus the 20 profile pages in the people preview build.
- **Sizes:** 360 × 780, 375 × 812, 390 × 844, 414 × 896 and 430 × 932 portrait, and 390 landscape (844 × 390).
  Chromium with phone emulation (isMobile, touch).
- **Numbers:** `scripts/mobile-audit.mjs` measures these on every page at every size:
  - sideways scroll, and anything sticking out past the screen edge
  - text that is cut off
  - H1 size and number of lines
  - the gap under the header
  - ragged button rows
  - card padding
  - tables and images
  - Malayalam line height
- **By eye:** screen-by-screen sheets at 360 for home, clinics, Kondotty, Metabolic Health Check, programmes,
  pricing, what we treat, weight care, doctors, 404 and online consultation. Also 414, 430 and landscape for home,
  clinics and Kondotty.
- **Tests:** `tests/mobile.spec.ts` keeps the result. It runs in `npm test`, and in `npm run test:people` for the
  profile pages.

Format: `[severity] page › element — problem → fix`. Severity: 4 = blocks the visit, 3 = major, 2 = minor,
1 = cosmetic.

## Fixed

- [4] **Every page › floating WhatsApp button** — on phones it sat over links and buttons. The "step aside" logic
  hid it instead of fixing the cause.
  → **(Part A)** On ≤ 768 px, a fixed bottom bar replaces it:
  - two equal buttons, **Call 799 4884 799** (purple) and **WhatsApp** (green), at least 56 px tall
  - pads for the iPhone home bar (`viewport-fit=cover` + safe-area inset)
  - the footer ends with room for the bar
  - hidden while the menu is open
  - desktop keeps the float
- [2] **All 18 inner pages › first block** — an empty gap under the header before the breadcrumb.
  - Before: 64 px on phones (84 px on 404) and 88–108 px in landscape. It looked like about 90 px.
  - Fix: on phones and short landscape screens the first block starts 24 px under the header. The home hero
    goes from 56 px to 24 px.
- [2] **Weight care, 404 › H1** — 42 px on every phone width.
  - On weight care that is 3 lines, ending 13 px from the screen edge at 360.
  - In landscape the H1 was 55.7 px, a third of a 390 px-tall screen.
  - Fix: the phone H1 minimum is now 34 px (as the other pages). Landscape uses the page-title size, 42 px.
- [2] **Home, Clinics › clinic card buttons** — at 375–430 and in landscape, 3 buttons sat on 2 lines with ragged
  widths (97 / 207 / 312 px).
  - Fix: Call and WhatsApp share a line in two equal halves where they fit. Otherwise every button is full width,
    and Get directions always gets its own full line.
  - Result on phones 360–430: all three are full width, so each card is about 50 px taller.
  - Result in landscape: two equal buttons, then directions full width.
- [2] **Every page at 320 px › header** — Jithin's list starts at 360, but the review checked 320 (small phones, or
  any phone set to a large display size). The logo, the Call pill and the menu button were 17 px wider than the screen,
  so the phone zoomed the page out.
  → Below 360 px, the header Call becomes a round 44 px icon button (its label still reads "Call 799 4884 799").
  The bar label then wraps to "Call / 799 4884 799" inside the same 56 px. 320 is now in the sideways test.
- [2] **Doctor / dietitian profile (preview build only) at 320 px › "Sees patients at"** — the label column took
  180 px, so a clinic link ran 13 px off the screen on 5 of 20 profiles. → Below 360 px, the label goes above its
  value. (Found by the 320 sweep; 360 and up unchanged.)
- [2] **Bar › "Call 799 4884 799" at 360** — it needs 160 px with the icon, and spilled 4 px into the button padding.
  → Side padding 8 → 4 px; one line from 360 up (tested).
- [2] **Landscape on iPhone › floating button and phone menu** — `viewport-fit=cover` (needed for the bar) lets
  content run under the notch and home bar in landscape.
  → The float now adds the safe-area inset to its right and bottom offsets. The phone menu pads by the side and
  bottom insets. (Chromium has no notch, so this cannot be tested here; it is checked by reading the code.)
- [2] **Every page › footer Legal links** — on phones the Legal list sat alone in half a column, with the right half
  empty. "Cancellation and refunds", "Shipping and delivery" and "Online consultation terms" wrapped onto 2 lines.
  → On phones, Legal now uses the full width.

## Checked, no problem found (all 19 pages, all 6 sizes)

- No sideways scroll, and nothing sticks out past the screen edge. The home WhatsApp chat row scrolls sideways on
  purpose and is left out of this check.
- No text or button cut off. Long headings wrap inside their box. The bar label "Call 799 4884 799" fits on one
  line at 360.
- Images stay inside their box. There are no data tables; the consultation-hours list fits at 360.
- Card padding is the same on the left and the right.
- Malayalam addresses wrap at line-height 1.7 everywhere. (Audit script + screenshots; no test.)
- Buttons that do not fit side by side stack at full width (`.cta-row` below 600 px). (Audit script + screenshots; no test.)
- Nothing interactive sits under the action bar after scrolling to the end, at 360 and 390, on every page.

## Left for Jithin

- [2] **Landscape (844 × 390) › floating WhatsApp button** — the rule is "> 768 px keeps the float". A phone on its
  side is 844 px wide, so it gets the float, and the float can sit over body text. Example: the end of the
  weight-care intro. It still steps aside from links.
  → Option: use the bottom bar on short screens too (height ≤ 500 px). That is a one-line CSS change. **Your call.**
  → **Decided (Jithin, 4 Dec): no bar sideways; the float stays and must never cover text.** Done: the float now steps
  aside from text as well as links (tested on every page at 844 × 390 and 1440). See PHASE_2_FOLLOWUP.md.
- [2] **Home › page length on phones** — about 25 screens at 360. The 9 clinic cards take about 9 of them (each
  card has the address, the hours line and 3 full-width buttons).
  → Option: on the home page, show a short clinic list (name + town, linking to each clinic page) and keep the
  full cards on /clinics. This changes content, so it is not a CSS fix. **Your call.**
  → **Decided (Jithin, 4 Dec): home follows the demo #home-clinics card.** Done: the card now has the three buttons
  in one row (no full-width buttons), so each card is shorter. See PHASE_2_FOLLOWUP.md.
- [1] **Clinic pages › consultation hours** — at 360, a day with two sessions wraps onto 2 lines ("9:30 – 11 am, /
  11:30 am – 6 pm"). It is still readable. Left as it is.
- [1] **Landscape › sticky header** — 64 px of a 390 px-tall screen. Left as it is.
- [1] **Desktop (> 900 px) › clinic card buttons** — the phone check left desktop alone. A card with 3 buttons still
  wraps Get directions onto a second line, so the first line can be ragged. → Option: use the same equal-width grid on
  desktop. **Your call.** → **Decided (Jithin, 4 Dec): one row, desktop too.** Done (PHASE_2_FOLLOWUP.md).
- [1] **Weight care › short card headings** — balanced wrapping splits some into 2 short lines ("With or / without
  medicines"). Left as it is.

## Independent review (sub-agent, read-only) — what changed

- **Fixed:** the bar label at 360 and the header at 320 (above). Safe area for the float and the phone menu (above).
- **Fixed in the tests:**
  - the bar test checks that `--ab-h` equals the bar's real height, and that the bar sits on the bottom edge
  - pages are measured after the web font has loaded
  - the H1 test measures the text itself, not its box (the old box check could not fail)
- **Also changed:**
  - the bar is an `<aside>`, not a `<nav>` (it is not navigation)
  - the float's desktop script uses `not (max-width: 768px)`, so it matches the CSS breakpoint at fractional zoom widths
  - the landscape rules apply only up to 950 px wide, not to short desktop windows
- **Not changed:**
  - the bar test keeps the phone numbers written out, as a pin against a wrong `site.ts`
  - the 4 Dec answers fixture keeps `satConfirm` as the record of the question asked
  - desktop 769–1039 px gets the keyboard test at 800 px, not a full sweep

## Tests added

| Test | Checks |
|---|---|
| `tests/mobile.spec.ts` › every page | no sideways scroll and nothing sticks out, at 360, 375, 390, 414, 430 and 390 landscape, plus 320 |
| `tests/mobile.spec.ts` › gap | header → first content ≤ 40 px at 360, 430 and landscape, every page |
| `tests/mobile.spec.ts` › H1 | ≤ 36 px on phones (≤ 44 px in landscape) and fits the screen, every page |
| `tests/mobile.spec.ts` › clinic card buttons | buttons side by side are equal width; a button alone on a line is full width; no label is cut; home and clinics, all 6 sizes + 540 px (the width where two buttons fit side by side) |
| `tests/mobile.spec.ts` › footer | Legal links are on one line each at 360 |
| `tests/action-bar.spec.ts` | bar on every page at 360 + 390; nothing interactive under it at the end. Bar at 320, 360, 390: 56 px+, equal widths, on the bottom edge, height = `--ab-h` (the page's bottom room), label never cut and on one line from 360, right tel: / wa.me links, keyboard order. The safe-area padding is checked in the CSS text only (Chromium has no home bar). Hidden with the menu open; float on desktop (769 px+) |
