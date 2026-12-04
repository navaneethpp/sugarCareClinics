# SugarCARE website v1 — Phase 2 report (pages)

Branch `phase-2-pages` from main `ccc99d0`. **Local commits only — not pushed, not merged.** Site stays hidden
(`PUBLIC_SITE_LIVE` false; every page noindex). Date: 3 Dec 2026.

## Skills
`Skills:` loaded — incremental-implementation, systematic-debugging, test-driven-development,
verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (§5–6), requesting-code-review,
frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, design:accessibility-review, design:ux-copy,
design:design-critique, playwright-cli, planning-and-task-breakdown. **Missing:** none.
dmpro-build-safety's "screenshots on an orphan `shots/` branch" rule was overridden by CLAUDE.md and the prompt
(`docs/shots/phase-2/`, own commit); the set is ~10 MB.

## Environment
| Check | Result |
|---|---|
| Branch | `phase-2-pages` from main `ccc99d0` |
| Ports | 4321 in use by Navaneeth's own `astro dev` (this repo) — left alone; this phase used 4322 only |
| Disk | ~8 GB free (97% used) — full-page 390 shots taken at scale 1 to keep files small |
| Secrets | none seen |
| Live site | not touched |

## Commits (phase-2-pages)
| sha | message |
|---|---|
| f2f0f88 | docs: phase 2 plan and progress file |
| 3bf5e27 | fix: no tap highlight; Book a visit goes to the clinics page first |
| 312081d | feat: "Open now" line in India time, worked out in the browser |
| ad8c145 | feat: data schema — verified flags, price objects, packages, unknown hours |
| e9a6d37 | feat: clinics, doctors, dietitians, programmes and check from demo v16 (unverified) |
| 8a76bcb | feat: docs/data-to-confirm.md written on every build |
| c0fed95 | feat: go-live guard — a live build fails on unverified or missing facts |
| 1d394af | feat: clinics list and one page per clinic |
| af60c4a | feat: doctors and dietitians pages, profiles only with consent |
| 796a151 | feat: programmes, pricing, metabolic check, what we treat, weight care |
| bd842c7 | fix: sideways-scroll check could not fail on phones; chat row widened the page |
| 39e70f0 | feat: home page from the demo's sections, in the demo's order |
| 179b682 | test: tap-only walks, banned words, banned images, live clinic addresses |
| b3a4071 | fix: say when the call line is answered (UX B16: 8 pm, Sunday) |
| b6e3474 | chore: screenshot script shoots the Phase 2 pages and key screens |
| 0e4a8cc | docs: phase 2 screenshots |
| 3883c21 | fix: review findings — claims block go-live, one clinic name, online tagline |
| (next) | docs: phase 2 report |

No tag (the prompt asks for none before Jithin's OK).

## Pages built (19 in dist/, all noindex)
| Address | Title |
|---|---|
| `/` | SugarCARE Clinics — diabetes, BP and weight care in Kerala |
| `/clinics.html` | Clinics |
| `/online-consultation.html` | Online consultation |
| `/calicut.html` `/kondotty.html` `/areekode.html` `/chemmad.html` `/tirur.html` `/edappal.html` `/punnayurkulam.html` `/padinjarangadi.html` | Diabetes clinic in {town} |
| `/doctors.html` | Our doctors (coming-soon line: nobody has consent) |
| `/dietitians.html` | Our dietitians (coming-soon line) |
| `/programmes.html` | Programmes |
| `/pricing.html` | Pricing |
| `/metabolic-check.html` | Metabolic Health Check |
| `/what-we-treat.html` | What we treat |
| `/weight-care.html` | Weight care |
| `/404.html` | (Phase 1) |

Preview build only (`PREVIEW_ALL_PEOPLE=1` → `dist-preview/`, never live — the go-live guard refuses it):
`/doctors/<slug>.html` × 10 and `/dietitians/<slug>.html` × 3, each with a red "Preview — not published (no consent
yet)" bar and noindex.

**URL map:** 11 of 14 live "keep" addresses built (Phase 1: 1 of 14). Every live clinic address is built, checked
strictly. Not built yet: `/about.html`, `/our-team.html`, `/stories.html` (not in Phase 2 scope). Kanjirathani stays
"keep-404" (card only).

## Tests
`npm test` (unit → build → Playwright both sizes → link check + noindex → gallery → people preview), after the
review fixes (3883c21): **exit 0 in 3 min 36 s** on this laptop.

| Check | Expected | Actual |
|---|---|---|
| Unit tests (node:test) | all pass | 101 / 101 |
| Playwright, normal build, 390 + 1440 | all pass | 182 passed, 0 failed (71 skipped = dist-only checks run once, at 390) |
| Gallery build | all pass | 36 passed |
| People preview build (`npm run test:people`) | all pass | 14 passed |
| Link check | 0 broken | 0 broken (16 pending pages listed in tests/pending-links.txt) |
| noindex while not live | every page | 19 / 19 |
| Walk 1 (tap only): Home → Book a visit → Clinics → Kondotty "Chat on WhatsApp" | wa.me/919292025379 "…visit at SugarCARE Kondotty." | ✅ 390 + 1440 |
| Walk 2: Home → Clinics (nav) → Calicut → Call | tel:+917994884799 | ✅ 390 + 1440 |
| Walk 3: Home → Programmes → Metabolic Health Check → Book | WhatsApp with check price | ✅ 390 + 1440 |
| Walk 4: every non-pending header/footer link | 200 + one h1 | ✅ 9 / 9, both sizes |
| Consent gate | no profile, card or name of anyone without consent in dist/ | ✅ |
| Go-live guard | live build fails with a list | ✅ "go-live check FAILED — 87 problem(s)" (40 facts + 47 claims not approved), exit 1, no pages written |
| Open now (pinned clock: weekday, Sunday, before opening, after closing; London visitor) + no-JS weekly hours | correct IST text; hours readable without JS | ✅ (gallery sample clinic — real clinics have no hours yet, so they say "Timings: call 799 4884 799", never "Closed") |
| Image hashes | demo banner, both food photos, 3 demo doctor photos not in dist/ | ✅ |
| Banned words (text, alt, meta, JSON-LD, file names) | none | ✅ |
| JSON-LD | MedicalClinic real values only, no empty values, no ratings | ✅ |
| Third-party requests | none on any page | ✅ (every page, both sizes) |
| axe / 14 px / 44 px / sideways scroll | 0 serious-critical; every page both sizes | ✅ |
| NAP | list card = clinic page = data entry | ✅ |
| Prices only from data | no phone or ₹ typed in pages/components/copy | ✅ source scan |
| Claims list not stale | every listed sentence still on a page | ✅ 47 / 47 |
| "remission" only inside a listed claim | no other use on any page | ✅ |
| Clinic name: h1 = MedicalClinic name | same on every clinic page | ✅ |
| **Break 1** NAP: clinic page Call uses another number | NAP test fails | ✅ failed: expected `tel:+917994884799`, got `tel:+919292025379` |
| **Break 2** consent: clinic page lists doctors without the consent filter | consent tests fail | ✅ failed: "areekode.html names Dr. Ameena O K" + "Doctor days" line missing. (First attempt put a card in a branch that never renders and the test stayed green — redone as the real mistake) |
| **Break 3** "Results guaranteed." added to the programmes lead | banned-words test fails | ✅ failed on index.html and programmes.html |
| **Break 4** `PUBLIC_SITE_LIVE=true` build (temp folder) | build fails | ✅ exit 1, "go-live check FAILED — 39 problem(s)" (40 after the call-hours fix) |

| **Break 5** (review fix) claims not passed to the guard in astro.config.mjs | live-build test fails | ✅ failed: no "claims: not approved — "Remission and Early Management Programme"" line |

All breaks were put back, suite green again.

**Fresh clone** of `phase-2-pages` at `0e4a8cc` (before the review fixes) into a temp folder, `npm ci && npm test`: **exit 0 in 3 min 4 s**
(309 packages; unit 99/99, Playwright 180 passed / 67 skipped, links 0 broken, noindex 19/19, gallery 36, people 12).

## Demo differences (and why)
1. Hero photo left out — demo banner has AI faces. Text hero with a marked slot for a real clinic photo.
2. "Check your report free" button, report teaser — report-check switch OFF.
3. "60,000+ patients in Kerala" trust line left out — patient count with no source.
4. "Modern medicine, backed by evidence" box left out — its warning text uses "cure".
5. Kerala plate section left out — demo food photos banned, colours outside the tokens.
6. "Meet your care team" rail left out; doctors/dietitians pages show the coming-soon line — no consent yet.
7. Why we started, In the news, blog strip, videos (home and Metabolic Health Check), backers — out of Phase 2 scope.
8. Every GLP-1 link and box (incl. "Next step for some people" on the check page) — switch OFF.
9. WhatsApp chats: doctor names → "your doctor", meal photo removed, Malayalam chat removed; note "Example chats
   with made-up names." added.
10. Weight care "Price: to add" left out (no price).
11. Pricing: consultation fee line left out (blank in the demo); Metabolic Health Check line added so every price
    is on one page.
12. Profiles show a fact row only when it is filled (demo shows blank placeholders); Rakesh's videos and articles
    list left out; dietitians get no Physician JSON-LD; Book buttons go to each clinic the person sees patients at.
13. Online consultation lives at `/online-consultation.html` — `/online-consult.html` is the live terms page.
14. Kanjirathani: card on the clinics list only (live page is 404).
15. Doctors page: "Details come from our clinic system (DM Pro)" dropped (internal).
16. Programmes, what we treat and weight care are the demo's home sections as pages, with links between them
    ("See all prices", "See what we treat", "See the programmes").

## UX pass (sugarcare-ux-checks) — son booking for his father, 390 + 1440
- [3] All pages › call line — at 8 pm or Sunday "Call us to book" sent him to a line that may be closed (B16) →
  **fixed**: "Call us to book — 9 am to 6:30 pm" from the demo, as an unverified fact in `src/data/site.ts`; guard
  and to-confirm list cover it (b3a4071). WhatsApp is next to it on every page.
- [3] Home at 390 › whole page 1087 px wide — chat row's screen-reader labels escaped the scroll row; the old
  sideways check could not fail on phones → **fixed** (bd842c7), check now runs on every page.
- [2] Clinic cards › timings line split the number from its words → **fixed** (number kept on one line).
- [2] Metabolic Health Check at 390 › price box and Book come after the full test list (demo order), ~2½ screens
  down; the price is in the lead line → not changed (keeps the demo order); suggest moving the box above the list on
  phones — Jithin to decide.
- [2] Home at 390 › 10 clinic cards before "What we treat" (~17,000 px page) → kept as the demo; option: show 3 and
  "See all clinics".
- [1] Profile at 390 › four stacked buttons when a doctor works at two clinics — fine, noted.
- Passed: B1 (buttons name the clinic for screen readers: "Call to book at Kondotty"), B2 (every page ends with Book /
  Call / WhatsApp, tested), B6 (no address → "Call … and our team will tell you how to reach the clinic"; no hours →
  "Timings: call …"; no consent → coming-soon line), B12 (static pages, Back never loses anything), B24 (his real
  questions — "can someone come home for the blood test", "can I book for my father", "what does it cost", "which
  doctor on Thursday" — each has an FAQ answer, the pricing page, or a WhatsApp / call path), B26 (diff list above).
- `Checked:` A walkthrough, B1, B2, B6, B12, B16 (8 pm, Sunday), B24, B26, C1–C10 sweep. Skipped: B25/B27 (no forms
  or date pickers on the site), B7–B11, B13–B23, B28 (no records, roles or statuses).

## Design critique + accessibility (screenshots, axe)
- Hierarchy reads right: one h1, orange 2.5 px short rule at each section start, one strong purple button per
  block, white-dominant; orange only in the rule and the logo (tested in built CSS).
- Accessibility: axe 0 serious/critical on all 19 pages × 2 sizes; text ≥ 14 px and taps ≥ 44 px checked on every
  page; skip link, focus ring 2 px purple, tap highlight off; chat row is a labelled, focusable region; WhatsApp and
  directions buttons carry accessible names that contain their visible label. Not done: a real screen-reader run
  (VoiceOver/NVDA) and 200 % zoom by hand.

## New words (not in the demo)
"Our doctors’ profiles are coming soon. Call 799 4884 799 to book with a doctor near you." (from the prompt) ·
"Our dietitians’ profiles are coming soon. Call 799 4884 799 to book a diet consultation." · "Find your nearest
clinic" as a button · "Choose your clinic" · "Not sure which clinic is nearest?" + "Call us or chat on WhatsApp. Tell
us your town and our team books the visit for you." · "Book a visit in {town}" · "Book an online consultation" ·
"Book at {town}" · "Timings: call …" · "Timings and doctor days: call …" · "Doctor days: call …" · "Call … and our team
will tell you how to reach the clinic." · "See all opening hours" · "Open now until …" / "Opens at … today" / "Closed
today. Opens …" · "Preview — not published (no consent yet)" · "See all prices" · "See what we treat" · "See the
programmes" · "See the Metabolic Health Check" · "Book the Metabolic Health Check" · "Call to book the check" ·
"Example chats with made-up names." · "Metabolic Health Check prices as on …".

## Data to confirm (`docs/data-to-confirm.md`, rewritten on every build)
- Clinics (10): names, addresses, map links, doctors seen there — unverified; **opening hours empty for all**;
  Calicut and Tirur have no address; Kanjirathani own page = decide.
- Doctors (10), dietitians (3): all consent **no**; qualifications only for Dr. Rakesh (MBBS, MD); registration
  numbers, days, languages, photos empty.
- Prices (4 programmes + Metabolic Health Check ₹1,799 / ₹3,999): unverified, "Most chosen" tag unverified.
- Company facts: CIN, GSTIN, registered office, pharmacy drug licence, grievance officer empty; call-line hours
  unverified.
- Who can confirm: Google profile / DM Pro (addresses, hours, maps), DM Pro (people, doctor–clinic links), Jithin
  (prices, names, consent, company facts).

## Claims to review (`docs/claims-to-review.md`: Dr. Rakesh for health claims, Jithin for business terms)
47 rows, each `approved: false` — **a live build fails until every row is approved**. 41 health claims, word for word from the demo, each with the pages it is on — outcome claims ("catches problems early,
when they are easiest to manage", "Lipid tests and treatment to protect your heart", "What we aim for: more energy,
better sleep…"), test explanations, weight-care lines, FAQ answers, the hero, and two flags: the programme name
**"Remission and Early Management Programme"** (remission wording) and the **"Most chosen"** tag (needs numbers). 6 business terms for Jithin: "No contract. Cancel any month. Pay at the clinic.",
"include applicable taxes", home sample pickup (2 lines), medicine delivery in Kerala, "Pay on delivery".

## Independent review (read-only sub-agent that did not write the code)
Clean: no invented facts (every value traced to a demo line), consent gate, guard coverage, banned words,
images, JSON-LD, Open now in India time, brand / 14 px / 44 px, no third-party requests.

| # | Finding | Sev | Done |
|---|---|---|---|
| 1 | "Remission" programme name on 3 pages, nothing stops it going live | Medium | **Fixed** — claims gate (below) + test: "remission" only inside a listed claim. Name kept until Dr. Rakesh / Jithin decide |
| 2 | Guard ignored health claims and business terms | Medium | **Fixed** — `approved` flag per claim, live build fails on any unapproved one; 6 business terms added |
| 3 | Clinic name differs: card "Calicut", h1 "SugarCARE Calicut", JSON-LD "Calicut" | Low–med | **Fixed** h1 = JSON-LD (one helper, tested). Card heading stays the demo's town name. Exact Google profile names → question 10 |
| 4 | Online card dropped the demo tagline; a test asserted nothing | Low | **Fixed** — "Video consultation from anywhere" on the card; real assertion |
| 5 | `astro build --mode staging` with `.env.staging` could skip the guard | Low | **Fixed** — config reads the same mode as Vite (`astroMode`, unit-tested) |
| 6 | Consent test missed "Dr. Ajay" / first names | Low | **Fixed** — bare first names checked (0 hits today) |
| 7a | Banned-image check is exact hash only (a resized banner would pass) | Low | Not changed — noted; only the logo is an image in dist/ today |
| 7b | Preview build's sitemap listed the 13 profiles | Low | **Fixed** — filtered, tested |
| 7c | `docs/data-to-confirm.md` rewritten on every build | Low | Not changed — by design; the content only changes with the data (no dates) |
| 7d | all-pages list read from dist/ at load time | Low | Checked: not a bug — the fresh clone (no dist/) still ran all 38 page tests, so Playwright builds first |
| 8a | A clinic's own phone would always show as 5-5 | Low | Not changed — no clinic has its own phone yet; fix when one arrives |
| 8b | `.eyebrow` 12 px (Phase 1, gallery only) | Low | Not changed — not used in dist/; allowed for eyebrow labels by the design system |

## Assumptions
- Demo v16 facts are used as given and marked unverified; nothing outside the demo was added.
- Unknown opening hours ≠ closed: pages say "Timings: call 799 4884 799".
- Map links are Google Maps searches for "SugarCARE Clinics {town}", only where the demo gives an address.
- Call-line hours "9 am to 6:30 pm" come from the demo hero line (unverified).
- The online consultation is a "clinic" entry with no address, at `/online-consultation.html`.
- Programmes are listed cheapest first (demo order); the hero "from ₹300" is the cheapest programme.
- The people preview build is for local review only; nothing in it is published.

## NOT done
- No push, no merge, no tag (waiting for Jithin).
- Pages still pending (legal pages, about, our story, contact, news, blog, sitemap, online-consult terms):
  16 lines in `tests/pending-links.txt`.
- Malayalam, GLP-1, report check, cookie settings — switches stay OFF, nothing built.
- No real opening hours, no doctor consent, no clinic photo — so no "Open now" on real clinics and no doctor cards.
- Real screen-reader test and 200 % zoom by hand; Lighthouse not re-run this phase.
- Fresh-clone run was before the review fixes (3883c21); the full suite was re-run after them in this checkout.
- `/security-review` skipped: no backend, no forms, no secrets, no user data.

## Questions for Jithin
1. Kanjirathani: card only (live page 404) — keep that, give it a page, or remove the card?
2. Programme name "Remission and Early Management Programme" — keep (Dr. Rakesh to confirm) or rename?
3. "Most chosen" tag on Diabetes Control — keep (with numbers behind it) or remove?
4. Call-line hours 9 am – 6:30 pm, every day? (Sunday?)
5. Opening hours per clinic and Calicut / Tirur addresses — who sends them (Google profile or DM Pro)?
6. `/our-team.html` and `/stories.html` are live "keep" addresses — build them, or 301 to doctors / blog?
7. Metabolic Health Check on phones: move the price box above the test list?
8. Home on phones: all 10 clinic cards (as the demo), or 3 + "See all clinics"?
9. Exact Google Business Profile name per clinic (for search): "SugarCARE Kondotty" or "SugarCARE Clinics Kondotty"?
10. Who signs off the claims list rows (Dr. Rakesh: health; Jithin: business terms)?
11. OK to push `phase-2-pages` and open it for review? (Not merged.)

---

## Update 3 Dec 2026 — Jithin's answers + clinic data from his sheet

Commits: `a90e77d` feat: clinic data from Jithin's sheet + call-line hours · (next) docs: phase 2 report — sheet data update.
Not pushed, not merged.

### Answers applied
| # | Answer | Done |
|---|---|---|
| 1 | Kanjirathani: keep its card (Nirmal), demo details | Unchanged: card only, demo details, unverified |
| 2 | "Remission…" name and "Most chosen" tag stay | Unchanged; still on the claims list; claims gate unchanged |
| 3 | Call line 8 am – 8 pm, every day incl. Sunday | `src/data/site.ts` (verified). Shown as "Call line: 8 am – 8 pm, all 7 days" in its own "Call to book" row on each clinic page, and "Call us to book. Call line: …" under the booking buttons. Never mixed with a clinic's hours |
| 4 | Clinic data from the "Clinics and Doctor Details" sheet | 8 clinics, 10 doctors' degrees and timings, 10 dietitians — below |
| 5 | /our-team.html, /stories.html parked | No change |
| 6 | Google profile names later | No change |

### How the sheet data shows
- **Addresses** in Malayalam exactly as written (`lang="ml"`, Noto Sans Malayalam self-hosted via @fontsource, line height 1.7); the English town name stays the heading. Kanjirathani's demo address (English) is not marked Malayalam.
- **Consultation hours** (not opening hours): each clinic page and card shows all its doctors' timings merged per day, **without names** (consent gate unchanged). Days without a doctor say "No consultation", never "Closed". Live line, in India time: "Consultation now, until 11 am" / "Next consultation: today 11:30 am" / "Next consultation: Tuesday 9:30 am" / "No consultation today. Next consultation: Monday 9:30 am". Doctors row: "2 doctors see patients here at the consultation hours above. Doctor profiles are coming soon."
- **Opening hours**: not in the sheet → `openingHours` left empty, listed as "unknown" for every clinic in `docs/data-to-confirm.md`. Not shown anywhere, and JSON-LD gets no `openingHoursSpecification` (doctor timings are not opening hours).
- **Map links** from the sheet (none had a `?g_st=` tail); every one is `mapsVerified: false` → a live build lists "map link not verified (tap it)" for each.
- **No staff phone numbers**: no clinic has a `phone`; a test scans every page's text and links for any 10-digit number other than 799 4884 799 and 92920 25379.
- **People**: degrees and timings in data; profiles (preview build only) show "Timings: Kondotty: Mon–Sat 9:30 – 11 am". No names, cards or pages in `dist/`.

### Sheet vs demo — every difference (the sheet wins)
| Clinic | Demo | Sheet (now) |
|---|---|---|
| Areekode | "Al Rayhan Eye Hospital, Mukkam Road" | adds Thazhathangadi, opposite the petrol pump (Malayalam) · dietitian Dt. Shahida (demo: none) |
| Calicut | no address, no map link | address in Thiruthiyad, Kozhikode (Malayalam) + map link · dietitian Dt. Mithilaj |
| Chemmad | "Al Rayhan Eye Hospital, Bypass Road, near Taluk Hospital" | same, plus "Chemmad, Tirurangadi" (Malayalam) · dietitians Dt. Fathima Sabna, Dt. Fathima Dilsha |
| Edappal | "Preventify **Clinic**, Pattambi Road" | "Preventify **Hospital**", opposite New HP petrol pump, Pattambi Road · dietitian Dt. Shehala |
| Kondotty | "Al Rayhan Eye Hospital, **Bypass Road**"; doctors Dr. Ameena, Dr. Ajmal | "near Relief Hospital" (no Bypass Road); doctors **Dr. Ajmal, Dr. Mufeeda** (Dr. Ameena only at Areekode) · dietitians Dt. Henna, Dt. Gopika |
| Padinjarangadi | "Parakkulam Road"; doctors Dr. Rakesh, Dr. Ajay Biju, Dr. Krishnendu | adds "Preventify Hospital"; doctors Dr. Ajay Biju, Dr. Krishnendu (**Dr. Rakesh not listed**) |
| Punnayurkulam | doctors Dr. Krishnendu, Dr. Mimitha | Dr. Krishnendu only (Dr. Mimitha only at Edappal) · dietitian Dt. Neethu |
| Tirur | no address, no map link, no doctor | address near Tirur railway / fire station (Malayalam) + map link; Dr. Fiyas Jasim · dietitian Dt. Maryam Husna |
| All 8 | map link = Google search "SugarCARE Clinics {town}"; no timings; degrees only for Dr. Rakesh | sheet map links (to tap); doctor timings; degrees for 6 doctors (4 blank in the sheet: Ajmal, Mufeeda, Liminu, Neelima) |
| People | 10 doctors, 3 dietitians | + Dr. Mufeeda (new); + 9 dietitians. Sheet names are short ("Dr Sameena"); the demo's fuller names ("Dr. Sameena M N") are kept with a CONFIRM note each |

Not in the sheet (unchanged, unverified): Kanjirathani, Online consultation, Dr. Rakesh, Dt. Shabna and Dt. Mariyam (CONFIRM: same people as Dt. Fathima Sabna / Dt. Maryam Husna?).

### CONFIRM items (verified = false)
- 8 map links (tap each).
- Chemmad, Dr Sameena: Mon–Thu morning ends 12 noon? (sheet: "12.00 am") — shown as 12 noon.
- Chemmad: sheet note "THURSDAY (10-12), FRIDAY (2-5)" — not used; which is right?
- 8 full names (demo initials vs sheet short names); Anjana's surname; Shabna / Mariyam possible duplicates.
- Role and about text of every sheet person whose text came from the demo (Ameena's and Mimitha's clinic lists corrected to the sheet).
- Dr. Mufeeda's role: written as "Doctor" (the sheet gives no role; the demo calls the others "Physician").
- Dr. Rakesh's about text says Padinjarangadi; the sheet does not list him there.
- New people's list order (sheet order, after the demo's) — made up, sort only.

### data-to-confirm.md
**214 rows** now (unverified 37, empty 152, to confirm 24, to decide 1) — was 208 rows before this update. The sheet
verified most clinic facts; the 10 new people add empty rows (registration no., languages, photo, consent…) and the
CONFIRM notes add 24.
Go-live guard now: **77 problems** (was 87): 8 untapped map links, 2 Chemmad CONFIRM notes, Kanjirathani (unverified,
map, no consultation hours), Online (unverified), prices, 47 claims. Live build exits 1, no pages written.

### Tests
`npm test` after the review fixes: **exit 0 in 3 min 17 s** — unit 128/128, Playwright 187 passed / 78 skipped,
links 0 broken, noindex 19/19, gallery 36, people preview 16.

New checks: sheet data locked to `tests/expected/clinic-sheet-2026-12-03.json` (real clinic data, kept out of `tests/fixtures/`, which is made-up data only); doctor-timing merge and week summary; "Consultation now / Next / No consultation today" in India time (unit + pinned clock on the Kondotty page); Malayalam address = data, `lang="ml"`, font loaded, line height; no "Opening hours / Open / Closed" on clinic pages; call line apart; no phone other than 799 / 929; Malayalam only inside `lang="ml"` addresses (Malayalam switch still OFF); JSON-LD has no opening hours from doctor timings; guard: untapped map, CONFIRM notes, consultation hours required, opening hours not required.

Changed checks (and why):
- `layout.spec.ts`: the Malayalam-toggle check banned the letters "മല" anywhere; the Calicut address has "മലബാർ" → narrowed to the toggle word "മലയാളം" / `hreflang="ml"`, plus the new "Malayalam only inside lang=ml addresses" check.
- Old "Calicut has no address" / "Doctor days: call" / "Opening hours" expectations moved to the online page, which still has no timings.

| Break once | Expected | Actual |
|---|---|---|
| A staff phone added to Kondotty | sheet test fails | ✅ "staff numbers never go on the site" |
| Edappal address partly transliterated | sheet test fails | ✅ 1 failed |
| Live line back to "Open now until" | open-now test fails | ✅ 1 failed |
| Clinic page address without `lang="ml"` | page test fails | ✅ expected "ml", got "" |

**Fresh clone** of `phase-2-pages` at `a90e77d` into a temp folder, `npm ci && npm test`: **exit 0 in 2 min 57 s** —
309 packages; unit 128/128, Playwright 187 passed / 78 skipped, links 0 broken, noindex 19/19, gallery 36, people 16.
(The report commit after it changes only this file.)

### Independent review (read-only sub-agent)
No critical findings. Checked clean: data = sheet table (by script), consent (no names in cards, pages, JSON-LD or
`data-week`), merge logic, India time, call line, Malayalam font/lang, guard, phones.

| # | Finding | Done |
|---|---|---|
| 1 | `verified: true` on people also "verified" demo-only role/about; Dr. Ameena's and Dr. Mimitha's about texts named clinics the sheet does not link them to | **Fixed** — about clinic lists corrected to the sheet; CONFIRM note on every demo role/about; Dr. Mufeeda's role flagged; Dr. Rakesh's "Padinjarangadi" flagged; tests for both |
| 2 | Sheet test compares with a table written by the same hand | Partly — added dietitian names, people `verified`/`confirm`. Matching the real sheet needs a human eye: addresses were copied from the message, not retyped |
| 3 | Malayalam leak check allowed any `<p lang="ml">` and all JSON-LD | **Fixed** — only the card/page address class and JSON-LD `streetAddress` |
| 4 | My new `tests/hours.test.ts` overwrote the old one (lost `formatTime` cases); no card-wording check on /clinics.html; a duplicate assertion | **Fixed** — cases restored, card check added, duplicate removed |
| 5 | Kanjirathani can never pass go-live (needs consultation hours, which need a listed doctor) | Question 5 below |
| 6 | data-to-confirm header implied empty opening hours block go-live | **Fixed** — header says they do not, and why |
| 7 | "N doctors see patients here…" typed into the page | **Fixed** — moved to `src/data/copy.ts` |
| 8 | 4 facts in a 3-column grid at ≥900 px (call line alone on a row) | **Fixed** — 2 × 2 |
| 9 | JSON-LD `streetAddress` Malayalam, `addressLocality` English | Kept (valid); noted for the Google profile names step |
| 10 | Stale "Open now" comments, Malayalam check written twice | **Fixed** — comments; one `isMalayalam` helper in `src/lib/format.ts` |

### Assumptions
- Clinic opening hours unknown → not shown and do not block go-live; consultation hours are shown and do block go-live while empty (Kanjirathani has none → it blocks until decided).
- Chemmad "12.00 am" shown as 12 noon until confirmed.
- Merged consultation hours join touching slots (Calicut 9–3 + 3–6 → "9 am – 6 pm").
- The demo's fuller names are kept (not shown anywhere until consent).

### Questions for Jithin
1. Tap the 8 map links (or send corrections).
2. Chemmad: Dr Sameena's real Mon–Thu morning end, and is the "THURSDAY (10-12), FRIDAY (2-5)" note current?
3. Full names for the doctors and dietitians (sheet vs demo); are Dt. Shabna / Dt. Mariyam the same as Dt. Fathima Sabna / Dt. Maryam Husna?
4. Dr. Rakesh: still seeing patients at Padinjarangadi (demo) or online only (sheet)?
5. Kanjirathani: consultation timings for its card (otherwise it blocks go-live as "consultation hours are empty").
6. OK to push `phase-2-pages`?

## Update 3–4 Dec 2026 — Jithin's answers (3 Dec, 11:57)

Commits: `4d19533` feat: Jithin's answers — map links, Dr. Rakesh, Kanjirathani hours, name warning · (this) docs report.
Branch pushed (`git push -u origin phase-2-pages`, asked for by Jithin). Not merged.

Skills: test-driven-development, verification-before-completion, systematic-debugging, requesting-code-review,
git-workflow-and-versioning, dmpro-build-safety (5–6) — loaded earlier in this session.

### Answers applied
| # | Answer | Done |
|---|---|---|
| 1 | 6 map links right; Calicut and Tirur replaced | All 8 `mapsVerified: true`; Calicut → `maps.app.goo.gl/BoWS9WbakndmQtuo9`, Tirur → `maps.app.goo.gl/twD4pz2k57YHWBBC9` |
| 2 | Chemmad: keep 12 noon, verified, "Jithin to confirm the exact time" | Both CONFIRM notes removed (the "Thu 10-12 / Fri 2-5" note is not used). New non-blocking `notes` field: "Dr Sameena, Mon–Thu: morning ends at 12 noon — Jithin to confirm the exact time" (a "Note" row in data-to-confirm) |
| 3 | Dr. Rakesh K R: Padinjarangadi Mon–Fri 4 – 6 pm + online | Added to Padinjarangadi (its page now says "3 doctors see patients here…", no names); still on Online. Source "Jithin, 3 Dec 2026", verified. Consent off (no name, card or page) |
| 4 | Kanjirathani 9 am – 8 pm, days not given | New clinic-level `consultationHours`, Mon–Sat 9 am – 8 pm (Sunday "No consultation"), merged with doctor timings for the card. CONFIRM "consultation days … Mon–Sat used" → blocks go-live, listed in data-to-confirm |
| 5 | Keep the names; WARNING before go-live | New `nameCheck` on 10 people (moved out of their CONFIRM notes). A live build prints `go-live WARNING — 10 people's full names are not confirmed` + the list, and does not fail on it. Same list at the top of `docs/data-to-confirm.md` |

### Live build now (`PUBLIC_SITE_LIVE=true`, temp folder only)
Exit 1, no pages written. **67 problems** (was 77): 47 claims · 8 programme price items · 3 check price items ·
5 company facts · Kanjirathani 3 (not verified, map link not tapped, days CONFIRM) · Online consultation not verified.
No sheet clinic is on the list any more. The name WARNING prints first (10 people).

### data-to-confirm.md
190 rows (unverified 25, empty 150, to confirm 12, to decide 1, notes 2) — was 214. "Names not confirmed (go-live
warning)" section at the top. Kanjirathani's hours row reads "Consultation hours (given for the clinic)", who: Jithin.

### Tests
`npm test`: **exit 0 in 3 min 16 s** — unit 138/138, Playwright 188 passed / 79 skipped, links 0 broken (864 internal),
noindex 19/19, gallery 36, people preview 16.

New/changed checks: Jithin's answers locked in `tests/expected/jithin-answers-2026-12-03.json`; map links + `mapsVerified`
per clinic; Chemmad note; Dr. Rakesh hours/source/verified/consent and his role/about CONFIRM; Kanjirathani hours, CONFIRM,
card (Monday "9 am – 8 pm", Sunday "No consultation"); name warnings (as data and as printed lines; never a problem, even for
a consented person); live build prints the warning and the Kanjirathani CONFIRM; data-to-confirm names section, Note rows,
clinic-level hours label; `clinicConsultation` merge; no "0 doctors" line (`tests/copy.test.ts`, new).

| Break once | Expected | Actual |
|---|---|---|
| Name warning list emptied | go-live + to-confirm + live-build tests fail | ✅ 4 failed |
| Names turned into go-live FAILURES | "never a failure" test fails | ✅ 1 failed |
| Clinic-level hours ignored in the merge | hours + to-confirm tests fail | ✅ 2 failed |
| Clinic Note rows dropped | to-confirm test fails | ✅ 1 failed |
| Zero-doctor guard removed | copy test fails | ✅ 1 failed |
| Dr. Rakesh role/about CONFIRM removed | sheet test fails | ✅ failed |
| Kanjirathani days CONFIRM removed | sheet + live-build tests fail | ✅ failed |

Note: during the break-once run one break line of mine (renaming `goLiveProblems`) was not restored (the pipe stopped
the script before its restore step). Found by the next clean run (`go-live.test.ts` failing on a clean tree), restored,
breaks re-run one at a time with a `cmp` check; clean tree 138/138 before the full suite.

A warnings-only live build passing is proven at unit level (`goLiveProblems` returns `[]` with names unconfirmed), not by a
full live build: the real data still has 67 problems.

### Independent review (read-only sub-agent)
No critical findings. Checked clean: all 5 answers in the data, warning never fails the build, CONFIRM still blocks,
consent gate (no names in card, page, profile or JSON-LD), JSON-LD opening hours only from `openingHours`, "(clinic)"
merge key cannot clash with a slug, Padinjarangadi "3 doctors" wording.

| # | Finding | Done |
|---|---|---|
| 1 | Dr. Rakesh's demo role and about text became "verified" with nothing tracking them | **Fixed** — CONFIRM "role … and the about text are from the demo; Jithin confirmed degrees, timings and online only"; about-text clinic test now covers him |
| 2 | A clinic with hours but no doctor (Kanjirathani, if it gets a page) would say "0 doctors see patients here" | **Fixed** — no line for zero; the page says "Doctor days: call …"; unit test |
| 3 | data-to-confirm re-parsed the printed warning lines (a newline in a note would break every build) | **Fixed** — `nameWarnings()` returns data; both the warning and the list use it |
| 4 | Test helper treated `consultationHours: {}` as timings | **Fixed** — per-day check, same as the app |
| 5 | Stale test title / comments; Kanjirathani hours row labelled "doctor timings", who DM Pro | **Fixed** |
| 6 | Shabna / Mariyam "same person as …?" is an identity question, now a warning | Kept as asked (names = warnings); both still unverified, so they stay listed; question 3 below |
| 7 | Kanjirathani card shows the assumed Mon–Sat before go-live | Accepted — blocked at go-live by its CONFIRM; assumption below |

### Assumptions
- Kanjirathani: Mon–Sat (like the other clinics), shown on its card in non-live builds until confirmed.
- Kanjirathani hours are clinic-level consultation hours (no doctor is listed there), not opening hours: not in JSON-LD.
- Dr. Rakesh's role "Co-Founder and Chief Medical Officer" and about text kept from the demo, marked CONFIRM.
- Chemmad's note is information only; it does not block go-live.

### NOT done
- No merge (Jithin's call). Phase 3 not started.
- Screenshots not retaken (no layout change; the Kanjirathani card now shows hours — covered by the page test).
- Fresh-clone check not re-run for this commit (not asked this time).

### Questions for Jithin
1. Kanjirathani: which days is the 9 am – 8 pm consultation — Mon–Sat?
2. Chemmad: Dr Sameena's exact Mon–Thu morning end.
3. Full names for the 10 people in the warning; are Dt. Shabna / Dt. Mariyam the same as Dt. Fathima Sabna / Dt. Maryam Husna?
4. Dr. Rakesh: OK to keep "Co-Founder and Chief Medical Officer" and the about text?
5. Kanjirathani: own page or card only (still "decide")?
6. Merge `phase-2-pages` into `main` — when you say.

## Update 4 Dec 2026 — Jithin's answers (09:40) + screenshot review

Commits: `d2e2778` feat: Jithin's 4 Dec answers — Kanjirathani and Chemmad hours, WhatsApp button never covers a link ·
`cd27f8d` docs: phase-2 screenshots (re-taken) · (this) docs report. Branch pushed (`git push origin phase-2-pages`). Not merged.

Skills: test-driven-development, verification-before-completion, systematic-debugging, requesting-code-review,
git-workflow-and-versioning, dmpro-build-safety (5–6), sugarcare-ux-checks, playwright-cli — loaded earlier in this session.

### Answers applied
| # | Item | Done |
|---|---|---|
| 1 | Kanjirathani 9 am – 6 pm Mon–Sat, Sunday closed, verified | Hours replaced (Sunday shows "No consultation", never "Closed" — existing rule). CONFIRM removed. New `hoursVerified: true` + note "consultation hours: Jithin, 4 Dec 2026". **The entry's `verified` stays false**: its address "Peekay’s Clinic" and map search link are still demo data (question 1) |
| 2 | Chemmad, Dr Sameena | Mon–Thu 10 am – 12:30 pm, 2:30 – 4:30 pm · Fri 2:30 – 4:30 pm · Sat 10 am – 1 pm, 2:30 – 4:30 pm. Verified; "Jithin to confirm" note removed; source "…sheet (3 Dec 2026); Dr Sameena's timings: Jithin, 4 Dec 2026" (address still from the sheet). Only "Saturday afternoon 2:30 – 4:30 pm" is CONFIRM (blocks go-live, listed in data-to-confirm) |
| 3 | Old key shots | **Old shots, not a bug.** The 3 Dec shots were committed at 10:30, before the sheet data (11:31). On the current tip the built Kondotty / Chemmad / Calicut pages have the sheet address and map link and "Consultation hours"; home, clinics and the doctor preview say "8 am – 8 pm, all 7 days"; no page has "Bypass Road", "Timings: call", "Opening hours" or "6:30". All `docs/shots/phase-2/` shots re-taken |
| 4 | Floating WhatsApp covers buttons at 390 | Bottom room was already in the footer (120 px), but mid-page a fixed button covers whatever scrolls under it. Now the button **steps aside** while any link / button / field is under its spot (+6 px): invisible and click-through at once, fades back when clear; it stays in the keyboard order and shows when focused; Safari < 17.4 fallback. Without JavaScript it does not step aside (mid-page only; never at the page end) |
| 5 | Sticky header in the middle of the footer shot | Only the screenshot method: a capture taller than the screen is stitched and the sticky header lands at the second screen's top. Full-page and footer shots now turn it off **for the capture only**; footer shot taken scrolled to the end |
| 6 | Break-once on a copy | Done in a scratch `git worktree` with the change applied; the real tree was fingerprinted before/after (same hash every time); worktree removed. No leftovers |

### Tests
`npm test`: **exit 0 in 4 min 5 s** — unit 138/138, Playwright 229 passed / 80 skipped, links 0 broken (864 internal),
noindex 19/19, gallery 36, people preview + button sweep 64 passed / 2 skipped.

New: `tests/float.spec.ts` — every page at 390 and 1440 (and every doctor / dietitian profile in the preview build) is
scrolled top to bottom in quarter-screen steps; at each stop, if the button shows, no visible link / button / summary /
field is under it; it must show at the end of every page; page-count guard; keyboard check (stepped aside → still
focusable, shows on focus, steps aside again when focus leaves). Data locked in `tests/expected/jithin-answers-2026-12-04.json`
(Kanjirathani hours, Chemmad timings, Sat CONFIRM); clinic page rows for Chemmad Monday / Saturday; Kanjirathani card
Monday / Saturday "9 am – 6 pm"; live build lists the Chemmad CONFIRM and no Kanjirathani CONFIRM; data-to-confirm drops
clinic-level hours once `hoursVerified`.

Spec before the fix (390): failed on every page, e.g. home 30+ links under the button while scrolling, Areekode 8,
404 "Grievance officer".

| Break once (scratch worktree) | Expected | Actual |
|---|---|---|
| Kanjirathani Monday back to 8 pm | sheet test fails | ✅ 1 failed |
| Chemmad Sat-afternoon CONFIRM removed | sheet + live-build tests fail | ✅ 2 failed |
| `hoursVerified` ignored in data-to-confirm | to-confirm test fails | ✅ 1 failed |
| Button never steps aside | float spec fails | ✅ 19/19 pages failed |
| Button always hidden | float spec fails ("shows at the end") | ✅ 19/19 pages failed |
| Focused button stays invisible | keyboard test fails | ✅ failed |
| Stepped-aside button still catches taps | keyboard test fails | ✅ failed |
| No re-check when focus leaves | keyboard test fails | ✅ failed (after the test was made to cover it — first try passed, test strengthened) |

My first "never steps aside" break only removed the first check (scroll still re-checked), so the spec passed; redone
as a real break above.

### Live build now (temp folder only)
Exit 1, no pages written. **67 problems** (same count: Kanjirathani days CONFIRM gone, Chemmad Sat-afternoon CONFIRM new):
47 claims · 11 price items · 5 company facts · Kanjirathani 2 (not verified, map link) · Chemmad 1 (Sat afternoon) ·
Online consultation 1. Name WARNING: 10 people (unchanged).

### data-to-confirm.md
189 rows (unverified 24, empty 150, to confirm 13, to decide 1, notes 1).

### Independent review (read-only sub-agent)
No critical findings. Data checked by hand against Jithin's message; hide logic checked for closed dialog / details,
skip link, sticky header, ResizeObserver loops.

| # | Finding | Done |
|---|---|---|
| 1 | `checkVisibility` missing on Safari < 17.4 → the check throws on every scroll | **Fixed** — fallback to computed visibility |
| 2 | `visibility: hidden` took the button out of the Tab order | **Fixed** — `opacity: 0; pointer-events: none`, shows on focus, re-check on focus out; tests + breaks |
| 3 | Test shares the code's idea of "link or button"; empty build would pass with few tests | Page-count guard added. No other clickable kinds found in `src` (no `role="link"`, `onclick`, `tabindex` buttons) |
| 4 | UX: on button-dense pages the button is often stepped aside | Meets the rule; question 3 below |
| 5 | Comments: no-JS claim, safe-area insets (no effect without `viewport-fit=cover`) | **Fixed** — comment honest, insets removed |
| 6 | Speed: visibility check before the box test | **Fixed** — box test first |
| 7 | `checkedOn` still 3 Dec for Chemmad / Kanjirathani | **Fixed** — 4 Dec, tested |
| 8 | CLAUDE.md command table has no `npm run test:people` row | Not changed (CLAUDE.md is Jithin's file) — question 5 |
| 9 | `hoursVerified` without `consultationHours` is meaningless | Not changed (minor) |

### Screenshots
`docs/shots/phase-2/` re-taken (commit `cd27f8d`): 13 pages × 2 sizes + 12 key screens. Checked by eye: Kondotty and
Calicut show the Malayalam sheet address and "Consultation hours"; doctor preview shows Padinjarangadi Mon–Fri 4 – 6 pm and
"Call line: 8 am – 8 pm, all 7 days"; footer shot has no header in the middle.

### Assumptions
- Kanjirathani "verified = true" read as the **hours** only (address / map link are demo and were not mentioned).
- Chemmad Saturday has both slots (as the prompt reads it); afternoon marked CONFIRM.
- Sunday "closed" shown as "No consultation" (consultation hours are not opening hours).
- "Never covers a button or link" = at any scroll position where it rests, the button is not over a link / button /
  field. Plain text may sit under it (e.g. a timing line on the Kondotty first screen).

### NOT done
- No merge (Jithin's call). Fresh-clone check not re-run (not asked). CLAUDE.md not edited.

### Questions for Jithin
1. Kanjirathani: did "verified" mean the whole card? Its address is only "Peekay’s Clinic" and the map link is a Google
   search — please send the address and map link (or confirm these), otherwise go-live stays blocked.
2. Chemmad: is Dr Sameena's Saturday afternoon 2:30 – 4:30 pm right (your note had "2.30–4.30 Mon–Sat" and "10.00–01.00 on Saturday")?
3. Floating button: OK that it steps aside while a button is under it (on the clinics list it is often away)? The other
   choice is a smaller button or a bottom bar.
4. Full names for the 10 people (still a warning) and Dt. Shabna / Dt. Mariyam duplicates.
5. May I add `npm run test:people` (people preview + button sweep on profiles) to the CLAUDE.md commands table?

## Update 4 Dec 2026 (afternoon) — Jithin's answers (10:42): phone action bar + phone check

Commits: `ecd0f59` feat: phone action bar, phone layout fixes, Chemmad Saturday confirmed · `4ebcc6c` docs: phase-2
screenshots · (this) docs report. Branch pushed (`git push origin phase-2-pages`). Not merged.

Skills: test-driven-development, verification-before-completion, systematic-debugging, requesting-code-review,
git-workflow-and-versioning, dmpro-build-safety (5–6), sugarcare-ux-checks, sugarcare-design, frontend-ui-engineering,
playwright-cli — loaded earlier in this session. Missing: none.

### Answers applied
| # | Item | Done |
|---|---|---|
| 1 | Kanjirathani address + map link stay | Unchanged; still a go-live blocker ("not verified", "map link not verified"), tested |
| 2 | Chemmad Saturday afternoon 2:30 – 4:30 pm correct | `verified: true`, CONFIRM removed; tests now expect no Chemmad line in the live-build check |
| 3 | CLAUDE.md | Left alone |
| 4A | Phone action bar | ≤ 768 px: fixed bar "Call 799 4884 799" (purple) + "WhatsApp" (green), equal halves, 56 px, iPhone safe area (`viewport-fit=cover`), footer room = bar height (`--ab-h`, tested equal), hidden while the menu is open, numbers from `site.ts`. The floating button and its step-aside logic run on desktop (> 768 px) only |
| 4B | Phone check, every page, 360 / 375 / 390 / 414 / 430 + 390 landscape | Issue list: `docs/reports/PHASE_2_MOBILE.md`. Fixed: gap above the breadcrumb, phone / landscape H1 size, ragged clinic card buttons, footer Legal half-width; plus (review) 320 px header, bar label at 360, profile facts at 320, safe area for the float and the menu. Left for Jithin: 2 [2]s + 3 [1]s (below) |

### Tests
`npm test`: **exit 0** — unit 138/138, Playwright 255 passed / 148 skipped, links 0 broken (864 internal),
noindex 19/19, gallery 36, people preview (profiles: preview, float, bar, phone sweep) 88 passed. Time not measured.

New: `tests/action-bar.spec.ts` and `tests/mobile.spec.ts` (both also run on the 20 profile pages in `test:people`).
Before the CSS fixes, `mobile.spec.ts` failed 4 tests (gap 56 px on home, H1 42 px on 404, ragged card buttons at 375,
footer Legal); the sideways sweep passed on all 19 pages at all 6 sizes.

| Break once (scratch worktree, real tree fingerprinted before/after: same hash) | Expected | Actual |
|---|---|---|
| Bar covering a link: footer ends with a link + phone room removed | bar spec fails | ✅ 19 failed (control, link kept with room: 22 passed) |
| Phone room removed alone | — | 22 passed: the copyright text under the last link already gives room; so the break above adds a final link |
| Sideways scroll at 360 only (H1 400 px wide below 371 px) | sweep fails at 360 | ✅ 19 failed, all @360 |
| Header Call keeps its word at 320 | sweep fails at 320 | ✅ 19 failed |
| First block top padding back to 64 px | gap test fails | ✅ |
| Phone H1 back to 42 px / landscape H1 hero size | H1 test fails | ✅ / ✅ |
| Clinic card buttons ragged (flex) | card test fails | ✅ |
| Get directions not full width | card test fails | ✅ at 540 (first run passed: none of the 6 sizes has the two-column card; 540 added) |
| Footer Legal in half a column | footer test fails | ✅ |
| Bar stays over the open menu | menu test fails | ✅ |
| No `viewport-fit=cover` | bar test fails | ✅ (first try hit a comment; redone on the meta tag) |
| `--ab-h` out of step (bar 60 px) | bar test fails | ✅ |
| Bar label on 2 lines at 360 (8 px padding) | bar test fails "one line @360" | ✅ (first version of the check counted the span's boxes and could not see wrapping; fixed to count by height) |
| Profile facts at 320 | sweep fails | the 5 failures before the fix |

An existing guard (`pages.spec.ts`, no phone number typed in a component) caught the number in a CSS comment I wrote; comment reworded.

### Live build now (temp folder only)
Exit 1, no pages written. **66 problems**: 47 claims · 11 price items · 5 company facts · Kanjirathani 2 (not verified,
map link) · Online consultation 1. Chemmad gone. Name WARNING: 10 people (unchanged).

### data-to-confirm.md
188 rows (unverified 24, empty 150, to confirm 12, to decide 1, notes 1).

### Independent review (read-only sub-agent)
No critical findings. 4 important, 8 minor; all handled in `docs/reports/PHASE_2_MOBILE.md` ("Independent review").
Important: bar label had no room below 360 (→ wraps inside 56 px; one line from 360 after a 4 px padding fix);
`viewport-fit=cover` side effects in landscape (→ safe-area offsets for the float and the phone menu, not testable in
Chromium); `--ab-h` not tied to the real bar height (→ tested); measurements before the web font loaded (→ wait for fonts).

### Screenshots
`docs/shots/phase-2/` re-taken (commit `4ebcc6c`): 13 pages × 2 sizes, `key/` (390 + 1440, new `page-end-390.png`), new
`key-360/` (home, clinics, Kondotty, Metabolic Health Check). Checked by eye: bar at the bottom on every phone shot,
gone with the menu open, below the last line at the page end. In stitched full-page 390 shots the fixed bar shows once,
at the bottom of the first screen (capture artefact, noted in the README).

### Assumptions
- 768 px is a phone (bar); 769 px and up is desktop (float) — including a phone turned sideways (844 px).
- "Nothing interactive under the bar after scrolling to the end" = at the end position; mid-page the bar covers
  whatever scrolls under it, as any bottom bar does (the page can always be scrolled further).
- Below 360 the bar label may wrap to two lines (Jithin's widths start at 360).
- Clinic card grid changed up to 900 px (phones, tablets, landscape); desktop cards unchanged.

### NOT done
- No merge (Jithin's call). CLAUDE.md not edited. Fresh-clone check not re-run (not asked).

### Questions for Jithin
1. Phone on its side (844 px wide) gets the floating button, which can sit over text. Use the bottom bar on short
   screens too (one CSS line)?
2. Home page on a phone is about 25 screens; the 9 clinic cards are about 9 of them. Show a short clinic list on home
   (full cards stay on /clinics)?
3. Desktop clinic cards: use the same even button grid as phones?
4. Kanjirathani address + map link, and full names for the 10 people — still open (go-live).
