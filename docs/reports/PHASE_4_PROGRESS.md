# Phase 4 progress

Branch: `claude/confident-tesla-9l92gf` (session branch, = main da4b4e5 at start). Pushed after each task.

## Base (main da4b4e5 + CHROME_PATH config only), 5 Dec 2026, cloud
| Suite | Result |
|---|---|
| Unit (`node --test`) | 186 pass, 0 fail |
| Playwright (main) | 436 passed, 1 failed, 224 skipped (7.0 m) — the 1 = /contact.html @320: email 301px in a 280px column |
| Link check | 0 broken (1 pending: /cookies.html); noindex on all 35 pages |
| Gallery | 38 passed |
| People preview | 92 passed, 88 skipped |

## Tasks
- [x] 4.0 Cloud Chrome path + email wraps at 320 — new test failed first (footer email `overflow-wrap: normal`), passes after.
- [x] 4.1.1 phone h2 26px (f7724cd) · 4.1.2 dated note (3968780, claims follow-up aaf7d10) · 4.1.3 home strip 3/6 (d47cf0e)
  · 4.1.4 1440 alignment (e3827f0, 60ch fix 82f3133) · 4.1.5 Backed by (0a31c46) · 4.1.6 Read article (bd3fcf4)
  · 4.1.7 phone menu list (7bed74c) · 4.1.8 44px + names, already met, test (60785b7) · 4.1.9 footer (dbd5f30)
  · 4.1.10 Nirmal's title (934c1dc)
- [x] Full suite after 4.1 + review fixes (82f3133): unit 187/0 · Playwright 461 passed, 0 failed, 234 skipped · links 0 broken · gallery 38 · people 92.
- [x] Break-once (scratch worktree /tmp/sc-break, removed): every 4.0/4.1 test failed under its break.
- [x] Review sub-agent: 1 must-fix (paragraph width) fixed in 82f3133; nice-to-haves done except noted ones.
- [x] Part 2 received (rest of 4.1, 4.2, 4.3). 4.1.11 menu order (c031635) · 4.1.12 Rakesh's title (a465537)
  · 4.1.13 post crumbs (23e8a6b) · sweep timeouts (cac9830) · 4.1.14 kicker (5b2635a) · our-story h2 (3cb4873)
  · 4.1.15 title wrap (913e7a2) · news note width (0aebad3)
- [x] 4.2 consent banner + tap hooks behind `tracking` (OFF) — 0a276f4. Normal build: Playwright 478 passed (1 failure,
  the clinic-card markup comparison now ignores data-page-type, then 15/15) · links 0 broken · gallery 38 · people 92 ·
  test:tracking 20 passed.
- [x] 4.3 /cookies.html + privacy text by switch (OFF/ON, tested in both builds); pending-links.txt empty; analytics
  tool row (Jithin); 12 claims rows (Nirmal + lawyer). Targeted: tracking.spec OFF 10 / ON 24 passed, unit 194/0,
  links 0 broken (36 pages). Full suite after 4.3: unit 194/0 · Playwright 488 passed + walk-4 fix (16/16) · links 0 broken (36 pages, pending list empty) · gallery 38 · people 92 · tracking-ON 24.
- [ ] Break-once for Part 2, full suite, screenshots (orphan `shots/phase-4`), review, report
- [x] Part 2 review changes: health-info page type (fc0a968), break-once in /tmp (A: unit fails; B: unit + hook test fail), worktree removed.
- [x] Part 3 (5 Dec 2026): 4.4 videos (b1aaefb) · 4.5 Malayalam + 4.6 GLP-1 (25440d6) · walks 1–4 (04daba1) · review fixes (782eb37).
  Fresh clone of 782eb37, `npm ci && npm test`: unit 212/0 · Playwright 513 passed, 0 failed · links 0 broken (36 pages) · gallery 38 · people 92 · tracking 36 · switches 257. Break-once 1–5 + A–C done in /tmp worktree, removed.
  Screenshots on `shots/phase-4`. Final report: PHASE_4_REPORT.md. STOPPED — no merge, no tag, no Phase 5.
