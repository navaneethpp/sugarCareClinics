# Phase 4 report — INTERIM (tasks 4.0 and 4.1 only)

Date: 5 December 2026, cloud session. Site stays hidden (`PUBLIC_SITE_LIVE=false`). Not merged, not deployed, no vercel.
**The brief I received stops at Task 4.1 item 10** ("Data: Nirmal's title "Co-founder and CEO";"). Everything after it
(consent banner, cookie policy, tap hooks, videos, `tracking` switch, Malayalam scaffold, GLP-1 page) was not in the
message, so it is not started. This report covers 4.0 and 4.1 and is replaced by the full report when the phase ends.

**Skills:** loaded — incremental-implementation, systematic-debugging, test-driven-development,
verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review
(review done by one sub-agent), planning-and-task-breakdown, frontend-ui-engineering, sugarcare-design,
sugarcare-ux-checks, accessibility-review, design-critique, ux-copy, sugarcare-marketing-compliance, playwright-cli.
Missing: none.

## Environment
| Check | Result |
|---|---|
| Node | v24.22.3 (`/opt/node24/bin`) |
| main | da4b4e5; tags phase-0-done, phase-2-done, phase-3-done present (after `git fetch --tags`) |
| npm ci | ok |
| Chrome | `CHROME_PATH=/usr/bin/google-chrome` |
| Ports 4321 / 4322 | free (checked with /dev/tcp; `ss` is not installed — my first check printed "free" without checking, re-checked properly) |
| Branch | this session is tied to the auto-named branch **`claude/confident-tesla-9l92gf`** (= main da4b4e5 at start). All work is on it and pushed to it. No `phase-4-consent` branch was created (the brief: "create no other branches"). |
| `npm run urlmap` | not run; url-map.csv unchanged |

## Commits (oldest first; all pushed to origin/claude/confident-tesla-9l92gf, normal push)
1d07f35 4.0 email wrap + CHROME_PATH · f7724cd 4.1.1 · 3968780 4.1.2 · d47cf0e 4.1.3 · e3827f0 4.1.4 · 0a31c46 4.1.5 ·
bd3fcf4 4.1.6 · 7bed74c 4.1.7 · 60785b7 4.1.8 (test) · dbd5f30 4.1.9 · 934c1dc 4.1.10 · aaf7d10 claims list follow-up ·
82f3133 review fixes. No tag (phase not finished).

## Files
playwright.config.ts · src/styles/base.css · src/components/{Notice,NewsStrip,PostCard,Header,Icon}.astro ·
src/pages/{index,our-story}.astro · src/data/{copy,nav}.ts · src/lib/trust.ts · src/content/team/nirmal-n-r.json ·
scripts/claims-to-review.mjs · tests/review-fixes.spec.ts (new), tests/mobile.spec.ts, tests/content-pages.spec.ts,
tests/trust.test.ts · docs/data-to-confirm.md, docs/claims-to-review.md (generated) · PHASE_4_PLAN.md, PHASE_4_PROGRESS.md.

## Tests — base vs now (only new failures count)
| Suite | Base (da4b4e5 + CHROME_PATH) | Now (82f3133) |
|---|---|---|
| Unit | 186 pass, 0 fail | 187 pass, 0 fail |
| Playwright | 436 passed, **1 failed** (/contact.html @320, email), 224 skipped | 461 passed, 0 failed, 234 skipped (7.5 m) |
| Link check | 0 broken, 1 pending (/cookies.html) | same |
| Gallery | 38 passed | 38 passed |
| People preview | 92 passed | 92 passed |
Full `npm test` 10 m. One intermediate full run (aaf7d10's parent) failed 1 test — the claims list still held the old
dated-note sentence; cause found, fixed in aaf7d10.

| Item | Check | Expected | Actual | Break-once |
|---|---|---|---|---|
| 4.0 | every email link wraps in its column, every page, 320/360/390 | wraps | pass | rule removed → fail |
| 4.1.1 | Contact, Privacy, a post, Our story @390 and @600: h1 34–36, h2 26–28 | 34 / 26 | pass | rule removed → 4 fail |
| 4.1.2 | new words, weight 400, amber, label "Note" (uppercase), figures only in note; home, Our story, In the news | yes | pass | weight 600 → 6 fail |
| 4.1.3 | home strip visible cards: 390 → 3, 600 → 3, 601 → 6, 1440 → 6; Our story 6 | 3 / 6 | pass | phoneCount dropped → fail |
| 4.1.4 | 1440, every page with a breadcrumb: crumb, h1, intro, every main container at the logo's left; one width | aligned | pass (29+ pages) | 860px box → fail |
| 4.1.4b | paragraphs in text pages ≤ 60ch (review finding) | ≤ 60ch | pass | failed before 82f3133 |
| 4.1.5 | tile 320–400 (1440), left edge = heading; partners subtitle; backersLead unit test both states | 360px | pass | width removed → fail (1440) |
| 4.1.6 | one link per card, visible "Read article" + arrow, name "Read article: <title>", tap on title opens post; /blog.html too | yes | pass | "Read more" → fail |
| 4.1.7 | menu list order, 44px rows, smaller + lighter than main items, under the buttons, not pending pages, nav "More pages" | yes | pass | 6th (pending) link → fail (list) |
| 4.1.8 | social icons 44×44 + "SugarCARE on …" names (390, 1440); icon-only call 44×44 "Call 799 4884 799" (844×390, 320) | yes | pass (already met) | name removed → fail |
| 4.1.9 | Online consultation in Care, not Legal, once | yes | pass | moved back → fail |
| 4.1.10 | title "Co-founder and CEO", consent false; whole-build consent scan now checks this title | yes | pass | (data value) |
Break-once ran in a scratch worktree `/tmp/sc-break` (removed; `git status` clean).

## Review (one independent sub-agent, read-only)
- Must fix: `.wrap.narrow > *` outranked `p { max-width: 60ch }` → paragraphs 820px wide on legal / About / Contact /
  Pricing at 1440 → fixed with `:where()` + test (82f3133).
- Done: menu nav named "More pages"; 600/601 breakpoint test; figures-only-in-note test; /blog.html card names.
- Not changed, noted: home hero keeps its own 860px `.hero-in` box (left edge already = logo); the post title is no
  longer itself a link (same pattern as NewsCard); 4.1.10 test only reads data (real guard = consent scan).
- /security-review: not run — static hidden site; this change adds no backend, forms, cookies, secrets or user data.

## UX / a11y / design / copy (changed screens)
- [1] Phone menu › secondary list — muted 16px/500 reads clearly lighter; contrast is the site's --sc-muted (passes axe).
- [1] Blog cards › the title is plain text now; the whole card is still one tap (tested).
- a11y: axe sweeps green on every page at 390 / 1440 and with the menu open; names checked for icon-only links.
- Copy (new words): the note and the partners subtitle are the brief's own words; no other new words.
- Compliance: CLEAR — no claims added; the old figures stay inside the dated note (tested).
Checked: A, B1–B6, B28 (tap-only reach — menu and footer links); B16–B27 not applicable (no forms, dates, filters).

## Screenshots
Not committed yet: the brief says to push `shots/phase-4` at the end, but also to create no other branch while tied to a
`claude/*` branch — asked below. Review shots for this pass were taken in the session scratchpad only.

## Assumptions
1. Phone menu order is the brief's list (Our doctors, Pricing, Our story, Blog, Contact us), not strict footer order (Blog before Our story).
2. 3-item news strip on home only; Our story keeps 6.
3. "Read article" applies to every post card (home and /blog.html — one component).
4. h2 26px on phones (design scale), not 27/28.
5. "Online consultation" placed after Clinics in Care.
6. Nirmal's title: source = Jithin's review; `verified` left false (name still unverified).

## Not done
Everything after 4.1 (not received). No screenshots committed, no tag, no final report.

## Questions for Jithin / Navaneeth
1. Please resend the rest of the Phase 4 brief (from Task 4.1 item 10 onward: 4.2 …).
2. Screenshots: push an orphan `shots/phase-4` branch (as Phase 3), or commit under `docs/shots/phase-4` on this branch?
3. Phone menu: keep the order as written, or strict footer order (… Blog, Our story, Contact us)?
