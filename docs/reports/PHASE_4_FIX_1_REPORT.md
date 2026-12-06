# Phase 4 FIX-1 report — six small review fixes

Date: 6 December 2026, cloud session. Site stays hidden (`PUBLIC_SITE_LIVE=false`); every switch unchanged (`tracking`, `malayalam`, `glp1`, `reportCheck` OFF). Not merged, no tag, no deploy, no vercel, Phase 5 not started. `npm run urlmap` not run.

**Skills:** loaded — incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review (one independent sub-agent), frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, playwright-cli, sugarcare-marketing-compliance (the banner words were not touched: layout only). Missing: none.
`/security-review`: **not run** — static site, no backend, no forms, no secrets, no user data.

## Branch and commits
Branch `claude/happy-thompson-0pw2bo` (fast-forwarded to Phase 4 tip e25f62b first; Node v24.22.3; ports 4321/4322 free).
| sha | message |
|---|---|
| 51d1baf | docs: phase 4 fix-1 progress — task 0 base run (e25f62b) |
| 20d0f3b | fix: email addresses break only before @ and . (wbr), never inside a word at 320px *(this commit also carried the not-yet-passing tests for tasks 3–5; see Assumptions)* |
| db47b01 | test: Phase 4 email-wrap test now expects the wbr break points |
| 32a571b | fix: consent banner is a compact row on a phone held sideways (106px / 118px, h1 first line visible) |
| 972af51 | fix: big video poster shows no title; small cards centre title and play button as one group |
| 15fbc1d | fix: footer links — 44px min, same 10px padding, label centred … |
| 6768eeb | fix: hero intro / lead lines at most 75 characters at 1440 (one max-width after the h1) |
| f14b9cf | docs: caption-line row for the podcast (to-confirm) and a cookie / YouTube wording check on the privacy claim |
| da5dccf | chore: screenshot script gets a fix-1 list; progress: break-once results |
| 3a8df38 | fix: review — 4px gap between the banner's policy link and the buttons (landscape); email test asserts the 320 wrap happens |
| f1035bb | test: Malayalam 'no English word' check reads an email link as one address |
Screenshots: branch `shots/phase-4` @ **77407de** (`fix-1/`, taken from f1035bb; same code as 3a8df38, only tests differ). Pushed: this branch and `shots/phase-4` only.

## Tests — base (Task 0, e25f62b) vs after (f1035bb, `npm test`, all stages green, 16 m 28 s)
| Check | Expected | Base | After |
|---|---|---|---|
| Unit (`node --test`) | 0 fail | 212 / 0 | **218 / 0** (+4 email, +2 to-confirm) |
| Playwright, normal build | 0 fail | 513 passed | **554 passed** (+41 new) |
| Link check | 0 broken, pending 0 | 0 broken, 36 pages | **0 broken**, 36 pages, noindex on all |
| Gallery | pass | 38 | **38** |
| People preview | pass | 92 | **92** |
| Tracking-ON build | pass | 36 | **38** (+2 landscape banner) |
| Switch build | pass | 257 | **257** |
No third-party request on load on any page: the existing tests (all-pages, tracking before/after Accept/Reject, switch build, video tests) all pass.
**First full run on 3a8df38 had 6 failures in the switch build** (`ml.spec › only Malayalam is visible`): that test joins text nodes with a space, so the email, now written in pieces, read as three English words. A test artifact; the test now takes a mailto link's text once. Re-run: everything green.
Also changed an old test: `mobile.spec.ts › email links wrap inside their column` asserted `overflow-wrap: anywhere` (what task 1 replaces); it now asserts `normal` + a `<wbr>`; the "fits in its column" part is unchanged.

### Break-once (scratch worktree /tmp/sc-break-fix1, removed, `git status` clean)
| # | Break | Result |
|---|---|---|
| 1 | remove `<wbr>` | `task 1 › /contact.html at 320` FAILS + 2 unit tests FAIL |
| 2 | remove the landscape banner rule | both `phone on its side` tests FAIL (214 px = 55% / 57%) |
| 3 | title back on the big poster | `task 3 › big poster` FAILS (mobile + desktop) |
| 4 | remove the hero max-width | `task 5` FAILS on 18 hero pages (79–100 characters) |

## Per task (all done) — before → after
| Task | Test (failed first on e25f62b) | Before → after | Screenshot |
|---|---|---|---|
| 1 Email | `fix1.spec.ts › task 1` (20 checks: 3 pages × 3 widths; every line of the email starts at its start, "@" or "."; href `mailto:<address>`; text exact, no zero-width characters) + `email.test.ts` | contact 320: "marketing@sugarcareclinics.c" / "om" → **"marketing@sugarcareclinics" / ".com"**; In the news 320: "Write to marketing" / "@sugarcareclinics.com"; footer 320: one line | contact-320, footer-320 |
| 2 Banner sideways | `tracking.spec.ts › 844×390 / 667×375 (phone on its side)` | **844×390: 214 px (55%) → 110 px (28%)**; **667×375: 214 px (57%) → 118 px (31%)** (limits 156 / 150); h1 first line 104–157 / 105–148 now above the banner (top 190 / 172); not over the floating WhatsApp button / the Call-WhatsApp bar; Accept = Reject; targets ≥ 44, text ≥ 15 px; Esc is not Accept | banner-844x390-on, banner-667x375-on |
| 3 Posters | `fix1.spec.ts › task 3` (big: no title text, name unchanged, caption before and after the tap; small: gap, centred, 9:16, size pinned) | big poster: title gone; small card gap title→play **89.7 px → 12 px**; card **150 × 266.7 unchanged** at 390 | video-before-tap-390, video-after-tap-390 |
| 4 Footer | `fix1.spec.ts › task 4` (home, contact, pricing at 390: every link ≥ 44 px, text-to-text gaps equal ±2, a wrapped label is met) | text-to-text gap **15 px next to the wrapped label vs 25 px elsewhere → 25 px in every column**; "Metabolic Health Check" row 48 → 68 px | footer-390 |
| 5 Hero lines | `fix1.spec.ts › task 5` (every page with a lead after the h1, 23 pages, 1440) | Our story **100 → 68** characters per line, home **81 → 61**, others 79–93 → 58–63 | our-story-top-1440, home-hero-1440 |
| 6 Docs rows | `to-confirm.test.mjs` (2 new) + guard assertion | data-to-confirm: Videos 20 → 21 rows (the podcast caption line "SugarCARE Podcast Ep. 1 · Malayalam · 28 min", unverified, Jithin), total 298 → 299; claims row 73 "What to check" extended; `approved` still false; live-build guard still fails and lists the row | — |

## Verify
**UX pass (sugarcare-ux-checks)** at the changed screens:
- B1 play buttons still named "Play video: <title>" on the big poster and every card (test) — pass.
- B2 phone sideways (844×390, 667×375): both banner buttons, the policy link and the Call / WhatsApp controls are inside the screen with no scrolling; nothing covered (test + screenshots) — pass.
- B6 narrowest phone (320): email readable on two clean lines, no sideways scroll — pass.
- B12 play a video, then Back — existing video tests unchanged and pass.
- B24 son holding his phone sideways who only wants to call: 844 — the header Call button is at the top, the banner sits below the h1 line and above the WhatsApp button, so he can call without choosing; 667 — the Call / WhatsApp bar is uncovered — pass.
- B26 changes vs Phase 4 and demo v16: (1) email breaks at "@"/"." — demo had no wrap rule; (2) landscape banner — the demo has no banner; (3) big poster without title — the demo's poster showed the title and the caption showed it again; (4) small card title+button group — demo had title top, button bottom; (5) footer rows with padding — demo rows were tight; (6) leads ≤ 40ch — demo had full-width leads. Reasons in the table above.
- Issues: **none [3]/[4]**. [1] on first load sideways the banner still covers the lower part of the hero (the Book button), as it did at 390 in Phase 4 — accepted; both banner buttons stay reachable. [1] on a 568×320 phone the banner is 142 px (44%) — outside the brief's sizes.
**Accessibility**: axe 0 serious/critical, 14 px / 44 px and no sideways scroll on every changed page (all-pages, mobile, tracking, switch suites pass); focus rules (banner focus, Esc) pass.

**Independent review** (one sub-agent that did not write the code, `git diff e25f62b..HEAD`): no third-party request, no new or changed words except the big-poster title, no change to switches / guard / tracker / allow-list / package files, nothing from OFF switches leaks (the banner is not even rendered when tracking is OFF), Accept = Reject, 14/44 px — all PASS. Findings:
| # | Sev | Finding | Fix |
|---|---|---|---|
| 1 | 2 | `main h1 + p { max-width: 40ch }` also hits non-hero paragraphs; Contact's legal-name line (53 characters) might wrap | **checked: it stays one line at 1440 (586 px, one line box)**; no change. 404, legal "Last updated" and the Malayalam lead are also hit; harmless at their length |
| 2 | 1 | email test did not prove a wrap happens | **fixed** — Contact at 320 must wrap |
| 3 | 1 | `.em` last fallback only tested indirectly | not changed (noted) |
| 4 | 1 | landscape link and buttons touch (two 44 px targets, no gap) | **fixed** — 4 px gap (banner 106 → 110 px at 844) |
| 5 | 1 | uncommitted screenshot script at review time | committed (da5dccf) |
| 6 | 1 | email regex nit | none needed |

## Files changed (git diff --stat e25f62b..f1035bb)
```
 docs/claims-to-review.md               |   2 +-
 docs/data-to-confirm.md                |   5 +-
 docs/reports/PHASE_4_FIX_1_PROGRESS.md |  62 +++++++++++
 scripts/claims-to-review.mjs           |   2 +-
 scripts/screenshots-phase4.mjs         |  58 +++++++++-
 scripts/to-confirm.mjs                 |  13 ++-
 src/components/CookieBanner.astro      |  23 +++-
 src/components/Footer.astro            |  10 +-
 src/components/VideoPlayer.astro       |  10 +-
 src/lib/format.ts                      |  21 ++++
 src/pages/contact.astro                |   4 +-
 src/pages/in-the-news.astro            |   4 +-
 src/pages/our-story.astro              |   3 +-
 src/styles/base.css                    |  12 +-
 tests/email.test.ts                    |  29 +++++
 tests/fix1.spec.ts                     | 193 +++++++++++++++++++++++++++++++++
 tests/go-live-build.test.mjs           |   1 +
 tests/ml.spec.ts                       |   4 +
 tests/mobile.spec.ts                   |   7 +-
 tests/to-confirm.test.mjs              |  32 ++++++
 tests/tracking.spec.ts                 |  62 +++++++++++
 21 files changed, 524 insertions(+), 33 deletions(-)
```
`package.json` and `package-lock.json`: **unchanged** (`git diff e25f62b HEAD -- package.json package-lock.json` is empty).

## Assumptions
1. Task 1: used `overflow-wrap: break-word` (not `anywhere`) on the parts as the last fallback. Measured: `anywhere` lets Chrome shrink the link (a flex row) to one letter and the address broke mid-word ("arketi|ng@sug"). The link text is also wrapped in ONE span, because each direct child of the flex row would be its own item.
2. Task 5: there is no shared hero component, so the one rule is `main h1 + p` in `base.css`. 40ch, not 44ch: at 44ch Our story had 74 of 75 characters here, and Mac text is narrower than Linux. The rule also reaches the first paragraph after any h1 (404, gallery, legal pages, /ml/ leads) — checked harmless.
3. Task 4: "gap between rows" is measured between the texts (the link boxes themselves always touch). Footer links use `line-height: 24px` so the 18 px phone number row has the same text box as the others.
4. Task 6a: the only video with a caption line is the podcast (series from its caption after "<title> — ", language and length from its tag); the 9 shorts have none, so no row. Task 6b: the text is appended after the existing "What to check" with a dash.
5. Task 2: the new wrapper `.cookie-act` is `display: contents` everywhere except the landscape rule (portrait is pixel-identical, tests pass).
6. Commit 20d0f3b also contained the first draft of `tests/fix1.spec.ts` for tasks 3–5 (those tests failed until their own commits) — the branch was never green in between; only the final state is.
7. Screenshots are taken from f1035bb: same code as 3a8df38, test files only differ.
8. The screenshot step texts quote the measured numbers (68 / 61 characters; banner 110 / 118 px).

## NOT done / not changed
- The reopened banner still does not show the current choice (Phase 4 note, needs lawyer words). Banner heading "We use cookies" unchanged.
- Titles of different length make the small cards' play buttons sit at different heights (the "centred group" the brief asks for) — Jithin may prefer one fixed height; that is a design choice.
- Grievance email (empty now) would be plain text, not a mailto link, so `emailBreaks` does not touch it.
- Phase 5, url-map, merge, tag, deploy: not started.

## Questions for Jithin
1. Small video cards: keep the group centred (play buttons at slightly different heights), or align all play buttons on one line and let titles grow above them?
2. Leads under every h1 are now about 40 characters wide (`ch`) at 1440 — OK for the legal and Contact pages too, or only for the main hero pages?
3. The privacy sentence "no cookies or tracking" next to the YouTube line is flagged for the lawyer (claims row 73) — who asks her?

## Files for Navaneeth to attach in chat
`docs/reports/PHASE_4_FIX_1_REPORT.md` · the `fix-1/` screenshots (branch `shots/phase-4`, folder `fix-1/`, commit 77407de) · the output of `git diff --stat e25f62b HEAD` (included above).
