# FIX-2 report — go-live prep (Jithin, 8 Dec 2026)

**Status (updated after follow-up 2, see the section at the end):** Tasks 1–6, 8, 9, 9b and 10 DONE; claims step PASS, facts FAIL (80 unconfirmed), live build FAIL (facts + Privacy/Terms legal review); Task 7 waiting for pasted text. Earlier status: Tasks 1–6 and Task 8 DONE. **Task 7 (legal pages = live text) NOT DONE — blocked: the live site is blocked by the proxy, and the text that was meant to be pasted never arrived** (see "Task 7" below). `PUBLIC_SITE_LIVE` is still false; no vercel, no DNS, no analytics, no go-live.

**Skills:** LOADED via the Skill tool: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review, sugarcare-design, sugarcare-ux-checks, accessibility-review, playwright-cli, sugarcare-marketing-compliance. **NOT loaded: frontend-ui-engineering, ux-copy** (no screen was built from scratch and no new copy was written beyond the exact fallback wording in `docs/claims-to-review.md`; the review sub-agent covered what they would have).

## Branches and commits
Work: `website/fix-2-golive-prep` (from origin/main 14a2b98). Shots: `shots/website-fix-2` (orphan).

| Task | sha | What |
|---|---|---|
| tests first | 8c46b83 | FIX-2 tests written red first (draft claims, go-live prep, small fixes, names) + `src/lib/draft-claims.ts` |
| 1 | e152f26 | Draft-claims switch: hero "60,000+", the amber warning, the HbA1c readings (+ Our Story count card) show only with `approved: true` on their row in `src/data/gated-claims.ts`, or in the `SHOW_DRAFT_CLAIMS=1` build → `dist-draft/`. Live + draft fails the build |
| 2–4 | 6c49a2f | `X-Robots-Tag: noindex, nofollow` rule for `*.vercel.app` hosts; robots.txt Disallow while not live, Allow + `Sitemap:` line when live; `/sitemap.xml` in `dist/`; old-address tests |
| 5–6 | 4fec324 | Evidence cards 3 across; HbA1c post video 16:9 at text width; phone bottom bar never covers content (tests); stale header comments removed |
| 6 | a0d888b | Names for six people (name field only, consent false) |
| review | 74515da | Review fixes (below) |
| 8 | 26d0bd8 | Confirm sheet + `npm run facts:apply` + REMOVE FROM SITE support |
| chore | bf52573 | `scripts/screenshots.mjs` accepts `CHROME_PATH` |
| shots | 1628928 (on `shots/website-fix-2`) | "docs: website-fix-2 screenshots" |

## Tests, base vs now — `npm test`, exit 0, on `bf52573`
Base = origin/main 14a2b98.

| Check | Base | Now |
|---|---|---|
| Unit (`node --test`) | 244 pass | **321 pass**, 0 fail |
| Playwright (both sizes) | 767 pass, 404 skipped | **795 pass**, 434 skipped |
| Link check | 0 broken, 38 pages | 0 broken, 38 pages, 2198 internal links |
| Noindex check | all 38 pages | all 38 pages |
| Gallery | 38 | 38 |
| People (PREVIEW_ALL_PEOPLE) | 148 | 150 |
| Tracking / switches / CSP-all / walks-all / switches-all | 39 / 267 / 144 / 4 / 15 | 39 / 267 / 144 / 4 / 16 |
| **Draft build (`test:draft`, new)** | — | **189 pass** (dist-draft) |

Skipped counts are the specs that only run in another build (draft claims on/off, people on/off). Run time of the whole suite: about 21 min (base about 12 min; the draft build and 77 more unit tests are new).

## Break-once (rule broken on purpose in a scratch git worktree in /tmp, then restored; `git status` of the real checkout clean)
All re-run on 8 Dec on the final tree; each FAILED as it should.

| # | Rule broken | Test that failed |
|---|---|---|
| 1 | Switch check removed (claims always shown) | draft-claims.spec default build: 4 fail (hero row, leak scan, amber, Our Story) |
| 2 | Live + draft guard removed | go-live-build.test: "build FAILS and lists the unapproved claims" |
| 3 | X-Robots-Tag rule removed from vercel.json | golive-prep.test: rule + behaviour tests (2 fail) |
| 4 | noindex meta dropped | golive-prep.spec: "every built page has noindex" |
| 5 | A 301 to "/" added | golive-prep.test: redirects rule |
| 5b | A redirect chain added | same test |
| 6 | `/sitemap.xml` alias not written | golive-prep.spec: sitemap |
| 7 | Evidence cards back to 2 + 1 | fix2.spec: no empty slot at 768 / 900 / 1024 / 1440 |
| 8 | A person given consent | names-fix2.test (2 fail) |
| 9 | An HbA1c reading typed straight into the post (not gated) | draft-claims.spec default build (2 fail) |
| 10 | One letter changed in the amber sentence (draft build) | compliance.spec / allow-list (4 fail) |
| T8-1 | NOT SURE counted as confirmed | facts.test: 4 fail, incl. "the guard passes the sheet's facts only when every one is OK / CHANGE / REMOVE" |
| T8-2 | Guard ignores REMOVE FROM SITE | facts.test (2 fail) |
| T8-3 | Banned-word check removed from the apply script | facts.test: cure / reversal / diabetes-free / guaranteed / best refused-tests fail |
| T8-4 | Dry run writes files | facts.test "dry run writes NOTHING" |
| T8-5 | A fact missing from the sheet | facts.test: sheet covers every guard problem (4 fail) |
| T8-6 | Missing rows no longer refused | facts.test "refused, nothing written: a missing row" |

## URL map
Every address answers 200 or has a 301. Live addresses: **built 15 · 301 3 · total 18 — none lost**. All rows: 23 = 15 × 200 + 3 × 301 + 5 × 404 stays gone; missing 0. No 301 to "/", no chains (tested).
Rows still "?" in `docs/url-map.csv` (they answer, so nothing is lost; Jithin decides): `/index.html` (200), `/partner.html` (301 → 200), `/privacy.html` (200), `/terms.html` (200).

**www / apex (asked by Jithin):** the live host is `https://sugarcareclinics.com` (no www). Checked: `site.url` in `src/data/site.ts`, `docs/url-map.csv` (canonical column) and the robots.txt Sitemap line use the apex. Nothing in the site build assumes www. Two places mention www only on purpose: `scripts/lib/url-utils.mjs` (`SITE_HOSTS` treats both hosts as "our site" for the link checker and crawler) and `docs/url-variants.csv`, which records what the live site does today: **www.sugarcareclinics.com has a broken certificate (ERR_TLS_CERT_ALTNAME_INVALID), and http-www redirects (308) to https://www…**. Fixing that is a Vercel domain setting (www → apex 301), not code — Jithin.

## Claims table (default build vs draft build)
Rows live in `src/data/gated-claims.ts`, all `approved: false`.

| Claim | Default build (`dist/`) shows | Draft build (`SHOW_DRAFT_CLAIMS=1` → `dist-draft/`) shows |
|---|---|---|
| Hero "60,000+ patients in Kerala" | item left out; the other two trust items stay, no gap | the item |
| Our Story 4th card (same number) | card left out; the other three stay | the card |
| Amber warning (home) | fallback wording from `docs/claims-to-review.md`: "Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first." | the exact approved-list sentence with the word "cure" (only that sentence) |
| HbA1c post: three readings | heading and list left out; rest of the post stays | the three readings |

`PUBLIC_SITE_LIVE=true` together with `SHOW_DRAFT_CLAIMS=1` fails the build. To turn a claim on for good: `approved: true` on its row — one edit.

## Names changed (name field only; consent stays false, nobody is shown)
| Person | Before | After |
|---|---|---|
| Dr. Krishnendu | Dr. Krishnendu U K | Dr. Krishnendu U.K |
| Dr. Mimitha | Dr. Mimitha A M | Dr. Mimitha A.M |
| Dr. Liminu P, Dr. Neelima P, Dr. Sameena M N, Dt. Anjana Sakthidharan | already the same text | unchanged; `source` / `checkedOn` moved to 8 Dec, the "name check" note cleared |

Open: Mimitha "A.M" (no final dot) vs "A.M." — in the sheet, NOTE column. The go-live name list now holds the 4 still unconfirmed.

## Review (independent sub-agent that did not write the code)
Three Important findings and some smaller ones.
- **Important 1 — left unchanged on purpose:** it concerns the go-live guard design (a live build is judged on claims and facts the guard counts; see question 2). You said the guard stays exactly as it is.
- **Important 2 and 3 — fixed in 74515da.** The fixes were: the `*.vercel.app` header rule is now the exact suffix `{ "suf": ".vercel.app" }` (the local header server understands it; a unit test asserts it); the claim tests follow the `approved` flag (turning a claim on is one edit and breaks no test); the "301 to /" check runs before the path check; `Tiles` throws when `three` is used with other than 3 items; the leak scan also covers `.map` files, `60000` and "percent".
- Smaller findings: fixed as part of the same commit where they were about tests or comments.

## Walks and checks as a family member on a 390 phone
**Tap-only walks** (first page the only typed address; run at 390 and 1440, all pass in `npm test`): home → Clinic (Calicut) → Call; home → Clinic (Kondotty) → WhatsApp; home → Blog → first post → Book a visit → clinic → WhatsApp; home → HbA1c post (`parity.spec` "fix 1 › tap-only walk", 2 navigations, both by taps) → back to home by the logo. The Call link is a real `tel:+91…` link, WhatsApp a real `wa.me/91…` link.

**sugarcare-ux-checks (B), read on the 390 shots:**
- **B1 names who/what:** buttons say what they do ("Book a visit", "Call", "WhatsApp", "Read article: What your HbA1c number means"); each clinic card names the clinic. No bare "Click here".
- **B2 next step on the same screen:** every clinic card has Call, WhatsApp and Directions on the card; the post ends with "Book a visit" to the clinics list.
- **B6 empty and gaps:** default build — hero trust row shows 2 items with no hole (crop checked), the HbA1c heading + list disappear together, the Our Story grid closes up to 3 cards, evidence cards fill the row. Draft build — all appear. Tested in both builds (draft-claims.spec).
- **B12 interruptions:** the site holds no half-filled form (no forms yet); phone Back and the logo return to home (walk above). Floating WhatsApp/bottom bar never covers the last line (`action-bar.spec`, 360 and 390).
- **B16 whole shift (a visitor's whole visit):** first screen shows heading, price from ₹300, Book a visit and the call line with hours; then clinics; then the clinic page with Call/WhatsApp. Nothing sinks out of sight.
- **B26 same as the demo:** differences from the demo (`design-source/demo-v16`), with why: (1) hero trust row has 2 items, not 3 — "60,000+" hidden until approved; (2) amber warning uses the fallback wording — the "cure" sentence is a draft claim; (3) HbA1c post has no "How it is usually read" list — the readings are draft claims; (4) Our Story has 3 cards, not 4 — the patient-count card is a draft claim; (5) evidence cards are 3 across (the demo's 2 + 1 left an empty slot — Jithin's fix). Everything else was not touched in this task.
- **B28 next step from every status:** the site has no statuses; the one gated state (claim hidden / shown) leads nowhere dead: hidden items are left out, not greyed.

**Design critique and accessibility review of the new shots** (home 390 + 1440 both builds, evidence cards, HbA1c 390 both builds, page end 390, plus the 13 standard pages):
- [2] Minor: the amber warning box is narrower than the 3-card row above it (it stops at about 2/3 width at 1440). Not changed — taste, not a defect; Jithin to say.
- No [3]/[4] findings. Contrast of the amber warning (dark brown on pale amber) and the purple buttons is fine; text ≥ 14px and taps ≥ 44px are asserted by tests at both sizes; one h1 per page; the evidence cards are headings + text (no click targets); orange appears only in the wordmark and the short rule.

## Task 8 — confirm sheet and apply script (DONE, not applied to real data)
- **Sheet:** `/home/user/sugarCareClinics/docs/confirm/facts-to-confirm.csv` — **76 rows**, one per fact the live build would show and Jithin must confirm. By group: Prices 6 · Clinic addresses 9 · Company facts 13 · Other 48 (hours, phones, people names, videos, news, backers, programmes). Columns: `id, group, pages, what, value_shown_now, where_the_value_came_from, JITHIN_ANSWER, CORRECT_VALUE, NOTE`. Known open questions are pre-written in NOTE (Kondotty address, Mimitha "A.M" vs "A.M.", Krishnendu at two clinics, Anjana's source).
- **How to fill:** `/home/user/sugarCareClinics/docs/confirm/HOW_TO_CONFIRM.md` (10 lines).
- **Why 76 and not 66:** the sheet is built from what the guard actually blocks (79 problems that are facts), so one row clears 1 or more guard problems; 13 company facts and merged facts changed the count. The sheet and the guard cannot drift apart: a test fails if a fact is missing or invented.
- **Commands** (never commit, never touch claims, refuse the whole file on any bad row):
```bash
npm run facts:sheet                              # rewrites the CSV; add  -- --check  to fail if the committed CSV is out of date
npm run facts:apply -- path/to/filled.csv        # DRY RUN: writes nothing, prints "<n> confirmed, <n> changed, <n> removed, <n> still not confirmed — live build will PASS/FAIL"
npm run facts:apply -- path/to/filled.csv --write   # applies the answers to src/data and src/content
```
- **Answers:** OK · CHANGE (CORRECT_VALUE) · REMOVE FROM SITE (the item is left out cleanly — the page closes up, no empty section — and stops blocking the guard) · NOT SURE or blank (counts as not confirmed). Refused: unknown or missing ids, missing CORRECT_VALUE, banned words (cure, reversal, diabetes-free, guaranteed, best, No. 1), phone numbers in staff fields, bad prices/ids, and removing the last programme/clinic/news item/post.
- **Tests:** `tests/facts.test.ts`, 39 tests (made-up CSVs; real data never written), in the unit run above (244 → 321 together with the other new unit tests). 6 break-once checks above.
- **Not applied:** nothing in `src/` changed by answers. No real answers exist yet.
- **Limits:** REMOVE rendering was verified on a scratch build and link check (not a committed test). A live-site robots.txt (Allow + Sitemap) is covered by a unit test only, since a live build cannot be made yet.

## Task 7 — legal pages = current live text — NOT DONE
- The proxy returns 403 for sugarcareclinics.com (and ENOTFOUND from node), so the pages cannot be fetched from here. Per the rules I stopped and asked Navaneeth to paste them.
- The follow-up message (8 Dec 12:05) described the two pages — Privacy Policy `/privacy.html` (effective May 1, 2026), Terms & Conditions `/terms.html` (effective May 2, 2026), "Cookie settings" is a button not a page (flag `cookieSettings` stays OFF), Terms has a "Note for legal review" box and four programme fees ₹300 / ₹700 / ₹1,200 / ₹1,800 — **but did not contain the page text**. `docs/legal-source/` was therefore not created and nothing was written from memory.
- **Pages copied:** none. **Source files:** none. **Clashes:** none can be listed yet (see below).
- **Needed to continue:** the full text of both pages pasted into the chat. Then: save to `docs/legal-source/privacy.txt` / `terms.txt` (URL + "copied 8 Dec 2026 12:05 from Navaneeth's browser" on top); privacy first, word for word, "DRAFT" label removed from that page only; `/terms.html` NOT published until Jithin answers the "Note for legal review" box; tests (text equals source, one changed word fails; no DRAFT on linked legal pages; footer legal links 200; 14px; one h1; heading order; link text); screenshots at 390 and 1440 under `legal/` on the shots branch; clash list below filled in.
- **What exists on the site today for these two addresses:** the repo still serves `/privacy.html` and `/terms.html` as built earlier (marked DRAFT, draft wording that waits for the lawyer). They are unchanged, noindex, and still on the go-live guard (9 legal-review rows).
- **New legal pages with no live version** (e.g. a cookie policy): none is published; none is in the footer, nav or sitemap.

### Legal text clashes – for Jithin
Cannot be compiled without the live text. Checks to run once it is pasted: "we use no cookies" wording vs the site's cookie consent; old address / phone / email / clinic name / company name / CIN vs `src/data`; cure / reversal / guaranteed wording; services the new site no longer offers; the four programme fees and names vs `src/data` programmes (₹300 / ₹700 / ₹1,200 / ₹1,800 per month on the new home page today).

## Screenshots
Branch `shots/website-fix-2`, commit 1628928 ("docs: website-fix-2 screenshots"): `key/` (home 390 and 1440 default; home 1440 with `SHOW_DRAFT_CLAIMS=1`; HbA1c post 390 in both modes; evidence cards 1440; page end 390 with the bottom bar, plus the standard key screens), `390-light/`, `1440-light/` (13 pages each), `key-360/` (small phones), each with `steps.txt`; `README.md` notes that full-page shots may show the bottom bar over content. **`legal/` is not there yet (Task 7).** Light mode only.

## Assumptions
1. "Approved" is only the flag `approved: true` in `src/data/gated-claims.ts`; nothing sets it.
2. The fallback amber wording is the one in `docs/claims-to-review.md`; it contains no banned word.
3. A 301 target counts as "built" if the target file is in `dist/`.
4. The 4 "?" url-map rows are left as they are (they answer 200 or 301).
5. REMOVE FROM SITE keeps the value and the flag in the data file (`removed` list) so a later change back is one edit.
6. Playwright in this environment needs `CHROME_PATH=/usr/bin/google-chrome` (the bundled Chromium is not installed); no change to the tests.

## What is NOT done / needs Jithin
1. **Task 7** (above): needs the pasted live text; `/terms.html` waits for Jithin's answer on the "Note for legal review" box.
2. **Live build still fails the go-live guard** by design: 76-row sheet (facts), 143 claim rows and 9 legal reviews are outside what facts:apply can clear. Jithin confirms the sheet today → `facts:apply` dry run → `--write`.
3. www → apex 301 and the broken www certificate: Vercel domain settings, tomorrow's switch.
4. Review finding 1 (below).
5. No vercel, no DNS, no analytics, no `PUBLIC_SITE_LIVE=true`. Nothing pushed except `website/fix-2-golive-prep` and `shots/website-fix-2`.
6. `/security-review`: skipped — there is still no backend, secret or form; the new scripts only read and write local data files. The review sub-agent did read them.

## Questions for Jithin
1. The fallback wording "make diabetes go away" needs the lawyer (it is not the word "cure" but is still a promise-shaped phrase). OK as the default, or leave the amber box out until the lawyer signs?
2. Review finding 1: should a live build be allowed to pass with fallback wording only (claims not approved)? Today the guard blocks it; I left it as you said.
3. The sheet has 76 rows, not 66 — OK? (Each row maps to guard problems; see Task 8.)
4. Amber warning width: leave narrower than the card row?
5. Mimitha "A.M" or "A.M."?
6. Legal: paste the two pages (Navaneeth), answer the "Note for legal review" box (Jithin).

---

# FIX-2 follow-up 2 — Task 9 (claims go live) + Task 10 (two wrong facts out) + Task 9b + Task 7 (8 Dec 2026)

**Status line:** claims **PASS** · facts **FAIL (80 unconfirmed)** · live build **FAIL** (the facts guard, as expected; see "Live build status") · **Task 7 waiting for Navaneeth's pasted text** (`docs/legal-source/` does not exist). `PUBLIC_SITE_LIVE` is still false; no vercel, no DNS, no analytics, no go-live.

**Skills (this follow-up):** incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review, frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, ux-copy, playwright-cli, sugarcare-marketing-compliance — all loaded in this session.

## Commits (branch `website/fix-2-golive-prep`)
| sha | What |
|---|---|
| 646e0c3 | Task 10a: no home sample collection (tile, FAQ, chat story, heading, step 2, meta, ML data) + `tests/task10.spec.ts` |
| c6955eb | Task 9: approval record on every claim row except GLP-1 (`claim-approval.ts`), guard names the id, `claims:after-live` CSV (127 rows), unit tests |
| 13db16f | Task 9b: the 7 pages with no live version are never linked, never in a sitemap, deleted by a live build |
| 044d265 | tests updated to the new rules (approved claims shown; Privacy + Terms the only linked legal pages) |
| d2aa8f3 | tracking-build test (no cookie-policy link), stale `ml-fasting` findings row removed |
| f825046 | review findings fixed (glp1 page link, real-date check, exact counts, guard wiring test) |
| (this commit) | docs: follow-up 2 report — its own sha is in the chat summary |
| shots `e2a6586` (on `shots/website-fix-2`) | "docs: website-fix-2 follow-up 2 screenshots" |
Base for this follow-up: work `0a73708`, shots `1628928`.

## Task 10 — two wrong facts out (fixed, not approved)
### 10a. No statement that we collect samples at home (Nirmal, 13 Nov 2026)
| # | Where | Page(s) | Old → new |
|---|---|---|---|
| 1 | `/home/user/sugarCareClinics/src/data/copy.ts` — home tile | `/` (and `/ml/` copy in `ml.ts`) | tile "Samples picked up from home" — "Our team collects your blood sample at home. Results come to you on WhatsApp." — "In selected areas." → **removed**. The row has 3 tiles: Tests to find out · Complications checked early · Medicines delivered home (`<Tiles three>`: 3 across at 1440, stacked at 390; checked by test, no gap) |
| 2 | `/home/user/sugarCareClinics/src/data/faq.ts` + `/home/user/sugarCareClinics/src/pages/index.astro` + `/home/user/sugarCareClinics/src/pages/[clinic].astro` | `/`, the clinic pages | FAQ "Can my blood sample be collected at home?" → **removed**. Home asks 10 questions (was 11); clinic pages 4 (was 5) |
| 3 | `/home/user/sugarCareClinics/src/data/copy.ts` — WhatsApp stories | `/` | chat story "Tests without leaving home" (SugarCARE Lab, "Shall we collect the blood sample from home?") → **removed**. 3 stories are left (the page had 4: readings, reports, lab, pharmacy — not 5 as the brief said); the ‹ › buttons and swipe still work (tested; at 1440 all 3 fit, so "next" is disabled by design) |
| 4 | `/home/user/sugarCareClinics/src/data/copy.ts` — Metabolic Check group heading | `/` and `/metabolic-check.html` | "Blood and urine sample — at home or at the clinic" → "Blood and urine sample — at the clinic" |
| 5 | same file — "How it works" step 2 | `/` and `/metabolic-check.html` | "Blood and urine, at home or at the clinic. Come fasting for 8–10 hours — water is fine." → "Blood and urine, at the clinic. Come fasting for 8–10 hours — water is fine." |
| 6 | `/home/user/sugarCareClinics/src/data/site.ts` — home meta description | `/` | "Tests, home sample pickup, medicines delivered home and a care team on WhatsApp." → "Tests, medicines delivered home and a care team on WhatsApp." |
| 7 | `/home/user/sugarCareClinics/src/data/ml.ts` — Malayalam copy (flag OFF, not built) | `/ml/` | the Malayalam tile "സാമ്പിൾ വീട്ടിൽ നിന്ന്" removed with the English one. **The step "Give your samples" keeps only its heading pair: its Malayalam sentence ("വീട്ടിലോ ക്ലിനിക്കിലോ") said "at home or at the clinic" and I may not write new Malayalam, so the sentence is removed for now — a native reader must write the "at the clinic" version before the Malayalam switch is turned on.** |
| 8 | `/home/user/sugarCareClinics/scripts/claims-to-review.mjs`, `/home/user/sugarCareClinics/scripts/compliance-findings.mjs` | review lists | the two claim rows for the removed tile and FAQ (143 → 141 rows) and the C10 finding text |

- **Grep of the built output** (English and Malayalam, `dist/` and the Malayalam switch build): the words *home*, *വീട്ടിൽ*, *pickup*, *collect* are listed by `tests/task10.spec.ts`; every remaining hit is medicine home DELIVERY ("Medicines delivered home", "your prescribed medicines … delivered", the WhatsApp story "Medicines home", the blog line, FAQ "medicines") or a non-sample use ("collect" in the privacy text — data). Nothing was changed where unsure; there were no unsure hits.
- **Medicine home delivery stays**: tile, FAQ, WhatsApp story, blog — tested ("still has the medicine-delivery lines").
### 10b. "Endocrine" in JSON-LD
- `medicalSpecialty` is not in `/home/user/sugarCareClinics/src/lib/jsonld.ts`, any page data or any built page (searched `src/`, `scripts/`, `dist/`, `dist-all/`): **nothing to remove in this checkout** (the only "endocrinologist" words are in the GLP-1 page text, `/home/user/sugarCareClinics/src/data/glp1.ts` — a page that is OFF and is not JSON-LD; left as it is). `tests/task10.spec.ts` now locks it: every JSON-LD block of every built page parses and has no `medicalSpecialty` / "Endocrine".
### Task 10 tests
| Check | Expected | Actual |
|---|---|---|
| `tests/task10.spec.ts` red first (before the data change) | fails | failed on the home tile, FAQ, chat story, heading, step 2 |
| built EN HTML + data files: home-collection phrases | 0 | 0 |
| medicine home-delivery lines | still there | still there |
| home tiles: 3, one row at 1440, stacked at 390, no gap | yes | yes |
| FAQ: 10 on home, 4 on a clinic page | yes | yes |
| chat stories: 3, ‹ › and swipe work | yes | yes |
| JSON-LD parses, no Endocrine / medicalSpecialty (every page) | yes | yes |
| **break once:** "at home or at the clinic" put back into the Metabolic heading | test fails | FAILED (4 tests), restored |
| **break once:** the home FAQ question put back | test fails | FAILED (3 tests), restored |
| **break once:** `medicalSpecialty: 'Endocrine'` put on the MedicalOrganization | test fails | FAILED naming `about.html`, `contact.html`, `index.html`…, restored (first try had put it on `physician`, which is never built while nobody has consent, so it was not caught — re-done on the organization that is on every page) |

## Task 9 — every claim goes live as written, recorded as approved by Jithin
- **One place:** `/home/user/sugarCareClinics/scripts/claims-to-review.mjs` holds the claim rows; the six gated claims stay in `/home/user/sugarCareClinics/src/data/gated-claims.ts` (the pages read them from there). Both read the same record type and the same function: `/home/user/sugarCareClinics/src/lib/claim-approval.ts` (`GO_LIVE_APPROVAL`, `hasApproval`, `claimId`). `approved` is DERIVED from a complete record (all four fields, a real ISO date, a status from the list); there is no second flag to forget.
- **The record on each row:** `approved_by "Jithin"` · `date "2026-12-08"` · `basis "go-live decision – review after launch"` · `review_status "pending"`. Words unchanged.
- **Rows:** 141 in total = **127 approved** + **14 NOT approved** (all GLP-1; the page stays off). 143 in the first report minus 2 (the two home-sample rows, Task 10).
- **Not approved (ids):** `c-a4d1772c c-e57a50b2 c-fcfdade3 c-99ab3a1e c-779accd3 c-1180d8a6 c-269699d1 c-5070ad47 c-38e7a052 c-af00f665 c-42076751 c-a65feedf c-ccb78f76 c-022188c7` — the 13 GLP-1 page claims plus the GLP-1 page itself. Task 10 rows: removed from the site, no longer rows.
- **Approved, by owner (the review list):** Dr. Rakesh **82** · Nirmal **21** · Lawyer **21** · Jithin **3** = **127**. 105 are live on the built pages, 22 are approved but not shown (their page or switch is off: Malayalam, tracking, people pages…).
- **The list the owners answer after launch:** `/home/user/sugarCareClinics/docs/confirm/claims-to-review-after-live.csv` (`npm run claims:after-live`; sorted by owner, then page; columns id, pages, claim_text_EN, claim_text_ML, owner, why_it_needs_review, status, REVIEW_ANSWER, CORRECT_TEXT, NOTE). The older `/home/user/sugarCareClinics/docs/claims-to-review.md` is regenerated and shows id + record per row.
- **NOTEs placed:** 60,000+ patients (`heroPatients`, `ourStoryPatients`: no record on file; the bot says "thousands") · the "over 40,000 patients" news note (`c-d210abe8`: the Preventify network's figure) · Kerala's diabetes rate (`c-f9e0b88b`, `c-9e2f3cab`: approved line "1 in 4 Keralites have diabetes", Dr. Rakesh gate) · "Remission and Early Management" (`c-e5f5baa5`: Dr. Rakesh pending) · "Most chosen" (`c-d358ac3f`: needs data) · the cure warning box (`cureWarning`: lawyer; Meta scans "cure"; the one sentence the CLAUDE.md exception covers). **Two NOTEs could not go on the claims CSV, because they are facts, not claim rows:** "₹3,999 if booked test by test" is the facts-sheet row `packages/metabolic-health-check:separatePrice` (Prices, `/index.html /metabolic-check.html /pricing.html /programmes.html`, source "demo-v16") in `/home/user/sugarCareClinics/docs/confirm/facts-to-confirm.csv` — that sheet is unchanged, as you said — and the testimonial "HbA1c from 11 to 6 in one year" (a patient from Vadakara) is an entry of the go-live guard's data check in `/home/user/sugarCareClinics/scripts/to-confirm.mjs` (line 204), not a claim row. Both stay where they are; Nirmal / Dr. Rakesh will meet them in the facts step, not in the claims CSV. If you want them also on the after-live CSV, say so — adding rows is a small change.
- **The guard stays.** A live build FAILS for any shown claim row with no record, and the message names its id: `claims: not approved — "<text>" (id c-…)`. GLP-1 rows count only while the glp1 switch is ON; tracking-only rows only while tracking is ON; gated claims without a record are hidden (fallback wording) except in the `SHOW_DRAFT_CLAIMS=1` build; live + draft still fails. A NEW row without a record blocks (tested).
- **Facts guard unchanged** (`facts:apply`, 76-row sheet); not touched.
### Guard tests (new vs base)
| Check | Expected | Base (`0a73708`, before this work) | New |
|---|---|---|---|
| live build, shipped data | claims step passes | FAILS: 143 claim rows "not approved" | **passes** (0 `claims:` lines) |
| delete ONE record (scratch worktree) → live build | fails, names the id | n/a (nothing carried a record) | **FAILED**: `claims: not approved — "Doctors call this cardio-kidney-metabolic (CKM) health." (id c-4c946e84)`; restored → 0 `claims:` lines |
| a NEW row without a record | blocks | n/a | blocks (unit test) |
| CSV rows = approved claims | 127 = 127 | n/a | equal (same ids, same words) |
| no GLP-1 row approved | none | none | none (14 rows `approved:false`) |
| **break once:** a GLP-1 row given a record | test fails | | FAILED (`every claim row except GLP-1…`) |
| **break once:** guard stops checking | tests fail | | FAILED (3 tests) |
| **break once:** half-filled record accepted | test fails | | FAILED |
| **break once:** one CSV row deleted | test fails | | FAILED (first try crashed on the line endings, so it was not a real break; re-done with `\r\n` and caught) |
| facts guard tests (`tests/facts.test.ts`, `to-confirm.test.mjs`, `go-live-build.test.mjs`) re-run | pass | pass | pass (`# pass 339 / fail 0` unit run) |

## Task 9b — pages with no live version, and the 9 legal-review rows
- **Seven pages are off the live site** (`onLive: false` in `/home/user/sugarCareClinics/src/data/legal.ts`): cookies, refunds, shipping, disclaimer, ai-use, grievance, and **accessibility** (a 7th: the old site has no such page either; it was linked from the footer — tell me if it must stay). Never in the footer, nav, menus, blog, contact page, legal-page link lists, the HTML sitemap or either sitemap XML; noindex; built in PREVIEW builds only and deleted by a live build (`/home/user/sugarCareClinics/src/lib/offlive.ts`, run from the `astro:build:done` hook of `/home/user/sugarCareClinics/astro.config.mjs`).
- **Links removed:** footer Legal column (7 entries; it now lists Terms of use, Privacy policy, Sitemap) · blog "Medical disclaimer" link under each of the 4 posts (`/home/user/sugarCareClinics/src/pages/blog/[slug].astro`: the sentence "General information, not a substitute for your doctor’s advice." stays) · the Contact "Complaints" section → the grievance page (`/home/user/sugarCareClinics/src/pages/contact.astro`) · the links to those pages inside the legal texts (`/home/user/sugarCareClinics/src/data/legal-text.ts`, `shownBlocks`) · the sitemap page list.
- **"Note for legal review" boxes on a live page:** the Terms page (`/terms.html`) and the Privacy page are still DRAFT pages from the first phase (amber `.legal-draft` notice at the top: "DRAFT — wording waits for the lawyer…"). They are linked from the footer and in the sitemap, but **Task 7 (the live text, and the "Note for legal review" box on the live Terms page) has not happened**, so there is no such box on any page I publish. I did not decide anything about it.
- **9 legal-review rows:** the rows for the 7 off-live pages stop counting (the pages are deleted in a live build); the rows for Privacy and Terms still block a live build until Task 7. Live build output: see below.
- **Tests (`tests/legal-offlive.spec.ts`, `tests/offlive-prune.test.ts`, updated walks):** footer, blog, contact, menus and both sitemaps on the built site have 0 links to the 7 pages; the footer lists exactly Terms, Privacy, Sitemap (200); the 7 are noindex; the live prune removes them; link checker 0 broken. **Break once:** blog link put back — FAILED; footer links the cookie policy again — FAILED; prune does nothing — FAILED; the sitemap filter removed — FAILED; all restored. Older walks/specs that expected the 7 pages in the footer, the grievance link or the blog disclaimer link were updated to the new rule (`walks.spec.ts`, `walks-p5.spec.ts`, `content-pages.spec.ts`, `golive-prep.spec.ts`, `mobile.spec.ts`, `p5-leads.spec.ts`).
- **Consequence to know:** the cookie page is deleted in a live build, so tracking (Meta pixel, cookie banner) cannot be switched on for a live site without publishing a cookie policy first. Tracking is OFF.

## Task 7 — still waiting for Navaneeth's pasted text
`docs/legal-source/` does not exist (checked again at the start of this follow-up). Nothing written from memory. No "no DRAFT on linked legal pages" test yet (it would fail today: Privacy and Terms are DRAFT). Everything in "Task 7" above stands; privacy first, `/terms.html` not published until Jithin answers the "Note for legal review" box.

## Live build status (`PUBLIC_SITE_LIVE=true astro build`, scratch folder)
`PUBLIC_SITE_LIVE=true astro build` (into a scratch folder, `dist/` untouched): **FAILS — 82 problems**:
- **claims: 0 problems — PASS.** (Base: 143 claim rows "not approved".)
- **facts: FAIL — 80 data problems** (clinics 14, videos 20, news 11, posts 8, programmes 8, site 14 incl. patient count "60,000+" not verified, packages 3, backers 2). These are what the 76-row sheet `/home/user/sugarCareClinics/docs/confirm/facts-to-confirm.csv` covers; nothing is confirmed yet, so all are unconfirmed. Unchanged by this follow-up.
- **legal reviews: 2** (`legal/terms`, `legal/privacy`: "not reviewed by the lawyer") — down from 9; the 7 pages with no live version no longer count because a live build deletes them. Both wait for Task 7 and the lawyer.
- With the facts answered by `facts:apply` and the legal pages reviewed, the live build passes; nothing else blocks it.

## Screenshots (follow-up 2)
Branch `shots/website-fix-2`, commit `e2a6586` ("docs: website-fix-2 follow-up 2 screenshots"): `/followup-2/1440-light/` and `/followup-2/390-light/` (hero; "Tests, treatment and medicines" row; chat stories row; Metabolic check section; FAQ; Our story tiles; blog post end; footer Legal column; tap-only walk home → Terms / Privacy / Sitemap → back, all three pages open with one h1) + `steps.txt`. **No dark shots: the site has no dark theme (CLAUDE.md: light only).** At 390 the fixed bottom bar can cover the lower edge of a cropped section.

## Full test (`npm test`)
`npm test` (full chain, `CHROME_PATH=/usr/bin/google-chrome`). It stops at the first failing stage, so it was run in two parts after fixing two stale tests:
| Stage | Result |
|---|---|
| unit (`node --test`) | **339 pass / 0 fail** (base 321 + new) |
| Playwright default (dist/, both sizes) | **810 passed, 451 skipped, 0 failed** (8.8 min) |
| link check | 38 pages, 1917 internal links, **0 broken**; noindex check passed on all 38 pages |
| gallery | 38 passed |
| people (consent ON test build) | 150 passed |
| tracking | 39 passed after the fix (1 failed first: the privacy text expected a link to the cookie policy; updated — the page has no live version) |
| switches (malayalam, glp1) | 267 passed |
| csp-all | 144 passed |
| walks-all | 4 passed |
| switches-all | 16 passed after the fix (1 failed first: findings row `ml-fasting` matched the Malayalam sentence Task 10 removed; row removed) |
| draft (`SHOW_DRAFT_CLAIMS=1`) | 189 passed |
Earlier in the session the full Playwright run showed 36 failures; every one was a test still expecting the old world (draft claims hidden, 7 legal pages in the footer, grievance link on Contact, disclaimer link on posts, 30+ sitemap URLs); each was updated to the new rule, none was loosened (the footer now must list exactly Terms, Privacy, Sitemap; the 7 pages must be linked from nowhere). Timing: the three parts took 761 s + 480 s + 69 s (about 22 min).

## Assumptions (follow-up 2)
1. The 2 home-sample claim rows are removed with the content, so the list is 141 rows, not 143 (127 approved + 14 GLP-1).
2. GLP-1 and tracking-only rows are skipped by the claims guard while their switches are OFF (they are not on any built page).
3. Accessibility is treated as the 7th page with no live version.
4. The ML step sentence is removed rather than rewritten (no new Malayalam without a native reader).
5. The `Endocrine` tag was not in this repository; the test keeps it out.
6. The cure sentence is live under Jithin's decision (exact-string exception in `tests/helpers/allow-list.ts`), recorded as `cureWarning` in the CSV for the lawyer.
7. Playwright here needs `CHROME_PATH=/usr/bin/google-chrome`.

## What is NOT done / needs Jithin (updated)
1. **Task 7**: waiting for Navaneeth's pasted text of the two live pages; `/terms.html` waits for Jithin's answer on the "Note for legal review" box. Until then Privacy and Terms are DRAFT and block a live build.
2. **Live build still fails the guard**: the 76-row facts sheet (Jithin confirms → `facts:apply` dry run → `--write`) and the 2 legal-review rows for Privacy and Terms. The claims step passes.
3. **`claims:apply` script** (answers from `claims-to-review-after-live.csv` back into the rows): not built, as asked; after-live work.
4. Malayalam "Give your samples" sentence (Task 10a #7) needs a native writer before the Malayalam switch is on.
5. The testimonial "HbA1c from 11 to 6 in one year" and "₹3,999 if booked test by test" are facts-sheet / data-check items, not claim rows (above); they are not on the after-live CSV.
6. The cookie policy has no live version, so tracking cannot go live until one exists.
7. www → apex 301 and the www certificate: Vercel, tomorrow's switch. No vercel, no DNS, no analytics, no `PUBLIC_SITE_LIVE=true`.
8. `/security-review`: skipped — still no backend, secret or form.
9. Review sub-agent for this follow-up: done (one independent sub-agent that did not write the code; read-only; 13 findings, none a blocker).
   **Fixed:** (1) the GLP-1 page (switch OFF) still linked `/disclaimer.html` → link removed (`/home/user/sugarCareClinics/src/pages/[glp1page].astro`); (4) no committed test proved the live build hands the real claim rows to the guard → a wiring test in `/home/user/sugarCareClinics/tests/claim-approval.test.ts` (the real live-build break was done by hand, see Task 9 table); (5) `hasApproval` accepted `2026-02-31` → real calendar date required (+ test); (9) footer counts made exact (`toBe(3)`).
   **Not fixed, for you:** (2) the live Terms/Privacy text still says "Cancellations and refunds follow our refund policy" and has a grievance-officer paragraph, while those pages are not live — wording is legal text, not mine to change (lawyer / Task 7); (6) the Malayalam step lost its fasting instruction too (see Task 10a #7); (10) the go-live guard and the facts sheet still ask for refunds / delivery / grievance facts that only appear on the removed pages (`/home/user/sugarCareClinics/src/lib/go-live.ts`, `/home/user/sugarCareClinics/src/lib/facts.ts`), and `/home/user/sugarCareClinics/docs/demo-parity.md` line 82 still describes the removed tile — the facts sheet is unchanged by instruction; (3) `/home/user/sugarCareClinics/src/components/CookieBanner.astro` links `/cookies.html` — only built with tracking ON, which a live build already refuses; (11) the CSV sorts by the first page in file order, so a row shown on "/, /blog…" can follow blog-only rows within an owner; (7)(8) two test exemptions follow the layout change (Contact has no Complaints section; "next chat" is disabled when all 3 chats fit at 1440).
   **CSV owner judgement calls the reviewer flagged:** "Every prescription comes from a doctor registered…" (Dr. Rakesh, arguably lawyer), "Our clinics run inside trusted local hospitals" (Nirmal, arguably Jithin), "Individual results may vary…" (Dr. Rakesh, arguably lawyer). Owners can re-assign in the REVIEW_ANSWER column.

## Questions for Jithin (follow-up 2)
1. Accessibility page: also off the live site (7th page)? It was in the footer.
2. The 14 GLP-1 rows stay unapproved and the page stays off — correct?
3. Should the testimonial "HbA1c from 11 to 6 in one year" and "₹3,999 if booked test by test" also be added as rows to the after-live CSV? Today they sit in the facts step.
4. The home had 4 chat stories (3 now), not 5 — did you expect a 5th?
5. Terms "Note for legal review": your answer is still needed before `/terms.html` goes live.

---

# FIX-2 follow-up 3 — 60,000+ guard follows the claim approval; Task 12 BLOCKED; summary text fix (8 Dec 2026)

**Status line:** Tasks 11 and 13 DONE. **Task 12 (Privacy + Terms = live text) NOT DONE — blocked: `docs/legal-source/` does not exist, so there is no Privacy or Terms text to copy** (stopped there, as instructed; nothing written from memory). Dry run: only the 2 Privacy/Terms legal lines remain. `PUBLIC_SITE_LIVE` false; flags OFF; no vercel, no DNS.

**Skills:** incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review, accessibility (axe not run: no page changed, see below).

## Commits (base `d91db81`)
| Task | sha | What |
|---|---|---|
| 11 | d662983 | The "60,000+ not verified" guard line follows the claim approval |
| 13 | b8072e8 | `facts:apply` summary counts what the live build counts |
| 12 | — | blocked (no source text) |
| report | (this commit; sha in chat) | docs |
Shots branch unchanged: `e2a6586`.

## Task 11 — one source of truth for 60,000+
- `/home/user/sugarCareClinics/src/lib/go-live.ts`: new `patientCountApproved(claims)` — true only when BOTH claim rows that show the number (`heroPatients`, `ourStoryPatients`) carry a complete approval record. The guard line `site: patient count … not verified` is skipped only then. With no claim rows the old rule stands. `site.patients.verified` in `/home/user/sugarCareClinics/src/data/site.ts` is NOT hand-set (still false; a test asserts it).
- `/home/user/sugarCareClinics/scripts/to-confirm.mjs`: the "Patients (Our Story)" row reads the same helper; `/home/user/sugarCareClinics/docs/data-to-confirm.md` regenerated.
- Tests (`/home/user/sugarCareClinics/tests/claim-approval.test.ts`, 5 new): red first (4 failed) → green. Approved → no line; **break once** (record removed from `heroPatients`, or only `ourStoryPatients`) → line comes back; real live build in a scratch worktree with the record removed printed `site: patient count "60,000+" not verified` and `claims: not approved — "60,000+ patients in Kerala" (id heroPatients)`; restored → 0 lines.
## Task 13 — summary text
- `/home/user/sugarCareClinics/scripts/facts-apply.ts` now passes the same inputs as `astro.config.mjs`: legal pages with a live version only (2, not 9), tracking flag, GLP-1 switch (OFF, so the 14 GLP-1 rows are not counted — they were also wrongly shown as "14 draft claims"). Test in `/home/user/sugarCareClinics/tests/facts.test.ts`: red first (23 problems, 9 legal) → green. **Break once:** legal filter removed → test fails; restored.

## Dry run at the new tip (scratch worktree `/tmp/facts-dryrun`, removed after)
All 76 rows filled with made-up values (scratch script `/tmp/claude-0/s/444618909198/scratchpad/fill.mjs`: OK for rows that already have a value, fake text for the empty ones), `facts:apply --write`, then `PUBLIC_SITE_LIVE=true astro build`:
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will FAIL
  the live build still has 2 problem(s): 0 on this sheet, 0 draft claims (own approval), 2 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
10:39:45 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
10:39:45 [WARN] [sugarcare-data-check] go-live WARNING — 4 people's full names are not confirmed (see docs/data-to-confirm.md):
  doctors/ameena-ok: Dr. Ameena O K — full name: the sheet says "Dr Ameena", the demo "Dr. Ameena O K"
  doctors/fiyas-jasim-pk: Dr. Fiyas Jasim P K — full name: the sheet says "Dr Fiyas Jasim", the demo "Dr. Fiyas Jasim P K"
  dietitians/mariyam: Dt. Mariyam — not in the sheet under this name — same person as Dt. Maryam Husna (Tirur)?
  dietitians/shabna: Dt. Shabna — not in the sheet under this name — same person as Dt. Fathima Sabna (Chemmad)?
10:39:45 [ERROR] [sugarcare-data-check] An unhandled error occurred while running the "astro:config:setup" hook
go-live check FAILED — 2 problem(s) (see docs/data-to-confirm.md):
  legal/terms: Terms of use not reviewed by the lawyer (legalReviewed false)
  legal/privacy: Privacy policy not reviewed by the lawyer (legalReviewed false)
```
**Result: 2 blocking lines, both Privacy/Terms ("not reviewed by the lawyer"), which need Task 12. Not 0** — the "expected 0" needs Task 12. Everything else (facts, claims, patient count) is clear. The 4 people-name lines are warnings only (NOT done, below).

## Tests vs base
Base `d91db81` was green (full chain exit 0). Tip: `npm test` **exit 0 after 1259 s**: unit 346 pass / 0 fail (was 339 → +7: 5 Task 11, 1 Task 13, 1 wiring); Playwright default 810 passed; link check 0 broken, noindex on all 38 pages; gallery 38; people 150; tracking 39; switches 267; csp-all 144; walks-all 4; switches-all 16; draft 189. **No new failures.**

## Review (independent sub-agent, read-only)
Q1 can anything pass the live guard without a record: **none** (an empty/missing claims list keeps the old rule; a typo'd id fails closed; the number is rendered only on the home hero and Our Story, both through the same two gated claims). Q2 legal words changed: **none** (no legal file touched). Q3 inputs vs `astro.config.mjs`: same for videos, claims, legal (onLive), tracking, GLP-1; the summary omits `allowListPresent`, `malayalam` and the test-build options — LOW, equal for a real live build with the switches OFF. Q4 tests weakened: none. Two LOW notes: `patientCountApproved` trusts the caller's `approved` boolean (the real caller passes `CLAIMS`, where it is derived from the record); page gate and guard read the same source objects. No fix needed.

## Not done
1. **Task 12**: needs `docs/legal-source/privacy.txt` and `terms.txt` (the pasted live text). Then: copy word for word, keep 1 May / 2 May 2026, mark both reviewed with "Same text as current live site — Jithin, 8 Dec 2026; lawyer review after live", two Lawyer rows in the after-live CSV with the given note, tests against the source (break once), screenshots + axe. Until then the live build has exactly these 2 lines.
2. **Screenshots and axe of /privacy.html and /terms.html** (`followup-3/`): not taken — the pages did not change, and the live text is not there yet; do it with Task 12. (The site is light only, so "dark" shots do not exist.)
3. **Staff full names** (Ameena, Fiyas, Mariyam, Shabna): waiting for Jithin's OK; still 4 warnings.
4. Lawyer review of Privacy/Terms after launch; `claims:apply` script (later); Jithin fills the 76-row sheet.
## Assumptions
1. "Both claims approved" = hero AND Our Story (the number is shown by both).
2. In `facts:apply`, GLP-1 and tracking inputs were aligned with the live build too (same stale-summary problem), not only the legal count.

---
# Follow-up 3 — Task 12 addendum (legal pages = live text) and Verify (8 Dec 2026)
**Skills:** loaded: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review, accessibility. Missing: none.

## Commits (work branch `website/fix-2-golive-prep`, pushed)
| sha | message |
|---|---|
| `5b8c753` | feat: privacy and terms pages show the current live text word for word (Task 12) |
| `bb76c9d` | fix: review findings on Task 12 — "reviewed" needs a source or note; scan still reads remission/specialist on the legal pages |
Shots branch `shots/website-fix-2`: `5459ed1` docs: website-fix-2 follow-up 3 screenshots (folder `followup-3/`, with `steps.txt`, `axe.txt`; README updated).

## What was done
- Pasted text saved as `docs/legal-source/privacy.txt` and `docs/legal-source/terms.txt` (URL + "copied 8 Dec 2026 … from Navaneeth's browser" on top; **the time was not in the message**, the file says so).
- **Dropped from both pastes (menu/footer, not page text), nothing else:** the menu list "About, Clinics, Our Team, Programmes"; the button line "Book Appointment"; the eyebrow word "Legal" above the title; everything from "[SugarCARE](…index.html)" / "With you, like family…" down to the footer line "© 2026 HomoRx Healthtech Pvt Ltd · … Cookie settings". Nothing was cut off and the two pages were not mixed (each starts with its own title, 52 / 53 lines, 11 numbered sections each).
- Pages are generated from the source (`scripts/legal-live-gen.mjs` → `src/data/legal-live.ts`); effective dates kept (Privacy 1 May 2026, Terms 2 May 2026); same URLs; Terms keeps the "Note for legal review" box (Jithin's pick A). Both recorded `legalReviewed` with reason "Same text as current live site — Jithin, 8 Dec 2026; lawyer review after live".
- Live-build guard: the words of each page are compared with `docs/legal-source/` on every build (line `legal/<slug>: the page text differs from … (at item N …)`). Added after the review: a page marked reviewed needs a source file or a review note.
- `docs/confirm/claims-to-review-after-live.csv`: two Lawyer rows (privacy, terms) with the note "Privacy mentions Meta Pixel / cookie settings; both OFF on new site. Terms has 'Note for legal review' box." → 123 rows. Six old draft-sentence rows for the two pages were removed (they described text that is gone).

## Tests (expected | actual)
| check | expected | actual |
|---|---|---|
| unit (`npm run test:unit`) | all pass | 357 pass / 0 fail |
| full `npm test`, all stages, run before the review fix | exit 0 | exit 0; default Playwright 822 passed / 0 failed; the other stages 38, 150, 39, 267, 144, 4, 16, 185 passed, 0 failed |
| after the review fix: unit + compliance + legal-live specs | pass | 357 unit; 23 Playwright passed |
| word for word vs `docs/legal-source/` | equal | legal-live.test.ts + legal-live.spec.ts pass; the review agent's own script: 52 / 53 lines exact |
| **break once** (scratch worktree, removed, git status clean after): one word changed in `legal-live.ts` ("30" → "31 days") | live build fails | FAILED: `legal/privacy: the page text differs from docs/legal-source/privacy.txt (at item 41 …)`; legal-live unit 3 fail |
| **break once**: `legalReviewed` set false | live build fails | FAILED: both `legal/…: not reviewed by the lawyer` lines |
| **break once** (allow-list): guarantee sentence on another page / one letter changed / longer sentence | still hits | hits (allow-list.test.ts) |
| 17 Playwright failures after the swap, all old-world expectations (old titles, DRAFT notice, "Last updated", old sentences in the claims scan, banned-word hit on "not a guarantee of results", "Cookie settings" text in Privacy, 11 px overflow at 320) | fixed without weakening | fixed (see decisions); re-run green |

## Dry run (76 facts filled with made-up values, `facts:apply --write`, live build, worktree `/tmp/facts-dryrun` at `5b8c753`, removed after)
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
[WARN] [sugarcare-data-check] go-live WARNING — 4 people's full names are not confirmed (see docs/data-to-confirm.md):
[sugarcare-data-check] go-live check passed
[build] 38 page(s) built …   [sugarcare-offlive-prune] left out: cookies, refunds, shipping, disclaimer, ai-use, grievance, accessibility
```
**0 blocking lines.** Only the 4 staff-name warnings remain.

## Accessibility and screenshots
axe (WCAG 2.0/2.1 A + AA) on /privacy.html and /terms.html at 1440 and 390, light and dark: **0 violations on all 8** (`followup-3/axe.txt`). The site has no dark theme: the "dark" shots are the browser asking for dark and show the same white page. 320 px sideways overflow (long e-mail address) fixed with `overflow-wrap: anywhere` in `LegalPage.astro`.

## Review (independent sub-agent, did not write the code)
- Q1 anything passing the live guard without a record: none found. **Gap A (low)**: `legalReviewed: true` was a hand-set boolean → fixed (`bb76c9d`: reviewed needs a source or a review note; unit test). Gap B (low, noted): page title/description are not compared with the source (a test checks the title).
- Q2 any legal word changed: **no** — exact match on every line; the 11 numbered headings are real headings.
- Q3 exceptions: the guarantee exception is exact-sentence, terms.html only. The scan skip was wider than needed → **fixed**: the two pages skip only number/outcome words; "remission" and "specialist" are still scanned on them.
- Q4: CLAUDE.md does not yet mention the new guarantee exception → see questions.

## Decisions / assumptions
1. Page titles are now the live titles ("Privacy Policy", "Terms & Conditions"); footer/nav labels unchanged ("Privacy policy", "Terms of use"). The "Last updated" line and the DRAFT notice are not shown on these two pages (the live text has its own effective date).
2. The legal text is an exception to "facts only from `src/data/`" (phone, e-mail, address are verbatim from the old page).
3. Terms note box is shown as a boxed note in the site's warning colours, same words.
4. `docs/claims-to-review.md` regenerated.

## Clashes between the live text and the new site (for Jithin / lawyer; NOT changed)
Privacy says the site uses the Meta Pixel and mentions Cookie settings — both are OFF on the new site and there is no live cookie page. The Terms contain the "Note for legal review" box and name the courts/jurisdiction and refund/grievance references (live text, left as is by Jithin's 8 Dec answer 1).

## Questions for Jithin
1. The Terms say outcomes "are not a guarantee of results"; the banned-word rule hits "guarantee". I added ONE exact-sentence exception (terms.html only, `tests/helpers/allow-list.ts`), like the "cure" one. OK? (CLAUDE.md is not changed — it is yours to edit.)
2. The scan no longer treats these two pages' numbers/outcome words as site claims (the lawyer reads them after live, rows in the CSV). OK?

## NOT done
Staff full names (Ameena, Fiyas, Mariyam, Shabna): waiting for Jithin's OK (4 warnings). Lawyer review of Privacy and Terms (after live). Time of copy of the pastes.

---
# FIX-2 follow-up 4 — staff names confirmed (Jithin, 8 Dec 17:29) + full test at final sha + dry run (8 Dec 2026)
**Skills:** loaded: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review. Missing: none.

**Environment:** base `website/fix-2-golive-prep` @ `fb841a7`, `git status` clean at start. Node v24.22.3. Port 4322 free; port 4321 is in use by an `astro dev` from this checkout (running ~8 h, not started by this session) — Navaneeth's dev server, left alone as in earlier phases; tests use 4322 only. `PUBLIC_SITE_LIVE` false; flags malayalam, glp1, reportCheck, cookieSettings OFF (not touched).

## Commits (work branch `website/fix-2-golive-prep`, pushed)
| sha | message |
|---|---|
| `39df403` | feat: last four staff names confirmed (Jithin, 8 Dec 17:29) — 0 name warnings (Task 15) |
| (this report) | docs: FIX-2 follow-up 4 report |

## Files (Task 15)
- `/home/navaneeth/sugarcare-website/src/content/dietitians/mariyam.json`
- `/home/navaneeth/sugarcare-website/src/content/dietitians/shabna.json`
- `/home/navaneeth/sugarcare-website/src/content/doctors/ameena-ok.json`
- `/home/navaneeth/sugarcare-website/src/content/doctors/fiyas-jasim-pk.json`
- `/home/navaneeth/sugarcare-website/scripts/to-confirm.mjs` (one explanation sentence under "Names not confirmed")
- `/home/navaneeth/sugarcare-website/docs/data-to-confirm.md` (regenerated by the build)
- `/home/navaneeth/sugarcare-website/tests/names-fix2.test.ts`, `/home/navaneeth/sugarcare-website/tests/go-live-build.test.mjs`, `/home/navaneeth/sugarcare-website/tests/people-preview.spec.ts`

## Names before → after
| record (id = URL, unchanged) | before | after | clinic link (unchanged) | source / checkedOn now | consent |
|---|---|---|---|---|---|
| `dietitians/mariyam` | Dt. Mariyam | **Dt. Maryam Husna** | none (Tirur lists `maryam-husna`) | Jithin, 8 Dec 2026 / 2026-12-08 | false (unchanged) |
| `dietitians/shabna` | Dt. Shabna | **Dt. Fathima Sabna** | none (Chemmad lists `fathima-sabna`) | Jithin, 8 Dec 2026 / 2026-12-08 | false (unchanged) |
| `doctors/ameena-ok` | Dr. Ameena O K | Dr. Ameena O K (kept, confirmed) | Areekode | Jithin, 8 Dec 2026 / 2026-12-08 | false (unchanged) |
| `doctors/fiyas-jasim-pk` | Dr. Fiyas Jasim P K | Dr. Fiyas Jasim P K (kept, confirmed) | Tirur | Jithin, 8 Dec 2026 / 2026-12-08 | false (unchanged) |

All four: `nameCheck` emptied (that is what clears the warning), `verified: true` — recorded like the 8 Dec Task 6 confirmations (`a0d888b`, e.g. `anjana-sakthidharan.json`). The `about` text of mariyam/shabna uses the new name (the profile text must use the same name, as in Task 6). The STOP rules did not trigger: neither Maryam nor Sabna is linked to any clinic other than Tirur / Chemmad (`mariyam` and `shabna` are linked to no clinic at all); no id or URL changed.

## Tests (expected | actual)
| check | expected | actual |
|---|---|---|
| new tests red first (`node --test tests/names-fix2.test.ts`) | fail | 6 failed (4 names/sources, warning list not empty, old short names still in data) |
| same tests after the data change | pass | 16 pass / 0 fail |
| live-build check (`tests/go-live-build.test.mjs`): no "go-live WARNING" line | pass | pass |
| **break once**: "Dt. Mariyam" put back in `mariyam.json` | test fails | 2 fail (`actual: 'Dt. Mariyam', expected: 'Dt. Maryam Husna'`; old-name scan) |
| **break once**: its name note put back (`nameCheck`) | live-build check fails | `go-live-build.test.mjs` 1 fail; restored → 24 pass / 0 fail |
| facts sheet up to date (`node scripts/facts-sheet.ts --check`) | up to date | "facts-to-confirm.csv is up to date" (still 76 rows: people with consent off are not on it) |
| full `npm test`, all stages, at `39df403` | exit 0 | **exit 0** in 22 min 31 s |

### Full `npm test` vs base
Base numbers = the last full run of this chain (follow-up 3, `5b8c753`, exit 0). `bb76c9d` and `fb841a7` (docs only) had no full run of their own; this run at `39df403` contains both and has **0 failures in every stage, so there is no new failure**.
| stage | base (5b8c753) | now (39df403) | change |
|---|---|---|---|
| unit (`node --test`) | 357 pass / 0 fail | 362 pass / 0 fail | +5 (4 per-person tests + clinic/old-name test; the 4-warnings test became the 0-warnings test) |
| Playwright default (both sizes) | 822 passed / 0 failed | 822 passed / 0 failed, 453 skipped | same |
| link check | 0 broken | 0 broken | same |
| noindex check | all 38 pages | all 38 pages | same |
| gallery | 38 | 38 | same |
| people (`PREVIEW_ALL_PEOPLE=1`) | 150 | 152 | +2 (new preview spec, 390 + 1440) |
| tracking | 39 | 39 | same |
| switches | 267 | 267 | same |
| csp-all | 144 | 144 | same |
| walks-all | 4 | 4 | same |
| switches-all | 16 | 16 | same |
| draft | 185 | 185 | same |

## Dry run (worktree `/tmp/facts-dryrun` at `39df403`, removed after; main checkout clean)
All 76 rows filled with made-up values by a scratch script (same rule as `allOk` in `tests/facts.test.ts`: OK where a value exists; CHANGE with fake text for the 13 site facts, the Calicut/Tirur addresses and the Kanjirathani map link) → `facts:apply --write` → `PUBLIC_SITE_LIVE=true astro build` (output to a scratch folder, deleted):
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
18:04:26 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
18:04:26 [sugarcare-data-check] go-live check passed
18:04:27 [sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
18:04:27 [build] 38 page(s) built in 1.39s
18:04:27 [build] Complete!
```
**0 blocking lines and 0 name warnings** (no `go-live WARNING` line; build exit 0).

## Screenshots
**No shots.** None of the four names is shown on any built page: consent is false for all of them, so `dist/` (normal build) and the dry-run live build contain 0 files with any of the names (grep), and `tests/people.spec.ts` ("no doctor or dietitian name anywhere in the built site") passes. They appear only in the local preview build (`PREVIEW_ALL_PEOPLE=1`), which is never shipped; that is covered by the new preview test.

## Review (independent sub-agent, read-only, did not write the code)
Verdict "ready, with fixes to report" — no critical finding.
- Names exact (name and about); no slug, file name, page route or clinic link changed; consent false on all four; nothing added (no photo, no new field). Tests meaningful, none weakened.
- **Important 1:** on mariyam and shabna, `verified` false → true and one `confirm` note "the about text is from the demo, not the sheet" go beyond "name only". Kept, and listed as assumption 1 below for Jithin. Effect: their Name/Role/About "unverified" rows leave `docs/data-to-confirm.md` (rows 321 → 317) and one "to confirm" row each is added. No go-live effect (people only count with consent on).
- **Important 2:** two records now carry the same name (mariyam / maryam-husna, shabna / fathima-sabna). No effect on the normal build (consent off, and dietitians have no JSON-LD). In the preview build `/dietitians.html` shows two identical cards per person. Nothing stops both records getting consent later → question 1. Not changed (outside "change the name only").
- Minor (not changed): the summary table of `docs/data-to-confirm.md` now lists each of those names twice without the id (the detail headings do show the id); for ameena-ok and fiyas-jasim-pk the entry's source now reads "Jithin, 8 Dec 2026" (as in Task 6).

## Assumptions
1. "Mark confirmed / record the source the same way" = as Task 6: `source` "Jithin, 8 Dec 2026", `checkedOn` 2026-12-08, `nameCheck` empty, `verified` true. For mariyam/shabna `verified` was false (demo data) and is now true, because Jithin named them as the same people as the sheet-verified Tirur/Chemmad records (role "Dietitian" matches); their demo `about` text is flagged with a confirm note, like every sheet person's demo text.
2. The name inside the `about` text is part of the "shown name" (changed with it, nothing else in the sentence).
3. Port 4321 (Navaneeth's dev server) left running; earlier phases record "Navaneeth said leave it".
4. Base comparison against the last full run (`5b8c753`): the tip run has 0 failures, so a separate base run would not change "new failures = 0".

## NOT done
- The facts sheet with Jithin's real answers (`docs/confirm/facts-to-confirm.csv`, 76 rows) — the dry run used made-up values only.
- Merge, deploy, `PUBLIC_SITE_LIVE=true` — Jithin's call.
- Lawyer review of Privacy/Terms and the after-live claims list (`docs/confirm/claims-to-review-after-live.csv`).
- Consent / photos for any doctor or dietitian (not part of this task).

## Questions for Jithin
1. `dietitians/mariyam` and `dietitians/maryam-husna` are now two records for the same person (same for `shabna` / `fathima-sabna`). Retire `mariyam` and `shabna` (their URLs are not on the live site and never built while consent is off), or keep both and add a test that no two shown people share a name?
2. OK that mariyam/shabna are now `verified: true` (assumption 1)?

---
# FIX-2 follow-up 5 — Task 16 (retire 2 duplicate people records), Task 17 skipped, merge prep (8 Dec 2026)
**Skills:** loaded: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review. Missing: none.

**Environment:** base `website/fix-2-golive-prep` @ `e4d4d93`, `git status` clean at start. Node v24.22.3. Port 4322 free before every run; port 4321 in use by an `astro dev` this session did not start (Navaneeth's) — left alone. `PUBLIC_SITE_LIVE` false in committed config (set only as an env var in scratch builds). Flags: malayalam, glp1, reportCheck, tracking all `false` (`cookieSettings` no longer exists: `tracking` replaced it, see `src/data/flags.ts`).

## Commits (work branch `website/fix-2-golive-prep`, pushed)
| task | sha | message |
|---|---|---|
| 16 code + tests | `1c69bdd` | feat: people can be retired with the site's own remove mechanism; guards for retired and duplicate names |
| 16 data | `2a59e4c` | chore: retire dietitians/mariyam and dietitians/shabna — duplicates of maryam-husna and fathima-sabna (Jithin, 8 Dec 18:11) |
| 16 test fix (break-once) | `0f5166f` | test: retired-people guard (a) also checks the ids Jithin retired, typed in the test |
| 16 review fix | `b68e7fb` | test: every-switch build — a retired person is not built and not linked; everyone else still built and linked |
| 16 review fix | `b2f9636` | docs: data-to-confirm sentence says the two old records were retired |
| 17 | — | **skipped: no filled sheet** (`FILLED_CSV` was still the placeholder `<FILLED_CSV_PATH>`) |
| report | (this commit) | docs: FIX-2 follow-up 5 report |

## Files (full paths)
- `/home/navaneeth/sugarcare-website/src/lib/schemas.ts` — one line: people accept `removed` (the existing `removable` field)
- `/home/navaneeth/sugarcare-website/src/lib/content.ts` — the loaders `getDoctors` / `getDietitians` drop retired records (`kept()`)
- `/home/navaneeth/sugarcare-website/src/lib/removed.ts` — `visibleData` also drops retired doctors/dietitians (the loader of `docs/data-to-confirm.md`; 3 lines). **This is beyond "loader + one schema line"** — needed for the data-to-confirm requirement; the review accepted it, listed here so Jithin sees it.
- `/home/navaneeth/sugarcare-website/src/content/dietitians/mariyam.json`, `/home/navaneeth/sugarcare-website/src/content/dietitians/shabna.json`
- `/home/navaneeth/sugarcare-website/scripts/to-confirm.mjs` (one sentence), `/home/navaneeth/sugarcare-website/docs/data-to-confirm.md` (regenerated)
- `/home/navaneeth/sugarcare-website/tests/retired-people.test.ts` (new), `/home/navaneeth/sugarcare-website/tests/retired-people.spec.ts` (new), `/home/navaneeth/sugarcare-website/tests/people-preview.spec.ts`, `/home/navaneeth/sugarcare-website/tests/names-fix2.test.ts`, `/home/navaneeth/sugarcare-website/tests/switches-p5.spec.ts`, `/home/navaneeth/sugarcare-website/package.json` (the new spec added to `test:people` and `test:switches-all`)

## Task 16 — retired records
Mechanism: the repo's existing "remove from site" switch, `removed: ["entry"]` (`src/lib/removed.ts`, already used for clinics, programmes, packages, news, backers, posts), now also on people. No new field. Files kept.

| id | reason (in the record's `notes`) | other changes | URLs with the old id at `e4d4d93` | redirect added |
|---|---|---|---|---|
| `dietitians/mariyam` | "retired: duplicate of dietitians/maryam-husna (Jithin, 8 Dec 2026)" | `verified` back to false (its value before 39df403), the follow-up 4 `confirm` note removed; name "Dt. Maryam Husna" and source "Jithin, 8 Dec 2026" kept; consent false (unchanged) | normal build: none · live build (made-up facts): none · preview build only (`PREVIEW_ALL_PEOPLE=1`): `/dietitians/mariyam.html` + its card on `/dietitians.html` and `/index.html` | **none** (see below) |
| `dietitians/shabna` | "retired: duplicate of dietitians/fathima-sabna (Jithin, 8 Dec 2026)" | same as above; name "Dt. Fathima Sabna" kept | normal: none · live: none · preview only: `/dietitians/shabna.html` + its card on `/dietitians.html` and `/index.html` | **none** |

`dietitians/maryam-husna` (Tirur) and `dietitians/fathima-sabna` (Chemmad) unchanged. No other person's id, URL or clinic link changed.

**Why no redirect:** the two URLs only ever existed in the local preview build (never deployed; a live build refuses `PREVIEW_ALL_PEOPLE`), and `docs/url-map.csv` has neither. The repo rule for `vercel.json` is "a 301 goes to a page that exists" (`tests/redirects.spec.ts`); `/dietitians/maryam-husna.html` and `/dietitians/fathima-sabna.html` are not built on the normal or live site while consent is off, so a 301 would lead to a 404. The review agreed. → question 1.

**docs/data-to-confirm.md** (regenerated by `scripts/to-confirm.mjs`, which runs in every build): 317 → 301 rows. Each retired record had 8 rows (7 "empty", 1 "to confirm") → −16; the per-person summary table no longer lists the two names twice. **Facts sheet** (`npm run facts:sheet`): unchanged, 76 rows — people with consent off were never on it; `--check` says up to date.

### Task 16 tests (expected | actual)
| check | expected | actual |
|---|---|---|
| new unit tests red first (`tests/retired-people.test.ts`, names-fix2 update) | fail | 8 failed (no `removed` on people, visibleData keeps them, duplicate names) |
| new spec red first (preview build) | fail | 4 failed: (b) "/dietitians.html: the same name on two cards"; nothing retired yet |
| after code + data | pass | unit 369/0; preview spec 28 passed; normal 4 passed |
| **break once:** mariyam un-retired (`removed: []`) — first version of the spec | (a) and (b) fail | (b) failed, and the pinned list; **(a) passed** — it read its list from the data, so un-retiring shrank it. Fixed in `0f5166f`: (a) also checks the typed ids |
| **break once again** (after `0f5166f`) | (a) and (b) fail | (a) FAILED: `dietitians/mariyam.html is built`, `dietitians.html: /dietitians/mariyam`, `index.html: …`; (b) FAILED (390 + 1440); restored → 4 passed |
| full run at `0f5166f` | — | exit 1: **switches-all 1 failed** — `switches-p5.spec.ts` (every switch ON) expected every people file built, the retired two included (found by the review before the run ended) |
| switches-p5 fix (`b68e7fb`), break once: mariyam un-retired | spec fails | first try PASSED (same flaw: list from data) → typed ids added → FAILED: `mariyam (retired)` built; restored → 20 passed |

## Task 17 — skipped: no filled sheet
`FILLED_CSV=<FILLED_CSV_PATH>` (placeholder). Nothing applied; no facts check table. The facts on the site are unchanged.

## Dry run (worktree `/tmp/facts-dryrun` at `b2f9636`, removed after; main checkout clean)
76 rows filled with made-up values (same rule as follow-up 4 / `allOk` in `tests/facts.test.ts`), `facts:apply --write`, `PUBLIC_SITE_LIVE=true astro build` into a scratch folder (deleted):
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
19:00:51 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
19:00:51 [sugarcare-data-check] go-live check passed
19:00:52 [sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
19:00:52 [build] 38 page(s) built in 1.39s
19:00:52 [build] Complete!
```
**0 blocking lines, 0 warnings**, build exit 0. Retired ids in the live output: 0 files. ("dietitians 12" is the data check counting files: retired files are kept.)

## Full `npm test` at `b2f9636` — exit 0 (20 min 52 s), vs follow-up 4 (`39df403`)
| stage | 39df403 | b2f9636 | why it changed |
|---|---|---|---|
| unit | 362 / 0 fail | **369** / 0 fail | +7: `tests/retired-people.test.ts` (data check, 2 records, duplicates stay, (b) unique names, visibleData, data-to-confirm) |
| Playwright default (both sizes) | 822 passed, 453 skipped | **826** passed, 455 skipped | +6 from `retired-people.spec.ts` (3 tests × 2 sizes; the 2 file-only tests run once → +4 passed, +2 skipped) |
| link check / noindex | 0 broken / 38 pages | 0 broken / 38 pages | same |
| gallery | 38 | 38 | same |
| people preview | 152 passed, 94 skipped | **150** passed, 90 skipped | −12: the 2 retired profile pages are no longer built, so their action-bar, float and mobile tests (3 specs × 2 pages × 2 sizes; 6 passed + 6 skipped) are gone; +6: `retired-people.spec.ts` added to this stage (4 passed + 2 skipped). people-preview.spec itself: same 12 tests per size (line numbers moved) |
| tracking | 39 | 39 | same |
| switches | 267 | 267 | same |
| csp-all | 144 | **140** | −4: the 2 retired pages × 2 sizes are not built in dist-all |
| walks-all | 4 | 4 | same |
| switches-all | 16 passed, 16 skipped | **20** passed, 18 skipped | +6: `retired-people.spec.ts` added to this stage (4 passed + 2 skipped); the switches-p5 people test is still one test per kind (now: retired not built/linked, everyone else built and linked) |
| draft | 185 | 185 | same |

**0 failures in every stage. No new failure.**

## Review (independent sub-agent, read-only, did not write the code) — on `e4d4d93..0f5166f`
- **Critical #1:** `switches-p5.spec.ts` (every-switch build) expected every people file built → would fail. Confirmed by the 0f5166f run. **Fixed** (`b68e7fb`, approved by Jithin: retired → not built AND not linked; everyone else still built AND linked; break once done).
- **Important #2** (not built — Jithin: "after live", see Options).
- **Minor #3:** the data-to-confirm sentence still presented mariyam/shabna as confirmed names → **fixed** through the script (`b2f9636`).
- Minor #4: the follow-up 4 preview check now reads `.dc-name` instead of the whole card text — narrower but it now asserts each name exactly once and the old URLs answer 404. Kept.
- Minor #5: guard (a) runs on dist, dist-preview, dist-all, not on a live build (live = normal + env; the dry run above checked the live output by grep: 0).
- Agreed: reuse of `removed: ["entry"]`; data matches the pre-39df403 values; no redirect needed; no CLAUDE.md conflict; `visibleData` extension acceptable but to be mentioned (done above).
- The two review fixes (`b68e7fb`, `b2f9636`) were not given to a second review agent; both were checked by break-once and the full run.

## Options for Jithin (after live) — not built, risk [1]
1. **Go-live guard ignores retired people** — `src/lib/go-live.ts` (`nameWarnings`, `people()`, the team `doctorConsent` map): skip `gone(p)` like every other collection there. Today no effect (both retired records have consent off and no name note); without it, a retired person with consent or a name note would still block the build or print a warning (over-strict, never hides a problem).
2. **Data check rejects a clinic that lists a retired person** — `src/lib/schemas.ts` (`validateData`, the clinic → doctor/dietitian reference check). Today no clinic lists one; without it, a retired doctor listed at a clinic would still be counted in that clinic page's "N doctors" line (`src/pages/[clinic].astro`).

## Screenshots
**No shots.** No shown page changed: Task 17 was skipped (no facts changed), and the retired records were never on a page of the normal or live build (consent off). They only disappear from the local preview build.

## Merge prep (read only — NO merge)
- `git fetch`: `origin/main` = **14a2b98** (as expected, not moved). `website/fix-2-golive-prep` is **0 behind, 29 ahead** at `b2f9636` (30 with this report).
- Dry merge in a scratch worktree (`git merge --no-commit --no-ff website/fix-2-golive-prep` on `origin/main`): **0 conflicts**, 109 files changed (+4955 / −706); aborted, worktree removed.

### Draft PR description (text only — not on GitHub)
> **FIX-2 — go-live prep (website/fix-2-golive-prep → main)**
>
> **What changes**
> - Go-live switch stays OFF: every page `noindex, nofollow`, `robots.txt` Disallow; `X-Robots-Tag: noindex` on any `*.vercel.app` host. With `PUBLIC_SITE_LIVE=true` robots.txt allows crawling and links `/sitemap.xml`.
> - Live-build guard: a live build fails on any unconfirmed shown fact, any shown claim without an approval record, Privacy/Terms text that differs from `docs/legal-source/`, and prints staff-name warnings (now 0).
> - Claims: every claim row carries Jithin's approval record (8 Dec: "Add the claims to the website. We will figure it out after live."), GLP-1 rows excepted (page OFF).
> - Privacy and Terms show the current live text word for word (dates kept: 1 May / 2 May 2026).
> - Confirm sheet `docs/confirm/facts-to-confirm.csv` (76 rows) + `npm run facts:apply` (dry run by default; REMOVE FROM SITE leaves an item out cleanly).
> - No home sample collection wording anywhere; no "Endocrine" tag in JSON-LD.
> - Staff names: all full names confirmed (0 warnings); two duplicate dietitian records retired (`removed: ["entry"]`), never built.
> - Evidence cards 3 across, blog video 16:9, phone bottom bar never covers content; 301s checked (no chains, no blanket 301 to /).
>
> **Flags:** `PUBLIC_SITE_LIVE` false · malayalam OFF · glp1 OFF · reportCheck OFF · tracking OFF (no consent banner, no tracker, no Cookie settings button).
>
> **What goes live (when PUBLIC_SITE_LIVE=true is set — Jithin's call):** the 38 pages of `dist/`, with only Privacy and Terms as legal pages; the facts as confirmed in the sheet; the approved claims.
> **What stays hidden:** the 7 legal pages with no live version (cookies, refunds, shipping, disclaimer, ai-use, grievance, accessibility — not built in a live build); Malayalam pages; GLP-1 page; report-check page; tracking; every doctor/dietitian page and card (consent off); the two retired records; draft-claims build and people preview (local only).
>
> **Before live:** Jithin fills `docs/confirm/facts-to-confirm.csv` → `npm run facts:apply -- <file> --write` → live build must print "go-live check passed".
> **Review after live:** lawyer — Privacy and Terms (`docs/confirm/claims-to-review-after-live.csv`, Lawyer rows); claim owners (Dr. Rakesh, Nirmal, lawyer) — the approved claims in the same CSV, including the amber "cure" warning sentence.
>
> **Tests:** `npm test` exit 0 at b2f9636 (unit 369, Playwright 826, people 150, switches-all 20, draft 185; link check 0 broken; noindex on all 38 pages).

## Assumptions
1. "Use the existing mechanism" = `removed: ["entry"]` (already used for 6 other collections); the reason goes in the existing `notes` field, so no new field.
2. Retired records keep the Task 15 name and source (allowed: "may keep the new name"); only `verified` and `confirm` were undone.
3. "Every built URL (normal, live, preview)" checked by building `e4d4d93` three ways in a scratch worktree (live with made-up facts); the preview-only URLs do not get a 301 (repo rule: a 301 must reach a page that exists) — question 1.
4. Guards (a)/(b) run in the normal, people-preview and every-switch builds; the live build was checked by grep in the dry run.
5. Base for the count comparison: the full run at `39df403` (follow-up 4).

## NOT done
- Task 17 (Jithin's filled facts sheet) — skipped, no file.
- Merge into main, PR on GitHub, Vercel / Phase 6, DNS, `PUBLIC_SITE_LIVE=true` — Jithin.
- Lawyer review of Privacy/Terms (after live); claims review after live (`docs/confirm/claims-to-review-after-live.csv`).
- Options 1–2 above (after live).

## Questions for Jithin
1. ~~Redirect for `/dietitians/mariyam.html` and `/dietitians/shabna.html`?~~ **CLOSED — Jithin, 8 Dec 2026: no redirect, now or later.** Both existed only in the local preview build, never on the normal or live site, so no public URL is lost.
2. Send the filled `facts-to-confirm.csv` path for Task 17 when ready. **Jithin will send it; until then work on this branch is stopped.**

---
# FIX-2 follow-up 6 — Task 18 (home hero picture), Task 19 (closed), Task 20 (shots + checks A/B) (8 Dec 2026)
**Status:** Task 18 done (hero picture as in the demo, temporary exception); Task 19 closed, no change; Task 20 shots pushed; full `npm test` exit 0 at `83e29ae`; dry run 0 blocking / 0 warnings; Task 17 (facts) still waits for Jithin's sheet. Stopped.

**Skills:** loaded: incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review, playwright-cli. Missing: none.

**Environment:** base `website/fix-2-golive-prep` @ `c7a3e42`, `git status` clean at start. Port 4322 free before every run (my preview servers stopped after each use); port 4321 in use by an `astro dev` this session did not start (Navaneeth's) — left alone. `PUBLIC_SITE_LIVE` false in committed config (set only as an env var in the dry run). Flags malayalam, glp1, reportCheck, tracking all `false` (unchanged).

## The exception (Jithin in chat, 8 Dec 2026)
"Use `design-source/demo-v16/img/banner.jpg` as the home hero — a TEMPORARY exception to the CLAUDE.md 'no AI faces / banner.jpg not allowed' rule and the design-source README note, until a real consented clinic photo replaces it." Light only. Copy from design-source only; nothing downloaded or generated. Food/* images stay banned.
- **CLAUDE.md: exception given in chat, CLAUDE.md not yet updated.** Line 109 still reads "`banner.jpg` and `food/*` from the demo are NOT allowed" (last CLAUDE.md commit `c6955eb`). Not edited by this session, as instructed. The review flags the risk: a later session reading CLAUDE.md could remove the hero → question 1.
- After-live list: row `image-hero-banner`, owner Jithin, page `/`, "Hero image banner.jpg is a demo image (possibly AI-generated) — replace with a real consented clinic photo (Jithin)".

## Commits (work branch `website/fix-2-golive-prep`, pushed)
| task | sha | message |
|---|---|---|
| 18 | `584294c` | feat: home hero picture as in the demo — banner.jpg by Jithin's temporary exception (Task 18) |
| 18 | `634c145` | feat: after-live list row for the hero image — replace banner.jpg with a real consented clinic photo (Jithin) |
| 18 full-run + review fix | `83e29ae` | test: hero exception in the no-photograph rule (home only); plain-alt and sizes checks read the page; converted demo doctor/food photos banned by name |
| 20 (shots branch) | `15b6415` | docs: website-fix-2 follow-up 6 screenshots |
| report | (this commit) | docs: FIX-2 follow-up 6 report |

## Files (full paths)
- `/home/navaneeth/sugarcare-website/src/assets/hero/banner.jpg` — new: a copy of `design-source/demo-v16/img/banner.jpg` (sha256 identical, 81,618 bytes, 1568×676 JPEG). Not shipped as-is: Astro converts it at build.
- `/home/navaneeth/sugarcare-website/src/pages/index.astro` — hero: `<div class="wrap hero-grid">` holding the unchanged text block and a new `.hero-img` with `<Picture>`; scoped CSS; header comment (the old "PHOTO SLOT … never the demo banner" comment replaced by the TEMPORARY note)
- `/home/navaneeth/sugarcare-website/src/data/copy.ts` — `hero.photoAlt` (one key, used only on home)
- `/home/navaneeth/sugarcare-website/scripts/claims-after-live.mjs` — `imageRows(homeHtml)`: the hero row, listed while the built home page shows the converted banner (gone by itself once a real photo replaces it)
- `/home/navaneeth/sugarcare-website/docs/confirm/claims-to-review-after-live.csv` — regenerated: 123 claim rows unchanged + 1 image row = 124 (`{"Dr. Rakesh":82,"Nirmal":21,"Lawyer":17,"Jithin":4}`)
- `/home/navaneeth/sugarcare-website/tests/home.spec.ts`, `/home/navaneeth/sugarcare-website/tests/pages.spec.ts`, `/home/navaneeth/sugarcare-website/tests/compliance.spec.ts`, `/home/navaneeth/sugarcare-website/tests/claims-after-live.test.ts`
- Not touched: `CLAUDE.md`, `vercel.json` (CSP `img-src 'self' data:` unchanged), `astro.config.mjs`, layouts, components, `src/styles/`, `public/`, any other page.

## Task 18 — the hero picture
| item | value |
|---|---|
| source | `design-source/demo-v16/img/banner.jpg`, 81,618 bytes, 1568×676 |
| built (`dist/_astro/banner.DeT_mme0_*`) | AVIF 720/1100/1568w = 8,438 / 14,913 / 25,809 B · WebP = 15,378 / 26,944 / 43,634 B · JPEG fallback = 25,304 / 48,685 / 81,617 B (re-encoded: not byte-identical to the source) |
| chosen in Chromium | 1440 (DPR 1): 1568w AVIF, 25.8 KB · 390 (DPR 1): 720w AVIF, 8.4 KB — limit 200 KB |
| `<img>` | `width="1568" height="676"`, `loading="eager"`, `fetchpriority="high"`, `decoding="async"` (Astro default), `sizes="(min-width: 1200px) 1206px, (min-width: 900px) calc((100vw - 96px) * 1.09), calc((100vw - 40px) * 2.04)"` — the frame shows about half the picture's width (cover crop), so sizes ask for ~2× the frame width and the browser never picks a file too small |
| alt | "A SugarCARE care team member going through a health plan with a patient and his daughter" (Jithin's words) |
| 1440 | demo grid from 900px: `minmax(0,1fr) minmax(0,1.15fr)`, gap 56px, centred; frame 591×520 at x 709 (right of the text); `aspect-ratio: 5/4.4`; `object-fit: cover; object-position: 76% 40%` (the demo's) |
| 390 | below the text, button, call line and trust row; full text-column width (350×308, inset 20px like the text); same aspect ratio and focus point (the three people in view) |
| card | `border-radius: var(--r-xl)` (20px, same as `Card.astro`), `border: 1px solid var(--sc-border)`, background `var(--tint-brand)` while loading, no shadow, no orange |
| hosts / CSP | every URL under `/_astro/`, same origin; no CSP or header change; csp spec 88 passed, csp-all 140 passed; link check 0 broken |

**Differences from the demo (on purpose, per the task):** the demo's corners are 32px with no border → `--r-xl` (20px) + `--sc-border`; on a phone the demo shows the picture edge to edge ABOVE the text → here it is below the text and buttons, inside the text column (the task's 390 rule). Text, button, call line and trust row: wording unchanged.

### Task 18 tests (expected | actual)
| check | expected | actual |
|---|---|---|
| new hero tests red first (`home.spec.ts`: picture/alt/formats/sizes/eager/priority/≤200 KB; layout 1440 + 390) | fail | 4 failed (no `.hero picture`, no `.hero-img`) |
| `pages.spec.ts` "converted banner only on home; demo files never as-is" red first | fail | failed: `withBanner` was `[]`, expected `['index.html']` |
| after-live row test red first | fail | 1 failed (no `image-hero-banner` row) |
| after code | pass | home + pages 47 passed; unit claims-after-live + legal-live 18/0 |
| **break:** drop `fetchpriority`, radius 32px and no border | fail | FAILED: `fetchpriority` "" ≠ "high"; radius "32px" ≠ "20px" (390 + 1440); restored |
| **break:** raw `banner.jpg` copied into `public/` | fail | FAILED: `zz-break.jpg = demo banner.jpg`; removed |
| full run at `634c145` (stopped early, see below) | — | **1 failed:** `compliance.spec.ts` "no photograph of anyone" — the B5 rule allowed no photo at all. Fixed in `83e29ae`: the converted banner as `<img>` on `/index.html` only |
| **break:** banner + demo doctor photo on `/about.html`, `sizes="100vw"` | fail | FAILED: compliance (`/about.html: /_astro/banner…jpg`, `/about.html: /_astro/rakesh…jpg`), pages (`about.html` has the banner), home (sizes, 390 + 1440); restored |
| **break:** only a demo doctor photo converted on `/about.html` | fail | FAILED: `_astro/rakesh.CAWFjOTD_CMM5o.webp` (new by-name check — re-encoded files escape the byte check); restored |

## Task 19 — dark rounded shape: closed, no change
Jithin, 8 Dec: a stitching artifact of a scroll-capture tool that repeats the fixed WhatsApp button (`.wa-float`, green pill, fixed bottom right on 1440; hidden at 390). A single full-page capture shows no dark pill (Task 20 shots).

## Task 20 — screenshots and checks A / B
**Shots:** branch `shots/website-fix-2` @ **`15b6415`** (pushed), folder `followup-6/`:
- `1440-light/home-top.png`, `1440-light/home-full.png` (14,137 px tall), `390-light/home-top.png`, `390-light/home-full.png` (22,876 px tall)
- `followup-6/steps.txt` — every step, the picture file each size chose, the frame position; README section added
- ONE Playwright full-page capture per size (no scroll-and-stitch), nothing hidden, light scheme, DPR 1. Taken at `634c145`; `83e29ae` changed tests only, so the pages are the same.
- The local `shots/website-fix-2` was 2 commits behind `origin` (follow-ups 2 and 3); fast-forwarded to `origin` before adding the worktree (`git branch -f`, no merge).

**Check A (carousel cards): accepted by Jithin as reported.** The site has 3 WhatsApp cards (Share your readings · Send your reports · Medicines at your door); the demo has 6. Left out on purpose: "Send a meal photo" (food photo banned; `docs/demo-parity.md` row 43, Jithin 6 Dec), "Tests without leaving home" (no home sample collection, Nirmal 13 Nov; removed in `646e0c3`), "Confirm your visit" (waits for the Malayalam switch and doctor consent, row 48).
**Check B ("Not sure which programme? Call us"): accepted.** On home (`src/pages/index.astro`) and `/programmes.html`, once on each built page.

## Full `npm test` at `83e29ae` — exit 0 (19:32:50 → 19:54:55, 22 min), vs follow-up 5 (`b2f9636`; `c7a3e42` was docs only)
| stage | b2f9636 | 83e29ae | why it changed |
|---|---|---|---|
| unit | 369 / 0 fail | **371** / 0 fail | +2: `imageRows` test, hero-row test (`tests/claims-after-live.test.ts`) |
| Playwright default (both sizes) | 826 passed, 455 skipped | **830** passed, 455 skipped | +4: two new hero tests × 2 sizes (`home.spec.ts`) |
| link check / noindex | 0 broken / 38 pages | 0 broken / 38 pages | same |
| gallery | 38 | 38 | same |
| people preview | 150 passed, 90 skipped | 150 / 90 | same |
| tracking | 39 | 39 | same |
| switches | 267 | 267 | same |
| csp-all | 140 | 140 | same (no new host; the picture is same-origin) |
| walks-all | 4 | 4 | same |
| switches-all | 20 passed, 18 skipped | 20 / 18 | same |
| draft | 185 | **189** | +4: `home.spec.ts` also runs in the draft build → the two hero tests × 2 sizes |

**0 failures in every stage.** The first full run at `634c145` was stopped after it showed 1 failure (compliance, above) so the one complete run is at the final code sha.

## Dry run (worktree `/tmp/facts-dryrun` at `83e29ae`, removed after; main checkout clean)
76 rows filled with made-up values (same rule as before), `facts:apply --write`, `PUBLIC_SITE_LIVE=true astro build` into a scratch folder (deleted):
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
19:55:10 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
19:55:10 [sugarcare-data-check] go-live check passed
19:55:12 [sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
19:55:12 [build] 38 page(s) built in 1.71s
19:55:12 [build] Complete!
```
**0 blocking lines, 0 warnings**, build exit 0. Live output: the banner only in `index.html`; retired ids: 0 files.

## Review (independent sub-agent, read-only, did not write the code) — on `c7a3e42..634c145`
Verdict "ready with fixes"; no critical finding. Confirmed: source sha256 = the demo file; CSS = the demo's grid, aspect ratio and focus point; radius/border/background from tokens, no shadow, no orange; alt exact; no CSP/header/host change; only the home page affected; after-live row byte-for-byte the script output, 123 claim rows unchanged.
- **Important 1:** CLAUDE.md still bans banner.jpg → a later session could remove the hero. **Not fixed here (must not edit CLAUDE.md)** → question 1.
- **Important 2:** the "not copied as-is" check is byte-exact only; a demo doctor/food photo imported through `astro:assets` would ship re-encoded and pass. **Fixed** (`83e29ae`): converted files banned by name (`rakesh|ajay|mimitha|appam…|fish-curry…`); break once done.
- **Minor:** the plain-alt regex tested the constant, not the page → **fixed** (reads the page's alt). `sizes` check accepted anything → **fixed** (must carry the 900px rule, never just `100vw`).
- Minor, not changed: `decoding="async"` on the hero (Astro default; harmless with `fetchpriority=high`). Source only 676 px tall → a little soft on 2× screens at 1440 (the demo has the same limit) → the real photo should be at least ~1,100 px tall (question 2). The alt says "care team member" about a picture that may be AI-generated (Jithin's words; covered by the after-live row) → question 3. Indentation of the two hero `div`s (cosmetic). No shot between 600 and 900 px (layout tests cover 390 and 1440; the mobile spec checks 360–430 + landscape for overflow).
- The review fix `83e29ae` (tests only) was not given to a second review agent; it was checked by break-once and the full run.

## Assumptions
1. "Full width" at 390 = the full width of the text column (inset 20px, like the text), not edge to edge — the card keeps the same rounded border at both sizes.
2. Card border/shadow "from existing tokens" = `--sc-border` 1px, no shadow (the site's cards get depth from borders); loading background `--tint-brand`.
3. The after-live row's status uses the list's LIVE value (the CSV's status column allows only the two values); `claim_text_EN` names the picture, since it is not a claim.
4. The hero row disappears from the list by itself once the home page no longer shows the converted banner (a real photo has another file name).
5. Shots taken at `634c145` stand for `83e29ae` (tests-only change since).

## NOT done
- Task 17 (Jithin's filled facts sheet) — waiting for the file; facts untouched.
- A real, consented clinic photo (Jithin) — then remove `src/assets/hero/banner.jpg`, the compliance exception and the after-live row.
- CLAUDE.md image rule update — Jithin.
- Merge into main, PR on GitHub, Vercel / Phase 6, DNS, `PUBLIC_SITE_LIVE=true` — Jithin.

## Questions for Jithin
1. CLAUDE.md line 109 still says banner.jpg is not allowed. Please add the temporary hero exception there before the merge, so a later session does not undo it.
2. For the real photo: landscape, at least ~1,600 × 1,100 px, people on the right half (the frame crops to the right of centre). OK as the brief?
3. The alt calls the person "a SugarCARE care team member" while the picture may be AI-generated. Keep it until the real photo arrives (your words), or use neutral words such as "A care team member going through a health plan with a patient and his daughter"?
4. Task 17: send the filled `facts-to-confirm.csv` path when ready.

---
# FIX-2 follow-up 6b — Jithin's answers to follow-up 6 (8 Dec 2026)
**Status:** CLAUDE.md exception added; hero alt changed; checks green; pushed `website/fix-2-golive-prep`. Task 17 (facts) still parked. Stopped.

**Skills:** as follow-up 6 (loaded, none missing). **Environment:** base `e0cd67b`, `git status` clean, branch equal to `origin`; ports 4321/4322 free.

## Answers and what was done
| # | Jithin's answer | done |
|---|---|---|
| 1 | Add the exception to CLAUDE.md, exactly the given line, under Images; change nothing else | `2be9cdb`: one added line (+1 / −0), an indented sub-bullet directly under **Images**, text exactly as given. The parent rule line is unchanged. (`design-source/README.md` still says "DO NOT use" banner.jpg — not touched; only CLAUDE.md was asked.) |
| 2 | Photo brief OK; add written consent from everyone in the photo; no patients without a signed photo consent | Brief for the real hero photo: landscape, at least ~1,600 × 1,100 px, people on the right half; **written consent from everyone in the photo; no patient in it without a signed photo consent**. |
| 3 | Alt → "A health worker going through a health plan with an older man and his daughter"; update the alt test | `0da4fe8`: `src/data/copy.ts` (`hero.photoAlt`) and `tests/home.spec.ts` (`HERO_ALT`); the plain-alt check now also bans "SugarCARE" and "patient" |
| 4 | Facts sheet still waiting | Task 17 parked; facts untouched |

## Commits (pushed)
| sha | message |
|---|---|
| `0da4fe8` | fix: hero alt in neutral words — 'A health worker going through a health plan with an older man and his daughter' (Jithin, 8 Dec 2026) |
| `2be9cdb` | docs: CLAUDE.md — banner.jpg allowed as the home hero only, until a real consented clinic photo (Jithin, 8 Dec 2026) |
| (this commit) | docs: FIX-2 follow-up 6b report |

## Tests (as agreed: hero + compliance specs and unit tests, not the full suite — text only changed)
| check | expected | actual |
|---|---|---|
| alt test with the new words, red first | fail | 2 failed (390 + 1440): received the old alt |
| build + `home.spec.ts` + `compliance.spec.ts` | pass | 23 passed, 7 skipped; built `dist/index.html` alt = the new words |
| `npm run test:unit` | pass | 371 / 0 fail |
| **break:** old alt put back in `copy.ts` | fail | FAILED (390 + 1440): received "A SugarCARE care team member…"; restored, rebuilt |

## Review (independent sub-agent, read-only) — on `e0cd67b..2be9cdb`
Verdict **ready**; no critical or important finding. CLAUDE.md: exactly one line, text exact, sub-bullet under Images = "under Images". Old alt gone from `src/`, `tests/`, `scripts/`, `docs/confirm/` (kept only in this report as history); the after-live row has no alt in it, so unchanged. Only 3 files changed. Minor, not changed: the banned words `cure`/`best`/`revers` in the alt check have no word boundaries (a future alt like "secure" would fail) — not an issue with today's alt.

## NOT done
- Task 17 (facts sheet) — waiting for Jithin. Real consented hero photo (brief above). Merge, deploy, `PUBLIC_SITE_LIVE=true` — Jithin.
