# Phase 2 plan — core patient pages (home, clinics, doctors, programmes)

Branch `phase-2-pages` from main `ccc99d0`. Local commits only; no push, no merge.
Ports: 4321 is Navaneeth's own `astro dev` (pid 16179, this repo) — left alone; this phase uses 4322 only.
Progress: `docs/reports/PHASE_2_PROGRESS.md` (updated after every task).

## What the demo gives (read 3 Dec 2026)
- **Clinics (demo order):** Online consultation ("Video consultation from anywhere"), Calicut (no address), Kondotty
  (Al Rayhan Eye Hospital, Bypass Road), Areekode (Al Rayhan Eye Hospital, Mukkam Road), Chemmad (Al Rayhan Eye
  Hospital, Bypass Road, near Taluk Hospital), Tirur (no address), Edappal (Preventify Clinic, Pattambi Road),
  Punnayurkulam (Family Lab, opposite Santhi Hospital), Padinjarangadi (Parakkulam Road), Kanjirathani (Peekay's Clinic).
  **No hours for any clinic** ("timings from DM Pro"). Directions = a Google Maps search link per town.
- **Doctors (10)** and **dietitians (3)** with role, a few degrees and clinic links; photos for 3 doctors.
- **Programmes:** Diabetes Prevention ₹300/month (6 months), Remission and Early Management ₹700 (1 year),
  Diabetes Control ₹1,200 (1 year, "Most chosen"), Complication Protection ₹1,800 (1 year).
  "No contract. Cancel any month. Pay at the clinic."
- **Metabolic Health Check** ₹1,799, "₹3,999 if booked test by test", "Prices as on 28 November 2026".
- No clinic pages in the demo (clinics are cards on the home page) — clinic pages reuse demo sections and words.

## Decisions
1. **Unknown ≠ closed.** No hours in data → no "Open now"/"Closed today" line; the card says to call for timings.
   Hours become optional in the schema (absent = unknown). "Closed today" only when hours exist and the day is empty.
2. **Every price** becomes `{ rupees, verified }`; every entry gets `verified` (default false). `source` + `checkedOn` kept.
3. **New collection `packages`** for the Metabolic Health Check (price + test-by-test price + prices-as-on date).
4. **Clinic address / mapsUrl no longer required by the schema** (Calicut, Tirur have none); the **go-live guard**
   requires them instead. Guard = pure function `src/lib/go-live.ts`, called by the data-check integration when
   `PUBLIC_SITE_LIVE=true`; it lists every unverified shown fact, unverified price and empty required public field.
5. **Consent gate:** `/doctors/<slug>.html` and `/dietitians/<slug>.html` are built only for consent=true (none now).
   `PREVIEW_ALL_PEOPLE=1` builds all of them into `dist-preview/` (never `dist/`) with a red preview bar + noindex.
   Doctor photos are NOT copied into `public/` (all consent false → initials, even in preview).
6. **Kanjirathani:** in the demo list, but live `/kanjirathani.html` is 404 and marked `keep-404` in url-map. It gets a
   card (demo) but **no page** (`ownPage: false`) — question for Jithin (has it closed?).
7. **Online consultation page** at `/online-consultation.html` (`/online-consult.html` is already the footer's
   "Online consultation terms").
8. **Directions:** the demo's Maps search link only where the demo gives an address (8 clinics); none for Calicut,
   Tirur (hidden). All unverified.
9. **"Open now" script** = `src/lib/open-now.ts` (pure, Asia/Kolkata), used by the card script and unit-tested with a
   pinned clock; Playwright `page.clock` checks it in the gallery (sample clinic has hours; real data has none).
10. **Copy:** demo words in components (TreatTiles, TestsTiles, CareTimeline, PackageBox, ProgrammeCards,
    WeightSection, ChatStories); FAQs in `src/data/faq.ts` with prices filled from data. A test fails if a page/component
    source types a phone number or a ₹ amount.
11. **Sections left out (this phase):** news, videos, blog strip, report-check teaser, backers (prompt); evidence box
    (its warning sentence contains "cure" — banned-word rule; question for Jithin), Kerala plate (demo drawing uses
    non-token colours), care-team rail (nobody consented), "Why we started" quote (patient quote — needs consent
    proof), GLP-1 links (flag OFF), hero "Check your report" button (flag OFF), weight "Price: to add" (empty).
12. Screenshots go in `docs/shots/phase-2/` as CLAUDE.md and the prompt say (dmpro-build-safety §5 says an orphan
    branch — that rule is for DM Pro; CLAUDE.md wins here).

## Tasks (in order; one commit each, tests first)
| # | Task | Acceptance | Files (approx.) |
|---|---|---|---|
| 0 | Plan + progress file | this file committed | docs/reports |
| 2.0a | Tap highlight off site-wide | test: `-webkit-tap-highlight-color` transparent on links/buttons; focus ring still 2px purple on keyboard focus | base.css, layout.spec |
| 2.0b | Book a visit → /clinics.html | header + menu + CtaStrip default; layout tests updated (red first) | Header, CtaStrip, site.ts, layout.spec |
| 2.0c | Open-now logic | unit tests with pinned clock (weekday open, before opening, between slots, after closing, Sunday, unknown hours); card script uses it; no-JS shows weekly hours | lib/open-now.ts, hours.ts, ClinicCard, tests |
| 2.1a | Schema: verified, price objects, packages, optional hours/address/maps, person days/about, clinic ownPage | schema unit tests red→green; fixtures updated | schemas.ts, content.config.ts, fixtures |
| 2.1b | Real data from the demo | 10 clinics, 10 doctors, 3 dietitians, 4 programmes, 1 package; all verified=false, source "demo-v16 (30 Nov 2026)" | src/content/** |
| 2.1c | to-confirm.mjs | writes docs/data-to-confirm.md on every build; unit test | scripts/to-confirm.mjs, astro.config |
| 2.1d | Go-live guard | unit tests + build test: live + unverified → build fails with list; normal passes; live + PREVIEW refused | lib/go-live.ts, astro.config, tests |
| 2.2 | Clinics list + clinic pages | /clinics.html, 8 live clinic pages + /online-consultation.html; NAP from one entry (test); MedicalClinic + Breadcrumb JSON-LD | pages/clinics.astro, pages/[clinic].astro, ClinicCard |
| 2.3 | Doctors + dietitians | empty-state lines; profile template; PREVIEW_ALL_PEOPLE build + spec | pages/doctors*, dietitians*, PersonProfile |
| 2.4 | Programmes, pricing, Metabolic Health Check, what we treat, weight care | demo sections + words, prices from data; claims-to-review.md | pages, components, faq.ts |
| 2.5 | Home | demo sections in order (see decision 11); one h1; org JSON-LD | index.astro |
| 2.6 | Clean-ups | pending-links trimmed; link check passes | tests/pending-links.txt |
| T | Phase 2 tests | walks 1–4 (tap only, both sizes), consent, banned words, image hashes, JSON-LD, axe + 14/44 every page | tests/pages.spec.ts |
| B | Break-once ×4 | each shown failing, then restored | — |
| V | UX / a11y / design passes, screenshots (own commit), fresh clone, review sub-agent, report | as in the prompt | docs |

## Checkpoints
- After 2.0: `npm test` green.
- After 2.1: data check + guard + to-confirm green; normal build passes.
- After 2.4/2.5: full `npm test` green, walks pass.

## Risks
| Risk | Mitigation |
|---|---|
| Unknown hours shown as "Closed today" (misleads a family) | decision 1 + test |
| A doctor name leaks through clinic pages, chat examples or JSON-LD | consent test scans every built page for every doctor/dietitian name |
| Prices typed into pages drift from data | source scan test + prices from data only |
| Live build with unverified data | go-live guard (test + break-once) |
| Disk at 97% (8 GB free) | dist-preview/dist-gallery gitignored and cleaned; screenshots sized 2× not 3× |

## Open questions (for the report)
Kanjirathani page; "Remission" programme name and "Most chosen" tag (claims); evidence warning containing "cure";
online consultation address; pricing page is the demo's lawyer-review draft.
