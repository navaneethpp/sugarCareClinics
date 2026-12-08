# Screenshots — website-fix-2

Branch `shots/website-fix-2` (orphan: screenshots only). Built from `website/fix-2-golive-prep`. Light mode only, Chromium (Playwright). Made-up data only; no patient data.

| Folder | What |
|---|---|
| `390-light/` | every main page at 390 px wide (phone), full page, + `steps.txt` |
| `1440-light/` | the same pages at 1440 px wide (desktop), + `steps.txt` |
| `key/` | the FIX-2 screens (default build vs `SHOW_DRAFT_CLAIMS=1`, evidence cards, page end with the bottom bar) and the standard key screens, + `steps.txt` |
| `key-360/` | clinic cards and home at 360 and 320 px wide (small phones), + `steps.txt` |

## Read this before judging a full-page shot
The full-page captures are stitched from several screens. The sticky header and the floating WhatsApp button are switched off for the capture only, so they do not repeat down the page. On the phone the Call / WhatsApp bottom bar is a fixed bar: in a full-page screenshot it may show once over content at the bottom. It does not do that on a real screen: use `key/fix2-page-end-390-with-bottom-bar.png` (screen as shown at the end of the page) and `tests/action-bar.spec.ts`.

## What is "default" and what is "DRAFT-CLAIMS"
Draft claims (hero "60,000+", the amber warning sentence with the word that is allowed only there, the HbA1c readings) are hidden in the default build. `SHOW_DRAFT_CLAIMS=1` builds the review copy (`dist-draft`) that shows them. Compare the pairs in `key/`.

## followup-2 (FIX-2 follow-up 2, 8 Dec 2026)
`followup-2/1440-light/` and `followup-2/390-light/`: home hero; the home "Tests, treatment and medicines" row (3 tiles); the WhatsApp chat stories row; the Metabolic check section; the FAQ; the Our story tiles; the end of a blog post; the footer Legal column; and the tap-only walk home → each footer Legal link → back (files `09-walk-*`). `followup-2/steps.txt` lists every step. Light only: the site has no dark theme, so there are no dark shots. At 390 the fixed bottom bar can sit over the lower edge of a cropped section.

## followup-3 (FIX-2 follow-up 3, 8 Dec 2026)
`followup-3/{1440,390}-{light,dark}/`: `/privacy.html` and `/terms.html` (the live site's text word for word; Terms with its "Note for legal review" box): `*-top.png` (first screen) and `*-full.png` (full page). `followup-3/steps.txt` lists every step; `followup-3/axe.txt` has the axe result (WCAG 2.0/2.1 A + AA): 0 violations on all 8 page/size/scheme combinations. The site has no dark theme: the "dark" folders are the browser asked for dark and show the same white page (body background rgb(255, 255, 255)). Full-page captures: same caveat as above.

## followup-6 (FIX-2 follow-up 6, 8 Dec 2026)
`followup-6/{1440,390}-light/`: the home page with the new hero picture (Task 18). `home-top.png` is the first screen; `home-full.png` is the whole page in ONE Playwright full-page capture (no scroll-and-stitch, nothing hidden), so a fixed element shows once, where it sits on the screen. 1440: text left, picture right in a rounded card. 390: the picture below the text, buttons and trust row, full text width. The picture is the demo's `banner.jpg`, used by Jithin's temporary exception (8 Dec 2026) until a real consented clinic photo replaces it. `followup-6/steps.txt` lists every step. Light only (the site has no dark theme).
