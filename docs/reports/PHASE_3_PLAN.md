# Phase 3 plan — trust, content and legal pages

Branch `phase-3-content` from main `a1dc1d3` (tag `phase-2-done`), in its own worktree `~/sugarcare-phase-3`
(Navaneeth's dev server runs from `~/sugarcare-website` on 4321 — not touched; this phase uses 4322 only).
Screenshots on the orphan branch `shots/phase-3` (worktree `~/shots-phase-3`). Push both at the end only.

## Decisions (Navaneeth, 4 Dec, in chat — answers to the demo-vs-brief questions)
1. Blog: build posts **1 + 4** of the demo's four — "Diabetes, BP and kidneys: why we check them together" and
   "Looking after a parent's diabetes from the Gulf". Matta rice (food photo) and HbA1c (video, % ranges) wait.
2. Team: **Dr. Rakesh K R** (reuses the doctor entry; title from the demo) + **Nirmal N R** ("Co-founder"), both
   consent false, verified false.
3. Names in news summaries are **dropped** ("Article by our co-founder on…", "…with angel investors."). Viren Shetty
   = backer entry with consent false (hidden). Founders of Supertails / Agrizy / Cautio have no names → hidden.
4. Footer link "Online consultation terms" → **"Online consultation"**, to `/online-consultation.html`.

## Architecture
- Data, never typed into pages: `src/content/news` (11, `order`, `featured` for the 6 strip items),
  `src/content/team`, `src/content/backers`, `src/content/posts` (JSON; body = blocks p / h2 / ul with a tiny
  `[text](/path)` and `**bold**` inline format, escaped), `src/data/site.ts` (company facts split: grievance
  officer name / email / phone, courts' city, refund and delivery terms, support email — empty = line hidden),
  `src/data/legal.ts` (per legal page: title, lastUpdated, legalReviewed=false), `src/data/pages.ts` (sitemap list).
- One NewsCard (stretched link: "Read the article" is the link, name "Read the article on <outlet> (opens in a new
  tab)"; whole card still taps through). One `NewsStrip` for home + Our Story. One `LegalPage` layout (DRAFT
  notice, Last updated, contact strip at the end). `ContactStrip` (Call / WhatsApp) for legal + contact pages.
- Go-live guard extended in `src/lib/go-live.ts`; `scripts/to-confirm.mjs` lists the new rows;
  `scripts/claims-to-review.mjs` gets the new health / AI / business rows.

## Tasks (one commit each, tests first)
| # | Task | Acceptance | Verify |
|---|---|---|---|
| 3.0a | Shots branch `shots/phase-3` (orphan worktree); `SHOTS_DIR` in `scripts/screenshots.mjs` (default unchanged) | branch exists, empty tree; script writes to `SHOTS_DIR` | `git -C ~/shots-phase-3 log`, unit/grep |
| 3.0b | Broken link `/online-consult.html` → `/online-consultation.html`, label "Online consultation"; off pending list | test: no link to `/online-consult.html` anywhere in dist | spec fails first, then passes |
| 3.1a | Data: news (11), team (2), backers (PedalStart + hidden), schemas, guard + to-confirm rows | schema tests; to-confirm rows; guard lines | unit tests |
| 3.1b | NewsCard + NewsStrip; `/in-the-news.html` | 11 items, note amber with a word, accessible names, Last updated | spec |
| 3.1c | `/our-story.html` (+ team only with consent / preview) and `/about.html`; Organization alternateName | sections in demo order, no team in normal build, BookEnd | spec + people preview spec |
| 3.3 | Posts (2), `/blog.html`, `/blog/<slug>.html`, Article + BreadcrumbList JSON-LD, claims rows | 1 h1, author line, no reviewer, disclaimer, BookEnd, heading both states | spec + unit (fixtures) |
| 3.4 | Legal + info pages ×9 and `/sitemap.html`; facts hidden when empty; DRAFT notice; contact strip | every page: DRAFT, Last updated, no placeholder, no OFF-switch text | spec |
| 3.5 | Home: news strip + blog strip (demo order); pending list = `/cookies.html`; sitemap.xml = sitemap.html; url-map | home order test; link check; sitemap test | spec + links |
| G | Go-live guard: legal reviewed, company facts, posts signed off, backers, news, shown people | live build lists each; normal build passes | unit + live-build test |
| T | Numbers allow-list, consent, compliance words ("fully/completely control", AI wording), walks 1–4, sweeps | all green | full suite |
| V | Break-once ×4 (scratch worktree), UX / compliance / design / a11y passes, screenshots, fresh clone, review agent, report | report committed | — |

## Checkpoints
- After 3.0–3.1: `npm run test:unit` + focused specs green.
- After 3.3–3.4: full `npm test` green (when no other suite is running).
- Before report: fresh clone `npm ci && npm test`, review sub-agent, break-once ×4.

## Risks
| Risk | Mitigation |
|---|---|
| Numbers allow-list catches words like "tier-2", "₹2 crore" in demo summaries | allow-list them explicitly (listed in report as assumptions) |
| Consent test (first names) trips on "Rakesh"/"Nirmal" in About / news text | demo wording that names them is dropped (decision 3) |
| Disk 95% full | screenshots at scale 1; shots on their own branch |

## Open questions (for the report)
- Investor / partner email, grievance officer, company numbers, refund days, delivery terms — data-to-confirm.
- "Why we started" home section (has a patient quote with an outcome number) — left out; build without the quote?
