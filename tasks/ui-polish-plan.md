# UI-POLISH plan — 9 visual edits behind the preview-only switch `uiPolish` (OFF)

Navaneeth, 10 Dec 2026. Branch `website/ui-polish` from `origin/website/card-depth` = 1f202de. Screenshots only on the orphan
branch `shots/website-ui-polish`. Report: `docs/reports/UI_POLISH_REPORT.md`. (`tasks/plan.md` is the finished Phase 5 plan — left as is.)

Body image: the picture Navaneeth attached to the brief (the file `~/Downloads/home-interactive/body-figure.png` was not there; he chose
"use the attached image", and "yes, behind the switch" for its AI face — 10 Dec 2026).

## How the switch keeps OFF byte-identical
- `uiPolishSwitch` / `uiPolishOutDir` in `src/lib/switches.ts`, copied from pageGradient (Vercel production refused, non-Preview Vercel
  refused, never `dist/`, live refused by the go-live guard). Decision row `decision-ui-polish` (owner Jithin) in `src/data/ui-polish-decision.ts`.
- Shared components (ClinicCard, NewsCard, PostCard, ChatStories, Footer, BodyMap, PlatePhoto) read a compile-time constant `__UI_POLISH__`
  (vite define, like `__CARD_DEPTH__`), never a new import: a new module import reorders Astro's stylesheets on OFF pages.
- One stylesheet `src/styles/ui-polish.css`, linked by BaseLayout only while ON (after page-gradient.css).
- Files in `public/` used only while ON (`images/sugarcare-logo-reversed.svg`, `images/clinics/*.webp`) are deleted from an OFF build's
  output by a build hook, so OFF ships none of them. New golden `tests/expected/dist-1f202de.sha256` (same method as golden.ts).
- The floating button's step-aside script is NOT edited (it is on every OFF page): ON overrides `.wa-away` in CSS.

## Tasks (risky first; each: failing test first where it can be, smallest change, tests green, one commit)
| # | Task | Acceptance | Verify |
|---|---|---|---|
| 0 | Switch + golden + unit tests + 3 real-build tests | OFF = golden; ON refused on live / Vercel prod / non-Preview; never dist/; decision blocks live; placeholder blocks live | `npm run test:unit`, golden spec |
| 2 | Body map photo (uiPolish AND homeInteractive) | cut-out webp ≤ 120 KB + 2x, width/height; 6 dots re-placed on body parts (% of image); glow on active dot only; labels ≥ 4.5:1; dots 44 px; alt text | ui-polish.spec + shots 1440/390 |
| 3 | WhatsApp chat cards | #008069 header, beige + own dot pattern, bubbles + tails, ticks, Today chip, typing bar (aria-hidden), voice note look; every text colour ≥ 4.5:1 measured | spec contrast + shots |
| 5 | Clinic photo | placeholder 16:9 top, lazy, w/h, ≤ 40 KB, alt=""; real file → alt "SugarCARE <Clinic> clinic"; online card: video icon; live fails `clinic photo missing: <slug>`; grid heights line up | unit + spec + shots |
| 1 | Floating WhatsApp always visible | never hidden; above action bar / banner (12 px gap); page bottom room; elementFromPoint = button top/middle/bottom on every page | spec 1440 + 390 |
| 6 | Plate cut-out + vegetables active on load | same size/position, hotspots line up, no focus/scroll/announce on load, Esc/outside closes | spec + shots |
| 4 | Card hover | translateY(-3px) + deeper shadow, 180 ms, hover:hover+pointer:fine only, :focus-within on link cards, reduced motion shadow only, print none | spec |
| 7 | Hero call block | 28/24 px 800 ink; 15 px 600 grey; trust 17/15 px 700 ink, icons 20 px purple; fits 1440×768; 390 no bad wrap | spec + shots |
| 8 | Text-arrow links | underline grows left→right 2 px purple 200 ms; arrow 2 px up-right; reduced motion: no movement | spec |
| 9 | Footer white logo | fills only (#512480 → #FFFFFF), no tile, same size/link/alt; header unchanged | spec + byte check |

Checkpoints: after 0 (unit + golden), after 2+3+5 (spec on dist-ui-polish + HI build), after all (full `npm test`).
Then: live dry run (all OFF), tap-only walk (all four ON, 390 + 1440), fps (four vs three ON), independent review, shots, report, push.

## Risks
| Risk | Mitigation |
|---|---|
| Background removal tool needs a download (model) | run in a scratch venv outside the repo; fall back to a local flood-fill cut-out (sharp) for the white background |
| Plate cut-out changes size → hotspots drift | keep the exact pixel size; mask only (alpha), compare dimensions in a test |
| Licence-free clinic photo not downloadable / not verifiable | plain branded placeholder (lavender + 1.5 px building icon), said in the report |
| WhatsApp grey fails 4.5:1 on #D9FDD3 | darkest-needed grey (#54656F class), measured in the spec |
