# website-icon-tiles screenshots

ICON-TILES (Navaneeth, 12 Dec 2026): every small icon tile in a card (`.tile-ic`, 62 tiles on 12 pages) gets SugarCARE purple
#4A2FA0 at 10 % (`--sc-purple-10`, about #EDEAF6 on the white card), behind the `uiPolish` switch. Icon, radius, size unchanged.
Code: branch `website/icon-tiles` at `58c5c91`. The OFF build (all switches off) is byte-identical to 990c56c, so it is not shown.

- **before** = `PREVIEW_UI_POLISH=1` build at `990c56c` (tiles at the 4 % brand tint). **after** = `PREVIEW_UI_POLISH=1` build at `58c5c91`.
- **all-four** = uiPolish + homeInteractive + cardDepth + pageGradient at `58c5c91` (cards stay solid white; tiles the same).
- Light mode, Chromium (Playwright), reduced motion. Made-up data only (the site's own copy; no patient data).
- For the capture only, the sticky header is made static and the floating WhatsApp button, phone action bar and cookie banner are hidden
  (element shots); the site is not changed.

| folder | what |
|---|---|
| `key/` | "What we treat" grid before / after at 1440 and 390 (scale 2) and side-by-side pairs; one tile close-up at 200 % (before, after, pair); the Weight link tile with keyboard focus (1440). The focus ring's right edge is cut by the grid crop, not on the page. |
| `1440-light/` | every tile section after (home: what we treat, evidence, tests, weight points; what-we-treat; weight-care; one clinic page), plus home "What we treat" with all four switches |
| `390-light/` | the same at 390 × 844 |

`steps.txt` in each folder lists every file: size, scale, build folder, URL, element and what it shows.

## Follow-up 1 (12 Dec 2026): tint 10 % → 20 % — `followup-1/`
Code at `7fb2cf1` (`--icon-tile-bg: rgb(74 47 160 / 0.20)`, #DBD5EC on white; preview only, in ui-polish.css). Light mode only.

| folder | what |
|---|---|
| `followup-1/1440-light/`, `followup-1/390-light/` | home "What we treat" grid and the What we treat page's first grid, tiles at 20 % (scale 2, 16 px page margin) |
| `followup-1/compare/` | the home grid at 10 % (`d948623`) and 20 % (`7fb2cf1`), and side by side (left 10 %, right 20 %), 1440 and 390 |
| `followup-1/focus/` | the REAL home page (header, WhatsApp button and action bar left on): Tab from the top until the Weight tile has focus, the screen and a close-up, 1440 and 390; `focus-check.json` = the measured ring (2 px solid #4A2FA0, offset 2 px), inside the screen, no clipping parent, nothing fixed over it |

## Follow-up 2 (12 Dec 2026): solid purple tile, white icon — `followup-2/`
Code at `18ee804`: `.tile-ic` = `var(--sc-purple)` fill + `var(--on-fill)` (white) icon, the same two tokens as the step circles (Steps.astro:22). Preview only (uiPolish), light mode only.

| folder | what |
|---|---|
| `followup-2/1440-light/`, `followup-2/390-light/` | home "What we treat" grid, home "Modern medicine, backed by evidence." cards, and the What we treat page grid (scale 2, 16 px page margin) |
| `followup-2/compare/` | the home grid at 20 % lavender (`b0559d5`) and solid purple (`18ee804`), and side by side (left 20 %, right solid), 1440 and 390 |
| `followup-2/match/` | step 1 card ("Not one visit. Care that continues.") next to the Diabetes tile card at 1440 and 390, and a scale-4 close-up of the step circle next to an icon tile |
| `followup-2/focus/` | the REAL home page: Tab from the top until the Weight tile has focus (49 presses at 1440, 45 at 390), the screen and a close-up; `focus-check.json` = ring 2 px solid #4A2FA0 offset 2 px, inside the screen, no clipping parent, nothing fixed over it |
