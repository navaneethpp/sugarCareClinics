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

---

# Follow-up 1 (12 Dec 2026): tint 10 % → 20 %

Navaneeth could not see the 10 % tint on the page, so it goes to 20 % brand purple. This is preview only (uiPolish switch); Jithin decides the live value.

**Skills:** dmpro-build-safety, sugarcare-design, accessibility-review, test-driven-development, verification-before-completion,
playwright-cli — all loaded with the Skill tool earlier in this session. "accessibility" is installed as `accessibility-review`.

## Decisions (Navaneeth, 12 Dec 2026, after a STOP)
- **No new token.** `tokens.css` is a verbatim copy of `design-source/brand/tokens-light.css` and is never edited (CLAUDE.md), and it has no 20 % purple. So `--icon-tile-bg` is set in `ui-polish.css` only, as `rgb(74 47 160 / 0.20)`, with the comment "preview only; if approved for live, add to design-source/brand/tokens-light.css first, then copy".
- **Light mode only.** The site never sets `data-theme` (CLAUDE.md), so the dark contrast tests and dark screenshots from the first follow-up message were dropped.
- **Port 4321.** Navaneeth's own `astro dev` (pids 443484 and 443483) was still listening after the first STOP. With his approval I stopped exactly those two pids, and `ss -ltnp` then showed 4321 and 4322 free.

## Commits (`website/icon-tiles`; base `d948623`)
| sha | message |
|---|---|
| `93c6be9` | feat(ui-polish): icon tiles follow-up 1 — tint 10 % → 20 % |
| `7fb2cf1` | test(ui-polish): icon tiles follow-up 1 — expect 20 % (#DBD5EC), icon vs tile ≥ 4.5:1 (6.68:1) |
| (this report) | docs: ICON-TILES report — follow-up 1 |

Files: `src/styles/ui-polish.css` (the value and its comment) and `tests/icon-tiles.spec.ts` (expect 20 %, `[219,213,236]`, ≥ 4.5:1).

## Value
- `--icon-tile-bg: rgb(74 47 160 / 0.20)`, in `ui-polish.css` only. The built CSS has `#4a2fa033` (51/255 = exactly 0.20).
- On the white card it composites to **#DBD5EC** = rgb(219,213,236).
- Light only; no dark value (the site has no dark theme).
- Unchanged: the icon (#4A2FA0, `--brand-fg`, 1.5px, 24px), the tile (44 × 44, 12px radius), padding, border, and the band tint (4 %).

## Checks
| check | expected | actual |
|---|---|---|
| `tokens.css` vs `design-source/brand/tokens-light.css` | byte-identical | `cmp` OK, sha256 `fdf267753af67bbe…` both; `git diff d948623..7fb2cf1 -- src/styles/tokens.css` empty |
| other `--sc-purple-10` users | none changed | `git grep sc-purple-10 -- src ':!src/styles/tokens.css'`: none. The only user was this rule, and it now has its own value |
| spec RED before the CSS (spec at 20 %, CSS still 10 %) | fails on opacity | 24 failed / 6 passed: "tile opacity — Expected 0.2, Received 0.1" |
| spec, uiPolish build | 30 passed | **30 passed**, exit 0 |
| spec, uiPolish + homeInteractive | 30 passed | **30 passed**, exit 0 |
| spec, all four switches (+ cardDepth + pageGradient) | 30 passed | **30 passed**, exit 0 |
| **break once**: `--icon-tile-bg: rgb(74 47 160 / 0.10)` | spec fails | **24 failed / 6 passed**, exit 1 ("tile opacity: Expected 0.2, Received 0.1") |
| restore | byte-identical, spec passes | sha256 equal; **30 passed**, exit 0 |
| OFF build at `7fb2cf1` vs `d948623`'s OFF build (built right before the change) | 121/121 | **121/121**, `diff` of the per-file sha256 lists empty, list hash `eb0b49aa4a1f4b24…` both |
| `npm run test:quick` at `7fb2cf1` | same as last run (493 / 374) | **493 passed / 374 skipped**, exit 0 (16:06 → 16:11) |
| full `npm test` | — | **NOT run — deferred to a batched run before merge (Navaneeth, 12 Dec)** |

## Contrast (light): icon #4A2FA0 on the tile, measured per tile by the spec
| build | tiles × sizes | tile (on white) | min | max |
|---|---|---|---|---|
| uiPolish | 62 × 390 + 62 × 1440 | rgb(219,213,236) | **6.68:1** | **6.68:1** |
| uiPolish + homeInteractive | same | same | 6.68:1 | 6.68:1 |
| all four switches | same | same | 6.68:1 | 6.68:1 |

Required: ≥ 4.5:1 (this prompt; WCAG asks 3:1 for a UI graphic). Before: 8.03:1 at 10 %, 8.91:1 at the original 4 %. The tile has no text, only the icon.

## Weight tile focus on the real page (open item)
Home page, nothing hidden: Tab pressed from the top until the Weight tile had focus (49 presses at 1440, 45 at 390).
- **Fully visible at both sizes.** The ring is 2px solid #4A2FA0 with a 2px offset and `:focus-visible`.
- It lies wholly inside the screen: 1440: x 723–1304, y 357–530; 390: x 16–374, y 295–468.
- No ancestor clips it (no overflow, clip-path or contain), and nothing fixed (header, WhatsApp button, action bar, cookie banner) sits over its corners or edges.
- The cut-off right edge in the first build's `key/weight-tile-focus-1440.png` came from that shot's element crop, not from the page. No fix needed.

Shots: `followup-1/focus/weight-focus-real-{1440,390}.png` (the screen), `weight-focus-close-{1440,390}.png`, and `focus-check.json`.

## Screenshots
`shots/website-icon-tiles` @ **`f0f98e1`**, folder `followup-1/`:
- `1440-light/`, `390-light/`: the home "What we treat" grid and the What we treat page grid, at 20 %;
- `compare/`: 10 % vs 20 % side by side (1440 and 390);
- `focus/`: as above.

Each folder has a `steps.txt`, and the README has a follow-up section.
A first take of the element shots was wrong: the clip used screen coordinates on a full-page capture and caught the hero instead of the grid. I found it by looking at the pictures, fixed the offset and retook the whole folder before committing. Only the corrected shots are committed.

## Review (one independent sub-agent, read-only)
Verdict: **Ready: Yes** (0 critical, 0 important).

The reviewer checked:
- Token placement: the literal is only in `ui-polish.css` with the required comment, `tokens.css` is untouched (`cmp` OK, `git diff` empty), and no hex was added.
- No other `--sc-purple-10` user changed (`git grep` at both shas).
- The OFF path can't be reached: `ui-polish.css` is linked only when `uiPolishOn`.
- The spec still catches the 10 %, white-icon, radius and band-leak breaks; `[219,213,236]` is right for 0.2 and for 51/255.
- Brand rules: no orange, no gradient, no inline style.

Its own contrast figures:
- 20 % on white: 6.70:1, or 6.68:1 on the rounded RGB.
- Worst case with cardDepth, where the card has a 6 % tint at its top (gradient image) under the tile: **6.11:1**, still ≥ 4.5.

| minor finding | action |
|---|---|
| The ≥ 4.5:1 check cannot fail on its own once colour, opacity and the white card are pinned | kept as a written-down gate; the opacity check is the real guard |
| The spec comment says cardDepth cards are "solid white", but cardDepth adds a 6 % gradient at the card top; worst case 6.11:1 | noted here; comment wording predates this follow-up, not changed |
| The first part of this report still describes 10 % | this follow-up section supersedes it (20 %, #DBD5EC, 6.68:1, break-once redone at 10 %) |
| CSS comment "6.7:1" vs commit "6.68:1" | both right (exact vs rounded RGB), not changed |
| Dark mode is not applicable (light-only site). Informational: the literal on `html` would override a future dark theme | to handle when the value moves to a design-source token for live |

## Not done
- **Full `npm test`**: deferred to a batched run before merge (Navaneeth, 12 Dec). Only `test:quick` and the new spec (three ON builds) were run.
- **The live value is Jithin's decision.** 20 % is preview only. For live, the token goes into `design-source/brand/tokens-light.css` first and is then copied into `tokens.css`.
- Dark mode: not applicable (light-only site), so no dark tests or shots.
- **Not pushed yet**: waiting for the OK in chat.

## Questions for Jithin
1. Live value for the icon tile: 20 % (preview), 10 % (the `--sc-purple-10` token), or the brand's 3–8 % range? If 20 % is kept, it needs a design-source token first.

---

# Follow-up 2 (12 Dec 2026): solid purple tile, white icon

Navaneeth wants the icon squares to match the numbered step circles ("Not one visit. Care that continues."): a solid brand purple fill with a white mark. This is preview only (uiPolish switch); Jithin decides the live look.

**Skills:** dmpro-build-safety, sugarcare-design, accessibility-review, sugarcare-ux-checks, design-critique, test-driven-development,
verification-before-completion, playwright-cli, requesting-code-review — all loaded with the Skill tool in this session.

## Start
- Branch `website/icon-tiles` was at `b0559d5`, the same as origin, with a clean tree.
- Port 4321 was taken by Navaneeth's own `astro dev` (pids 480056 and 480055). I stopped and asked. With his approval I stopped exactly those two pids; `ss -ltnp` then showed 4321 and 4322 free.
- Navaneeth gave a standing OK for the rest of ICON-TILES: an `astro dev --port 4321` from this repo may be stopped. It was not needed again.

## Tokens (from the step circle, `src/components/Steps.astro:22`)
| | step circle | icon tile (`.tile-ic`, ui-polish.css) | value (light) |
|---|---|---|---|
| fill | `background: var(--sc-purple)` | `--icon-tile-bg: var(--sc-purple)` | #4A2FA0 |
| mark | `color: var(--on-fill)` | `--icon-tile-fg: var(--on-fill)` | #FFFFFF (`--on-fill` = `--toast-fg`, base.css:10) |

- This is the correct role use from CLAUDE.md: `--sc-purple` is the fill behind white, and `--on-fill` is white on that fill.
- No literal value and no new token. The 20 % line and its comment are gone; the comment now describes this follow-up.
- Unchanged: the tile (44 × 44, 12px radius), the icon (24px, 1.5px stroke), padding, border, spacing, card size and the 4 % band tint. The spec checks these against uiPolish OFF on every tile.

## Icons: baked-in colours
**None.**
- Every tile icon is an inline SVG from `Icon.astro`, drawn by `.ico { fill: none; stroke: currentColor }` (base.css:162).
- The 17 tile icons were checked: drop, heart-pulse, cholesterol, scale, liver, kidney, thyroid, pcos, book, stethoscope, chart, flask, shield-check, truck, plate, users, check.
- Their paths have no `fill=`/`stroke=` colour, no `<image>` or `<img>`, and no background image.
- So setting `color` on `.tile-ic` is enough.

## Hover, focus, pressed
- The only tile-card states are:
  - `.tile-link:hover`: card border goes purple, title underlined (Tiles.astro:49–50);
  - `html a.tile:focus-visible`: lift and shadow (ui-polish.css:132);
  - the global `a { color }` / `a:hover`.
- None of them sets the background or colour of `.tile-ic`. The new rule sets `color` on `.tile-ic` itself, so a link colour cannot reach the icon.
- Measured on the Weight link tile (spec, 1440): focused, hovered and pressed (`:active`) all keep the tile rgb(74,47,160) with a white icon. At 390 only the focused state is checked, because hover doesn't apply on a touch screen.
- **Focus ring (real home page, Tab from the top, nothing hidden):** fully visible at both sizes.
  - 1440: 49 presses. 390: 45 presses.
  - The ring is 2px solid #4A2FA0 with a 2px offset and `:focus-visible`. It sits on the card, not the tile.
  - It is inside the screen, no ancestor clips it, and nothing fixed covers it.
  - The spec now checks all of this on every ON build, and the shots show it.

## Commits (`website/icon-tiles`; base `b0559d5`)
| sha | message |
|---|---|
| `aa3b409` | feat(ui-polish): icon tiles follow-up 2 — solid --sc-purple tile, --on-fill (white) icon, as the step circles |
| `18ee804` | test(ui-polish): icon tiles follow-up 2 — solid purple + white icon on all 62 tiles, step-circle match, focus/hover/active |
| `96ffcda` | test(ui-polish): icon tiles follow-up 2 — review minors |
| (this report) | docs: ICON-TILES report — follow-up 2 |

Files: `src/styles/ui-polish.css` and `tests/icon-tiles.spec.ts`. Spec changes:
- fill and icon colour on each of the 62 tiles;
- new test: home tile colours equal the step circle's (read from `ol.steps > li::before`);
- contrast: icon ≥ 4.5 and tile vs card ≥ 3;
- the Weight-tile keyboard test now Tabs from the top of the home page and checks in-view, clipping and covering, plus hover and pressed at 1440;
- `border` is compared by width and style only, because its colour is `currentColor` and now follows the white icon colour (the border stays `0 none`).

## Checks
| check | expected | actual |
|---|---|---|
| spec RED before the CSS (spec new, CSS still 20 %) | fails on the tile | **28 failed / 4 passed**: "tile fill (solid --sc-purple)", the step-circle match and the focused-tile colours. The page list and the 4 % band tests passed |
| first GREEN attempt | — | 24 failed on `border`: "0px none rgb(74,47,160)" OFF vs "0px none rgb(255,255,255)" ON. The cause: `border-color` is `currentColor`, and the border is 0 wide. The spec now compares width + style |
| spec, uiPolish build | 32 passed | **32 passed**, exit 0 |
| spec, uiPolish + homeInteractive | 32 passed | **32 passed**, exit 0 |
| spec, all four switches | 32 passed | **32 passed**, exit 0 |
| **break once**: `--icon-tile-bg: rgb(74 47 160 / 0.20)` (the 20 % lavender back) | spec fails | **28 failed / 4 passed**, exit 1 ("tile fill (solid --sc-purple)": alpha 0.2 vs 1) |
| restore | byte-identical, spec passes | sha256 equal; **32 passed**, exit 0 |
| OFF build at `18ee804` vs `d948623`'s OFF build | 121/121 | **121/121**, `diff` empty, list hash `eb0b49aa4a1f4b24…` both |
| `tokens.css` | byte-identical | `cmp` = `design-source/brand/tokens-light.css`; unchanged since `d948623` |
| `npm run test:quick` at `18ee804` | vs last run 493 / 374 | **493 passed / 375 skipped**, exit 0 (16:25 → 16:31). The +1 skipped is the new step-circle test, which is ON-only and skipped in this OFF run |
| full `npm test` | — | **NOT run — batched before merge (Navaneeth)** |

## Contrast (light), measured per tile by the spec
| build | tiles × sizes | icon #FFFFFF on tile #4A2FA0 (min / max) | tile #4A2FA0 on white card (min / max) |
|---|---|---|---|
| uiPolish | 62 × 390 + 62 × 1440 | **9.52 / 9.52** | **9.52 / 9.52** |
| uiPolish + homeInteractive | same | 9.52 / 9.52 | 9.52 / 9.52 |
| all four switches | same | 9.52 / 9.52 | 9.52 / 9.52 |

Required: icon ≥ 4.5:1 and tile ≥ 3:1. Before (20 %), the icon was 6.68:1 and the tile itself 1.43:1 against the card. The tile now passes 3:1 as a shape (WCAG 1.4.11).

## Design note: brand purple vs the "Book" buttons (reported only, nothing changed)
I measured every solid #4A2FA0 shape in `<main>` (the step circles counted too), at 20 % vs solid.

| page | 1440: purple share of the page (20 % → solid) | 390: (20 % → solid) | 390: worst single screen (20 % → solid) |
|---|---|---|---|
| home | 0.71 % → 0.89 % | 1.79 % → 2.19 % | 10.0 % → 10.0 % (not a tile screen) |
| what-we-treat | 0.22 % → 0.74 % | 1.05 % → 2.37 % | 5.1 % → 5.1 % |
| weight-care | 0.89 % → 1.31 % | 4.01 % → 5.17 % | 5.1 % → **7.5 %** |
| calicut (clinic) | 0.84 % → 0.94 % | 2.31 % → 2.56 % | 5.1 % → 5.1 % |

- **Overall:** still well under the brand's ~10 % purple budget on every page. The worst single screen (10 %, home at 390) is the same as before; it is not a tile screen.
- **The main "Book a visit" (home hero and header)** has no tile on its screen at either size, so it is still the strongest purple there.
- **Where the tiles do compete with a Book button:**
  - Home weight block at 1440: "Book a weight check" shares the screen with the 5 weight-point tiles.
  - weight-care page at 1440: the hero "Book a visit" shares the screen with 3 tiles and "Book a weight check" with 5. At 390, 1 tile.
  - The tiles are small 44px squares with no text, and the button is a wide bar with white words, so the button still reads as the action.
  - But the same fill on both makes the button less unique on those two screens. Worth Jithin looking at `followup-2/1440-light` and the weight-care page before deciding.
- **Most tiles on one screen:** 8 (home "What we treat" grid at 1440). No Book button is on that screen.
- **Possible options, if wanted (not done):**
  - Keep the solid tile only on the link tiles.
  - Keep solid tiles but give the weight block points the 20 % tint.
  - Leave it as is.

## Screenshots
`shots/website-icon-tiles` @ **`f8d0c4d`**, folder `followup-2/` (31 files). Every shot was opened and checked to show the right section before committing.
- `1440-light/`, `390-light/`: home "What we treat" grid, home "Modern medicine, backed by evidence." cards, and the What we treat page grid.
- `compare/`: 20 % lavender vs solid purple on the home grid (1440, 390).
- `match/`: step 1 card next to the Diabetes tile card (1440, 390), plus a scale-4 close-up of the step circle next to an icon tile.
- `focus/`: the real home page with the Weight tile focused (1440, 390), close-ups, and `focus-check.json`.

## Review (one independent sub-agent, read-only)
Verdict: **Ready: Yes** (0 critical, 0 important). No baked-in icon colours.

The reviewer confirmed:
- **Token match:** the tile uses `--sc-purple` / `--on-fill`, as Steps.astro:22 does. No literal; specificity (0,1,1) beats base.css:137.
- **Role use:** correct. `--sc-purple` is the fill for white; `--on-fill` is the white mark.
- **Hover, focus, pressed:** no rule anywhere in `src/` touches `.tile-ic` or its svg in any of these states, and the ring is on the card, at least 22px from the tile.
- **OFF and tokens:** the OFF build can't be reached, and `tokens.css` is byte-identical.
- **Spec:** catches the 20 % lavender coming back, a purple icon, and step circles changing without the tiles.

Its own contrast figures: 9.52:1 icon on tile and 9.52:1 tile on card. With cardDepth's 6 % top tint the worst case is 8.61:1; a tile directly on the 4 % band would be 8.91:1.

| minor finding | action |
|---|---|
| The spec header still listed "a white icon" as a break | **fixed** in `96ffcda` |
| The keyboard test's "covered" check sampled only the 4 corners; an overlay over the middle of an edge (e.g. the WhatsApp button at 390) would pass | **fixed** in `96ffcda`: corners + edge midpoints (8 points) |
| Pressing the Weight tile navigated away as the test ended | **fixed** in `96ffcda`: the one click is cancelled |
| After `96ffcda` | spec re-run: **32 passed** in each of the three ON builds. Not re-run: OFF build and `test:quick`; the spec file is not in the build and these tests skip in OFF |
| Hover / pressed tested on one tile only | kept; no hover rule touches any tile today |
| The tile-vs-card check ignores cardDepth's gradient; no "cardDepth only" run | kept; worst case 8.61:1 |
| The two variables resolve on `html` | kept; light only |
| Purple share rises with 62 squares | see the design note above |
| The report was uncommitted at review time | committed with this section |

## Not done
- **Full `npm test`**: batched before merge (Navaneeth). Only `test:quick` and the new spec (three ON builds) were run.
- **Jithin's live decision.** This is preview only. For live, the rule moves out of ui-polish.css; both tokens already exist, so no new token is needed.
- Dark mode: not applicable (light-only site).
- **Not pushed yet**: waiting for the OK in chat.

## Questions for Jithin
1. Live look for the icon tile: solid purple + white (this), 20 % lavender + purple, or the original 4 %?
2. Design note: on the weight block and the weight-care page, solid tiles share the screen with the "Book a weight check" button. OK as is?
