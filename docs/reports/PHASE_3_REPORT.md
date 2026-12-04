# Phase 3 report — trust, content and legal pages

Date: 4 December 2026. Site stays hidden (`PUBLIC_SITE_LIVE=false`). Not merged, not deployed, no vercel.

**Skills:** loaded — incremental-implementation, systematic-debugging, test-driven-development,
verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review,
planning-and-task-breakdown, frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks,
design:accessibility-review, design:design-critique, design:ux-copy, sugarcare-marketing-compliance, playwright-cli.
Missing: none. ("accessibility-review" loaded as `design:accessibility-review`; "ux-copy" as `design:ux-copy`.)

## Branches and shas
| What | Value |
|---|---|
| Base | `a1dc1d3` (main, tag `phase-2-done`) |
| Work branch | `phase-3-content`: code tip `6b49794`; the tip is the report commit on top of it (sha in the chat summary) |
| Screenshots branch | `shots/phase-3` (orphan), commit `33c055b`, taken from `6b49794` |
| Worktrees | `~/sugarcare-phase-3` (work), `~/shots-phase-3` (shots). Scratch worktrees in /tmp removed. |

Commits (oldest first): b934b71 plan · c811365 SHOTS_DIR · 2b6ab3a data + guard · 769eff3 online-consult link ·
835bead news / Our story / About · 12a1084 blog · b2b121c to-confirm rows · 9976b7c legal + contact + sitemap ·
e9e8af1 home strips + url-map · 8bd15c0 compliance tests + walks + guard lines · 37fffde privacy wording (UX pass) ·
d86b398 screenshot lists · 7b683a6 progress · 4fca633 guard: courts / refunds / delivery (review) ·
6bbd683 review fixes · 8d931b5 design pass (PedalStart card, Draft wording) · 6b49794 PedalStart card layout.

## Files changed (a1dc1d3..6b49794: 91 files, +2737 / −93)
- **Pages (new):** `src/pages/` our-story, about, in-the-news, blog, blog/[slug], terms, privacy, refunds, shipping,
  disclaimer, ai-use, grievance, accessibility, contact, sitemap. **Changed:** index (news + blog strips).
- **Components (new):** NewsStrip, BlogStrip, PostCard, ContactStrip, ExternalLink, LegalPage. **Changed:** NewsCard
  (stretched link, accessible name), Notice (class prop).
- **Data / content:** `src/content/news` (11), `team` (2), `backers` (5), `posts` (2); `src/data/legal.ts`,
  `legal-text.ts` (new); `copy.ts`, `site.ts`, `nav.ts` (footer "Online consultation"); `public/img/backers/pedalstart.png`.
- **Lib:** news.ts, trust.ts, blog.ts, inline.ts (new); content.ts, jsonld.ts, schemas.ts, go-live.ts; content.config.ts;
  astro.config.mjs (guard + to-confirm get legal pages).
- **Scripts:** screenshots.mjs (SHOTS_DIR, Phase 3 lists), lib/shots-dir.mjs, to-confirm.mjs, claims-to-review.mjs.
- **Tests (new):** content-pages.spec.ts, news / trust / blog / shots-dir unit tests, fixtures (backers, team, post).
  **Changed:** pages, home, walks, gallery, people-preview specs; go-live, go-live-build, jsonld, schemas, to-confirm tests;
  `tests/pending-links.txt` (now `/cookies.html` only).
- **Docs:** url-map.csv (`/our-team.html`, `/stories.html` parked), data-to-confirm.md and claims-to-review.md
  (generated), PHASE_3_PLAN.md, PHASE_3_PROGRESS.md, this report.

## Tests — new failures vs base (only NEW failures count)
| Suite | Base a1dc1d3 | Branch 7b683a6 (in tree) | Fresh clone 6b49794 (`npm ci && npm test`) | New failures |
|---|---|---|---|---|
| Unit (`node --test`) | 145 pass, 0 fail | 185 pass, 0 fail | 186 pass, 0 fail | 0 |
| Playwright (main) | 281 passed, 170 skipped | 436 passed, 223 skipped, 0 failed | 437 passed, 224 skipped, 0 failed | 0 |
| Link check | 0 broken (16 pending pages) | 0 broken (1 pending: /cookies.html) | 0 broken (1 pending: /cookies.html) | 0 |
| Gallery (`INCLUDE_GALLERY=1`) | 38 passed | 38 passed | 38 passed | 0 |
| People preview (`PREVIEW_ALL_PEOPLE=1`) | 90 passed | 92 passed | 92 passed (EXIT 0, 9 m 13 s) | 0 |

First full run on the 3.5 work: walk 4 (Phase 2) failed in both projects — its list of live header/footer links
predated Phase 3 (the company, blog and legal links are now live). Cause found, list updated in 8bd15c0; every later run green.
Base suite ran in a scratch worktree of a1dc1d3 (removed). The full suite ran only when no other session's suite was running.

What the new tests cover: one h1 / lang / landmarks / noindex / ends with a way to book on every new page; 0 broken
links; news 11 / strip 6 / strip 6 with accessible names "Read the article on X (opens in a new tab)"; numbers
allow-list (only 60,000+; 40,000 and three clinics only inside the dated note); consent normal vs preview (team, backers,
doctors — whole build incl. JSON-LD, sitemap); blog (Organization author, BreadcrumbList, no reviewer, no date, both
heading states in unit tests); legal (Draft notice amber with the word, Last updated, hidden blanks, no placeholders, no
OFF-switch text); banned words incl. "fully / completely control"; AI wording; no Malayalam letters; banned images; no
third-party requests; axe, 14 px / 44 px, sideways scroll, action bar and float sweeps at 360 / 390 / 1440 and 844×390
(existing sweeps now include every new page); sitemap.html = sitemap.xml; url-map parked rows; go-live guard (unit + live build).

### Break-once (scratch worktree of the tip, removed after; working tree never edited)
| # | Break | Test that failed |
|---|---|---|
| 1 | `teamShown` ignores consent | trust.test.ts (1 fail) + content-pages "our story … no team without consent" |
| 2 | `when()` prints lines with empty facts | content-pages "legal: lines with an empty company fact are hidden" |
| 3 | "fully control" + "40,000 patients" in the Our story lead | pages "no banned word" + content-pages "/our-story.html numbers" |
| 4 | blog heading always "From our doctors and dietitians" | blog.test.ts (1 fail) |
| 5 | guard skips unreviewed legal pages | go-live.test.ts + go-live-build.test.mjs (2 fail) |
| 6 | patient count empty and the card guard removed | content-pages "our story" |
| 7 | a backer without consent named in the Our story lead | pages "no name or title of a team member or a backer without consent" |
| 8 | PedalStart card styles from before the design fix | content-pages "our story" (icon beside the domain) |

## Click-through (tapping only; the first page is the only typed URL) — tests/walks.spec.ts, both 390 and 1440
| Walk | Path | Result |
|---|---|---|
| P3-1 | Home → See all news coverage → In the news → Read the article on Entrackr (new tab, stubbed) | pass; site stays open in its own tab |
| P3-2 | Home → Our story (footer) → PedalStart (new tab, stubbed) → Contact us (investors) → Call | pass; tel link |
| P3-3 | Home → blog card → post → More articles → Blog → Book a visit → Clinics | pass |
| P3-4 | Home → Privacy policy (footer) → Grievance officer → WhatsApp (contact strip); Sitemap → Terms | pass; wa.me link |
| P2-4 (updated) | every live header and footer link (24) opens a real page with one h1; back home by the logo | pass |

## Review and checks
**Independent review sub-agent** (read-only, base a1dc1d3, head 7b683a6): no critical findings. Verdict "with fixes".
- Fixed: empty patient count left a blank card (6bbd683); go-live guard did not block on blank courts' city, refund
  and delivery terms (4fca633); whole-build consent scan did not cover team members and people backers (6bbd683);
  journalist email link had no empty guard; contact said "contact our Grievance officer" (none named yet); schemas
  comment promised `[text](/path)` links.
- Not changed, noted: Our story jumps h1 → h3 for the story cards (axe "moderate", same as demo); a month-only news date
  sorts below dated items of the same month; WhatsApp links open in the same tab (Phase 2 pattern); the guard does not
  check a reviewer's own verification (no reviewer is shown yet); "Online consultation" sits in the footer's Legal column
  (decision 4).
- For Jithin / Navaneeth: `parked` for `/our-team.html` and `/stories.html` (the brief asked for it; it is not keep or
  301); "Article by our co-founder" names a role, not a person (decision 3) — the new consent test treats "Co-founder"
  as a shared role.

**/security-review: not run.** This phase changes a static, hidden marketing site only: no backend, API, auth, roles,
database, migrations, forms, cookies, secrets or patient data, and no third-party requests (tested). The rule's target
(DM Pro) is not touched. Secrets: none seen in any output.

**UX pass (sugarcare-ux-checks), 4 personas** — son in the Gulf (390), investor / journalist (1440), patient of 64
with a billing complaint (390), wife of a new patient (390). Findings, most severe first:
- [2] Privacy › withdraw consent — said "write to our Grievance officer" with no officer email (B24, C9) → fixed (37fffde).
- [2] Gulf post — "Can I pay from abroad?" has no answer anywhere (B24) → question for Nirmal (Phase 4).
- [2] Our story › Investors — no investor email yet, "Contact us" goes to /contact.html (decision) → data-to-confirm.
- [1] Current clinic count not shown (numbers rule, by decision); [1] no Malayalam (switch OFF); [1] CKM post has no
  link to Pricing; [1] no press kit.
- B16 / B17 / B25 / B27: no forms, dates, filters or saves on these pages — not applicable. B28: every new page is
  reached by tapping (walks). B26 (demo diff): see "Assumptions" and "Left out" below.
Checked: A, B1–B6, B24, B26, B28, C2–C9, D (messages, empty states). Skipped (no such UI): B7–B23, B25, B27.

**Marketing compliance (per page):**
| Page | Verdict | Why |
|---|---|---|
| Home strips, In the news, Blog list, Contact, Sitemap | CLEAR | no claims beyond the dated note; old numbers only inside it |
| Our story | CAUTION | "about twice India's average" needs a source (claims row, Dr. Rakesh); 60,000+ to verify |
| About | CAUTION | "licensed pharmacy" — licence to confirm (Nirmal) |
| Post: Diabetes, BP and kidneys | CAUTION | clinical statements → Dr. Rakesh sign-off; no medicine names; disclaimer present |
| Post: Gulf parents | CAUTION | "delivers in Kerala" — areas to confirm (Nirmal) |
| Legal ×8 | CAUTION (Draft) | promises (24 h / 15 days, logs one year, never used for ads) are claims rows; AI page: a doctor decides and signs |
No cure / reversal / diabetes-free / guaranteed / best / No. 1 / fully-control, no medicine or brand names, no kg / %
promises, no before/after, no testimonials, no competitor names (tests).

**Design critique (sugarcare-design) and accessibility review:**
- Fixed: PedalStart card — its styles never applied (the link comes from ExternalLink, outside Our story's scope), so
  the new-tab icon wrapped onto its own line; now logo row, then domain + icon centred (8d931b5, 6b49794; test added).
- Fixed: Draft notice read "DRAFT / Draft — for lawyer review"; now "DRAFT / For lawyer review. This page may change."
- Kept: white-dominant, orange only on the wordmark and 2.5 px rules; amber notes with a word ("Note", "Draft");
  initials, no photos; 14 px text and 44 px taps (sweeps); focus outline on stretched cards (:focus-within).
- Minor, not changed: on a phone the post breadcrumb wraps the long title under the chevron; the post kicker is ink on
  the page but purple on the card.
- a11y: axe clean (serious / critical) on every page at 390 and 1440; one h1; landmarks; link names say where they go
  ("Read the article on X (opens in a new tab)"); amber notes have role note and a text label; no colour-only meaning.

## Screenshots
Branch `shots/phase-3`, commit `33c055b` (from `6b49794`): `key/` (19 shots + steps.txt), `390-light/` and
`1440-light/` (17 pages each + steps.txt), README "Facts from demo v16, unverified; no patient data."
`key/our-story-team-preview-390.png` is the local review build (PREVIEW_ALL_PEOPLE=1, red bar, names of two people
without consent, initials) — same practice as Phase 2's doctor-profile preview shot; it is never in a normal build.
It was taken at 6bbd683 (the team section did not change after).

## Neon / migrations
None. Static site; no database.

## Assumptions (please confirm or correct)
1. In the news (full page) is sorted newest first; same-day items keep the demo order → BioVoice and Startup Researcher
   (10 Feb) now come before Entrackr (9 Feb). The strip of 6 equals the demo's 6.
2. Links inside demo sentences moved to a row of 44 px links under the paragraph (the tap rule fails on a link in a sentence).
3. New words: investors lead ("Would you like to invest in SugarCARE, or work with us as a partner? We would like to hear
   from you."), team title "Our team", privacy "This website" line, grievance "How to raise a complaint" steps,
   accessibility "What we check", ai-use "Your doctor decides", privacy "…or tell us on a call", contact "How to raise a complaint".
4. Shipping keeps the generic "prescribed medicines from our licensed pharmacy" line; no medicine names, no GLP-1;
   areas, time and charges blank and hidden.
5. Contact and Sitemap have no Draft notice (information pages, not legal text).
6. About's CMO line appears only when team entry `rakesh-kr` has consent.
7. Blog: /blog.html h1 "Articles from our care team"; the home strip says "From the SugarCARE care team" until every post
   is signed off with a consented reviewer.
8. "Co-founder" (Nirmal's team title) is a shared role, so "Article by our co-founder" is allowed (decision 3).
9. The go-live guard now also needs courts' city, all three refund terms and all three delivery terms filled.
10. "Kerala's diabetes rate is about twice India's average" kept from the demo, as a claims row for Dr. Rakesh.

## Left out (switches OFF, rules or decisions)
Report check / upload lines (privacy retention, AI report-check bullet, "If AI can't read…"); cookie-consent wording
(cookie policy page waits for Phase 4); tracking pixel; GLP-1 and every medicine or brand name; Malayalam lines and
letters; patient stories (disclaimer) and testimonials; the demo's "Why we started" home section (patient quote with an
outcome number); YouTube videos (Phase 4); the investor form (no forms); team names (consent false); people backers
(Viren Shetty; founders of Supertails, Agrizy, Cautio); names inside news summaries; blog posts 2 and 3 (Matta rice,
HbA1c) — decision 1.

**Numbers left out:** clinic counts and doctor counts (only "three clinics" inside the dated news note); every patient
count except 60,000+ ("40,000" only inside the dated note); outcome numbers (HbA1c, %, kg); refund days and amounts,
appointment notice hours, delivery time and charges (blank, hidden).

## data-to-confirm (generated by the build) — Phase 3 rows
Legal pages 8 (lawyer review); company facts 15 empty (CIN, GSTIN, registered office, pharmacy licence, grievance
officer name / email / phone, courts' city, 3 refund terms, 3 delivery terms — Nirmal, wording: lawyer; investor and
partner email — Jithin) and 60,000+ unverified (Jithin); news 11 × 2 unverified (link and summary — Jithin); team 2
(consent + verify); backers 5 (PedalStart: verify + logo and link OK — Jithin; 4 people: consent / names); blog posts
2 × (1 unverified + 4 empty: sign-off, reviewer, reviewed-on, published date — Dr. Rakesh). Total rows in the file: 269. Claims list: every Phase 3 claim is on
`docs/claims-to-review.md` (Dr. Rakesh for health, Nirmal for business terms, lawyer for legal wording).

## Not done
- Not merged, not deployed, PUBLIC_SITE_LIVE never set outside a test. Phase 4 not started.
- Cookie policy page (/cookies.html, still on the pending list) and YouTube videos — Phase 4 (decision).
- Every fact in data-to-confirm.md is still empty or unverified; the live build would list them all (guard tested).
- Nothing checked by a native Malayalam reader (no Malayalam on these pages).
- Real screen-reader run (VoiceOver / NVDA) not done; axe + manual name checks only.
- Re-running `npm run urlmap` would reset the two "parked" rows; the url-map test would then fail (by design).

## For Navaneeth to upload to Drive › 15 Navaneeth
1. `docs/reports/PHASE_3_REPORT.md` (this file)
2. `docs/reports/PHASE_3_PLAN.md` and `docs/reports/PHASE_3_PROGRESS.md`
3. `docs/data-to-confirm.md` (facts to fill, with who confirms)
4. `docs/claims-to-review.md` (claims for Dr. Rakesh / Nirmal / lawyer)
5. `docs/url-map.csv`
6. Branch `shots/phase-3`: `README.md`, `key/` (with steps.txt), `390-light/`, `1440-light/`
