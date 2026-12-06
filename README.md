# Phase 5 screenshots (shots/website-phase-5)

Orphan branch: pictures only. It is never merged into main and never contains code.
Source commit of the website branch `website/phase-5-qa` when these were taken: `a5e5f5b` (the screenshot script is `scripts/screenshots-phase5.mjs`).

- Light mode only. Made-up data only; no patient data, no photographs of people.
- The pages were served with the real `vercel.json` headers (scripts/serve-with-headers.mjs). The YouTube player is answered by a local stub, so nothing left the machine and the live site was never contacted.
- `key/` — first screens at 390 and 1440 (home, a clinic page, a programme page, Our story, a service page, a legal page), the small video cards (A1, A5), a section lead (A4), the hero leads at 390, 320 and 1440 (A3), and the consent banner at 390, 568x320, 667x375, 844x390 and 1440.
  Banner files end in `-on`: they come from a TEST build (TEST_TRACKING=1) because the banner is not built while the tracking switch is OFF.
- `390-light/` and `1440-light/` — every built page of the normal build (36), full page. `steps.txt` in each folder lists the address opened for each picture.
- The Our story "team preview" picture (the preview build that shows people without consent) is not here, on purpose.
