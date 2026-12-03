# Phase 1 screenshots — foundation

Light mode only. Taken with:

```bash
INCLUDE_GALLERY=1 npm run build && INCLUDE_GALLERY=1 node scripts/screenshots.mjs phase-1
```

(Playwright Chromium against `astro preview` on port 4322, serving the gallery build `dist-gallery/`.)
All data on these pages is made up ("Sample Clinic", "Sample Town", "Dr. Sample Name"); no real clinic,
doctor or patient data exists in Phase 1.

| Folder | What |
|---|---|
| `key/` | header 390 + 1440, phone menu open (390), footer 390 + 1440, gallery first screen (1440) |
| `390-light/` | full pages at 390 × 844 (mobile, touch): home placeholder, 404, component gallery |
| `1440-light/` | full pages at 1440 × 900: home placeholder, 404, component gallery |

Each folder has a `steps.txt`. Pages are opened by typed address because the header links point to
pages that are built in Phase 2 (listed in `tests/pending-links.txt`); the menu is opened by tapping.
The gallery (`/components.html`) exists only in the gallery build and is never published.
