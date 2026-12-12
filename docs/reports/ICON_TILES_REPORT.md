# ICON-TILES report (12 Dec 2026)

Navaneeth's decision: every small icon tile in a card gets SugarCARE purple #4A2FA0 at 10 %, behind the existing `uiPolish` switch.
Light mode only. OFF build unchanged.

**Skills:** loaded with the Skill tool: incremental-implementation, systematic-debugging, test-driven-development,
verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6 only; no database in this repo),
requesting-code-review, frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, design-critique,
playwright-cli. Missing: none.

## Environment
- `website/ui-polish` was at `990c56c` (checked before starting); `website/icon-tiles` was created from it. `main` and `website/ui-polish` were not touched.
- Ports 4321 and 4322 were free at the start. Every run used 4322 only, and nothing was left running afterwards.
- Node v24.22.3, Playwright 1.65.2 (Chromium).

## Branch and commits (`website/icon-tiles`)
| sha | message |
|---|---|
| `5c0ed7d` | feat(ui-polish): icon tiles — #4A2FA0 at 10 % behind every .tile-ic (uiPolish ON only) |
| `f835a42` | test(ui-polish): icon tiles — 62 tiles on 12 pages at 390 + 1440, contrast logged, 4 % bands kept, focus ring |
| `58c5c91` | fix(ui-polish): icon tiles — review: use the brand token --sc-purple-10; test scans sub-folder pages too |
| (this report) | docs: ICON-TILES report |

The final code sha is **`58c5c91`**. The report commit changes only `docs/`.

## Files
- `src/styles/ui-polish.css`: +8 lines at the end (comment, `html { --icon-tile-bg: var(--sc-purple-10); }`, `html .tile-ic { background: var(--icon-tile-bg); }`).
- `tests/icon-tiles.spec.ts`: new.
- `package.json`: `test:ui-polish` runs the new spec in its three ON builds (uiPolish; + homeInteractive; all four switches). The tracking run is unchanged.
- `docs/reports/ICON_TILES_REPORT.md`: this file.

## Step 0: every icon tile (before → after, computed at 1440 with uiPolish ON; 390 identical)
All 62 tiles share one class, `.tile-ic` ([base.css:137](../../src/styles/base.css)). There are no one-offs, so one shared rule covers them all.

| tile (component) | file:line | where (count) | background | icon colour / stroke | radius | size |
|---|---|---|---|---|---|---|
| Tiles: plain tile | `src/components/Tiles.astro:23` | home What we treat 7, evidence 3, tests 3; what-we-treat 10; 9 clinic pages × 3 | `rgba(74,47,160,0.04)` (`--lav` = `--tint-brand`) ≈ #F8F7FB → `rgba(74,47,160,0.10)` (`--sc-purple-10`) ≈ #EDEAF6 | rgb(74,47,160), 1.5px → same | 12px (`--r-md`) → 12px | 44 × 44, svg 24 → same |
| Tiles: link tile (Weight) | `src/components/Tiles.astro:16` | home 1, what-we-treat 1 | same as above | same | 12px → 12px | same |
| WeightBlock points | `src/components/WeightBlock.astro:30` (margin at :42) | home weight block 5, weight-care 5 | same as above | same | 12px → 12px | same |

The card behind every tile is `rgb(255,255,255)`, also with pageGradient + cardDepth ON. In total: 62 tiles on 12 pages (index 19, what-we-treat 11, weight-care 5, and 3 on each of areekode, calicut, chemmad, edappal, kondotty, online-consultation, padinjarangadi, punnayurkulam, tirur).

**Not tiles, so not touched** (Navaneeth confirmed 12 Dec):
- `.cp-facts` bare icons on clinic pages stay bare; no new tile was added.
- The `blk-lav` bands and every other `--lav` use stay at 4 %.
- Out of scope: the clinic-card building placeholders and the "›" next to Weight (`.tile-go`).
- Not icons: step number circles, team/doctor initials, chat avatar dot, profile photo box.
- The review searched all of `src/` again, including the gallery, Malayalam and GLP-1 views, and found no other icon tile.

## Contrast: icon #4A2FA0 vs its tile (≥ 3:1 required, WCAG 1.4.11), measured per tile by the test
Each tile is composited on its card: 10 % over white = rgb(237,234,246). The ratio is **8.03:1 for every tile, at both sizes, in all three ON builds** (124 measurements per build). Before the change, at the 4 % tint, it was 8.91:1.
The built CSS writes the token as `#4a2fa01a` (alpha 26/255 = 0.102). Chrome reports it as 0.1, the difference can't be seen, and the ratio is the same.

<details><summary>All 62 tiles</summary>

| page | tile | 390 uiPolish / +HI / all four | 1440 uiPolish / +HI / all four | tile on white | before (4 %) |
|---|---|---|---|---|---|
| /calicut.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /calicut.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /calicut.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /areekode.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /areekode.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /areekode.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /chemmad.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /chemmad.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /chemmad.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /edappal.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /edappal.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /edappal.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /kondotty.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /kondotty.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /kondotty.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Diabetes and prediabetes | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | High BP | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Cholesterol | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Weight | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Fatty liver | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Kidney health | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Thyroid | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | PCOS | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Tested in research | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Registered doctors | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Measured, not guessed | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Check first | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | A plan around your food | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | With or without medicines | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | The same team every month | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| / | Health beyond the scale | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /online-consultation.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /online-consultation.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /online-consultation.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /padinjarangadi.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /padinjarangadi.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /padinjarangadi.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /punnayurkulam.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /punnayurkulam.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /punnayurkulam.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /tirur.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /tirur.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /tirur.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /weight-care.html | Check first | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /weight-care.html | A plan around your food | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /weight-care.html | With or without medicines | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /weight-care.html | The same team every month | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /weight-care.html | Health beyond the scale | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Diabetes and prediabetes | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | High BP | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Cholesterol | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Weight | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Fatty liver | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Kidney health | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Thyroid | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | PCOS | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Tests to find out | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Complications checked early | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |
| /what-we-treat.html | Medicines delivered home | 8.03/8.03/8.03 | 8.03/8.03/8.03 | rgb(237,234,246) | 8.91:1 |

</details>

## Tests
**Full npm test: NOT run — deferred to a batched run before merge (Navaneeth, 12 Dec).**
Two full runs were started and stopped before they finished: one by me at `f835a42`, to apply the review fixes; one at `58c5c91`, at Navaneeth's request. Neither result is used here.

What was run instead (all fresh, exit codes from the commands):

| check | sha | expected | actual |
|---|---|---|---|
| new spec, uiPolish build (`dist-ui-polish`) | `58c5c91` | 30 passed | **30 passed**, exit 0 |
| new spec, uiPolish + homeInteractive (`dist-ui-polish-hi`) | `58c5c91` | 30 passed | **30 passed**, exit 0 |
| new spec, all four switches (`dist-all-four`: + pageGradient + cardDepth) | `58c5c91` | 30 passed, tile result unchanged | **30 passed**, exit 0; cards solid white, 8.03:1 everywhere |
| `npm run test:quick` (build + Playwright mobile-390) | `58c5c91` | same as base, +15 skipped (the new spec skips without uiPolish) | **493 passed / 374 skipped**, exit 0 (15:23 → 15:28) |
| `npm run test:quick`, same command at base | `990c56c` (scratch worktree) | — | 493 passed / 359 skipped, exit 0 (15:28 → 15:33) |
| OFF build byte-identical | `58c5c91` | 121/121 | **121/121** (below) |
| `npm run test:ui-polish` (whole stage) | `f835a42` (before the review fix) | UI-FIXES-1 follow-up 1 + 30 per ON run | **185/27, 207/5, 207/5, 2**; links 0 broken (×3), exit 0 |

Compared with UI-FIXES-1 follow-up 1 (`29fefb7`):
- ui-polish stage: 155/27, 177/5, 177/5, 2 before; 185/27, 207/5, 207/5, 2 here. The only change is +30 in each ON run, which is the new spec. There were no new failures.
- The UI-FIXES-1 report has no `test:quick` number, so the comparison is against `990c56c` measured today with the same command. The result is the same 493 passed, plus 15 skipped (the new spec).
- The ui-polish stage was not rerun after `58c5c91`. That commit changed the variable to the token, which renders the same value, and broadened the test's page scan. The new spec was rerun in all three ON builds at `58c5c91` (above).
- Known flaky `tests/home.spec.ts:41` (hero image): it did not fail in any run here.

### What the new spec checks (`tests/icon-tiles.spec.ts`; uiPolish ON only, 390 + 1440)
- The tile pages are read from every built page, sub-folders included, and must be exactly the 12 pages and 62 tiles from Step 0.
- Each tile is measured with the ui-polish stylesheet turned off and then on, in the same page:
  - background = rgb(74,47,160) at alpha 0.10;
  - composited on a solid white card = rgb(237,234,246);
  - icon stroke and colour = rgb(74,47,160);
  - radius, stroke width, tile and svg size, padding, border and card size are equal to the OFF values (no layout shift), with radius 12px and width 44px pinned;
  - contrast ≥ 3:1, logged per tile.
- The blk-lav band, the metabolic-check box (`.pkg-buy`) and `--lav` equal their OFF values. Without pageGradient the band must be `rgba(74,47,160,0.04)`; without pageGradient and cardDepth the box must be too (those switches make it transparent / white by their own rules).
- Keyboard: the Weight link tile, reached with Tab, has `:focus-visible` and a 2px solid rgb(74,47,160) outline.

## Break-once (the rule broken on purpose; the test failed; the file put back and checked by sha256)
Run against the new spec in the uiPolish build. The first round was at `f835a42`; it was redone at `58c5c91` because the rule changed to the token.

| break | change | result at `58c5c91` | restored |
|---|---|---|---|
| wrong opacity | `--icon-tile-bg: var(--sc-purple-06)` | 24 failed ("tile opacity"), 6 passed | byte-identical (sha256) |
| white icon | `html .tile-ic { …; color: #fff; }` | 24 failed ("icon stroke") | byte-identical |
| changed radius | `html .tile-ic { …; border-radius: 8px; }` | 24 failed ("changed against uiPolish OFF") | byte-identical |
| tint leaks into the bands | `html .tile-ic, html .blk-lav { background: var(--icon-tile-bg); }` | 2 failed (the 4 % test, 390 + 1440) | byte-identical |

The 6 that still pass in each break are the page list, the 4 % test and the focus test, at both sizes. They are not about the broken rule.
Two first attempts at `f835a42` did not break anything, and are recorded honestly:
- The white-icon `sed` failed on the `#` delimiter, so nothing was changed and 30 passed.
- `html { --lav: … }` loses to base.css's `:root { --lav }`, so nothing leaked and 30 passed.

Both were redone with breaks that really apply (above), and at `f835a42` they failed (24 and 2).

## OFF build byte-identical
- `dist/` built from the untouched `990c56c` tree before any change, hashed (sha256 per file): 121 files. Manifest hash `eb0b49aa4a1f4b24…`.
- `dist/` built at `58c5c91` (all switches off), hashed the same way: 121 files. `diff` of the two lists: **no difference, 121/121**. Same manifest hash `eb0b49aa4a1f4b24…`.
- No file in `dist/` contains `icon-tile-bg` or `ui-polish`.
- `test:quick` at `58c5c91` also passed the existing golden check (`ui-polish.spec.ts` "every built file is byte-identical to the build at fc40452").

## Review (one independent sub-agent, read-only, did not write the code)
Verdict: **Ready: Yes**, with two should-fix items. Both are fixed in `58c5c91`.

| finding | severity | action |
|---|---|---|
| The tile-page scan read only top-level pages, so a tile on a `blog/`, `doctors/`, `dietitians/` or `ml/` page would go untested | Important | fixed: recursive scan (38 pages read, 4 in sub-folders) |
| A brand token `--sc-purple-10` (10 % purple) already exists in tokens.css; the value was hard-coded | Important | fixed: `--icon-tile-bg: var(--sc-purple-10)`; the rendered value is the same |
| Reading `dist` when the spec file loads throws on `playwright test --list` before any build | Minor | fixed: `existsSync` guard (empty list; the page-list test then fails rather than passes) |
| The "on a white card" check reads background-color only; uiPolish + cardDepth WITHOUT pageGradient (not a requested combination) puts the 6 % card tint under the tile: ratio 7.29:1 | Minor | noted here, not changed |
| The focus-ring test guards base.css's ring (this change can't remove it); `outline-offset` not checked | Minor | kept as a regression guard |
| The built alpha is 26/255 = 0.102, not 0.10 | Minor | noted under Contrast |
| The leak test checks one band, the box and `--lav`, not every `--lav` user | Minor | accepted: the rule touches only `.tile-ic`, and `--lav` itself is checked unchanged |

Also checked by the review:
- Cascade: `html .tile-ic` (0,1,1) beats base `.tile-ic` (0,1,0).
- The stylesheet is linked only while uiPolish is ON.
- package.json only adds the spec to the ON runs.
- Brand rules: no orange, no gradient, no inline style.
- No missed tiles anywhere in `src/`.

`/security-review`: skipped. This is a CSS and test change only: no backend, no secrets, no forms or user data.

## Screenshots
Branch **`shots/website-icon-tiles` @ `8ffc1c0`** (orphan, one commit, 30 files, 2.2 MB), worktree `../shots-website-icon-tiles`.
- `key/`:
  - "What we treat" grid before / after at 1440 and 390 (scale 2), plus side-by-side pairs;
  - one tile close-up at 200 % (before, after, pair);
  - the Weight link tile with keyboard focus.
- `1440-light/`, `390-light/`:
  - every tile section after (home ×4, what-we-treat, weight-care, one clinic page);
  - home "What we treat" with all four switches.
- `steps.txt` in each folder, and a `README.md`.

## Note for Jithin
The 10 % tint is **above the design system's 3–8 % tint range** for container surfaces (`--tint-*`). This is Navaneeth's deliberate choice (12 Dec 2026).
- The value is the brand's own `--sc-purple-10` token, from tokens.css's "10% brand tints".
- It sits on the small 44 px tile only. The card stays white and every band stays at 4 %, so the page is still white-dominant.
- It is behind the `uiPolish` switch (OFF), whose brand exceptions you already decide on (`src/data/ui-polish-decision.ts`).

## Assumptions
- "Small icon tile inside a card" means `.tile-ic`. The clinic `.cp-facts` icons have no tile and stay bare (confirmed by Navaneeth).
- The "before" in the screenshots and in the contrast table is the uiPolish ON build at `990c56c`, where the tile uses `--lav` at 4 %.
- The test reads the uiPolish-OFF values by turning the ui-polish stylesheet off in the same page. This gives the base CSS values for every tile property, because base.css and the components define them and ui-polish.css only adds the background.

## Not done
- **Full `npm test`**: deferred to a batched run before merge (Navaneeth, 12 Dec).
- The ui-polish stage was not rerun in full after the review fix (`58c5c91`). The new spec was rerun in all three of its ON builds, and `test:quick` passed at `58c5c91`.
- There is no screenshot of uiPolish + cardDepth without pageGradient (not a requested combination; see review Minor).
- Nothing was merged, no PR was opened and nothing was deployed. Only `website/icon-tiles` and `shots/website-icon-tiles` are pushed.

## Questions for Jithin
1. Keep the 10 % icon tint (above the 3–8 % range) when uiPolish goes live? The value is the existing `--sc-purple-10` brand token.
