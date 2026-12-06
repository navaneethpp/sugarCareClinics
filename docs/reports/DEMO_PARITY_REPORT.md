Skills: LOADED — none through the Skill tool; I followed the practices of incremental-implementation, test-driven-development (failing test first, one commit per section), verification-before-completion and git-workflow from CLAUDE.md and did not formally load them. MISSING / not loaded: systematic-debugging, dmpro-build-safety, requesting-code-review (an independent sub-agent did the review instead), frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, ux-copy, design-critique, playwright-cli, planning-and-task-breakdown, sugarcare-marketing-compliance.

# Demo parity report — demo v16 vs the built site (6 Dec 2026)

## Branches
- Work branch `website/demo-parity` (from `a318ad3`; `origin/website/phase-5-qa` = a318ad3 and `origin/main` = e2526f9 confirmed). Pushed only to `website/demo-parity` and `shots/website-demo-parity`.
- Auto session branch `claude/eloquent-ramanujan-odluey`: still at e2526f9, nothing was ever on it.
- Shots branch `shots/website-demo-parity` (orphan), commit `93a7851` "docs: website-demo-parity screenshots".

## Commits (a318ad3..HEAD)
| sha | message |
|---|---|
| f32021d | docs: demo parity audit (Part A) — 165 rows |
| 9e11855 | feat: home — Modern medicine, backed by evidence (no "cure" warning) |
| e76ed48 | feat: home — 3-circle CKM diagram |
| 41fd3d8 | feat: home — Kerala plate section |
| 45b3f75 | feat: home — Meet your care team (consent only) and Why we started |
| 4679cd3 | feat: home — ‹ › buttons on chats and videos |
| 93e480f | feat: blog — matta rice and HbA1c articles |
| 6901554 | feat: Metabolic Health Check — ‹ › buttons |
| 8d19f30 | test: parity — home order and counts, footer links resolve |
| cd17e79 | test: parity — tap-only walk |
| 12820a2 | docs: claims-to-review and data-to-confirm rows |
| 8df7da0 | docs: demo parity audit updated after Part B |
| 0ced5db, de7e9f7 | chore: screenshots-parity script |
| 746b27e | fix: review findings |
| (last) | docs: this report |

## Row counts (docs/demo-parity.md, 170 rows)
| Status | Part A (f32021d, 165 rows) | Now |
|---|---|---|
| Same | 84 | 83 |
| Missing | 20 | 0 |
| Missing → added | 0 | 16 |
| Different on purpose | 43 | 49 |
| Different, not decided | 18 | 22 |

(Four Missing rows were reclassified as decisions: hero 60,000+, online-consultation terms ×2, Rakesh page videos → DD7. Rows were also added for review findings.)

## Missing → added
| Item | Commit |
|---|---|
| Evidence section (heading, lead, 3 tiles) | 9e11855 |
| 3-circle diagram | e76ed48 |
| Kerala plate drawing, heading, legend | 41fd3d8 |
| Care team (Doctors / dietitians, See all buttons; consent-only cards, empty-state line) | 45b3f75 |
| Why we started + Read our story | 45b3f75 |
| ‹ › on chat row and home video row | 4679cd3 |
| ‹ › on Metabolic Health Check video row | 6901554 |
| Articles: matta rice, HbA1c (+ video), 4 cards on home and blog | 93e480f |

## Needs decision for Jithin (nothing changed)
| Demo item | Site shows | Suggested pick |
|---|---|---|
| Hero "60,000+ patients in Kerala" | not on the hero (still on Our story, unverified) | keep off until Nirmal gives a source |
| Evidence amber warning ("…promises to cure diabetes…") | section without it | keep out; Dr. Rakesh + lawyer write a version without "cure" |
| Meal-photo chat; Malayalam-reply chat | 4 chats of the demo's 6 | meal photo when a licensed photo exists; Malayalam chat when the switch goes ON |
| Patient quote "HbA1c from 11 to 6 in one year" | not shown | only with consent on record and lawyer sign-off |
| HbA1c readings (5.7 / 6.4 / 6.5 %) | article without the list and its heading | allow these reference ranges in the "no % figures" check, or keep out |
| Matta-rice photo (food/* licence) | article without picture | keep out until the licence is confirmed |
| Online consultation terms page | no page, no footer link (Navaneeth 4 Dec: not a page) | build it only with lawyer sign-off |
| Phone action bar vs floating buttons, call-line hours, Backers cards, GLP-1 first-check wizard, "Articles reviewed by Dr. Rakesh", sitemap draft label, news summaries naming people, cookie banner design | see rows in docs/demo-parity.md | as listed there |

Prompt said "6 chats" on the home page: the site has 4 (see above); the parity test pins 4 with a comment.

## Tests vs baseline (npm test, exit 0; NEW failures 0)
| Check | Baseline | Now |
|---|---|---|
| unit | 228 | 228 |
| Playwright | 685 | 759 passed (+74 new: parity, posts) |
| links | 0 broken / 36 pages | 0 broken / 38 pages; noindex on all 38 |
| gallery | 38 | 38 |
| people | 92 | 92 |
| tracking ON | 39 | 39 |
| switches ON | 257 | 267 (two new post pages) |
| headers/CSP | 140 | 144 |
| walks | 4 | 4 (+ the new parity tap-only walk in the main run) |
| switches/compliance | 15 | 15 |
After the review fixes I re-ran unit, links, walks, CSP, switches and the affected Playwright files: all green.

Break-once checks: parity "section order" test fails when the care-team section is removed; the tap-only walk fails when a `page.goto` is inserted mid-walk; the Metabolic Health Check ‹ › test fails without its RowNav; each new test was red before its feature.
Parity tests: home order and counts (10 clinics, 8 tiles, 4 programmes, 4 chats, 6 news, 4 articles, 8 videos, 11 questions; 11 news-page items), every footer link resolves, ‹ › behaviour (phone and desktop), no-JS state, the two articles, the walk.

## Review (independent sub-agent, read-only)
No blockers. Fixed in 746b27e: RowNav lost focus at the row end (now aria-disabled); two tests that could pass vacuously (now check the key handler and both rows without script); 5 missing claims rows; "trusted hospitals" finding now lists the home page; card step uses the real card width; care-team card headings h4; audit rows for the Backed-by lead, footer Care column, draft labels, HbA1c heading. Not done: cross-check of a post's `video` id against src/data/videos.ts at data-check time (an unknown id fails the build at render, not in validate-data).
Reviewer also noted: plate illustration uses food colours incl. orange-ish fills copied from the demo (SVG attributes, not brand orange tokens) — a deliberate exception.

## New rows
- claims-to-review: evidence copy (4), plate (5), why-we-started (1), matta-rice (7), HbA1c (4).
- data-to-confirm: section "Demo parity — decisions", 9 rows.

## Screenshots
Branch `shots/website-demo-parity`, commit 93a7851: `key/` (home full page 390 and 1440), `390-light/` and `1440-light/` (home, Metabolic Health Check, blog, both new articles), `pairs/` (demo vs site per home section at 1440). Pairs for "how" (food photo) and "team" (doctor photos without consent) are site-only. The demo was opened as a local file with every outside request blocked.

## Assumptions
- The demo's ‹ › on chats steps one card; video rows step 0.8 of the row.
- Buttons are hidden until script runs, so no dead buttons.
- The care-team empty-state reuses the /doctors.html and /dietitians.html lines.
- Plate legend dots use the picture's colours via CSS classes (no inline style).

## NOT done
Everything in "Needs decision"; validate-data cross-check for post videos; Malayalam versions of the new sections (ml.ts not extended; switch OFF); no PR, no merge; claims are all `approved: false`.

## What Navaneeth sends back
`git diff --stat a318ad3 HEAD`, this report, docs/demo-parity.md, and the `key/` shots from the shots branch.
