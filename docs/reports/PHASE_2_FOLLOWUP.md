# Phase 2 follow-up — Jithin's answers + screenshot fixes (4 Dec 2026)

Branch `phase-2-pages`. Last pushed before this work: `083f836`. Final pushed sha: see the chat summary (the push
happens after this report is committed).

**Skills:** loaded — incremental-implementation, systematic-debugging, test-driven-development,
verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review,
playwright-cli, sugarcare-design, sugarcare-ux-checks, design:accessibility-review, design:design-critique,
design:ux-copy, frontend-ui-engineering. Missing: none.

**Environment:**
- Node v24.22.3 (`.nvmrc`).
- Port 4321 is Navaneeth's dev server; I did not touch it.
- Tests, previews and screenshots ran on 4322 with `--ignore-lock`.
- No secrets in any output.
- `PUBLIC_SITE_LIVE` was not set (false). Flags are all OFF: malayalam, glp1, reportCheck, cookieSettings.
- No doctor or dietitian names are shown (consent OFF).
- No patient data. Gallery and test data are obviously made up.

## What was asked, and what was done

| # | Task | Done |
|---|---|---|
| 1 | Clinic card = demo `#home-clinics` card (`.clin2` / `.cc` / `clinicList()`), on home and /clinics | One `ClinicCard` on both pages. All 10 clinics in the demo order, Online first. See "Card", below |
| 2 | English addresses from the demo | The 7 exact strings. Source `demo-v16 (30 Nov 2026)`, `addressVerified: false`. Calicut and Tirur are empty, so nothing is shown and the source is empty too (review). Kanjirathani is untouched. No Malayalam on any English page (tested over all of `dist/`). The old Malayalam text is kept as `addressMl` and is not shown. `mapsUrl` values are unchanged |
| 3 | Metabolic Health Check | Below 900 px the price box comes first (demo `.buy { order: -1 }`). From 900 px: two columns. Book on WhatsApp is fully above the action bar at 360 × 780 and 390 × 844 (tested) |
| 4 | Clinic pages | Lead: "Doctor-led diabetes, BP and weight care in <town>. Call or WhatsApp — our team books the visit for you." One clock icon in the hours box. Cards sized to their content. From 900 px the hours card has its own right column and the other facts stack on the left, so there is no empty hole. The breadcrumb gap is the same as on /clinics.html (tested at 360, 390, 844 × 390 and 1440) |
| 5 | Floating button | The bottom bar is used at ≤ 768 px only. The float steps aside from text as well as from links and buttons. Tested on every page at 844 × 390 and 1440 × 900 |
| 6 | Header, Dr. Rakesh preview, screenshots | Sticky header is solid white (no blur). Dr. Rakesh's Timings: "Padinjarangadi: Mon–Fri 4–6 pm" and "Online consultation: call 799 4884 799". Full-page screenshot sets hide the bar and the float, and `steps.txt` says so |

### Card (Task 1 + option A)

Top to bottom:
- icon and name, linking to the clinic's page
- the address, only if filled
- "Timings and doctor days: call 799 4884 799"
- the action row

**Action row:**
- `grid-template-columns: repeat(N, minmax(0, 1fr))`, with N = 3, or 2 when there is no place link.
- One row of equal buttons from 320 to 1440 px. Each button is at least 44 px tall, with a 12 px radius and a 14 px
  label.
- **Call:** filled purple, `tel:+917994884799`, aria-label "Call to book at SugarCARE <name>".
- **WhatsApp:** `wa.me/919292025379` with the clinic's message, aria-label "WhatsApp — SugarCARE <name>".
- **Directions:** only for a real place link, aria-label "Directions to SugarCARE <name>".
- **Online:** a third button, Video, opens WhatsApp with the online message.
- No hours and no "Open now" on any card.

**Below 400 px:** no icons in the buttons, labels only. From 400 px up the icons are back, as in the demo.

**Below 360 px:** card side padding is 14 px and the button gap is 6 px. The label stays 14 px and buttons stay 44 px.

**Spare room per button**: the narrowest button's content box minus its label and icon, measured in the built site:

| Width | Webfont | Fallback font (woff2 blocked) |
|---|---|---|
| 320 | 6.3 px | 5.7 px |
| 360 | 15.7 px | — |
| 390 | 25.7 px | — |
| 400 (icons) | 3.0 px | 2.4 px |
| 774 (narrowest 2-column card, icons) | — | 2.4 px |
| 1148 (narrowest 3-column card, icons) | — | 2.4 px |
| 1440 | 8.8 px | — |

The fallback font fits at 320, so the 320 STOP condition did not apply.

Card screenshots:
- 320: `docs/shots/phase-2/key-360/card-*-320.png`
- 360: `docs/shots/phase-2/key-360/card-*-360.png`
- Each is taken for Kondotty, Online consultation and Kanjirathani.

### Card vs the demo — differences and why

1. **No Directions button without a place link.** The demo's fallback is a Google search link. The brief says never.
   This applies to Kanjirathani, whose stored link is a search.
2. **No "Address to add" text.** An empty address shows nothing (brief: "Not in the demo → empty → page shows
   nothing").
3. **The doctor line** is replaced by "Timings and doctor days: call 799 4884 799" (brief; no names, consent OFF).
4. **The name links to the clinic page,** with a light underline. In the demo it is plain text. Kanjirathani has no
   page, so its name has no link.
5. **The Video button has an aria-label,** "Video consultation on WhatsApp — SugarCARE <name>". The demo has none.
6. **No icons below 400 px.** Padding is 14 px and the gap 6 px below 360 px (Jithin, option A).
7. **`minmax(0, 1fr)` columns** instead of the demo's `1fr` (Jithin).
8. **Grid column minimum 360 px instead of the demo's 300 px** (new, from the review). With 300 px, cards at viewport
   widths 654–773 and 968–1147 (e.g. a 768 or 1024 tablet) were narrower than 360 px, so the icons were hidden there
   although the rule is "from 400 px up: icons back". With 360 px:
   - every card is at least 360 px wide from 400 px up
   - 1440 still has 3 columns
   - 768 has 1 column (the demo has 2)
   - 1024 has 2 columns (the demo has 3)
   → **Question 1.**
9. **Colours and sizes:**
   - The lavender Online card uses the token `--lav` (the brand tint), not the demo hex `#F5F2FC`.
   - The border is `--sc-border`.
   - The name row is 44 px (tap target).
10. **Buttons line up at the bottom of each card** (`margin-top: auto`). In a row of cards at 1440 they now sit on one
    line, even beside a card without an address (Calicut, Tirur).
11. **Cards carry no hours.** Kanjirathani's verified hours were only on its card. It has no page, so its hours are
    not shown anywhere now. → **Question 3.**

## Commits (083f836 → HEAD)

| sha | message |
|---|---|
| 3ec5a97 | feat: English clinic addresses from demo-v16; Malayalam kept off English pages |
| 9480cc2 | feat: clinic card = demo #home-clinics card on home and clinics (one row of buttons) |
| 00ef217 | feat: clinic page lead line, one clock icon, fact cards sized to content, no empty Address box |
| 9df19ea | feat: Metabolic Health Check price box first below 900px (demo .buy order:-1), tighter on phones |
| 5fe9341 | feat: floating WhatsApp steps aside from text too (1440 and 844x390); solid white sticky header |
| 03271c3 | feat: profile timings one line per place; a place without timings says call (Dr. Rakesh preview) |
| 79033b4 | chore: screenshots hide the fixed buttons in stitched shots; add home clinics, cards at 320/360, landscape page end |
| c95e253 | fix: Directions and JSON-LD hasMap only for place links (allow-list); a search map link blocks go-live |
| 997cfdc | fix: Calicut and Tirur have no address source (the demo gives no English address) |
| 3df9203 | fix: card icons from 400 px at every width (grid minimum 360 px); buttons line up across a row; Call always books through the central line; demo order pinned in the test |
| a00ea36 | fix: clinic page at 900 px+: consultation hours in the right column, the other facts stacked on the left (no empty hole) |
| f176a82 | fix: floating WhatsApp sees text inside display:contents and ignores screen-reader-only text |
| da3aa97 | chore: Malayalam font comments say where Malayalam is used now (flagged pages only) |
| f0d7d16 | test: clinic page at 1440 — hours on the right, left facts stacked with only the row gap between them |
| 3ae51d6 | docs: phase 2 follow-up screenshots |
| (this) | docs: phase 2 follow-up report |

No tag. Not merged. Nothing deployed.

## Tests

| Check | Expected | Actual |
|---|---|---|
| `npm test` (working tree, at f0d7d16 + screenshots) | exit 0 | exit 0. Unit 145/145. Playwright 281 passed (170 skipped: the other size or build). Links 0 broken; noindex on all 19 pages. Gallery 38 passed. People preview 90 passed |
| Fresh clone of the branch (at 3ae51d6), `npm ci && npm test` | exit 0 | exit 0. npm ci: 309 packages, 0 vulnerabilities. Unit 145/145. Playwright 281 passed. Links 0 broken; noindex 19/19. Gallery 38 passed. People 90 passed |
| Card: same markup on home and /clinics, demo order as a fixed list | equal | pass |
| Card content order, links, aria-labels; Kanjirathani has 2 buttons | as the brief | pass |
| Every Google map link in `dist/` is a place link (allow-list); no search links | none | pass |
| Card geometry at 320, 360, 390, 400 and 1440, home and /clinics | one row, equal ±1 px, ≥ 44 px, 12 px radius, ≥ 14 px, label not cut, inside the card, icons only ≥ 400 | pass |
| In-between widths 540–1200 (incl. 654, 773/774, 968, 1147/1148) | same, icons everywhere (≥ 400), card content ≥ 322 px | pass |
| Fallback font (woff2 blocked) at 320, 400, 774 and 1148 | same | pass |
| 1440 grid | 14 px gap, 3 columns ≥ 360 px, Online card lavender, card style as the demo | pass |
| English addresses = demo strings; Calicut and Tirur empty with no source | exact | pass |
| No Malayalam letter and no `lang="ml"` in any built page | none | pass |
| NAP: page name, address and phone = data; no Address box when empty | equal | pass |
| Clinic page: lead line, one clock, cards sized to content, hours on the right at 1440 with no gap on the left, breadcrumb gap = /clinics | as the brief | pass |
| Metabolic: price box before tests below 900; Book on WhatsApp above the bar at 360 and 390; two columns at 900 and 1440 | as the brief | pass |
| Float never covers text, a link or a button: every page at 1440 × 900 and 844 × 390; text in `display: contents` counts, `.sr-only` text does not | never | pass |
| Sticky header | white, no blur, sticky | pass |
| Dr. Rakesh preview Timings | 2 lines as the brief | pass |
| go-live: unverified demo address blocks; a search map link blocks even when marked verified | blocks | pass |

### Break-once checks

Each was done in a scratch worktree in the scratchpad (`git worktree add --detach`). The main working tree was never
edited for them. Tree fingerprint before and after: `e3b0c44298fc1c14` (clean). The worktree was removed afterwards.

| # | Broke | Test that failed |
|---|---|---|
| 1 | Malayalam address back in `address` | 6 unit tests + the build ("address: English only") |
| 1c | Malayalam shown through the card | addresses test + "flags OFF" layout test |
| 2 | first card button wider (1.3fr) | geometry @390 (116.6 / 89.7 / 89.7) |
| 3 | price box `order: 0` | Metabolic order test (buy top 1359 vs tests top 425) |
| 4 | **icons back at 320** | webfont and fallback geometry @320 ("overflows by ~20 px", "label cut") |
| 5 | float ignores text | weight-care float sweep |
| 6 | see-through header | header test |
| 7 | a second clock icon | one-clock test |
| 8 | search links allowed | format unit test + 2 card tests |
| 9 | Dr. Rakesh online call line dropped | people-preview test |
| 10 | < 360 px padding rule removed | geometry @320 |
| 11 | fact cards stretch | cards-sized-to-content @1440 |
| 12 | old search block-list instead of the allow-list | format unit test (`maps.google.com/maps/search` passed) |
| 13 | grid minimum back to 300 px | in-between widths (@654: icons missing) |
| 14 | hours column removed (old 2 × 2) | "hours in the right column" @1440 |
| 15 | float skips text whose parent has no box | `display: contents` float test |
| 16 | go-live search-link check removed | go-live unit test + live-build test |
| 17 | Calicut credits the demo again | English addresses test |

Not tested: the card's Call button always uses the central number. No clinic has its own phone today, and I did not
want to invent one, even in the gallery. It was checked by reading the code (`ClinicCard.astro`).

## New words

- Clinic page lead: "Doctor-led diabetes, BP and weight care in <town>. Call or WhatsApp — our team books the visit
  for you." (from the brief)
- Card line: "Timings and doctor days: call 799 4884 799" (from the brief)
- Video button aria-label: "Video consultation on WhatsApp — SugarCARE <name>" (mine; the brief names no label for it)
- data-to-confirm notes:
  - "English address missing" (Calicut, Tirur)
  - "address: sheet says 'near Relief Hospital', demo says 'Bypass Road' — Jithin to confirm" (Kondotty)
  - "unverified — a search, not a place: no button shown; send the place link" (Kanjirathani map link)

## data-to-confirm changes

- 188 → 199 rows: unverified 30, empty 152, to confirm 15, to decide 1, notes 1.
- New rows:
  - "Address (from demo-v16 (30 Nov 2026))" for the 6 clinics with a demo address
  - the Kondotty note
  - "English address missing" for Calicut and Tirur
- Kanjirathani's map link row now says it is a search, not a place.
- go-live now also blocks:
  - an address that is not verified (`addressVerified: false`)
  - a map link that is a search, even when it is marked verified

## Independent review (sub-agent, read only) — findings and what was done

Verdict: approve with changes. No critical findings.

| Finding | Done |
|---|---|
| **Important 1** — icons hidden at 654–773 and 968–1147 px (cards under 360 px) | Grid minimum 360 px, tests at the narrowest widths (above, difference 8). **Question 1** |
| **Important 2** — the search filter was a block-list; `maps.google.com/maps/search`, `?q=` and `/dir/` would pass | Allow-list: `maps.app.goo.gl/<id>` or `google.<tld>/maps/place/…`. The dist test checks every Google map link. go-live blocks a search link. Fixtures use an obviously made-up short link |
| **Important 3** — the float's text walk on every frame might be slow | Measured on the home page at 1440: median 1.0 ms, max 2.2 ms per check, at most once a frame, desktop only. Kept, with the numbers in a code comment |
| Important 3 (same function) — text in `display: contents` was skipped; `.sr-only` text moved the button | Fixed, with a test |
| Minor — card Call used a clinic phone if one were set | Always the central line now |
| Minor — order test followed the data | Fixed list of the demo's order |
| Minor — narrowest card widths not tested | 654, 773/774, 968, 1147/1148 added; fallback font at 774 and 1148 |
| Minor — unused `isMalayalam`, stale Malayalam comments | Removed / updated. The Malayalam font import stays for the flagged Malayalam pages; the font is never fetched on English pages |
| Minor — Calicut and Tirur credited the demo for an empty address | Source left empty |
| Minor — 3 fact cards left one alone on a row | Gone with the hours column |
| Minor — Directions aria-label lost "(opens in a new tab)" | Kept the brief's wording. → **Question 4** |
| Minor — JSON-LD `streetAddress` carries the unverified demo address | Accepted: go-live is blocked until it is verified |
| Minor — Metabolic: price box first on screen, but screen readers read the tests first | Accepted (follows the demo; no links in the tests list) |

`/security-review`: skipped. There is no backend, no secrets and no form or user data in this change.

## UX pass (sugarcare-ux-checks), design critique, accessibility

Scenario: a son books a visit for his father, at 360 × 780 and at 1440.

**UX:**
- [2] **Home and Clinics › Calicut and Tirur cards** — no address line (empty in the demo), so the son can't see where
  in town the clinic is (B6). Directions still opens the place. → Jithin gives the English address (Phase 6).
- [2] **Kanjirathani** — no page, no hours and no Directions. Only Call and WhatsApp (B6). → Question 3.
- [1] **1440 › clinic pages and /clinics** — the gap between the header and the breadcrumb is 88 px. It matches
  /clinics.html and the demo. → Question 2.
- Passed:
  - **B1:** every button's accessible name says the clinic.
  - **B2:** booking is the next step on the same card.
  - **B26:** every field compared with the demo (list above).
  - The WhatsApp message names the town, so the team knows which clinic. A son's real words ("for my father, any
    Saturday") fit the free WhatsApp chat.

**Design** (screenshots):
- One row of equal buttons at every size. At 1440 the buttons line up across each row of cards.
- Orange appears only in the rule and the logo. The purple fill is only on Call.
- Calicut and Tirur cards have more space above their buttons (the buttons align to the row). Accepted.

**Accessibility:**
- Text is 14 px or more; tap targets are 44 px or more.
- Contrast: muted text `#5C5478` is 7.0:1 on white and about 6.4:1 on the lavender tint (4% brand). Brand `#4A2FA0`
  is 9.5:1 and about 8.7:1. All pass AA.
- Focus is visible.
- axe (`tests/smoke.spec.ts`: WCAG 2.2 AA + best-practice tags, no serious or critical) runs in the suite.
- Headings: home h2 › card h3; /clinics h1 › card h2.

## Screenshots

- `docs/shots/phase-2/` (390-light, 1440-light, key, key-360). Committed on their own: `3ae51d6`.
- Full-page sets hide the bar and the float (they would repeat in a stitched capture). `steps.txt` says so.
- Key shots:
  - home-clinics at 360, 390 and 1440
  - clinic-kondotty at 360, 390 and 1440
  - metabolic-check at 360 and 390
  - page-end-landscape (844 × 390)
  - card-<slug>-320 / -360

## Assumptions

- The Malayalam addresses are kept in `addressMl`, never shown on English pages, for the Malayalam pages later.
  `addressSource` and `addressVerified` record where the English text came from.
- `placeMapUrl` hides Kanjirathani's stored search link (data untouched, Phase 6). The same allow-list also guards
  JSON-LD `hasMap`.
- The breadcrumb gap was already equal to /clinics.html, so nothing changed. The test now holds it.
- Metabolic price box on phones: tighter padding and a 15 px tick list below 600 px, so Book on WhatsApp is on the
  first screen at 360. Text stays ≥ 14 px; the lead and H1 are unchanged.
- The 360 px grid minimum (difference 8) is my reading of "from 400px up: icons back" at every width.

## NOT done

- Kanjirathani address and map, and the 10 full names: Phase 6 (Jithin: don't touch).
- English addresses for Calicut and Tirur: not in the demo, so empty.
- Kondotty address wording: waiting for Jithin (data-to-confirm).
- No merge, no deploy, no Phase 3.

## Questions for Jithin

1. **Card grid:** OK to use a 360 px column minimum (the demo has 300)? It keeps the icons at every width from
   400 px. It changes 768 to 1 column (demo 2) and 1024 to 2 columns (demo 3); 1440 is unchanged. The other choice
   is the demo's 300 px with no icons on tablets.
2. **Header → breadcrumb gap at 1440** is 88 px, the same as /clinics.html and the demo. Keep it, or make it
   smaller on every inner page?
3. **Kanjirathani** has no page and its cards carry no hours, so its verified hours are not shown anywhere now. Give
   it a page, or show its hours somewhere else?
4. **Directions aria-label** is "Directions to SugarCARE <name>" as written in the brief. The link opens a new tab.
   Add "(opens in a new tab)" to it?
5. **Kondotty address:** "near Relief Hospital" (sheet) or "Bypass Road" (demo)?
