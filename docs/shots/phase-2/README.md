# Phase 2 screenshots — pages

Light mode only. Taken with:

```bash
npm run build && node scripts/screenshots.mjs phase-2
PREVIEW_ALL_PEOPLE=1 npx astro build && PREVIEW_ALL_PEOPLE=1 node scripts/screenshots.mjs phase-2   # profile preview only
```

(Playwright Chromium against `astro preview` on port 4322.) **Re-taken 4 Dec 2026 (afternoon)** after the phone action bar
and the phone layout fixes (Jithin, 4 Dec 10:42; issue list in `docs/reports/PHASE_2_MOBILE.md`). Clinic addresses, map links and consultation hours come from Jithin's
sheet and answers; prices and Kanjirathani / Online details are still demo data and **UNVERIFIED** (see
`docs/data-to-confirm.md`). Doctor names show only on the profile **preview**. No patient data. The WhatsApp chats on
the home page use made-up names. The "Consultation now / Next consultation" line depends on the time the shot was taken.

Full-page and footer shots turn the sticky header off **for the capture only** (a capture taller than the screen is
stitched, and a sticky header would show in the middle of it). Footer shots also leave out the phone action bar and
the desktop floating button, which are fixed to the screen. The site itself is unchanged. On phones (≤ 768 px) the
Call / WhatsApp bar is fixed to the bottom of the screen: in the 390 full-page shots it shows once, at the bottom of the
first screen of the stitched capture. `key/page-end-390.png` shows the end of a page as a phone shows it.

| Folder | What |
|---|---|
| `key/` | home first screen 390 + 1440, clinics list 390, Kondotty clinic page 390 + 1440, Metabolic Health Check 390, header 390 + 1440, footer 390 + 1440, page end 390 (action bar below the last line), phone menu open 390 (no bar), doctor profile **preview** 390 (scale 2) |
| `key-360/` | phone at 360 × 780, first screen, scale 2: home, clinics list, Kondotty clinic page, Metabolic Health Check |
| `390-light/` | 13 full pages at 390 × 844 (mobile, touch), scale 1 — the home page is about 17,000 px tall |
| `1440-light/` | the same 13 pages at 1440 × 900 |

`key/doctor-profile-preview-390.png` comes from the local preview build (`PREVIEW_ALL_PEOPLE=1`, `dist-preview/`):
it shows the red "Preview — not published (no consent yet)" bar. That page is never in the normal build.

Each folder has a `steps.txt`. Screens are opened by address for the shots; the same pages are reached by tapping
only (the first page is the only typed address) in `tests/walks.spec.ts`.
