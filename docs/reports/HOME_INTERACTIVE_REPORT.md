# HOME-INTERACTIVE report — 3 home-page sections behind a new switch (OFF), for Jithin's review on a preview (9 Dec 2026)

**Status:** Tasks A, B and C are built behind the new switch `homeInteractive`, which is **OFF**. With the switch OFF, the built home page is **byte-identical to main @ `c7e4d88`** (tested). It turns ON only in a preview build: `PREVIEW_HOME_INTERACTIVE=1`, which a live build and a Vercel production build both refuse.
- Full `npm test` at the final code sha: **exit 0, 0 failures in every stage** (23 min).
- Live-build dry run with the switch OFF: **0 blocking, 0 warnings**.
- Review: done, findings fixed.
- Screenshots: on `shots/website-home-interactive`.
- `PUBLIC_SITE_LIVE` is still false; the existing flags (malayalam, glp1, reportCheck, cookieSettings) are still OFF. No merge, no deploy, no vercel command, no DNS.

**Skills:**
- **Loaded:** incremental-implementation, test-driven-development, verification-before-completion, git-workflow-and-versioning, requesting-code-review, sugarcare-design, accessibility-review, sugarcare-marketing-compliance, sugarcare-core (its short checklist of ux-checks, build safety, copy and planning).
- **NOT loaded:**
  - systematic-debugging: no bug hunt was needed beyond the review findings, which were measured with tests before they were fixed.
  - dmpro-build-safety: no database, roles, money or stock. Its sections 5–6 (switch OFF, break once, shots on their own branch, review) were followed through sugarcare-core.
  - playwright-cli: the screenshots and checks use this repo's own Playwright.
  - sugarcare-ux-checks (full): covered by sugarcare-core and the review agent.

## Branches and commits
Work branch `website/home-interactive`, from `c7e4d88` (tag `fix-2-done`). Screenshots on the orphan branch `shots/website-home-interactive`.

| Task | sha | What |
|---|---|---|
| switch | `a32302d` | `homeInteractive: false` in `src/data/flags.ts`; `PREVIEW_HOME_INTERACTIVE=1` turns it on for preview builds only (`src/lib/switches.ts`); the go-live guard refuses it; the local output goes to `dist-home-interactive/` |
| A | `77d2d55` | Plate photo with three tappable portions (plate.html) |
| B | `2212993` | Body map in place of the 3-circle picture (body-map.html) |
| C | `28d8746` | WhatsApp cards "Chat in Malayalam" and "Send a voice note" at places 2 and 3 (whatsapp.html) |
| tests | `499612a` | Real-build refusals (live and Vercel production); compliance spec on the ON build; `test:home-interactive` added to `npm test` |
| review fixes | `b31ea28` | Focus not covered; no dot over another; Vercel preview only; Jithin's decisions in the guard (below) |
| report | (this commit) | this file |
| shots | `6d8ccde` on `shots/website-home-interactive` | "docs: website-home-interactive screenshots" |

## Files (full paths)
- New:
  - `/home/navaneeth/sugarcare-website/src/components/home/PlatePhoto.astro`
  - `…/src/components/home/BodyMap.astro`
  - `…/src/components/home/VoiceNote.astro`
  - `…/src/styles/home-interactive.css`
  - `…/src/assets/home/smarter-plate.webp` (the demo's `smarter.webp`)
  - `…/src/data/home-interactive-decisions.ts`
  - `…/tests/home-interactive.spec.ts`
  - `…/tests/home-interactive.test.ts`
  - `…/tests/expected/home-main-c7e4d88.html` (golden copy of main's home page)
  - `…/tests/expected/README.md` (how to regenerate it)
  - this report
- Changed:
  - `…/src/data/flags.ts`, `…/src/data/copy.ts` (`homeInteractive`: every new word, `draft: true`), `…/src/lib/switches.ts`, `…/src/lib/go-live.ts`, `…/astro.config.mjs`
  - `…/src/pages/index.astro`, `…/src/components/ChatStories.astro` (an `extra` prop; its `<style>` is untouched)
  - `…/scripts/claims-to-review.mjs`, `…/scripts/claims-after-live.mjs`, `…/docs/claims-to-review.md`, `…/docs/confirm/claims-to-review-after-live.csv`
  - `…/package.json`, `…/.gitignore`
  - `…/tests/go-live-build.test.mjs`, `…/tests/compliance.spec.ts`, `…/tests/csp.spec.ts`, `…/tests/claim-approval.test.ts`, `…/tests/claims-after-live.test.ts`
- The demo HTML files in `~/Downloads/home-interactive/` were used as reference only and are **not committed**.

## The switch — how it works, and how to turn it ON for a Vercel preview only
- `src/data/flags.ts`: `homeInteractive: false` (committed OFF; a unit test fails if it is committed ON).
- `PREVIEW_HOME_INTERACTIVE=1` turns it ON for that one build. Only `1`, `0` or empty are accepted; any other value stops the build.
- **Refused:**
  - with `PUBLIC_SITE_LIVE=true`: the go-live guard prints `PREVIEW_HOME_INTERACTIVE=1 turns the homeInteractive switch on — preview builds only, never live` and lists every unapproved draft row and decision;
  - with `VERCEL_ENV=production`;
  - on Vercel (`VERCEL=1`) with any `VERCEL_ENV` other than `preview`.

  Each refusal is tested on a real build (`tests/go-live-build.test.mjs`).
- **Output folder:**
  - On the laptop the build goes to `dist-home-interactive/` (git-ignored), never `dist/`. `SC_OUT_DIR=./dist` with the variable stops the build.
  - On a Vercel Preview deployment it is the normal folder, because Vercel serves what the build writes.
- **OFF = no change:**
  - The new CSS is a separate file that is linked only while ON (`index.astro` imports it with `?url`).
  - The components have no `<style>`, so nothing of theirs is bundled while OFF.
  - Their scripts ship only with the component.
  - Two tests check this: `dist/index.html` must equal `tests/expected/home-main-c7e4d88.html` byte for byte, and no file of the switch may ship.
- **To see it on a Vercel preview (Jithin):**
  1. In Vercel → Project → Settings → Environment Variables, add `PREVIEW_HOME_INTERACTIVE` = `1`. Tick **Preview** only (not Production, not Development). You can limit it to the branch `website/home-interactive`.
  2. Redeploy that branch's preview.
  3. To turn it off again, delete the variable and redeploy.

  Even if the variable is ticked for Production by mistake, the production build stops with an error rather than shipping it. Preview hosts already send `X-Robots-Tag: noindex`.
- **Local preview:**

  ```
  PREVIEW_HOME_INTERACTIVE=1 npx astro build && npx astro preview --port 4322 --ignore-lock --outDir dist-home-interactive
  ```

## What was built (words and numbers copied from the demos, not retyped)
- **A — plate:**
  - **Photo:** WebP plus a JPG fallback through `astro:assets` `<Picture>`, widths 480/720/1040/full, `width`/`height` set, lazy. At 1440 the browser picks **120.6 KB** (`smarter-plate…webp`) (budget 160 KB, tested).
  - **Alt:** exactly as briefed.
  - **Text:** heading, text and fine line kept. The legend is replaced by the hint "Hover over or tap a part of the plate."
  - **Portions:** three, using the plate.html polygons, clipped to the plate circle. The lifted copies reuse the same picture, so there is one image request.
  - **Behaviour:** lift (move up, 3.5% bigger, soft shadow) + dim + a nutrition box positioned as in plate.html. Tap again, tap outside or Escape closes it.
  - No text card under the photo.
- **B — body map:**
  - **Figure:** the demo's figure replaces the 3-circle picture.
  - **Links:** exactly as the demo. Sugar → Heart, Kidneys; BP → Heart, Kidneys; Cholesterol → Heart; Weight → Heart, Kidneys, Sugar, BP. Heart and Kidneys show every link that ends at them.
  - **Box:** under the figure, with the 6 lines word for word.
  - **Text:** hint "Tap a dot on the body to see how it's linked."; the live heading and text kept; no booking button.
- **C — WhatsApp:**
  - **Order:** readings, **Malayalam**, **voice note**, reports, medicines. The three live cards are unchanged.
  - **Malayalam card:** `lang="ml"`, Noto Sans Malayalam (self-hosted `@fontsource`, already a dependency: no new library, no new host), line-height 1.7.
  - **Voice-note card:**
    - Two sample bubbles of 24 s and 18 s, each with a 44 px play/pause button.
    - Play fills the waveform and counts down; pause stops both.
    - No sound, no audio file, no request.
    - Names: "Play sample voice note, 24 seconds" / "…18 seconds" / "Pause sample voice note".
    - The state is read out politely.
  - **Captions:** as the demo. **No "New" chip** (question below).
- **Everywhere:**
  - real buttons; Tab + Enter/Space; Escape closes; visible focus (2 px brand outline);
  - state shown by more than colour (size, ring, `aria-pressed`, the box);
  - polite live regions; text ≥ 14 px; taps ≥ 44 px;
  - reduced motion: no lift and no line drawing, but the states still change;
  - no inline `style` (CSP), no storage or cookies, no tracking, 0 requests on any tap, hover or key.

## Tests — `npm test` at `b31ea28` (final code sha) vs the FIX-2 base
Base = the last full run in `docs/reports/FIX_2_REPORT.md` (`83e29ae`, follow-up 6; follow-up 6b at `fcdbb76` ran unit 371 and changed text only).

Final run: **exit 0**, 13:41:31 → 14:04:43 (23 min 12 s). **0 failures in every stage.**

| stage | base `83e29ae` (+ 6b unit) | `b31ea28` | why it changed |
|---|---|---|---|
| unit | 371 / 0 fail | **389** / 0 fail | +18: `tests/home-interactive.test.ts` 11 (switch, Vercel allow-list, output folder, live guard, draft rows, decisions, labels row, draft wording); `tests/go-live-build.test.mjs` +3 (real builds: live + variable fails, Vercel production refused, preview builds the sections and the normal build has none); `tests/claim-approval.test.ts` +1 (draft rows); `tests/claims-after-live.test.ts` +3 (DRAFT part, decision rows, `draftRows` refusals) |
| Playwright default (both sizes) | 830 passed, 455 skipped | **834** passed, **525** skipped | +4: the 2 OFF tests of `home-interactive.spec.ts` (home page byte-identical to main; no switch file shipped) × 2 sizes. +70 skipped: the 35 switch-ON tests of the same spec × 2 sizes (they run in the new stage below) |
| link check / noindex (dist) | 0 broken / 38 pages | 0 broken (1925 internal links) / 38 pages | same |
| gallery | 38 | 38 | same |
| people preview | 150 passed, 90 skipped | 150 / 90 | same |
| tracking | 39 | 39 | same |
| switches | 267 | 267 | same |
| csp-all | 140 | 140 | same (no new host) |
| walks-all | 4 | 4 | same |
| switches-all | 20 passed, 18 skipped | 20 / 18 | same |
| draft | 189 | 189 | same |
| **home-interactive (new: `PREVIEW_HOME_INTERACTIVE=1` → `dist-home-interactive/`)** | — | **157 passed, 19 skipped** + link check 0 broken (1965 internal links) / noindex on all 38 pages | `home-interactive.spec.ts` (ON tests), `csp.spec.ts` and `compliance.spec.ts` on the ON build. Skipped: the 2 OFF tests × 2 sizes, mouse-hover and 1440-only tests on the phone, phone-only tests on 1440, and the per-width body-map tests on the other size |

Mid-point full run at `499612a` (before the review fixes): exit 0, 22 min 39 s; unit 385, default Playwright 834 passed / 513 skipped, home-interactive 149 passed / 15 skipped, every other stage the same as the final run. The review fixes added 4 unit tests and 6 Playwright tests (+12 skipped in the default run; +8 passed / +4 skipped in the home-interactive stage).

## Break-once (each new test broken on purpose once; the file was restored from a copy after each break)
Run by a scratch script: it copies the file, applies the break, runs the named test and puts the copy back. `git status` was clean of breaks after each run.

| # | Rule broken | Test that must fail | Result |
|---|---|---|---|
| B1 | the switch's `<link>` printed while OFF | OFF byte-identity | FAILED (`dist/index.html differs from main's home page`) |
| B2 | `homeInteractive: true` committed | unit: switch committed OFF | FAILED (2) |
| B3 | Vercel production check removed | unit: production refused | FAILED |
| B4 | live guard line removed | unit: live build refuses the variable | FAILED |
| B5 | draft rows skipped while ON | unit: draft row blocks a live build while ON | FAILED |
| B6 | tap no longer holds the box (click bubbles to the "outside" closer) | tap Rice | FAILED (box not visible) |
| B7 | shadow on the lift copies while idle | tap Rice (shadow only on the active part) | FAILED |
| B8 | rice 170 → 175 kcal | tap Rice (box numbers) | FAILED |
| B9 | link bp → kid removed | body map idle (9 links) | FAILED |
| B10 | Heart shows no incoming links | tap Heart | FAILED |
| B11 | "harms" → "damages" | tap Sugar (line word for word) | FAILED |
| B12 | voice aria-label changed | voice-note card | FAILED |
| B13 | a `fetch` on a plate tap | 0 network requests | FAILED (`requests made by an interaction`) |
| B14 | `localStorage.setItem` on a dot tap | nothing saved | FAILED |
| B15 | plate lift kept under reduced motion | reduced motion | FAILED |
| B16 | voice button without a name | axe 0 serious | FAILED |
| B17 | voice button 36 px | sizes (44 px taps) | FAILED |
| B18 | an inline `style` on the figure | no inline style | FAILED |
| B19 | `lang="ml"` removed | Malayalam card | FAILED |
| B20 | hover does not preview | plate hover | FAILED |
| B21 | Escape closes nothing | plate keyboard | FAILED |
| B22 | plate footnote removed from the page | every draft row on `/` word for word | FAILED |
| B23 | "no cure" added to a body line | unit: claims check on the draft words | FAILED |
| B24 | owner "Anjana" misspelt | unit: draft owners named | FAILED |
| B25 | plate photo not allowed in the ON build | compliance "no photograph of anyone" | FAILED |
| B26 | only the full-size image | 160 KB at 1440, one image request | FAILED (over budget) |
| B27 | `homeInteractive` not passed to the guard | real live build with the variable | FAILED |
| R1 | keyboard box placed over the Rice button again | box never covers the focused button | FAILED |
| R2 | box always `aria-live="polite"` | read out on a press, not on a sweep | FAILED |
| R3 | Heart's name back beside its dot | no dot covers another (390, 1024, 1440) | **first try PASSED at 1440**: the test sampled 5 points per ring and the overlap was in the ring's corner. Test strengthened (9 points incl. diagonals) → FAILED at 390, 1024 and 1440 |
| R4 | dot's whole box takes taps again | no dot covers another | FAILED |
| R5 | shadow on idle dots | no shadow while idle | FAILED |
| R6 | Vercel allow-list removed | unit: VERCEL_ENV must be preview | FAILED |
| R7 | "never into dist" removed | unit: output folder | FAILED |
| R8 | decisions skipped by the guard | unit: decisions listed while ON | FAILED |
| R9 | one screen-reader word left off the labels row | unit: every label on the row | FAILED |
| R10 | decisions not passed to the guard in `astro.config.mjs` | real live build with the variable | FAILED |

## Accessibility (axe) and network
- **axe** (`@axe-core/playwright`, serious + critical) on the ON build at 390 and 1440: **0**. Checked idle, with a plate part active, with a body-map dot active, and with a voice note playing.
- **Network:** after loading, every plate part is hovered and tapped twice, every dot is hovered and tapped twice, a voice note is played and paused, and the keyboard is used on the plate and the map. Result: **0 requests**, `localStorage`/`sessionStorage` empty, no cookie (both sizes).
- **CSP spec on the ON build:**
  - every page: 0 CSP violations, 0 console problems, 0 third-party requests;
  - the only third-party domain the files load from is still `www.youtube-nocookie.com`;
  - `vercel.json` is not changed.
- **Link and noindex check on `dist-home-interactive`:** 0 broken; all 38 pages noindex.

## Live-build dry run (switch OFF) — scratch worktree at `b31ea28`, removed after; main checkout untouched
All 76 rows of the facts sheet were filled with made-up values, using the same rule as `allOk` in `tests/facts.test.ts`. Then `facts:apply --write`, then `PUBLIC_SITE_LIVE=true astro build` into a scratch folder:
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
13:41:25 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
13:41:25 [sugarcare-data-check] go-live check passed
13:41:27 [sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
13:41:27 [build] 38 page(s) built in 1.32s
13:41:27 [build] Complete!
```
**Exit 0, 0 blocking lines, 0 warnings.** The live output has 0 files of the switch (no stylesheet, plate photo or Malayalam font) and 0 `data-hi-` marks in `index.html`.

(The first attempt wrote into a folder outside the project, and Astro's prerender step could not find `node_modules`. That was a setup error in the dry run, not a site problem; re-run with the output inside the worktree.)

## Review — independent sub-agent (read-only, did not write the code), on `c7e4d88..499612a`
Verdict: **"With fixes"**. It confirmed:
- the OFF guarantee (it ran `cmp` itself);
- the strict switch;
- the words, numbers and Malayalam byte for byte against the demos;
- the geometry and link sets;
- CSP, no storage and no tracking.

Findings and what was done (`b31ea28`):

1. **Critical — the box opened with Enter covered the focused portion button (WCAG 2.4.11).**
   - **Fixed:** a box opened from the keyboard now sits below Rice, beside Vegetables and above Fish curry.
   - Test: the button and box don't overlap, and `elementFromPoint` at the button is the focused button.
2. **Important — a preview build could write into `dist/`, and the Vercel rule was "not production" rather than an allow-list.**
   - **Fixed:** `homeInteractiveOutDir` (unit-tested) refuses any `dist` folder unless it is a Vercel Preview deployment. On Vercel, only `VERCEL_ENV=preview` is accepted.
3. **Important — the Heart label covered the BP dot.**
   - Measured red first: at 390, 1024 and 1440 a tap on BP's ring landed on Heart.
   - **Fixed:** Heart's name now sits above its dot at every size, and only the round ring and the name take a tap. The empty corners of the button box no longer do.
   - Test at 390, 1024 and 1440: every dot's ring (9 points) and name are on top.
   - Left as is: at 390 the Heart and Cholesterol 44 px circles still touch over a sliver of a few px at their edges; both centres and the ±10 px points are clear.
4. **Important — some new words were not on the sign-off list** (plate alt, button and dot names, "Body map", the voice-note screen-reader words; the last four were written for the site because the demo has none).
   - **Fixed:** one decision row for Jithin, `decision-hi-labels`, lists them all, and a test checks every word is on it.
5. **Important — Jithin's decision rows were outside the go-live guard.**
   - **Fixed:** the 4 decisions now live in `src/data/home-interactive-decisions.ts`. While the switch is ON, a live build lists every one without an approval record, as it does the draft rows. Tested by a unit test and a real build.
6. **Minor — the plate tap layer had no explicit size (Safari risk).** **Fixed** (`width/height: 100%`).
7. **Minor — the body-map hover box can't be hovered.** Not changed: tap or click holds it, and the box is below the figure.
8. **Minor — a mouse sweep read every box out.** **Fixed:** the box is `aria-live="off"` while hovered and polite on a press (tested).
9. **Minor — Heart label focus ring on phones.** Gone with fix 3: the label is now inside the button.
10. **Minor — raw rgba shadow colours vs the "tokens only" comment.** Comment corrected: the shadows use the ink colour with alpha, because a token cannot carry one. They are listed in the shadow decision row.
11. **Minor — no "no shadow while idle" check on the dots.** **Added.**
12. **Minor — golden file provenance.** **Added** `tests/expected/README.md` (how to regenerate it).
13. **Minor — the Weight line says "sugar, BP and cholesterol" but no Weight → Cholesterol link is drawn** (faithful to the demo). Question for Dr. Rakesh below.

The review fixes were not given to a second review agent. They were checked by the tests above, by break-once (R1–R10) and by the final full run.

## Screenshots
Branch `shots/website-home-interactive` (orphan, its own commit `6d8ccde`), folders `1440-light/` and `390-light/`. Each folder has:
- the whole home page;
- the body map idle, and with each of the 6 dots tapped;
- the plate idle, and with each of the 3 portions tapped;
- the WhatsApp row idle, the Malayalam card, each voice note part-played, and one playing (17 pictures per size);
- `steps.txt` in each folder, and a `README.md`.

None of them are on the feature branch or under `docs/`.

## Sign-off list (in `docs/confirm/claims-to-review-after-live.csv`, DRAFT part; all `when: homeInteractive`, none approved)
| Owner | What | Rows |
|---|---|---|
| Anjana | the three nutrition boxes (rice, vegetables, fish curry: kcal / carbs / protein) and the footnote "Approx. for the portion shown" | 4 |
| Dr. Rakesh | the 6 body-map lines | 6 |
| Native reader | the 3 Malayalam chat messages (ML column) | 3 |
| Nidhin / Anjana | "Thanks, I heard your message. Your dietitian will call you at 7 pm today.", "Okay, thank you", caption "Send a voice note" — confirm voice notes are answered | 3 |
| Jithin | the hints "Hover over or tap a part of the plate." and "Tap a dot on the body to see how it's linked.", caption "Chat in Malayalam"; decisions: **AI-made plate photo (food only)**, **the soft-shadow exception** (3D lift only while active), **a Malayalam card on the English page**, **labels / alt / screen-reader words** | 3 + 4 decisions |

19 draft rows + 4 decisions. While the switch is ON, a live build lists every one of them until it carries an approval record.

## Assumptions
1. Button and dot names ("Rice", "Heart"…) and the screen-reader words are labels, not claims. They go to Jithin on one decision row, not one claim row each.
2. The plate box footnote is **14 px** (the demo uses 12 px) to follow the 14 px text rule.
3. The body-map box sits **under** the figure, not over it as in the demo, so it never covers a dot. Its space is kept, so nothing jumps.
4. The live heading and text of the body-map and plate sections are kept, not the demo's (as briefed).
5. Shadow exception: transform + soft drop-shadow **only while a part or dot is active**; none at rest (tested). Recorded as a Jithin decision row.
6. When the switch is ON, the plate legend's 3 approved claim rows are not shown (the hint replaces the legend). If the switch is ever turned on for live, those 3 rows should come off the claims list at the same time (they are still listed today, because the normal build shows them).
7. The voice-note countdown steps every 250 ms, as in the demo; one "second" in the sample is 250 ms.
8. The sample voice-note bubbles keep the demo's times (6:10–6:16) and the coordinator name "Anjali", which are made-up example names as in the live cards.

## NOT done
- Merge, PR, deploy, turning the variable on in Vercel: Jithin.
- Task 17 (the facts sheet): still waiting for Jithin's filled sheet.
- The sign-offs above, and `PUBLIC_SITE_LIVE=true`.
- `/security-review`: skipped. There is still no backend, secret or form; nothing is sent or saved by these sections (tested).
- Tests run in Chromium only (project rule). Safari is not tested; the tap-layer sizing was made explicit for it.

## Questions for Jithin
1. Do you want the **"New" chip** on the two new WhatsApp cards (the demo has it)? Built without it.
2. OK to use the **AI-made plate photo** (food only, no person)?
3. Keep the **soft shadow** under the lifted part and dot (only while active)?
4. OK to show a **Malayalam chat card on the English home page** (the brand guide says one language per view)?
5. For Dr. Rakesh: the Weight line says it pushes up "sugar, BP and cholesterol", but the demo draws no Weight → Cholesterol link. Add the link, or change the line?

---

# Follow-up 1 — Jithin's answers (9 Dec 2026)

## Answers and what was done
1. **AI plate photo, soft shadow, Malayalam card on the English page:** keep all three for the preview. Jithin decides after seeing it. **No change.** The three decision rows stay unrecorded, so a live build with the switch ON is still blocked by them.
2. **Weight line:**
   - Added the **Weight → Cholesterol** link, so the drawing matches the line "Extra weight, mostly around the waist, pushes up sugar, BP and cholesterol." The line itself is unchanged.
   - Tapping Weight now draws 5 links (Heart, Kidneys, Sugar, BP, Cholesterol) and keeps Cholesterol bright. The map has 10 links in all.
   - New sign-off row for Dr. Rakesh: `decision-hi-wt-chol-link`, "Dr. Rakesh: confirm Weight -> Cholesterol link". It is in `src/data/home-interactive-decisions.ts` and the after-live CSV (now 148 rows).
   - While the switch is ON, the go-live guard lists it as `homeInteractive: Dr. Rakesh's decision not recorded — decision-hi-wt-chol-link …`. The guard line now names each decision's owner; Jithin's lines read exactly as before.
3. **No "New" chip.** No change.

## Commits (`website/home-interactive`, pushed)
| sha | message |
|---|---|
| `f39f39b` | feat(home): body map draws Weight -> Cholesterol; Dr. Rakesh row to confirm the link (follow-up 1) |
| (this commit) | docs: HOME-INTERACTIVE report — follow-up 1 |

Files:
- `src/components/home/BodyMap.astro` (Weight's `to` list + a comment)
- `src/data/home-interactive-decisions.ts` (an owner on each row; the new row)
- `src/lib/go-live.ts` (the owner in the guard line)
- `scripts/claims-after-live.mjs` (comment only)
- `docs/confirm/claims-to-review-after-live.csv`
- `tests/home-interactive.spec.ts`, `tests/home-interactive.test.ts`, `tests/claims-after-live.test.ts`, `tests/go-live-build.test.mjs`

## Tests (as agreed: body-map specs + unit tests only)
| check | expected | actual |
|---|---|---|
| updated tests before the change (10 links; Weight lights Cholesterol; the 5th decision row for Dr. Rakesh) | fail | **red**: 7 body-map tests failed (390 + 1440); 2 unit tests failed (row missing) |
| after the change: `npm run test:unit` | pass | **389 pass / 0 fail** (includes the real live build with the variable, which now also lists Dr. Rakesh's row) |
| after the change: body-map specs (`home-interactive.spec.ts -g "body map"`, ON build, both sizes) | pass | **24 passed, 4 skipped** (the per-width and hover tests on the other size) |
| OFF build: home page vs main @ `c7e4d88` | identical | `cmp` identical |
| **break:** link removed (`wt` → `chol`) | fail | FAILED: idle (9 links instead of 10), tap Weight, tap outside, hover; restored |
| **break:** the link row's owner set to Jithin | fail | FAILED: unit decisions test (1 fail); restored |

Not run this time (as agreed): the full `npm test`, the other ON specs (plate, chats, axe, network, sizes) and new screenshots.
- `shots/website-home-interactive` (`6d8ccde`) still shows Weight with 4 links.
- The change touches only the body-map link list, the decision rows and the guard text.

## NOT done
- Not pushed this time: `shots/*` (as asked).
- Unchanged from the main report: merge, deploy, the Vercel variable, Task 17 and the sign-offs.
- Jithin's three decisions are waiting for his preview review. Dr. Rakesh's link row is added.
