# Phase 4 FIX-1 — progress

Branch `claude/happy-thompson-0pw2bo` (fast-forwarded to Phase 4 tip e25f62b before any change). Node v24.22.3, `CHROME_PATH=/usr/bin/google-chrome`, ports 4321/4322 free. Site stays hidden; no switch changed.

## Task 0 — base run on e25f62b (no code change)
`npm test`, exit 0, 16 m 23 s on this machine.
| Check | Expected | Actual |
|---|---|---|
| Unit (`node --test`) | 212 pass / 0 fail | **212 / 0** |
| Playwright, normal build | 513 passed / 0 failed | **513 passed** (7.4 m) |
| Link check | 0 broken, 36 pages, pending 0 | **0 broken**; noindex on all 36 pages |
| Gallery | 38 | **38** |
| People preview | 92 | **92** |
| Tracking-ON build | 36 | **36** |
| Switch build | 257 | **257** |
Base = expected. Nothing to stop on.

## Task 1 — email breaks inside a word at 320 px — DONE
- Test first (failed on e25f62b): `tests/fix1.spec.ts › task 1` — `/contact.html at 320` failed with a line starting "nics.c|om" (the address broke after "…clinics.c").
- Fix: ONE helper `emailBreaks()` in `src/lib/format.ts` writes every visible email as one wrapper span with `<wbr>` before "@" and before each "." (the `href` is untouched); used in Contact, Footer, In the news, Our story investor link. `base.css`: `a[href^='mailto:'] { overflow-wrap: normal }`; each part `.em { overflow-wrap: break-word }` as the last fallback.
- Deviation, measured: the brief says keep `anywhere` as the fallback. Tried it first: Chrome then shrinks the link's minimum width to one letter in the flex row and breaks "arketi|ng@sug…". `break-word` does the same job (breaks a part only if it alone is wider than its column) without that side effect. Also found: the links are flex rows, so the helper must return ONE wrapper (separate spans would be separate flex items).
- Unit test `tests/email.test.ts` (4). After: contact 320 → "marketing@sugarcareclinics" / ".com"; In the news 320 → "Write to marketing" / "@sugarcareclinics.com"; footer 320 → one line. 20 e2e checks (3 pages × 3 widths + 1) pass; neighbouring suites pass.

## Task 2 — consent banner on a phone held sideways — DONE (tracking-ON test build only; the normal build has no banner)
- Test first (failed on e25f62b): `tracking.spec.ts › 844×390 / 667×375 (phone on its side)` — banner 214 px = 55% / 57%; the home h1's first line (y 104–157 / 105–148) sat under it.
- Fix (`CookieBanner.astro`): link + buttons are wrapped in `.cookie-act` (`display: contents` everywhere except below), and `@media (orientation: landscape) and (max-height: 500px)` makes a two-column row: heading + text left, policy link above Accept | Reject on the right. Same words, same DOM order (heading, text, link, Accept, Reject), Accept and Reject the same size and weight, link stays its own 44 px row. The banner keeps its place above the floating WhatsApp button (844) or the Call / WhatsApp bar (667).
- After: **844×390 → 106 px (27%)**, **667×375 → 118 px (31%)** (limits 156 / 150). h1 first line fully visible (banner top 194 / 172, h1 line ends 157 / 148). Whole tracking spec: 38 passed (36 before + the 2 new). Portrait 360 / 390 and 1440 tests unchanged and pass.
- Side note (not in the brief): at 568×320 (an old small phone sideways) the same layout is 142 px = 44%.

## Task 3 — video posters — DONE
- Test first (failed on e25f62b): `fix1.spec.ts › task 3` — the big poster had a `.yt-title`; small card gap between title bottom and play-button top was **89.7 px** (title at the top, button at the bottom).
- Fix (`VideoPlayer.astro`, one component): the big (wide) poster renders no title text — the button keeps `aria-label="Play video: <title>"`, the caption under it stays (before and after the tap); a small (tall 9:16) card is a centred column: title, 12 px, play button. Card size unchanged: 150 × 266.7 at 390 (test pins it, ±2 px), 9:16 held on every card.
- After: gap **12 px** on every small card (home row + Metabolic Health Check, 390 and 1440); group centred in the card. Existing video tests (nothing from YouTube/Google before the tap; youtube-nocookie iframe after it; keyboard; bad id) pass. Note: titles of different length make the play buttons sit at slightly different heights from card to card — that is the "centred group" the brief asks for.

(Task 1 follow-up, found by the full-suite run: Phase 4's `mobile.spec.ts › email links wrap inside their column` asserted `overflow-wrap: anywhere` on the link — exactly what task 1 replaces. It now asserts "fits in its column, `overflow-wrap: normal`, a `<wbr>` present". The fit check is unchanged.)

## Task 4 — footer row spacing at 390 — DONE
- Test first (failed on e25f62b): `fix1.spec.ts › task 4` — the space between the TEXTS of two rows was 25 px for one-line rows but **15 px** next to "Metabolic Health Check" (it wraps; its two lines sat flush against its own box). The link boxes themselves touch (gap 0) — so the test measures text-to-text, not box-to-box.
- Fix (`Footer.astro`): every footer link and the Cookie settings button: `min-height: 44px`, `padding: 10px 0`, `line-height: 24px`, label centred. A wrapped label grows its own row (44 → 68 px for "Metabolic Health Check").
- After (390, Home / Contact / Pricing): every footer link ≥ 44 px; text-to-text gap **25 px in every column**, wrapped or not (±2 allowed). Layout, mobile, float, action-bar, brand suites pass.

## Task 5 — hero intro lines at 1440 — DONE
- Test first (failed on e25f62b, 18 of the hero pages): `fix1.spec.ts › task 5` — longest rendered line of the paragraph after the h1 (Range per character): Our story **100**, home **81**, others 79–93; only the short leads passed.
- Fix (`base.css`): ONE rule `main h1 + p { max-width: 40ch }` (first tried 44ch: Our story = 74 of 75, too tight for a Mac where text is narrower; 40ch gives room). The global `p { max-width: 60ch }` stays for every other paragraph; headings and the left edge are untouched. There is no shared hero component, so the one rule is the shared place; it also covers the lead under the h1 of the Malayalam pages.
- After at 1440: Our story **68**, home **61**, What we treat 63, Pricing 60, In the news 62, Metabolic Check 58, Clinics 58, a clinic page 59. 23 checks pass; review-fixes (60ch for other paragraphs), home, layout suites pass.

## Task 6 — docs rows (scripts only; page words unchanged) — DONE
- Test first (failed on e25f62b): `tests/to-confirm.test.mjs` — (a) the caption-line row; (b) the generated docs carry both new rows, the privacy claim stays `approved: false`.
- (a) `scripts/to-confirm.mjs`: `captionLine()` + `videoRows()` add one row per video that shows a caption line: "<series/episode> · <language> · <length>", status unverified, who Jithin. Only the podcast has one: "SugarCARE Podcast Ep. 1 · Malayalam · 28 min". The 9 shorts (caption = title, no tag) add none, a video with no caption data does not crash. First draft split on " — " and wrongly made a row for "Tea, coffee, soda — how much hidden sugar?" (a dash inside a title): the series is now only what follows "<title> — "; a unit case pins it. `docs/data-to-confirm.md` regenerated by the build: Videos 20 → 21 rows, total 298 → 299.
- (b) `scripts/claims-to-review.mjs`, row 73: "What to check" now ends "— says no cookies while the next paragraph says YouTube may store its own data after a tap — lawyer to word". Page text unchanged; `docs/claims-to-review.md` regenerated by `node scripts/claims-to-review.mjs` (one line changed).
- Live-build guard: `go-live-build.test.mjs` still passes (4/4) and now also asserts the privacy claim is listed ("claims: not approved — "This website has no forms…"").

## Break-once (scratch worktree `/tmp/sc-break-fix1`, removed, `git status` clean)
| # | Break | Test that failed |
|---|---|---|
| 1 | `<wbr>` removed from `emailBreaks` | `fix1.spec.ts › task 1 › /contact.html at 320` (line starts "…" mid-word) + 2 of 4 unit tests in `email.test.ts` |
| 2 | landscape `@media` rule removed from `CookieBanner.astro` | both `tracking.spec.ts › … (phone on its side)` tests: banner 214 px = 55% / 57% |
| 3 | title put back on the big poster | `fix1.spec.ts › task 3 › big poster` (mobile + desktop): `.yt-title` count 1, expected 0 |
| 4 | `main h1 + p` max-width removed | `fix1.spec.ts › task 5` — 18 hero pages fail (79–100 characters per line) |

## Review + full run
- First full run on 3a8df38: unit, Playwright (554), links, gallery, people, tracking all green; the **switch build had 6 failures** — `ml.spec.ts › only Malayalam is visible` (3 pages × 2 sizes): that test joins every text node with a space, so an address now written in pieces read as "marketing sugarcareclinics com". Test artifact, not a page change; the test now takes a mailto link's text once. `ml.spec.ts` alone: 31 passed. Then the whole `npm test` was run again on the final commit (see the report).
