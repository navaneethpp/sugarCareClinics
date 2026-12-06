# FIX 1 report — Phase 5 + demo parity (Jithin, 6 Dec 2026)

**Skills:** all 16 LOADED via the Skill tool (incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety, requesting-code-review, playwright-cli, sugarcare-design, sugarcare-ux-checks, accessibility-review, sugarcare-marketing-compliance, planning-and-task-breakdown, design-critique, ux-copy, frontend-ui-engineering). MISSING: none. `/security-review` as a skill failed to start (its shell hook needs `origin/HEAD`, absent here); I did the review by hand on the diff (see Review).

## Branches
- Work: `website/fix-1-parity` (from `origin/website/demo-parity` a6f0b1d). Shots: `shots/website-fix-1` (orphan; d713e88, f7379c7). Auto branch of this session: `claude/eloquent-ramanujan-odluey`.
- Plan: T1–T9 in order, one commit each, red first. `tasks/plan.md` has 0 unchecked tasks and `tasks/todo.md` does not exist; neither touched.

## Commits (work branch)
| Task | sha | What | Main files |
|---|---|---|---|
| T1 | 250dd6e | CLAUDE.md push rule; "cure" Never line documents the one exception | CLAUDE.md |
| T2 | f5bd08f | 301s `/our-team.html`→`/our-story.html`, `/stories.html`→`/blog.html`, `/partner.html`→`/our-story.html`; out of pending-redirects | vercel.json, tests/vercel-headers.test.mjs, tests/pending-redirects.txt |
| T3 | e49613e | Hero "60,000+ patients in Kerala" (number from site.ts), claims + findings rows | index.astro, copy.ts, claims-to-review.mjs, compliance-findings.mjs |
| T4 | e1ffa8a | Amber warning (Notice), exact-sentence "cure" allow-list; claims row (Dr. Rakesh + lawyer, fallback wording) | index.astro, copy.ts, tests/helpers/allow-list.ts, tests/allow-list.test.ts, pages.spec, compliance.spec |
| T5 | c3952c0 | HbA1c "How it is usually read" + 3 readings; exact-line % allow-list, that post only | content/posts/hba1c.json, allow-list.ts, content-pages.spec |
| T6 | 4df96eb | Home care-team section built only when someone has consent | HomeTeam.astro, parity.spec, home.spec, package.json |
| T7 | 2fa9dfa | content-pages: no global `/3-month/g`; image check = "has a video block" | content-pages.spec |
| T8 | 451750d | validate-data: each post's video id must be in videos.ts | schemas.ts, schemas.test.ts |
| T9 | d91035c | demo-parity rows, DD14, regenerated claims + data-to-confirm | docs/, scripts/to-confirm.mjs |
| walk | 238bd43 | Tap-only walk test (home → HbA1c → back by logo; hero call + WhatsApp) | parity.spec |

## Tests, baseline vs now (`npm test`, exit 0)
| Check | Base (a6f0b1d) | Now |
|---|---|---|
| Unit | 228 | 244 |
| Playwright (both sizes) | 759 | 765 |
| Link check | 0 broken | 0 broken, 38 pages |
| Gallery | 38 | 38 |
| People (PREVIEW_ALL_PEOPLE) | 92 | 146 (parity.spec now in this run) |
| Tracking / switches / CSP / walks / switches+compliance | 39 / 267 / 144 / 4 / 15 | same |

The full run was done on the tree up to T9; the walk-test commit (238bd43) was added after it and only that spec was re-run. Run `npm test` once more after merge.

## Break-once (rule broken on purpose, then restored)
| Rule | Test | Failed when broken |
|---|---|---|
| 301s | vercel-headers.test.mjs | yes — a redirect removed |
| Hero number | home.spec / parity.spec | yes (red before the change) |
| "cure" only in the one sentence | pages.spec + compliance.spec | yes — "cures", and "Our plan can cure you." in another sentence |
| One letter changed | allow-list.test.ts | yes |
| % only in the 3 HbA1c lines | content-pages + pages.spec | yes — readings in another post; 5.7→5.8 in the HbA1c post |
| Care team hidden | parity.spec (normal + PREVIEW) | yes — `show=false` fails 4 PREVIEW tests; the normal-build tests were red before |
| No bare "3-month" | content-pages | yes — in another post's description |
| Video id exists | schemas.test.ts + build data check | yes — `what-is-hba1cc` fails with slug and id |

## Parity rows
| Row | Before | After |
|---|---|---|
| 19 hero 60,000+ | Different, not decided | Missing → added (e49613e) |
| 41 amber warning | Different, not decided | Missing → added (e1ffa8a) |
| 63 care team › Doctors | Missing → added, "coming soon" line | whole section absent until consent (4df96eb) |
| 64 care team › dietitians | same | same |
| 115 HbA1c readings | Different, not decided | Missing → added (c3952c0) |
Table now: Same 83, Missing 0, Missing → added 19, Different on purpose 68, Not decided 0 (170). DD14 applied to 22 picks.

## Verified
- "Example chats with made-up names." is shown on the home page (1 match in dist/index.html). Unchanged: "Remission..." name, "Most chosen", "single visit, then silence". GLP-1 untouched. No new photos, quotes or backer cards.
- Screenshots on the shots branch, opened and checked: amber note amber (not orange) at 390 and 1440; hero row shows 60,000+, Doctor-led, Evidence-based; HbA1c shows heading + 3 bullets.
- Tap-only walk passes (2 navigations; hero `tel:` link and WhatsApp link present).
- Nothing links to `#home-team` (test).

## Review
- Independent read-only reviewer: no Critical or Important findings; asked to look for loosened assertions and wider allow-lists, found none. Minors: stale header comments (tests/home.spec.ts, index.astro); the allow-list matches whole sentences by whitespace boundary; the "3 li" count self-adjusts with the data.
- Security review by hand on `a6f0b1d..HEAD`: no secrets, no inline script/style, no `set:html`, redirects are fixed same-site paths (no open redirect), CSP unchanged, no new third-party host. Clean.
- requesting-code-review: done as above.

## Assumptions
- `/stories.html` → `/blog.html` (asked `/blog/`; no such page, the blog index is `/blog.html`). Jithin to confirm.
- Hero "Doctor-led" icon changed users → stethoscope to match the demo.
- DD14 = the decisions of 6 Dec 2026 recorded in docs/demo-parity.md.
- The HbA1c post and the cure sentence are shown but stay `approved:false`; Dr. Rakesh (and the lawyer for "cure") sign before go-live. Fallback wording is in docs/claims-to-review.md.
- The visit-confirm chat comes with the Malayalam switch (noted in row 48).

## Expected merge steps for Jithin (NOT done by me)
1. Review `website/fix-1-parity` and `shots/website-fix-1`.
2. Fast-forward `main` to `website/fix-1-parity`.
3. Run `npm test`, then tag.

## NOT done
- Not merged, no PR, no tag, no deploy, `PUBLIC_SITE_LIVE` untouched.
- Claims still unsigned: 60,000+ (Nirmal), cure sentence (Dr. Rakesh + lawyer), HbA1c readings (Dr. Rakesh).
- The minor review comments (stale header comments) are left.

## Questions for Jithin
- OK with `/stories.html` → `/blog.html`?
