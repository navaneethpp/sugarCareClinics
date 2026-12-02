# Phase 0 screenshots

Placeholder pages only — no brand styling, no copy, no data (Phase 1 brings the design).
Light mode only. Taken with `npm run build && node scripts/screenshots.mjs phase-0`
(Playwright Chromium against `astro preview` on port 4322), full-page.

| Folder | Viewport | Files |
|---|---|---|
| `390-light/` | 390 × 844, mobile, touch, 2× | `01-home.png`, `02-404.png`, `steps.txt` |
| `1440-light/` | 1440 × 900, desktop | `01-home.png`, `02-404.png`, `steps.txt` |

- `01-home.png` — `/`: "SugarCARE Clinics — new website, under construction" (HTTP 200).
- `02-404.png` — an unknown address: "Page not found" with a link home (HTTP 404).

Both pages carry `<meta name="robots" content="noindex, nofollow">` (not visible) while `PUBLIC_SITE_LIVE` is off.
Pages were opened by typed URL: Phase 0 has no navigation to tap through yet.
