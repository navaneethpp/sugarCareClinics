# design-source — REFERENCE ONLY (never shipped)

Given to the website build on 2 Dec 2026 (Phase 1). Nothing in this folder is copied to `public/` or `src/` as-is, except the two brand files (copied byte-for-byte).

## brand/
- `tokens-light.css` — SugarCARE design tokens (from the sugarcare-design skill). Copy VERBATIM into `src/styles/tokens.css`. Never retype values. Light mode only: ignore any dark-theme notes.
- `sugarcare-logo.svg` — the official logo lockup ("SugarCARE Clinics"). Never redraw it; never put the word "Clinics" next to it; min height 44px on screen. (Its purple/orange differ slightly from the tokens — logos are exempt; don't "fix" it.)

## demo-v16/
- `index.html` — the approved design demo (v16, 30 Nov 2026). Use it as the reference for layout, header, footer, sections, wording and behaviour. It is ONE file with every page inside; the real site splits it into separate pages.
- Ignore in the demo: the dark theme, the "Design demo with sample content" line, "to add" placeholders, and anything marked DRAFT.
- `img/` — images used by the demo. Rules for the real site:
  - `banner.jpg` — looks AI-generated with faces. Brand rule: no AI faces. DO NOT use on the real site; a real clinic photo replaces it.
  - `rakesh.jpg`, `mimitha.jpg`, `ajay.jpg` — doctor photos from the current live site. Use only on pages whose doctor has consent ON in src/data.
  - `food/*.jpg` — source/licence not confirmed. DO NOT use on the real site; dietitians will shoot real plates.
  - `pedalstart.png` — PedalStart asked us to show it ("Backed by"). OK to use.
  - `logo.svg` — same file as brand/sugarcare-logo.svg.
