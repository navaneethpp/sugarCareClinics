# Phase 5 plan — QA and sign-off pack

Branch `website/phase-5-qa` from e2526f9 (= origin/main = phase-4-done). Screenshots only on the orphan branch
`shots/website-phase-5`. Site stays hidden; every switch stays OFF in the committed flags file.
Baseline (Phase 4 FIX-1): unit 218, Playwright 554, links 0 broken / 36 pages, gallery 38, people 92, tracking-ON 38, switch 257.
Re-measured at the start of this session (Task 0) with `npm test`; only NEW failures matter.

Each task: failing test first (seen failing), smallest change, tests green, one commit.

## Part A — carry-over fixes
| # | Task | Test (written first) | Files likely touched |
|---|---|---|---|
| A1 | Small video cards: play button fixed at the card centre, title just above it (12 px gap) | `tests/phase5.spec.ts`: play-button centre y equal (±1 px) for every card in a row, 390 + 1440, home row and Metabolic Health Check row; gap 12; title inside the card. The FIX-1 "group centred" test is replaced (it asserted the old behaviour) | `VideoPlayer.astro`, `tests/fix1.spec.ts` |
| A2 | `main h1 + p` max-width only on pages with a hero | pages with hero keep 40ch; legal pages + Contact: first paragraph as wide as the next one | `base.css`, pages/components that render a hero |
| A3 | `text-wrap: pretty` on hero leads | last line of every hero lead has ≥ 2 words at 390 and 1440 | `base.css` |
| A4 | Section leads under h2 at full content width at 1440 | every `.wrap > h2 + p` is as wide as its container; list of pages that change | `base.css` |
| A5 | Small video cards: one frame only | computed border / outline / ring count of a small card = one | `VideoPlayer.astro` / `VideoStrip.astro` / poster svg |
| A6 | Consent banner at 568×320 ≤ 40 % of the height; 844×390 and 667×375 not taller | `tracking.spec.ts`: heights, Reject = Accept, both visible, 44 px, text ≥ 14 px | `CookieBanner.astro` |
| A7 | Security headers in `vercel.json` + CSP | `tests/csp.spec.ts` (all-ON build, headers served by `scripts/serve-with-headers.mjs`): 0 CSP violations on every page, video plays after tap; tracking OFF → 0 third-party requests before Accept; unit test: header text and domain list | `vercel.json`, `scripts/serve-with-headers.mjs`, `astro.config.mjs` (no inline script if needed), tests |

Checkpoint after A: full `npm test` vs baseline; fix every NEW failure before Part B.

## Part B — QA (no new features)
| # | Task | How |
|---|---|---|
| B1 | Full run (390, 1440; +320 text wrap; 844×390, 667×375, 568×320 banner); axe; links; Lighthouse ×5 | existing suites + `scripts/lighthouse-pages.mjs` (all-ON build copy with noindex stripped, served with the headers) |
| B2 | Old addresses | `tests/url-map-p5.test.mjs` + spec: every row of `docs/url-map.csv` is 200 (in dist/) or a 301 in `vercel.json` to a page that exists |
| B3 | Tap-only walks | `tests/walks-p5.spec.ts` (390 + 1440; typed URL counted; results table written to `test-results/`) |
| B4 | Switch table | OFF build: not built / not linked / not in sitemap / no request; ON test build: built + linked |
| B5 | Compliance pass | `scripts/compliance-scan.mjs` over dist + dist-all (EN + ML words); rows appended to `docs/claims-to-review.md`; no wording changed |
| B6 | Content gaps | cross-check `docs/data-to-confirm.md` against `src/data` + `src/content`; add missing rows; group by who confirms |
| B7 | Independent review + `/security-review` | sub-agent on `git diff e2526f9..HEAD`; fix findings |

## Order
0 baseline → plan (this file) → A1 → A5 → A2 → A3 → A4 → A6 → A7 → checkpoint → B2 → B4 → B3 → B1 → B5 → B6 → B7 → shots → report.

## Ports / safety
4321 / 4322 free at start. No request to sugarcareclinics.com (tests use the local build; wa.me and YouTube are stubbed).
No new npm packages planned. No analytics, pixel or CAPI code.

## Open questions (assumptions are listed in the report)
- B2 rows parked or undecided in Phase 3 (`/our-team.html`, `/stories.html`, `/partner.html`): a redirect target is Jithin's decision.
- "Consent ON" doctor pages exist only in a test build (PREVIEW_ALL_PEOPLE=1, red preview bar).
