# SugarCARE website v1 — Phase 1 report (foundation)

Branch `phase-1-foundation` from main `4142cf8` (tag phase-0-done). **Pushed to origin on Jithin's OK (2 Dec 2026); not merged to main.**
Date: 2 Dec 2026.

## Skills
`Skills:` loaded — sugarcare-design, sugarcare-ux-checks, design:accessibility-review, design:design-critique,
design:ux-copy, dmpro-build-safety (§5–6, loaded in Phase 0 of this session). **Not installed:**
incremental-implementation, test-driven-development, systematic-debugging, verification-before-completion,
git-workflow-and-versioning, requesting-code-review, frontend-ui-engineering, playwright-cli — their rules were followed as
written in the prompt (small commits, test first, cause before fix, real output before "done", one review sub-agent,
Playwright used directly).

## Step 0
| Check | Result |
|---|---|
| main clean at 4142cf8 | ✅ (origin/main = 4142cf8); branch `phase-1-foundation` created |
| design-source zip | `~/Downloads/design-source-2026-12-02.zip` sha256 `58dfcf05…9bf0` ✅ **match**; unzipped to `design-source/`, committed alone (9c83163) |
| design-source in dist | never: it lives outside `public/` and `src/`; a test checks dist has none of its files (only the logo, copied on purpose) |
| Ports | 4322 free ✅. **4321 was in use by Navaneeth's own `npm run dev`** (pid 447411, this repo). Navaneeth said leave it; this phase used 4322 only |
| Disk | 8.4 GB free (97% used) — above the 3 GB limit |
| Skills installed | see above |
| Demo inventory | `docs/reports/PHASE_1_DEMO_INVENTORY.md` |

## Commits (phase-1-foundation)
| sha | message |
|---|---|
| 9c83163 | chore: add design-source reference (not shipped) |
| af46641 | docs: phase 1 demo inventory and progress file |
| e83d904 | feat: tokens, fonts, base layout, header, menu and footer (incl. Seo + JSON-LD helpers the layout needs) |
| 24773ed | test: layout, menu, size, privacy, brand and seo checks |
| 669da7e | feat: data schemas and site facts |
| 8e84058 | feat: shared components and gallery |
| c89283f | fix: ux pass — Book says WhatsApp, menu links leave no extra Back step |
| cab0310 | chore: screenshot script takes key shots and the gallery |
| 3ff025e | docs: phase 1 screenshots |
| de96a3a | docs: CLAUDE.md and README for phase 1 |
| 3793de9 | docs: demo inventory result (same / different and why) |
| 36dccfd | fix: review findings — menu history, schemas, brand checks, data check |
| 5aeabb1 | docs: phase 1 report |
| 515af9d | feat: hide cookie settings link behind a switch (Jithin's answer 4) |
| (this commit) | docs: phase 1 report — Jithin's answers |

Screenshots: `docs/shots/phase-1/` in commit **3ff025e**.

## Files created
- Styles: `src/styles/tokens.css` (verbatim copy), `base.css`, `buttons.css`
- Layout and components: `src/layouts/BaseLayout.astro`; `src/components/` Header (+ phone menu), Footer, FloatingWhatsApp, Seo, Icon, Button, SectionHeading, Card, Chip, ClinicCard, DoctorCard, Faq, NewsCard, CtaStrip, Breadcrumbs, Notice
- Pages: `src/pages/index.astro`, `404.astro` (on the new layout), `_components.astro` (gallery); `src/layouts/Base.astro` removed
- Data: `src/data/site.ts`, `flags.ts`, `nav.ts`; `src/content.config.ts`; `src/content/{clinics,doctors,dietitians,programmes,news}/` (empty)
- Lib: `src/lib/format.ts`, `hours.ts`, `jsonld.ts`, `schemas.ts`
- Scripts: `scripts/validate-data.ts` (new); `check-links.mjs` (pending links), `screenshots.mjs` (key shots + gallery) changed
- Tests: `layout.spec.ts`, `brand.spec.ts`, `seo.spec.ts`, `gallery.spec.ts`, `helpers/checks.ts`, `format.test.ts`, `jsonld.test.ts`, `schemas.test.ts`, `hours.test.ts`, `fixtures/valid/**`, `pending-links.txt`
- Assets: `public/sugarcare-logo.svg` (byte-for-byte copy); fonts via `@fontsource/plus-jakarta-sans` (400/600/700/800) and `@fontsource/noto-sans-malayalam` (installed, not imported yet)
- Docs: demo inventory, progress file, this report, `docs/shots/phase-1/**`, CLAUDE.md + README updates

## Test table
| Check | Expected | Actual |
|---|---|---|
| Phase 0 tests (smoke, url-map, crawler units, link check) | still green | ✅ |
| Unit tests (`node:test`, .mjs + .ts) | red first, then green | red: module missing for format / jsonld / schemas / hours, 2 pending-link tests, 9 review cases; green **73/73** |
| Layout: lang, one h1, header/nav/main/footer, light only, skip link → #main | pass both widths | ✅ (red first: 11 failed before the layout existed) |
| Menu 390: tap, Enter, Space, Escape, close button, Back; focus in and back; scroll lock | pass | ✅ |
| Menu link → one Back returns (UX fix) | pass | ✅ red first (history +2), then green |
| Sizes: every link/button ≥44×44, text ≥14px (except eyebrow/chip-count/badge) — both widths, menu open too | 0 | ✅ |
| No third-party requests (every page, menu open) | only the preview origin | ✅ |
| Switches OFF: no report-check link, language toggle or GLP-1 link in HTML | absent | ✅ |
| No placeholder text ("to add", lorem, TODO, Sample Clinic/Town, Dr. Sample) on built pages | none | ✅ |
| Gallery + design-source never in dist / sitemap | absent | ✅ |
| Brand: built CSS has no gradients; orange only in `.sc-rule*` / `.sc-brand` | pass | ✅ |
| SEO: title format, description, OG/Twitter, canonical .html, robots switch, 404 noindex, sitemap .html only | pass | ✅ |
| JSON-LD on every page: parses, @context/@type, no empty values, no rating/review | pass | ✅ (home: MedicalOrganization) |
| Data validator: valid fixture passes; missing field, bad phone ×3, non-integer price ×2, duplicate slug, unknown doctor/dietitian, + 17 more cases fail (incl. photo on another host, 31 Feb, slug ≠ file name, reserved slug, overlapping hours) | as stated | ✅ 29/29 |
| Data check inside a plain `astro build` (bad clinic file with unknown doctor) | build fails | ✅ `data check FAILED: clinics/bad-clinic: unknown doctor "nobody"`, exit 1 — file removed |
| Gallery (INCLUDE_GALLERY=1): every component and state at 390 + 1440, "Closed today", initials, consent off → no card, new-tab news, FAQ keyboard, axe 0 serious/critical, 44/14 (all details open), brand CSS of every component | pass | ✅ 26/26 (red first: build failed with no gallery page) |
| Menu history (review): WhatsApp link that keeps the page, reopen right after close, tap on empty panel space | pass | ✅ each test failed on the previous header first |
| Sanity break: orange chip background (gallery-only component) | gallery brand check fails | ✅ `.chip-brand { background:var(--sc-orange) }` caught; the dist-only check alone passed it — restored |
| axe on home + 404 | 0 serious/critical | ✅ |
| **Break 1:** remove a page's description | build error | ✅ `[ERROR] Error: [seo] /404.html: description is required` — restored, no diff |
| **Break 2:** 32px-tall button | size test fails | ✅ `tap 116×32: <a class="btn btn-primary btn-sm btn-book"> Book a visit` — restored |
| **Break 3:** Google Fonts link | third-party test fails | ✅ `https://fonts.googleapis.com/css2?…` listed, both widths — restored |
| **Break 4:** "to add" in footer | placeholder test fails | ✅ `Received: "to add"`, both widths — restored |
| `npm test` | pass | ✅ exit 0 in 39 s (73 unit + 58 Playwright + link/noindex check + 26 gallery) |
| Cookie settings switch OFF (after Jithin's answer) | link absent from every built page | ✅ red first on both widths (link present), green after the change; `npm test` exit 0 (73 + 58 + 26) |
| Fresh clone of the branch (tip 36dccfd) → `npm ci && npm test` | pass | ✅ npm ci 4.1 s, npm test exit 0; `/tmp/scw-check` deleted |

`/security-review` **not run**: no backend, no secrets, no user data, no forms in this phase.

## Demo inventory (B26)
Full list in `docs/reports/PHASE_1_DEMO_INVENTORY.md`. Same as the demo: global type and colours, header, footer
columns and labels, floating WhatsApp, section heading, cards, FAQ, news card, clinic and doctor card shapes, WhatsApp texts.
Different, with reasons: purple instead of orange for Book and the phone Call pill; 44px logo; a phone menu (the demo has
none); Book goes to WhatsApp; flags OFF hide report check / language / GLP-1; empty legal facts hidden; demo line removed;
48/44px buttons and 14px chips; clinic-card wording and today's hours; footer longer on phones (44px links).

## UX pass (sugarcare-ux-checks) — patient, 390 phone and 1440
- [2] Header/menu › Book a visit — opens WhatsApp but did not say so (B1) → **fixed**: WhatsApp icon, name "Book a visit on WhatsApp"
- [2] Menu › following a link — left an extra history step: Back had to be pressed twice (B12) → **fixed** + test
- [2] Header/footer › links to pages not built yet (B6) → listed in `tests/pending-links.txt`; pages come in Phase 2; Phase 5 needs the list empty
- [2] Book a visit › message has no town — the coordinator must ask which clinic (second role: coordinator) → question for Jithin (demo sent people to the clinic list first)
- [2] Footer › "Cookie settings" led to the cookie policy page (no settings exist yet) → **fixed after Jithin's answer**: hidden behind `flags.cookieSettings = false` (test first: link absent from every page)
- [1] Footer (phone) › long because every link is 44px → accepted (tap rule)
- B6 empty states ✅: no hours → "Closed today"; no photo → initials; no consent → no card; online clinic → no directions; empty legal facts → nothing shown
- B12 ✅: menu closes with Back and stays on the page; one Back after a menu link
- B17 n/a (no filters yet). B24/B25/B27 n/a (no forms or dates asked from people yet)
- No [3]/[4] issues found.

Accessibility review: all text pairs ≥ 4.5:1 (lowest 5.3:1 on the red chip; footer muted text ≈ 9.9:1), logical tab
order (skip link → logo → nav → Call → Book → …), menu is a labelled modal dialog with focus return, no overflow at
200% zoom (720px), reduced motion respected. Fixed: footer social links now say "(opens in a new tab)".
Design critique: on-brand, white-dominant, purple only on structure/actions, orange only on the logo and the rule;
footer length on phones noted. ux-copy: "Open today …" and "See all opening hours" adopted.

## New words written (not in the demo)
Skip to content · Menu · Close menu · Book a visit on WhatsApp (screen-reader name) · Call to book at <clinic> /
Chat on WhatsApp to book at <clinic> / Get directions to <clinic> (opens in a new tab) (screen-reader names) ·
Chat on WhatsApp · Get directions · Open today <hours> · Closed today · Closed (a day) · See all opening hours ·
day names · View profile · (opens in a new tab) · (opens on <outlet>, new tab) (adapted from the demo) · Page not found ·
We could not find that page. · Go to the home page · 404 description "We could not find that page on the SugarCARE
Clinics website." · Call us to book (demo line without the hours) · gallery text (sample only, never published).
WhatsApp booking text "Hi, I want to book a visit at SugarCARE." is the demo's text without a town.

## Pending links (`tests/pending-links.txt`, 24)
/about.html /accessibility.html /ai-use.html /blog.html /clinics.html /contact.html /cookies.html /dietitians.html
/disclaimer.html /doctors.html /grievance.html /in-the-news.html /metabolic-check.html /online-consult.html
/our-story.html /pricing.html /privacy.html /programmes.html /refunds.html /shipping.html /sitemap.html /terms.html
/weight-care.html /what-we-treat.html

## Review (independent sub-agent)
One general-purpose sub-agent that did not write the code, read-only, no network. Confirmed clean: tokens.css and the
logo byte-identical (`cmp`), nothing sets `data-theme`; orange only in `.sc-rule`, `.sc-rule-short`, `.sc-brand>span` in
both builds; no gradients; switches and empty facts absent from the HTML; no third-party resources; gallery only in
dist-gallery; no secrets, patient data or real clinic/doctor data.

| # | Finding | Sev | Fix |
|---|---|---|---|
| 1 | Menu `leaving` flag never reset (bfcache return, or wa.me handed to the WhatsApp app) → later closes skip `history.back()`, extra Back presses | BUG | **Fixed**: reset on every close and on `pageshow`; test with wa.me answered 204 failed on the old header. While testing found a **second bug**: our own `history.back()` finishing late closed a menu reopened meanwhile → **fixed** + test |
| 2 | Doctor `photo` accepted `//other-host/x.jpg` (third-party image) and `/../` | RISK | **Fixed** (+ tests) |
| 3 | Brand checks scanned only `dist/`; gallery-only components' CSS never checked | RISK | **Fixed**: gallery spec runs the same checks on `dist-gallery/`; sanity break proved the gap |
| 4 | Data check ran only through `npm run build` | RISK | **Fixed**: Astro integration runs it in every `astro build` / `astro dev` (proved with a bad file) |
| 5 | Clinic slug could take a site page name (about, clinics, 404…) | RISK | **Fixed**: reserved names from nav + system pages (+ test) |
| 6 | `#fff` typed by hand in 5 places | low | **Fixed**: `--on-fill` alias of the white token |
| 7 | Tap check used the union box (wrapped links pass), skipped labels/tabindex and closed `<details>` | RISK | **Fixed**: every line box, labels + tabindex, details opened in the gallery check |
| 8 | Rating guard only looked at keys; also blocked `lastReviewed` / `reviewedBy` | NIT | **Fixed** (+ tests) |
| 9 | Tap on empty space inside the full-screen menu closed it | NIT | **Fixed** (+ test) |
| 10 | Close on resize focused a hidden button | NIT | **Fixed** |
| 11 | Reload on the menu history entry left a stale state | NIT | **Fixed** |
| 12 | 31 Feb passed (`Date.parse` rolls over); news date unchecked | NIT | **Fixed** (+ tests). `checkedOn` in the future still allowed |
| 13 | Slug ≠ file name allowed; doubled doctor slugs; overlapping hours; `source` "n/a" passes | NIT | **Fixed** except `source` length (left at ≥3 characters) |
| 14 | 404 without title would read "undefined \| …" | NIT | **Fixed**: title required on every page but home |
| 15 | Banned word "best" in a code comment | NIT | **Fixed** |
| 16 | Build banner could read a different `.env` than Vite | NIT | **Fixed** (same mode as Vite) |
| 17 | Home title is the demo's `<title>`, not the footer brand line | — | Question for Jithin (Q1) |

## Assumptions
1. Footer columns follow the demo exactly: brand column + **Care / Company / Legal** ("Programmes" is a link inside Care, as in the demo; the prompt's list named it as a column).
2. New page addresses (not on the live site): /what-we-treat.html, /weight-care.html, /doctors.html, /dietitians.html, /metabolic-check.html, /pricing.html, /blog.html, /our-story.html, /in-the-news.html, /contact.html, /grievance.html, /cookies.html, /refunds.html, /shipping.html, /disclaimer.html, /online-consult.html, /ai-use.html, /accessibility.html, /sitemap.html; flagged: /report-check.html, /glp1-care.html. Doctor pages planned at /doctors/<slug>.html. Live /our-team.html is not linked (see questions). All in `src/data/nav.ts`, easy to change.
3. "Book a visit" WhatsApp text = the demo's clinic text without a town. Floating WhatsApp has no prefilled text (as in the demo).
4. The 2.5px rule is written exactly as the brand skill (`border-top: 2.5px`). Chromium draws it at 2px on 1× and 3× screens (it snaps borders to device pixels); exact on 2× screens.
5. No favicon: the logo lockup is too wide to read at favicon size; an empty icon avoids a /favicon.ico request.
6. No og:image yet: the logo is SVG (social sites need PNG/JPG) and the live og-image is not in design-source.
7. Plus Jakarta Sans per-weight CSS from @fontsource includes vietnamese/cyrillic faces; browsers only download what a page uses (unicode-range). Noto Sans Malayalam is installed but not loaded until the `malayalam` flag is on.
8. Footer colours on the ink band are mixed from tokens (`color-mix` of `--toast-fg` and `--sc-ink`), not new hex values. The only non-token colours are WhatsApp's green/ink for WhatsApp buttons (as in the demo).
9. Today's hours on clinic cards are worked out in the visitor's browser in India time (the site is built once, so the build day would be wrong); without JavaScript the full week is still available under "See all opening hours".
10. The 4 break-once checks were run one at a time and restored with `git checkout` (no diff). Break 3 made one real request from the test browser to fonts.googleapis.com.
11. Doctor names on clinic cards appear only for doctors with consent ON.

## What is NOT done
- No real pages (home, clinics, doctors — Phase 2), no real clinic/doctor/price/news data (collections empty).
- No Malayalam, GLP-1 or report-check pages (flags OFF).
- No favicon, no og:image (the brand team supplies them), no cookie banner/settings (switch OFF), no analytics.
- No merge to main, no Vercel, no deploy. `/security-review` not run (nothing to review yet).

## Answers from Jithin (2 Dec 2026)
| # | Question | Answer | Done |
|---|---|---|---|
| 1 | Home `<title>` | Keep the demo's "SugarCARE Clinics — diabetes, BP and weight care in Kerala" | no change |
| 2 | Footer columns | Keep 3 columns (Care / Company / Legal) like the demo | no change |
| 3 | Book a visit without a town | Later it goes to the clinics page first and the WhatsApp message names the town — **Phase 2**, not now | left as is; see Phase 2 notes |
| 4 | Cookie settings link | Hide it for now, behind a switch | `flags.cookieSettings = false`, test first — 515af9d |
| 5 | Live /our-team.html | Parked until the whole site is built | open |
| 6 | New page addresses + /doctors/<slug>.html | Parked until the whole site is built | open |
| 7 | Favicon + share image | The brand team will supply them; never draw or crop from the logo | none for now; open |
| 8 | Logo colours (#512480 / #F36F21 vs tokens) | Keep the logo exactly as it is | no change |
| 9 | Push / merge | Push the branch only; do not merge | pushed `phase-1-foundation`; main untouched |

## Open items
- /our-team.html: keep as a page or 301 to /doctors.html — decide after the whole site is built.
- New page addresses (Assumptions §2) and doctor pages at /doctors/<slug>.html — decide after the whole site is built.
- Favicon (square mark) and share image (1200×630 PNG/JPG) — from the brand team.
- Cookie settings link — switch on (`flags.cookieSettings`) when the site sets optional cookies.

## Phase 2 notes
- **Book a visit → clinics page first**: header/menu "Book a visit" (and CtaStrip default) should go to the clinics page,
  where each clinic card's WhatsApp message already names the town ("Hi, I want to book a visit at SugarCARE <town>.").
  Today it opens WhatsApp with "Hi, I want to book a visit at SugarCARE." (`src/components/Header.astro`, `src/data/site.ts` `waText.bookVisit`).
  Update the header tests (`tests/layout.spec.ts` "Book a visit says it opens WhatsApp") when this changes.
- Build the 24 pages in `tests/pending-links.txt` (remove each line as its page lands).
