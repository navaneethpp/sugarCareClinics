# Screenshots — website demo parity (branch `website/demo-parity`)

Light mode only, Chromium (Playwright). Made with `scripts/screenshots-parity.mjs` against the built site (all switches OFF).

| Folder | What |
|---|---|
| `key/` | `home-full-390.png`, `home-full-1440.png` — the whole home page |
| `390-light/`, `1440-light/` | every page this build changed: home, Metabolic Health Check, Blog, the matta-rice article, the HbA1c article |
| `pairs/` | one pair per home section at 1440: `<section>-demo-1440.png` (the local demo v16 file) next to `<section>-site-1440.png` (the built site) |

Pairs left as site only (see `pairs/steps.txt`): **how** (the demo section shows a food photo, not allowed in this repo) and **team** (the demo section shows doctor photos; a photo needs the doctor's consent). The hero is not paired (the demo banner has AI faces).

The demo was opened as a local file with every outside request blocked (no fonts, no thumbnails). Nothing from the live site was fetched.
For the capture only: the sticky header and fixed buttons are switched off (see each `steps.txt`).
