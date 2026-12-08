# FIX-2 report — go-live prep (Jithin, 8 Dec 2026)

**Status:** Tasks 1–6 and Task 8 DONE. **Task 7 (legal pages = live text) NOT DONE — blocked: the live site is blocked by the proxy, and the text that was meant to be pasted never arrived** (see "Task 7" below). `PUBLIC_SITE_LIVE` is still false; no vercel, no DNS, no analytics, no go-live.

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
