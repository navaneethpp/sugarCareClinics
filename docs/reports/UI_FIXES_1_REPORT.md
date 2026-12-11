# UI-FIXES-1 report — 4 fixes from Navaneeth's local review (10 Dec 2026)

Light mode only. Nothing pushed, merged or deployed. Every PREVIEW_* switch stays OFF by default.

**Skills** (all loaded with the Skill tool at the start, none missing): incremental-implementation, systematic-debugging,
test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 1, 5, 6 only — no
database in this repo), requesting-code-review, frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review,
ux-copy, design-critique, playwright-cli. `/security-review` was run on the diff (below).

## Summary

| fix | where | switch | what it does now |
|---|---|---|---|
| A — Online card "Book" | `website/online-book` | none (live build) | The third button is **Book**: calendar line icon, outline like WhatsApp / Directions, opens WhatsApp 929 with "Hi, I want to book an online consultation." |
| B1 — phone mocks are pictures | `website/ui-fixes-1` | homeInteractive (voice cards), uiPolish (WhatsApp look) | Nothing in a mock is a button, link, field or tab stop. Voice notes keep their look; screen readers hear "Voice note, 24 seconds" / "Voice note, 18 seconds" once. Each mock is a figure named "Example conversation: …" |
| B2 — plate rests on vegetables | `website/ui-fixes-1` | homeInteractive | Vegetables open (0.2 s fade, none with reduced motion) once the section is in view; other parts on hover / tap / focus; back to vegetables after. CLS 0. |
| B3 — body map on the page | `website/ui-fixes-1` | uiPolish + homeInteractive | No white panel behind the photo; edges defringed 1 px; files smaller. |

## Environment checks
- `git fetch` (read only): main = `c7e4d88`, `website/ui-polish` = `920be49`, both the same on origin. `git merge-base --is-ancestor main website/ui-polish` → yes.
- Own worktree `/home/navaneeth/sugarcare-ui-fixes-1`. `~/sugarcare-website` (branch `website/bodymap-flake`) and `.claude/worktrees/competent-euclid-6a2d06` were not touched.
- Port 4321 belongs to another session's `astro dev` (cwd `~/sugarcare-website`) — not touched. 4322 was free before every run of mine; my own leftover preview server (from a measuring script) was stopped once, by its pid.
- No package added. Node from `.nvmrc`. Made-up content only.

## Branches and commits (local only, not pushed)

**`website/online-book`** (from main `c7e4d88`)
- `fc40452` fix(clinic-card): Online consultation card — "Video" becomes "Book" (calendar icon, outline)

**`website/ui-fixes-1`** (from `website/ui-polish` `920be49`)
- `f735300` Merge branch 'website/online-book' (clean)
- `dcd6d08` test: OFF-build golden = main + website/online-book (fc40452)
- `7cd1758` fix(chats): phone mocks are pictures — static voice notes, no control looks clickable (B1)
- `232cd87` fix(plate): the vegetables are "already on" once the section is in view (B2)
- `e053efe` fix(body-map): the photo stands on the page — no white panel; edges defringed 1 px (B3)
- `476ea61` fix(plate, body-map): review — first press read out, vegetables on short screens, B3 contrast test that can fail
- (next commit) docs: this report

**`shots/website-ui-fixes-1`** (orphan, screenshots only): `06e1074`

## Step 0 answers (read only, before any change)

**0.1** main = `c7e4d88`, website/ui-polish = `920be49` (origin the same); main is an ancestor of website/ui-polish.

**0.2 Online card and "Book a visit"**
- The "Video" button (`src/components/ClinicCard.astro:56` at `c7e4d88`) linked to `wa` (`:37`) = `waHref(site.whatsapp.digits, waText.bookOnline)` → `https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20an%20online%20consultation.` (`src/data/site.ts:67`), aria-label "Video consultation on WhatsApp — SugarCARE Online consultation".
- Header "Book a visit" → `bookHref = '/clinics.html'` (`src/components/Header.astro:30`, used at `:56` and the phone menu `:88`).
- `/clinics.html` has **no** way to preselect the Online consultation: no query param, hash handler or form (no `URLSearchParams` / `location.hash` anywhere in `src/`). Its cards have ids (`clinic-<slug>`, `ClinicCard.astro:49`), but a `#clinic-online-consultation` jump only scrolls; it does not book. So A2's fallback was used: WhatsApp 929 with the online text — the same URL the Video button already used.

**0.3 Chat cards — every control-like element in the phone mocks (at `920be49`)**
- Voice note (homeInteractive ON — `ChatStories extra={homeInteractiveOn}`, `src/pages/index.astro:144`): a real `<button class="hi-vn-btn">` (`src/components/home/VoiceNote.astro:17`) with play / pause icons (`:18-19`), waveform `<svg>` (`:21`), duration (`:22`), a polite live status (`:23`), and a script with a click handler that filled the waveform and counted down (`:26`, `:45-54`). CSS: `cursor: pointer` and a focus ring (`src/styles/home-interactive.css:117-118`).
- uiPolish WhatsApp look (`__UI_POLISH__`): back arrow, video and call icons in the green bar (`src/components/ChatStories.astro:24`, aria-hidden, `pointer-events: none` at `src/styles/ui-polish.css:39-40`); the typing bar — emoji, "Message", attach, camera, mic (`ChatStories.astro:39-41`, aria-hidden, `pointer-events: none` at `ui-polish.css:53`).
- Not a mock control: the row itself `<div class="chats" tabindex="0" role="region">` (`ChatStories.astro:21`) — the scrollable row, kept (arrow keys scroll it), and the ‹ › RowNav buttons under it.
- So: the only real controls were the voice-note buttons (homeInteractive). The uiPolish icons were already pictures, but the mock had no "this is an example" label and the default cursor was not enforced.

**0.4 Plate** ("Keep eating Kerala food. Just plate it smarter.", homeInteractive ON — `index.astro:165`)
- Parts (`src/components/home/PlatePhoto.astro`, words `src/data/copy.ts:155-158`): `rice` "Rice" / "Red rice (about 1 cup)"; **`veg` "Vegetables" / "Thoran and avial (about 1½ cups)" — the vegetables half**; `fish` "Fish curry" / "Fish curry (1 piece)".
- Opening at `920be49`: mouse hover previews a part; tap / Enter / Space holds it; tap again, a tap outside or Escape closes. With uiPolish ON the plate had `data-open="veg"` (`PlatePhoto.astro:36`) and the script opened vegetables **on load** (`:109`), whether or not the section was on screen.

**0.5 Body map photo (uiPolish ON)**
- Files: `src/assets/home/body-figure-220.webp` (220 × 567, WebP with alpha, 22 462 B) and `body-figure-440.webp` (440 × 1134, 48 222 B), imported `?url` and used as `<img srcset="… 1x, … 2x">` (`src/components/home/BodyMap.astro:12-13`, `:55`). No other fallback in the markup.
- The white card: **not** from ui-polish. `src/styles/page-gradient.css:71` — `html .hi-body-fig, html .ckm-svg { background-color: var(--surface-2); border-radius: var(--r-lg); }` ("see-through figures on a plain white panel", from the pageGradient review). No border, no shadow. Without pageGradient there is no panel.
- Dots: absolutely placed in % of the photo box (`src/styles/ui-polish.css:20-25` today; `:17-22` at `920be49`), e.g. Sugar 26.06 % / 42.21 %, Kidneys 73.94 % / 39.82 %.
- The image was already a cut-out (transparent background), so rembg was not run (Navaneeth's answer: "Remove panel, check edges").

## Files changed (`920be49..476ea61`, plus `fc40452`)
- `src/components/ClinicCard.astro`, `src/components/Icon.astro` (calendar) — A
- `src/components/home/VoiceNote.astro` (static), `src/components/ChatStories.astro` (example label), `src/data/copy.ts` (`voiceNote()`), `src/data/home-interactive-decisions.ts`, `src/styles/home-interactive.css`, `src/styles/ui-polish.css` — B1
- `src/components/home/PlatePhoto.astro`, `src/styles/home-interactive.css` — B2
- `src/styles/ui-polish.css`, `src/assets/home/body-figure-220.webp`, `body-figure-440.webp` — B3
- `docs/confirm/claims-to-review-after-live.csv` (one row: the new screen-reader words)
- Tests: `tests/clinic-card.spec.ts`, `tests/gallery.spec.ts`, `tests/home-interactive.spec.ts`, `tests/home-interactive.test.ts`, `tests/ui-polish.spec.ts`, `tests/card-depth.spec.ts`, `tests/page-gradient.spec.ts`
- Golden: `tests/expected/dist-fc40452.sha256`, `tests/expected/home-main-fc40452.html`, `tests/expected/README.md` (old goldens kept)

## Fix A — Online card "Book" (`fc40452`)
- Markup (`ClinicCard.astro`): `<a href={wa} … rel="noopener"><Icon name="calendar" /><span class="cc-label">Book</span><span class="sr-only"> (opens WhatsApp)</span></a>` — no aria-label, so the accessible name is **"Book (opens WhatsApp)"**: the visible word first (WCAG 2.5.3), then the same "opens WhatsApp" hint pattern as the WhatsApp buttons.
- Icon: Lucide calendar (`<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>`), 1.5 px stroke, **20 px — the same size as the WhatsApp and Directions icons next to it** (the brief said 16 px; Navaneeth chose "20px, same as neighbours").
- Style: the same outline button as WhatsApp (test compares the computed style); Call stays the filled primary (`.cc-p`) on every card. Height ≥ 44 px at 390 (test).
- href: `https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20an%20online%20consultation.` — built by the one formatter (`waHref`, `src/lib/format.ts`), digits from `src/data/site.ts`.
- The card heading keeps its video icon (the service is a video consultation).

## Fix B1 — phone mocks are pictures (`7cd1758`)
- `VoiceNote.astro` is static: `<span class="hi-vn" data-hi-vn>` with the play icon in `<span class="hi-vn-btn" aria-hidden="true">`, the waveform and "0:24" / "0:18" (aria-hidden), and `<span class="sr-only">Voice note, 24 seconds</span>`. No button, no script, no pause icon, no live region.
- Lengths: the cards say 0:24 and 0:18 (the brief said 0:06 / 0:18; the page has 0:24 — Navaneeth: "Keep 24 s and 18 s").
- CSS: `.hi-vn { cursor: default }`, `.hi-vn > * { pointer-events: none }`; button, focus and pressed styles removed; `html .chat { cursor: default }` under uiPolish.
- Label: each `<figure class="chat">` caption reads "Example conversation: <caption>" — the prefix is `sr-only`, and only where uiPolish or homeInteractive is ON (Navaneeth: "Flag-gated cards only"), so the OFF build is unchanged.
- Words added to the homeInteractive labels decision row (`decision-hi-labels`) and the after-live CSV.

## Fix B2 — the plate rests on the vegetables (`232cd87`, review fixes in `476ea61`)
- `data-rest="veg"` on the plate (replaces uiPolish's `data-open`, so the same behaviour with and without uiPolish).
- An IntersectionObserver on the plate's `<section>` (thresholds every 5 %) sets the resting part the first time the section is **≥ 40 % in view, or fills ≥ 40 % of the screen** (the second rule is for a section taller than 2.5 screens: 2.52 screens on a phone held sideways, 844 × 390 — found by the review). Then the vegetables show if nothing else is showing.
- Box: fade 0.2 s (opacity + transform; the dim layer 0.3 → 0.2 s to match); reduced motion: no fade.
- Hover another part → that part; mouse leaves → vegetables. Tap holds a part; tap outside / Escape / tap again → vegetables. The box is never empty once the section has been seen.
- Keyboard: Tab to each part as before; focus on a part's button previews that part, with the box moved clear of the focused button (is-kb, WCAG 2.4.11); Enter / Space hold it (aria-pressed); focus leaving the parts → vegetables.
- Screen readers: the resting and hover states are silent (`aria-live="off"`); a press turns the box polite and **changes its words one frame later** (review fix: many screen readers skip words that change in the same moment the region turns live).
- No focus move, no scroll, no announcement on the automatic opening (tested).
- Layout: the box is an absolute overlay inside the square plate (`aspect-ratio: 1`), so opening it cannot change any height.

**CLS** (PerformanceObserver `layout-shift`, wheel-scrolling from the top into the section, homeInteractive build):

| width | CLS | shifts | page scrolled by itself |
|---|---|---|---|
| 390 | 0.0000 | 0 | no |
| 1440 | 0.0000 | 0 | no |
| 1440, break-once (open box takes 160 px under the plate) | 0.0036 | 1 | test failed, as it should |

At 390 the open box is on screen together with the plate when the section is in view (test; screenshot `390-light/` and `key/`).

## Fix B3 — the body map on the page (`e053efe`, test rewritten in `476ea61`)
- CSS (`src/styles/ui-polish.css`): `html .hi-body-fig.is-photo { background-color: transparent; border-radius: 0; }` — overrides the pageGradient panel for the photo only. No border or shadow existed. Name pills keep their white.
- Images: already cut-outs, so no rembg. At 200 % on grey, purple and the orange glow, a light fringe showed on hair, shirt, hands and feet (pixels on the soft edge > 0.3 lighter than the solid pixel next to them). **1 px defringe**: each see-through edge pixel touching a solid pixel takes that neighbour's colour; alpha untouched (0 alpha values changed); same canvas.

| file | before | after | canvas | light-fringe pixels before → after | opaque-area PSNR |
|---|---|---|---|---|---|
| `body-figure-220.webp` | 22 462 B | **22 296 B** | 220 × 567, alpha | 691 → 466 | 43.2 dB |
| `body-figure-440.webp` | 48 222 B | **48 204 B** | 440 × 1134, alpha | 1 646 → 935 (head 157, shirt/arms 256, hands 152, legs/feet 1 081 before) | 44.4 dB |

Encoded as WebP q84 / q85 with lossless alpha. The originals stay in git history (`920be49`). Edge crops before / after (200 %): `key/b3-edges-before-after.png` on the shots branch. Result: the light outline round the hands and hair on grey is mostly gone; some light pixels stay at the fingertips (935 left); on the page's light fields the two look nearly the same. Reduced, not removed.
- Dot % positions unchanged (the same canvas; the "each dot sits on its body part" test passes; break-once moved Sugar and it failed).

### Contrast (measured in the browser; reduced motion so the page gradient holds still)

| what | against | lowest measured | needed |
|---|---|---|---|
| dot name, ink on its white pill (6 names) | the pill | 17.18 (ink #1A0E50 on white, all 6) | 4.5 |
| ring's purple edge, on the page (photo, dots and fixed bars hidden) — figure under the header | page gradient (purple field at 390) | 7.69 (all-four) / 8.93 (no gradient) | 3 |
| same, figure at the bottom of the screen | page gradient (orange field side at 1440) | 9.52 | 3 |
| worst case anywhere in the fields (calculated): purple 20 % peak / orange 25 % peak | the field's strongest point | 6.70 / 7.20 | 3 |
| ring's purple edge over the photo | the photo around it | 3.50–5.94; **Cholesterol 1.05** (on the neck) | — |
| ring's purple edge vs its white disc (inside the ring) | — | 9.52 | 3 |

- The orange glow never sat behind a ring at the measured positions (its peak is bottom-right of the screen); the calculated worst case is 7.20.
- Cholesterol: over the photo its outer edge is the purple edge on skin (1.05:1); the ring stays visible by its white disc inside the purple edge (9.52:1) and the white name pill next to it. This is not new — the dots have sat on the photo since ui-polish item 2; B3 only removed the panel where the photo is see-through. If wanted: a 2 px white outer ring on every dot would give ≥ 3:1 against any background (not done: a design change).

## Tests — `npm test` at `476ea61` vs the BODYMAP-FLAKE note (`0d5b2b1`)
`npm test` at **`476ea61`**: **exit 0**, 17:07:30 → 17:42:37 (35 min 7 s). **0 failures in every stage** (no `✘` anywhere in the log).

| stage | BODYMAP-FLAKE (`0d5b2b1`) | `476ea61` | why it changed |
|---|---|---|---|
| unit | 425 | 425 | same |
| Playwright default (both sizes) | 846 passed / 833 skipped | 846 / **855** | +22 skipped: the new B1/B2/B3 tests are ON-build only |
| link check / noindex (`dist/`) | 0 broken (1925) / 38 | 0 broken (1925) / 38 | same — the Book link replaces the Video link (same URL) |
| gallery | 38 | 38 | same |
| people | 150 / 90 | 150 / 90 | same |
| tracking | 39 / 21 | 39 / 21 | same |
| switches | 267 / 145 | 267 / 145 | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 / 18 | 20 / 18 | same |
| draft | 189 / 41 | 189 / 41 | same |
| home-interactive | 174 / 20, 0 broken (1965) | **187 / 23**, 0 broken (**1964**) | +13 new B1/B2 tests; −1 link: the voice note's `<script src>` is gone (the checker counts script files) |
| card-depth | 122 / 4, 0 broken (1963) | 122 / 4, 0 broken (1963) | same |
| page-gradient | 260 / 4, 0 broken (1963) | 260 / 4, 0 broken (1963) | same |
| page-gradient, all three | 260 / 4, 0 broken (2041) | 260 / 4, 0 broken (**2040**) | −1 link: the voice-note script |
| page-gradient + people | 82 | 82 | same |
| ui-polish (uiPolish alone) | 153 / 23, 0 broken (1981) | **155 / 27**, 0 broken (1981) | +2 B1 tests; +4 skipped (homeInteractive-only B2/B3 tests) |
| ui-polish + homeInteractive | 171 / 5, 0 broken (2024) | **177 / 5**, 0 broken (**2023**) | +6 B1/B3 tests; −1 link (voice-note script) |
| ui-polish, all four | 171 / 5, 0 broken (2100) | **177 / 5**, 0 broken (**2099**) | same as above |
| tracking cookie (ui-polish) | 2 | 2 | same |

No new failures. The run before this one (at `e053efe`) was stopped on purpose part-way (all green so far) when the review asked for code changes.

## Break-once (each new rule broken on purpose, the test failed, the file put back byte for byte — `cmp` OK each time)

| rule | break | test | result |
|---|---|---|---|
| A: Book href | href = the "book a visit at SugarCARE Online" text | clinic-card "action buttons" | failed ("…book a visit at SugarCARE Online."), restored |
| B1: nothing in the mock is a tab stop | `tabindex="0"` on the voice note's play icon | home-interactive "Example conversation" | 2 failed, restored |
| B1: no hand cursor | `html .chat { cursor: pointer }` | ui-polish "B1:" | 2 failed ("cursor over a picture of a control"), restored |
| B2: resting state | `data-rest="rice"` | home-interactive "UI-FIXES-1 B2" | 9 failed, restored |
| B2: CLS 0 | the open box takes 160 px under the plate (`.hi-plate:has(.hi-plate-tip.is-on) { margin-bottom: 160px }`) | "layout shift" | 1440 failed (CLS 0.0036); 390 passed — when the box opens at 390, everything below the plate is still under the screen edge, so the browser does not count the shift (nothing visible moves), restored |
| B2 review: words a frame after polite | fill in the same frame | "later frame" | 2 failed, restored |
| B2 review: short screens | only "40 % of the section" counts | "sideways" | 2 failed, restored |
| B3: dot positions | Sugar 26.06 % → 30 % | "each dot sits" | 2 failed ("sugar x"), restored |
| B3: no panel | the transparent rule removed | "B3: no panel" | 2 failed, restored |
| B3: ring contrast on the page | a purple panel (#6A52B8) behind the figure | "B3: each ring" | 2 failed ("sugar (top): the purple edge against the page gradient"), restored |
| B3: ring look | edge colour #C9C3E6 | "B3: each ring" | 2 failed ("ring look"), restored |

A first CLS break (`position: relative` on the box) did not shift anything (the plate is a fixed square), so it proved nothing; the 160 px break replaced it.

## All switches OFF: byte-identical to main + `website/online-book`
- `tests/expected/dist-fc40452.sha256` = every file of the OFF build at `fc40452` (121 files, footer year normalised as before). Compared with the old golden `dist-1f202de.sha256`, only `index.html` and `clinics.html` differ, and in each only the Online card's third button (character diff).
- `card-depth`, `page-gradient`, `ui-polish` and `home-interactive` specs each rebuild the OFF build and compare every file with that golden; they pass in the full run at `476ea61` (table above). The review re-checked the golden by direct comparison.
- Direct check after the full run: the `dist/` that `npm test` built at `476ea61` (all switches OFF), hashed with the same helper (`distManifest`): **121 files, 0 only in the build, 0 only in the golden** — byte-identical to main + `website/online-book`.

## Tap-only walk (all four switches ON, `dist-all-four`; the home page is the only typed address; external requests aborted by the walk, never sent)
| size | step | how | result |
|---|---|---|---|
| 390 / 1440 | home | typed URL (the only one) | `/` |
| 390 / 1440 | "Book a visit" (390: from the menu) | tap / click | `/clinics.html` |
| 390 / 1440 | Online card → **Book** | tap / click | name "Book (opens WhatsApp)"; it asked for `https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20an%20online%20consultation.` — aborted by the walk, never sent |
| 390 / 1440 | logo → home | tap / click | `/` |
| 390 / 1440 | chat row → "Next chat" ×2 → tap the voice note | tap / click | card named "Example conversation: Send a voice note"; the row's HTML identical before and after the tap |
| 390 / 1440 | scroll to the plate | scroll | box: vegetables "Thoran and avial (about 1½ cups)" |
| 390 / 1440 | tap rice | tap / click | box: rice |
| 390 / 1440 | tap the heading (outside) | tap / click | box: vegetables |
| 390 / 1440 | body map → Heart | tap / click | "Heart — Sugar, BP, cholesterol and weight all add load on the heart." |

Every step was reached by tapping; the only typed address is the home page.

## Review — independent sub-agent (read-only, did not write the code), on `c7e4d88..fc40452` and `920be49..e053efe`
Verdict: **With fixes**. Fixed in `476ea61`:
1. **B3 contrast test could never fail** (a white disc with a purple edge always has one of the two ≥ 3.09:1 against any colour). Rewritten: ring look asserted, and the purple edge measured against the page gradient alone (≥ 3); over-the-photo numbers logged. While rewriting it I found the test also had to wait until the dots were really hidden (their transition delays `visibility` by a frame) and hide the fixed bars.
2. **First press after the resting vegetables may not be read out** (region turned polite and words changed at once). Fixed: words change one frame later. Test fails before, passes after.
3. **Short screens never got the vegetables** (40 % of a 2.52-screen section can't be in view). Fixed and tested at 844 × 390.

Not changed (noted):
- Escape anywhere on the page sends the plate back to vegetables (also under a resting mouse). Kept: Escape is the documented "let go".
- Scrolling **up** into the section can open the box while the text column is in view; the box is then just above, in the plate. Kept.
- The reduced-motion rule I added for the plate is redundant (base.css already forces 0.01 ms with `!important`); the test reads ≤ 0.00001 s either way.
- Book and WhatsApp on the Online card have the same href and the same `data-track` value (tracking is OFF): analytics could not tell them apart. Question for Jithin.
- "Example conversation: " is in `ChatStories.astro`, not `copy.ts`, and is listed only in the homeInteractive decision row (it also shows with uiPolish alone).
- Without uiPolish the voice note's play icon is still a filled purple circle (the brief kept the look); it has no button, no cursor and no focus.

## `/security-review` (on the same diff)
No findings with confidence ≥ 8. Checked: the Book href is built at build time from fixed data (`waHref` + `encodeURIComponent`), the same URL the Video button had; `rel="noopener"`, no `target="_blank"`; no URL/hash/DOM input reaches any sink; the plate script only toggles classes and clones build-time `<template>`s; VoiceNote lost its script. Discarded: data sent to WhatsApp (2/10 — fixed generic text, after a visitor's tap), tabnabbing (1/10), DOM injection via `data-k` (1/10).

## Screenshots — `shots/website-ui-fixes-1` @ `06e1074` (orphan branch, local only, not pushed)
28 files, 6.1 MB, worktree `/home/navaneeth/shots-website-ui-fixes-1`.
- `1440-light/` (8) and `390-light/` (7): the tap-only walk above, `steps.txt` in each.
- `1366-light/`: R1.
- `key/`: `a-online-card-book-390`, `b1-voice-note-card-1440`, `b2-plate-resting-vegetables-390`, `b3-body-map-before-panel-1440` / `b3-body-map-after-1440`, `b3-edges-before-after` (200 %, grey / purple field / orange field, original vs defringed), `r1-chat-row-1366`, `r2-calicut-card-1440`; `steps.txt`.
- `README.md`. Never on the feature branch, never under `docs/shots/`.

## Report-only
**R1 — the 4th chat card cut off at 1366 / 1440.** It is a deliberate sideways-scrolling row (`src/components/ChatStories.astro:21`: `<div class="chats" tabindex="0" role="region" aria-label="Example chats — scroll sideways for more">`). At 1440 the row is 1160 px wide and holds 1572 px of cards (homeInteractive ON: 5 cards), so the 4th card shows its left part.
- Cues that exist: the cut 4th card itself (a peek); the lead line "Swipe to see a week with SugarCARE."; the ‹ › buttons (RowNav, "Previous chat" / "Next chat") under the row on the right; the fine print "Example chats with made-up names."
- Keyboard: the row is a tab stop; ArrowRight scrolls it (measured 4 → 320 px); the ‹ › buttons are real buttons.
- Found while checking: the always-visible WhatsApp button (ui-polish item 1) covers the "Next chat" button while that button is in the bottom ~80 px of the screen (1366 and 1440); a little more scrolling frees it.
- **My pick: keep it as a scroll row.** The peek is the usual cue and there are arrows and keyboard scrolling. Optional (for Jithin): put the ‹ › buttons at the left under the row, so the floating button never sits on them. Screenshots `1366-light/R1-chat-row-1366.png`, `1440-light/03-chat-cards.png`.

**R2 — Calicut has no address line.** Clinic data: `src/content/clinics/<slug>.json`, read by `ClinicCard.astro`. `src/content/clinics/calicut.json`: `"name": "Calicut"`, `"town": "Calicut"`, **`"address": ""`** (line 6), `addressVerified: false`, `"confirm": ["English address missing"]`; the Malayalam address (`addressMl`, line 9) is there and ends "കോഴിക്കോട്". "Kozhikode" appears nowhere in English. `tirur.json` also has an empty address. The card hides an empty field by design (facts only from data; nothing invented). Pick: Jithin sends the English address (it is already on `docs/confirm/facts-to-confirm.csv`); keep the name "Calicut" unless he wants "Kozhikode" — his call. Screenshot `1440-light/…R2-calicut-card.png`.

**R3 — the old Video button and video calls.** It opened the same WhatsApp link as Book does now (`wa.me/919292025379` with the online-consultation text); it never started a video call. Other mentions: the Online card's line "Video consultation from anywhere" (`src/content/clinics/online-consultation.json`), the online clinic page's description "…by video…" (`src/pages/[clinic].astro:46`) and the components gallery (`src/pages/_components.astro:85`, never built into `dist/`). No Meet / Zoom / Jitsi or other video-call link anywhere. Pick: keep the words (the consultation is by video once booked); the booking goes through WhatsApp.

## Assumptions
- No existing way to preselect Online on `/clinics.html` → WhatsApp 929 (A2's fallback).
- Calendar icon 20 px (Navaneeth), not 16 px.
- Voice notes keep 0:24 / 0:18 (Navaneeth), read as "Voice note, 24 seconds" / "18 seconds".
- "Example conversation:" is screen-reader text only and only in builds with uiPolish or homeInteractive ON (Navaneeth: flag-gated cards only).
- B2 applies wherever the plate renders (homeInteractive ON), with or without uiPolish.
- Keyboard focus on a portion previews that part (it keeps the resting box from covering a focused button at 390). Not asked for; needed for WCAG 2.4.11.
- "40 % in view" also counts the section filling 40 % of the screen (short screens).
- The plate's dim layer fade 0.3 → 0.2 s to match the box; reduced motion: no fade on the box, lift or dim.
- B3: no rembg (already a cut-out; Navaneeth); defringe 1 px because a fringe showed.
- No screenshot baseline files exist in the repo (`toHaveScreenshot` is not used), so "update the baseline for this section" = the new shots on the shots branch.

## NOT done
- Real phones, iPhone Safari, a real screen reader (NVDA / VoiceOver) — the "read once" and "first press read out" checks are DOM / timing tests, not a screen reader.
- Jithin's approval of the AI-made person image (body map) — still on the homeInteractive / uiPolish decision rows.
- Nothing pushed (feature branches or shots), merged or deployed.
- The Cholesterol dot over the photo (1.05:1 outer edge) — reported, not changed.

## Questions for Jithin / Navaneeth
1. Calicut: please send the English address (and say if the card should read "Kozhikode").
2. Book and WhatsApp on the Online card share the same link and tracking name — should Book get its own tracking name when tracking goes on?
3. R1: Chat row: keep the cut 4th card as the scroll cue (my pick)? And move the ‹ › buttons to the left so the floating WhatsApp button cannot cover them?
4. Do you want a white outer ring on the body-map dots so each stands out ≥ 3:1 on any part of the photo (Cholesterol is 1.05:1 on the neck today)?

---

## Follow-up 1 — Claude's review, 11 Dec 2026 (`29fefb7`)

Skills: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (5–6), requesting-code-review, frontend-ui-engineering, sugarcare-design, accessibility-review, playwright-cli — loaded with the Skill tool earlier in this session (none missing). Branch `website/ui-fixes-1` only; nothing pushed, merged or deployed.

### What changed
1. **Defringe reverted.** `git checkout 920be49 -- src/assets/home/body-figure-220.webp src/assets/home/body-figure-440.webp`. On the real page backgrounds (purple 20 %, orange 25 %, white) the 1 px defringe made hair and fingers jagged; the original's light fringe only shows on dark grey, which the site never uses. The sections above that describe the defringe (Fix B3, image sizes, edge crops) are superseded by this.
2. **Kept from B3:** no panel behind the photo, same canvas, same dot positions (no change in CSS or markup).
3. **Tests:** the B3 test now checks each photo's sha256 against the 920be49 file (`tests/ui-polish.spec.ts:145`), instead of "not larger than"; a new test proves the panel stays without uiPolish (below).

| file | change |
|---|---|
| `src/assets/home/body-figure-220.webp` | back to 920be49 (22 462 B, sha256 `10470382…d9f4`) |
| `src/assets/home/body-figure-440.webp` | back to 920be49 (48 222 B, sha256 `b9554a43…c23f`) |
| `tests/ui-polish.spec.ts` | B3: the photos are the 920be49 files (sha256), canvas 220×567 / 440×1134, WebP with alpha |
| `tests/page-gradient.spec.ts` | new describe at :450, test at :453 — the flat figure keeps its white panel when uiPolish is OFF |

### Where the panel is removed (why `git diff 920be49 fa1f801 -- src/styles/page-gradient.css src/components/home/BodyMap.astro` is empty)
- The panel is **drawn** by `src/styles/page-gradient.css:71` — `html .hi-body-fig, html .ckm-svg { background-color: var(--surface-2); border-radius: var(--r-lg); }` — unchanged since 920be49.
- It is **removed** by `src/styles/ui-polish.css:12` — `html .hi-body-fig.is-photo { background-color: transparent; border-radius: 0; }` (added in `e053efe`). Same specificity as the page-gradient rule, later in the cascade (`BaseLayout.astro:61` links page-gradient.css, `:62` ui-polish.css).
- It is scoped to uiPolish twice over: ui-polish.css is linked only while uiPolish is ON (`src/layouts/BaseLayout.astro:62`, `{uiPolishOn && <link …>}`), and `.is-photo` is only on the photo figure (`src/components/home/BodyMap.astro:53`, rendered when `PHOTO = __UI_POLISH__`, :28); the flat figure is `<div class="hi-body-fig">` (:67).
- So no change in scope was needed: 2(a) passed on the first run.

### Proof
| case | build | computed `.hi-body-fig` | test | screenshot |
|---|---|---|---|---|
| (a) pageGradient ON, uiPolish OFF | `dist-all-three` (pageGradient + homeInteractive + cardDepth) | class `hi-body-fig` (flat figure), background `rgb(255, 255, 255)`, radius `16px` (= `--r-lg`), no ui-polish stylesheet | `tests/page-gradient.spec.ts:453` — 2 passed (390 + 1440) | `key/b3-gradient-only-panel-1440.png` |
| (b) pageGradient ON, uiPolish ON | `dist-all-four` | class `hi-body-fig is-photo`, background `rgba(0, 0, 0, 0)`, radius `0px` | `tests/ui-polish.spec.ts:145` (B3: no panel) — passes in "ui-polish + HI" and "all four" | `key/b3-body-map-after-1440.png` |

### Break-once (each file put back, `cmp` OK)
| rule | break | result |
|---|---|---|
| panel stays without uiPolish | `html .hi-body-fig { background-color: transparent; border-radius: 0; }` added to page-gradient.css | 2 failed (`toEqual`, 390 + 1440) |
| photos are the 920be49 files | the defringed 440 webp (from `fa1f801`) put back | 2 failed (`/_astro/body-figure-440…webp: the 920be49 photo`) |

### Image sizes and edges
| file | 920be49 | UI-FIXES-1 (`e053efe`, defringed) | now (`29fefb7`) |
|---|---|---|---|
| body-figure-220.webp | 22 462 B | 22 296 B | **22 462 B** (identical, sha256) |
| body-figure-440.webp | 48 222 B | 48 204 B | **48 222 B** (identical, sha256) |

`key/b3-edges-before-after.png`: head and left hand at 200 % on the purple field, the orange field and white; left = 920be49, right = now. The files are byte-identical (`cmp`), and 0 of 6 tiles differ pixel for pixel.

### Tests — `npm test` at `29fefb7` vs UI-FIXES-1 (`476ea61`)
First run (08:52 → 09:16): **exit 1**. One failure in the `draft` stage: `tests/home.spec.ts:41` "hero image…" at desktop-1440, `expect.poll(img.complete && naturalWidth > 0)` timed out after 5 s. That test checks the home hero (banner image), which this follow-up does not touch. Ran it alone in the draft build `--repeat-each=10`: 40 passed. Ran the whole suite again unchanged.

Second run (09:17:06 → 09:55:04, 37 min 58 s): **exit 0**, no `✘` in the log.

| stage | UI-FIXES-1 (`476ea61`) | `29fefb7` | why |
|---|---|---|---|
| unit | 425 | 425 | same |
| Playwright default | 846 / 855 | 846 / **857** | +2 skipped: the new 2(a) test runs only in dist-all-three |
| links / noindex (`dist/`) | 0 broken (1925) / 38 | 0 broken (1925) / 38 | same |
| gallery | 38 | 38 | same |
| people | 150 / 90 | 150 / 90 | same |
| tracking | 39 / 21 | 39 / 21 | same |
| switches | 267 / 145 | 267 / 145 | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 / 18 | 20 / 18 | same |
| draft | 189 / 41 | 189 / 41 | same (second run) |
| home-interactive | 187 / 23 (1964) | 187 / 23 (1964) | same |
| card-depth | 122 / 4 (1963) | 122 / 4 (1963) | same |
| page-gradient | 260 / 4 (1963) | 260 / **6** (1963) | +2 skipped: the new test (needs homeInteractive) |
| page-gradient, all three | 260 / 4 (2040) | **262** / 4 (2040) | +2: the new test runs here |
| page-gradient + people | 82 | 82 | same |
| ui-polish | 155 / 27 (1981) | 155 / 27 (1981) | same |
| ui-polish + HI | 177 / 5 (2023) | 177 / 5 (2023) | same |
| ui-polish, all four | 177 / 5 (2099) | 177 / 5 (2099) | same |
| tracking cookie | 2 | 2 | same |

All 8 link checks: 0 broken; noindex on all 38 pages.

### OFF build
The `dist/` built by the second run, hashed with `distManifest` (footer year normalised): **121 files, 0 only in the build, 0 only in the golden** `tests/expected/dist-fc40452.sha256` — byte-identical to main + `website/online-book`.

### Screenshots
`shots/website-ui-fixes-1` @ `664ec9e` (local, not pushed): retaken `key/b3-body-map-after-1440.png` and `key/b3-edges-before-after.png`; new `key/b3-gradient-only-panel-1440.png`; `key/steps.txt` and `README.md` updated. The walk folders were not retaken (layout unchanged; only the photo's edge pixels differ from 476ea61).

### Not done / notes
- The one hero-image failure in the first run did not come back in 40 repeats or the second full run; I did not find its cause (it is outside this change). If it shows again, it needs its own look.

### Review — independent sub-agent (read-only, did not write the code), on `fa1f801..29fefb7`
Verdict: **Ready: Yes**. No Critical or Important findings. It checked every switch combination: the flat figure keeps its panel whenever pageGradient is ON. The photo never has one, because the ui-polish rule `.hi-body-fig.is-photo` (0,2,1) beats page-gradient's `.hi-body-fig` (0,1,1) whatever the order, and `is-photo` and the ui-polish link come from the same `uiPolishSwitch()`. The new test's skip runs it only in dist-all-three. An empty `--r-lg` cannot make it pass (the radius would be `0px`, caught by `> 0`). The 220/440 order in the srcset is fixed (BodyMap.astro:55) and the sha256 is looked up by width.
Minor, not changed (each fails safe, never a false pass):
- `rLg: look.rLg` in the `toEqual` compares the value with itself (`tests/page-gradient.spec.ts:465`).
- Comparing with the token text would break if `--r-lg` were ever written as `1rem`.
- The skip reads environment variables, not the built state.
