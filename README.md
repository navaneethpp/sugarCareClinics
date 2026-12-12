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
