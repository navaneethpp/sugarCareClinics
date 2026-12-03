# Phase 2 screenshots — pages

Light mode only. Taken with:

```bash
npm run build && node scripts/screenshots.mjs phase-2
PREVIEW_ALL_PEOPLE=1 npx astro build && PREVIEW_ALL_PEOPLE=1 node scripts/screenshots.mjs phase-2   # profile preview only
```

(Playwright Chromium against `astro preview` on port 4322.) Clinic names, addresses, prices and doctor names come
from demo v16 and are **UNVERIFIED** (see `docs/data-to-confirm.md`). No patient data. The WhatsApp chats on the
home page use made-up names.

| Folder | What |
|---|---|
| `key/` | home first screen 390 + 1440, clinics list 390, Kondotty clinic page 390 + 1440, Metabolic Health Check 390, header 390 + 1440, footer 390 + 1440 (re-take), phone menu open 390, doctor profile **preview** 390 (scale 2) |
| `390-light/` | 13 full pages at 390 × 844 (mobile, touch), scale 1 — the home page is about 17,000 px tall |
| `1440-light/` | the same 13 pages at 1440 × 900 |

`key/doctor-profile-preview-390.png` comes from the local preview build (`PREVIEW_ALL_PEOPLE=1`, `dist-preview/`):
it shows the red "Preview — not published (no consent yet)" bar. That page is never in the normal build.

Each folder has a `steps.txt`. Screens are opened by address for the shots; the same pages are reached by tapping
only (the first page is the only typed address) in `tests/walks.spec.ts`.
