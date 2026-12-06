Skills: loaded — incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review, playwright-cli, sugarcare-design, sugarcare-ux-checks, sugarcare-marketing-compliance, security-review (run at B7). Missing (not installed in this session): security-and-hardening, accessibility (accessibility-review exists but was not asked for; axe ran inside the tests).

# Phase 5 report — QA and sign-off pack

Source branch `website/phase-5-qa` (from `e2526f9`, which was also `origin/main` and tag `phase-4-done`). Auto branch of this session: `claude/stoic-mayer-wj6dbo` (nothing was pushed to it). Screenshots: orphan branch `shots/website-phase-5`, commit `4d518e2`. No PR, no merge, no tag created or moved, nothing pushed to `main`, no Vercel, no request to sugarcareclinics.com.

## Result in one table (baseline = Phase 4 FIX-1; final run = `npm test`, exit 0)

| Check | Baseline | After Phase 5 | New failures |
|---|---|---|---|
| Unit (`node:test`) | 218 | 228 pass | 0 |
| Playwright, normal build, 390 + 1440 | 554 | 685 pass, 394 skipped by design | 0 |
| Link check | 0 broken / 36 pages | 0 broken / 36 pages (2068 internal links) | 0 |
| Gallery | 38 | 38 | 0 |
| People (all persons shown) | 92 | 92 | 0 |
| Tracking ON | 38 | 39 (one more banner size, 568×320) | 0 |
| Switches ON (Malayalam + GLP-1) | 257 | 257 | 0 |
| NEW: headers, every switch ON (`test:csp-all`) | — | 140 | — |
| NEW: tap-only walks, every switch ON (`test:walks-all`) | — | 4 | — |
| NEW: switches and compliance, every switch ON (`test:switches-all`) | — | 15 | — |
| axe serious/critical | 0 | 0 (inside the stages above) | 0 |

The first checkpoint run (after Part A) found 4 new failures, all one cause: with `inlineStylesheets: 'never'` (needed so the CSP has no `unsafe-inline`) Astro also wrote the GLP-1 page CSS and the consent-banner script into `dist/` while those switches are OFF. Nothing loaded them, but "OFF = not in the build" was broken. Fixed in `a020e2b` (a build step deletes every `_astro` file no page names). An earlier run also caught my own slip (a clinic-card CSS rule lost when removing an inline style), fixed in `66f4bf8`.

## Commits (branch `website/phase-5-qa`)

| Task | Commit | Files changed |
|---|---|---|
| Plan | `1edecd4` | tasks/plan.md |
| A1 play button centred, title 12px above | `333b747` | src/components/VideoPlayer.astro, tests/p5-video-cards.spec.ts, tests/fix1.spec.ts |
| A5 one frame on small video cards | `e0a3bf6` | public/img/video/poster-tall.svg, src/components/VideoPlayer.astro, tests/p5-video-cards.spec.ts |
| A2 + A3 hero lead cap only on hero pages; `text-wrap: pretty` | `ab6de73` | src/styles/base.css; `hero-lead` class in 14 pages/components (index, our-story, programmes, what-we-treat, clinics, [clinic], metabolic-check, pricing, blog, in-the-news, [glp1page], PeopleList, MlPageView, WeightBlock); tests/p5-leads.spec.ts, tests/fix1.spec.ts |
| A4 section leads full content width | `77a141c` | src/styles/base.css, tests/p5-leads.spec.ts |
| A6 banner at 568×320 | `4321e63` | src/components/CookieBanner.astro, tests/tracking.spec.ts |
| A7 security headers | `a2ea597` (+ `fc3c772`, `66f4bf8`) | vercel.json, astro.config.mjs, package.json, .gitignore, scripts/serve-with-headers.mjs, scripts/third-party-domains.mjs, src/components/Icon.astro, ClinicCard.astro, VideoPlayer.astro, src/styles/base.css, tests/csp.spec.ts, tests/vercel-headers.test.mjs, tests/helpers/dist.ts |
| B2 + B3 | `14a5da6`, `b3fb099` | tests/redirects.spec.ts, tests/pending-redirects.txt, tests/walks-p5.spec.ts, package.json |
| Build fix (prune) | `a020e2b` | scripts/prune-unused-assets.mjs, astro.config.mjs, tests/prune-assets.test.mjs |
| B4 | `3e690c1` | tests/switches-p5.spec.ts, scripts/serve-with-headers.mjs (gzip option), package.json |
| B1 Lighthouse | `1b0b429` | scripts/lighthouse-pages.mjs, docs/lighthouse/* |
| B5 | `4ed3d80` | scripts/compliance-scan.mjs, scripts/compliance-findings.mjs, scripts/claims-to-review.mjs, tests/compliance.spec.ts, docs/claims-to-review.md |
| B6 | `a5e5f5b` | scripts/to-confirm.mjs, astro.config.mjs, tests/p5-to-confirm.test.mjs, docs/data-to-confirm.md |
| Screenshot script | `78e632f` | scripts/screenshots-phase5.mjs |
| B7 review fixes | `5d858f7` | tests/redirects.spec.ts, tests/p5-leads.spec.ts, tests/csp.spec.ts, scripts/compliance-*.mjs, scripts/to-confirm.mjs, docs |
| B7 security-review fix | `f464415` | scripts/serve-with-headers.mjs |

Every Part A item: the test was written first and seen failing (A1 46.5 px off centre; A4 79 leads too narrow; A5 card had no border of its own; A6 142 px). A2/A3 break-once: without `pretty` three pages end on one word; with the old rule Contact is capped again. B-tests break-once: GLP-1 switched ON → 2 B4 tests fail; the word "cure" put into an FAQ answer → 2 compliance tests fail; `hero-lead` removed from Programmes → the new class test fails; a `page.goto` inside a walk → the walk fails. Each was put back (checked with `git status`).

## A. Part A results

- **A1** play button at the card centre on every small card; title absolutely positioned 12 px above the button (±1 px tested at 390 and 1440).
- **A2** `.hero-lead` (max 40ch) only on pages with a hero. Legal pages, Contact, 404 and a person's role line keep the reading width.
- **A3** `text-wrap: pretty` on `.hero-lead`; tested at 320, 390 and 1440 (last line not a single word). Pictures: key/home, our-story, programmes, what-we-treat at 390 and 1440 (+ home at 320). Note: `pretty` is a hint, tested in Chromium only; another browser can still leave one word.
- **A4** a lead under an h2 spans the content width (820 px on a narrow text column). Pages that changed (34 with an h2 + lead): about, accessibility, ai-use, areekode, blog, blog/diabetes-bp-kidneys, blog/gulf-parents, calicut, chemmad, clinics, contact, cookies, dietitians, disclaimer, doctors, edappal, grievance, in-the-news, index, kondotty, metabolic-check, online-consultation, our-story, padinjarangadi, pricing, privacy, programmes, punnayurkulam, refunds, shipping, sitemap, terms, tirur, weight-care, what-we-treat (+ the Malayalam and GLP-1 pages when ON).
- **A5** small cards have one 1 px border; the poster is a flat fill. The wide poster still draws its inner frame (not asked).
- **A6** banner height, light mode, tested in `tests/tracking.spec.ts`:

| Screen | Before | After | Share of height | Limit |
|---|---|---|---|---|
| 568×320 | 142 px | **118 px** | **37%** | ≤ 40% (128 px) |
| 667×375 | 118 px | 118 px (unchanged) | 31% | same or lower |
| 844×390 | 110 px | 110 px (unchanged) | 28% | same or lower |

Reject is as easy as Accept (same size and style, side by side), both visible, 44 px targets, 14 px text. **Known cost:** at 568×320 the header (64 px) and the Call/WhatsApp bar (73 px) leave 183 px, so the banner (118 px) covers part of the page heading while it is open; the "h1 stays clear" check is skipped at that one size only (documented in the test). It closes with one tap.
- **A7** headers in `vercel.json`, final text:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: accelerometer=(), autoplay=(self "https://www.youtube-nocookie.com"), camera=(), encrypted-media=(self "https://www.youtube-nocookie.com"), fullscreen=(self "https://www.youtube-nocookie.com"), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), picture-in-picture=(self "https://www.youtube-nocookie.com"), usb=()
```

  - **Third-party domains with every switch ON** (`scripts/third-party-domains.mjs`, built files): the only domain a page can LOAD from is `www.youtube-nocookie.com` (a string in the video script, loaded only after a tap). Navigation-only (a tap on a link, no CSP rule): wa.me, www.youtube.com, maps.app.goo.gl, www.facebook.com, www.instagram.com, www.linkedin.com, www.pedalstart.com and eleven news sites (biospectrumindia.com, biovoicenews.com, entrackr.com, india.entrepreneur.com, indianstartupnews.com, startuptalky.com, techstory.in, www.digitalhealthnews.com, www.indianstartuptimes.com, www.localsamosa.com, www.startupresearcher.com). Fonts are self-hosted. The identical list was found in the normal build.
  - **How it was served and tested:** `astro preview` ignores `vercel.json`, so `scripts/serve-with-headers.mjs` (a small static server on 127.0.0.1) applies the headers and redirects of `vercel.json`; `tests/csp.spec.ts` runs every page of the normal build and of the every-switch-ON build through it: 0 `securitypolicyviolation` events, 0 console warnings, 0 third-party requests until a tap (and, with tracking on, until Accept), no iframe before a tap, "Open on YouTube" only after it; a positive control proves a foreign frame is refused. Tracking OFF → 0 third-party requests. The page needed no inline code: stylesheets and scripts are files (`inlineStylesheets: 'never'`, `assetsInlineLimit: 0`), icon sizes are classes, the clinic-card column count is a `data-n` attribute. `data:` in `img-src` is only the empty favicon link (`<link rel="icon" href="data:,">`). **Not proven on the real host**: whether Vercel applies the file exactly like this server; check the response headers once after the first deploy.
  - Also changed: the redundant `allowFullscreen` on the player iframe was removed (it caused a console warning; `allow="… fullscreen"` still gives fullscreen). Not asked in Part A; listed here on purpose.

## B1 Lighthouse (mobile, median of 3 runs, noindex OFF in a temporary copy, `vercel.json` headers + gzip)

| Page | Build | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|---|
| / | normal | 100 | 100 | 100 | 100 |
| /edappal.html (clinic) | normal | 100 | 100 | 100 | 100 |
| /doctors/rakesh-kr.html | test build, every person shown (red preview bar) | 100 | 100 | 100 | 100 |
| /our-story.html | normal | 100 | 100 | 100 | 100 |
| /blog/diabetes-bp-kidneys.html | normal | 100 | 100 | 100 | 100 |

Targets (≥90 / ≥95 / SEO 100) met. Lighthouse is installed (`node_modules`); I used its CLI with the installed Chrome (`CHROME_PATH`). Reports: docs/lighthouse/*.html and summary.md. The only audits below 100 are insights (cache lifetimes, render-blocking CSS file, network tree). Suggestion for Jithin, not done: a long `Cache-Control` for `/_astro/*`. Numbers are lab numbers on this machine with simulated throttling, not field data. The doctor-page report shows a preview page of a person with consent OFF (name already in the repo data; delete that one HTML file if you prefer not to publish it).

Other B1 items: light only; 320 text-wrap in `tests/p5-leads.spec.ts`; banner at 844×390, 667×375 and 568×320 in `tests/tracking.spec.ts`; 390 and 1440 for every page; links 0 broken.

## B2 old addresses (docs/url-map.csv, served with `vercel.json`)

Total 23 · **200: 15** · **301: 0** · 404 that stays a 404 (same as live): 5 · **missing: 3** (`/our-team.html`, `/stories.html`, `/partner.html`). `vercel.json` has no redirects yet. The three misses are Jithin's decision (keep at the same path or 301 to which page): they are listed in `tests/pending-redirects.txt`; the test fails on any other miss, fails on a line that is no longer missing, and `STRICT_URL_MAP=1` fails on all three (it must be on at go-live). Not done: building the pages or adding a 301.

| Path | Live | Action | New site |
|---|---|---|---|
| / , /about.html, /areekode.html, /calicut.html, /chemmad.html, /clinics.html, /edappal.html, /index.html, /kondotty.html, /padinjarangadi.html, /privacy.html, /programmes.html, /punnayurkulam.html, /terms.html, /tirur.html | 200 | keep / ? | 200 |
| /CLAUDE.md, /competitive-analysis.html, /index-demo.html, /kanjirathani.html, /vattamkulam.html | 404 | keep-404 | 404 (stays gone) |
| /our-team.html | 200 | parked | **MISSING** |
| /stories.html | 200 | parked | **MISSING** |
| /partner.html | 200 | ? | **MISSING** |

## B3 tap-only walks (the first page is the only typed address; a typed step counts as failed)

All 21 rows passed, tap-only: yes. 390 and 1440. Normal build unless noted.

| Walk | Steps at 390 / 1440 | All by tapping? | Result |
|---|---|---|---|
| Home → clinic → WhatsApp (929… link, clinic name prefilled) | 3 / 3 (2 taps) | yes | pass |
| Home → clinic → Call (tel: 799…) | 3 / 3 | yes | pass |
| Home → doctor (every-switch-ON build) → their clinic | 5 / 4 | yes | pass |
| Home → programme → Book | 5 / 4 | yes | pass |
| Home → programmes → Metabolic Health Check → Book | 5 / 4 | yes | pass |
| Home → blog → post → clinic + WhatsApp | 5 / 5 | yes | pass |
| Any page → footer → every legal page → back home | 28 / 28 (27 taps) | yes | pass |
| Consent (tracking-ON build): Reject → Accept → change again from the footer / privacy page | 7 / 7 | yes | pass |
| Video: tap → plays; "Open on YouTube" only after the tap | 2 / 2 | yes | pass |

Doctor walk: the doctor's first clinic is Online consultation (the data's first entry); the test checks it is a real clinic page. "Consent ON" for the doctor and for the banner means the every-switch-ON test build (assumption).

## B4 switches

| Switch | OFF (committed state, normal build) | ON (test build only) |
|---|---|---|
| Malayalam | `/ml.html` and `/ml/*` not built; 0 links; not in sitemap; GET 404; no Malayalam letters in any page | 3 pages built; linked from 60 pages; 200; in sitemap |
| GLP-1 | `/glp1-care.html` not built; 0 links; 0 mentions; not in sitemap; GET 404 | built; linked from 59 pages; 200; noindex; kept out of the sitemap |
| Check your report (`reportCheck`) | not built, not linked, 404 (no test switch exists for it) | — |
| Doctor consent (11 people) | 0 of 11 built, linked or in sitemap | 11 of 11 built and linked (preview build, red bar; not in sitemap) |
| Dietitian consent (12 people) | 0 of 12 | 12 of 12 |
| Named people on Our story (team and backers) | 0 of 5 shown (organisations only) | shown in the preview build |
| Tracking | no banner, no cookie button, no tracker code on 0/36 pages; 0 requests | banner and button on 58 of 63 pages; no adapter ships (no tool chosen) |
| YouTube | 0 requests before a tap | tap loads `youtube-nocookie.com`; "Open on YouTube" after. Every video still has `verified` and `audioChecked` false: a live build refuses them |

The committed `src/data/flags.ts` is all false and every person's `consent` is false (tested). Switches are turned ON only by env vars in test builds (`TEST_SWITCHES`, `TEST_TRACKING`, `PREVIEW_ALL_PEOPLE`, `SC_OUT_DIR=./dist-all`).

## B5 compliance (wording unchanged; list only)

Scanned every built page of the normal build and of the every-switch-ON build (GLP-1, /ml/, doctor and dietitian pages, cookie texts): visible text, alt text, titles, descriptions, file names, EN and Malayalam. **None** of cure, reverse, reversal, diabetes-free, free from diabetes, guarantee, best, no.1, 100%, റിവേഴ്സൽ, മുക്തി, പൂർണ്ണമായി, മാറ്റിയെടുക്കാം appears anywhere (a test fails if one ever does). "Remission" and "specialist" appear and are listed. 47 sentences with a word or a number/outcome claim, all covered by 21 rows (C1–C21 in `docs/claims-to-review.md`, with page, exact text, rule broken, safe text, who). Highest-risk new rows:

| Row | Page | Text | Rule | Suggested safe text |
|---|---|---|---|---|
| C1 (go-live blocker) | /, /programmes.html, /pricing.html | "Remission and Early Management Programme" (name) | no remission claim as a name; no "Individual results may vary" on programmes and pricing | "Early Management Programme" |
| C9 | / | "Anjali · your coordinator" on the chat card | a named person needs consent | "SugarCARE · your coordinator" |
| C8 | / | staged chat with "Patient: 128" not labelled as an example | example must not read as a real patient | add "An example conversation — not a real patient." |
| C11 | /our-story.html | "trusted hospitals" | unsubstantiated credibility claim | "inside local hospitals" |
| C18 | /our-story.html | "care is usually a single visit, then silence…" | disparages other providers | "follow-up care can be hard to find" |
| C17 | /our-story.html | "60,000+" patients | number needs a record (unverified) | dated, or leave out |
| GLP-1 rows | /glp1-care.html (switch ON only) | specialist titles, fixed visit counts, "reduces hunger", "proven ways" | prescription-only medicine advertising | page is HARD STOP |

Disclaimers: "Individual results may vary" is on / and /weight-care.html (tested next to "What we aim for"), **missing** on /programmes.html and /pricing.html (C21). The site has no testimonials and no photograph of anyone (tested: only the logo, video posters and one press logo are images); doctors, dietitians and persons appear only with consent ON in the test build.

## B6 data to confirm (docs/data-to-confirm.md)

308 rows (unverified 92, empty 177, to confirm 20, to decide 8, notes 11), now with a "who signs off" table and a Phase 5 section. Gaps by who: **Nirmal** 15 rows (CIN, GSTIN, registered address, pharmacy licence, grievance officer, refund and delivery terms, patient count, Anjali consent, partner and clinic facts); **Dr. Rakesh** 21 (health claims, fasting and schedule lines, blog post sign-off, GLP-1 clinical lines, Malayalam clinical lines, video audio); **Lawyer** 13 (9 legal pages are drafts, GLP-1 page, cookie and privacy wording, remission name, grievance times); **Jithin** 165 + 94 held in DM Pro or the Google profile (clinic addresses and maps links, consultation hours, doctor and dietitian details, prices, YouTube ids, three old addresses, hosting). Open decisions added by this phase: the three old addresses, C1, C8, C9, C21, hosting and `PUBLIC_SITE_LIVE`.

## B7 reviews

Independent review (a separate sub-agent that did not write Part A, read `e2526f9..HEAD`): no Critical finding; verdict "ready with fixes".

| Finding | Action |
|---|---|
| B2 does not fail on the 3 missing addresses (allow-list) | Not code: reported above; `STRICT_URL_MAP=1` is the go-live gate |
| Redirect test could fetch an absolute 301 destination (live site) | Fixed: a non-path destination is a failure and is never fetched |
| Banner test skips "h1 clear" at 568×320 | Reported (A6) |
| Hero list chosen by the class the code adds | Fixed: new test, break-once seen failing |
| Compliance scan blind spots (price sentences skipped, outcome words need a digit, two very wide rows) | Fixed: strong outcome words count alone, fact skip narrowed, cookie row tightened; 3 new rows found and listed |
| "Remission" programme name | Marked "GO-LIVE BLOCKER" in data-to-confirm; see C1 |
| Prune step could over-delete | Added a test that every `/_astro/` file named by a page, script or stylesheet exists (passes) |
| Frame test could contact example.com if the CSP broke | Fixed: request aborted by a route |
| `allowFullscreen` removed, `text-wrap: pretty` hint only, A4 leads ~1160 px wide at 1440, no length limit on card titles, `data:` favicon, no COOP / immutable cache headers | Reported, not changed |

`/security-review`: step 1 found nothing above the confidence bar (so there was nothing to filter). Checked: file deletion in the prune hook, path and header handling in the test server, command execution in the Lighthouse and screenshot scripts (argument arrays, no shell), CSP correctness and bypass, DOM sinks in the video player and banner, tracking and PII, secrets. One hardening fix (test server refused a sibling folder like `dist-all` next to `dist` only by prefix): fixed in `f464415`. Findings: none High or Medium. No tracking before consent, no health data in a URL or event, no secrets, every switch OFF. No analytics, Meta Pixel or CAPI code was added.

## Go-live blockers only others can clear

1. **GLP-1 page = HARD STOP** (lawyer reads the whole page; Dr. Rakesh signs every clinical line; advertising a prescription-only medicine class; all numbers unconfirmed).
2. **Remission programme name** (C1): lawyer and Dr. Rakesh; Jithin renames.
3. Three old addresses: Jithin decides (page or 301) and empties `tests/pending-redirects.txt`; then `STRICT_URL_MAP=1 npm test`.
4. 9 legal pages are drafts: lawyer. Company numbers (CIN, GSTIN, registered address, pharmacy licence, grievance contact, refund and delivery terms): Nirmal. Not invented.
5. Unapproved health claims (rows 1–118 of claims-to-review): Dr. Rakesh; 21 videos watched with sound and ids checked: Jithin and Dr. Rakesh.
6. "60,000+" and "40,000 patients": Nirmal's records. "Anjali" on the chat card: Nirmal. Chat example label and programme disclaimers: Jithin and the lawyer.
7. Doctor and dietitian pages stay OFF until each person's consent and full name are confirmed (Jithin).
8. Malayalam pages: a native reader signs each page (Jithin names the reader). Analytics tool: not chosen (Jithin).
9. After the first deploy, check the response headers on the real host. `PUBLIC_SITE_LIVE=true` only when Jithin says go.

## Assumptions

- The CLAUDE.md line "never push" predates the remote; the task prompt authorised pushing `website/phase-5-qa` and the shots branch, so only those two were pushed.
- "Consent ON" (doctor page, walks) = the `PREVIEW_ALL_PEOPLE` test build; the committed consent values were never changed.
- Lighthouse SEO needs noindex OFF: measured on a temporary copy (noindex meta removed, robots.txt allow-all). A real live build is blocked by the go-live guard on purpose, so it could not be used.
- Lighthouse and headers were measured through my local header server with gzip, as Vercel serves it; real-host numbers can differ.
- `YouTube` switch = the tap-to-load player (there is no flag). Check-your-report has no test switch.
- Node 22 in this container (the repo's `.nvmrc` asks for another version); all tests ran green.
- Local `refs/remotes/origin/HEAD` was set to `main` so the security-review skill could run (a local ref only).

## NOT done

Pages or 301s for the three old addresses; a cache header for `/_astro/*`; any wording change from B5 (list only); Firefox/WebKit checks (Chromium only); a real-host header check; blocker items above.

## What Navaneeth sends back

`git diff --stat e2526f9 HEAD` (before this report was committed):

```
 .gitignore                                 |    1 +
 astro.config.mjs                           |   23 +-
 docs/claims-to-review.md                   |   36 +
 docs/data-to-confirm.md                    |   27 +-
 docs/lighthouse/blog-post-mobile.html      | 2908 ++++++++++++++++++++++++++++++++++++++++++++++++
 docs/lighthouse/clinic-edappal-mobile.html | 2908 ++++++++++++++++++++++++++++++++++++++++++++++++
 docs/lighthouse/doctor-rakesh-mobile.html  | 2908 ++++++++++++++++++++++++++++++++++++++++++++++++
 docs/lighthouse/home-mobile.html           |    2 +-
 docs/lighthouse/our-story-mobile.html      | 2908 ++++++++++++++++++++++++++++++++++++++++++++++++
 docs/lighthouse/summary.md                 |   17 +
 package.json                               |   12 +-
 public/img/video/poster-tall.svg           |    2 +-
 scripts/claims-to-review.mjs               |   17 +
 scripts/compliance-findings.mjs            |   86 ++
 scripts/compliance-scan.mjs                |  112 ++
 scripts/lighthouse-pages.mjs               |  112 ++
 scripts/prune-unused-assets.mjs            |   32 +
 scripts/screenshots-phase5.mjs             |  150 +++
 scripts/serve-with-headers.mjs             |   91 ++
 scripts/third-party-domains.mjs            |   65 ++
 scripts/to-confirm.mjs                     |   36 +-
 src/components/ClinicCard.astro            |    6 +-
 src/components/CookieBanner.astro          |    7 +
 src/components/Icon.astro                  |    5 +-
 src/components/MlPageView.astro            |    2 +-
 src/components/PeopleList.astro            |    2 +-
 src/components/VideoPlayer.astro           |   10 +-
 src/components/WeightBlock.astro           |    2 +-
 src/pages/[clinic].astro                   |    2 +-
 src/pages/[glp1page].astro                 |    2 +-
 src/pages/blog.astro                       |    2 +-
 src/pages/clinics.astro                    |    2 +-
 src/pages/in-the-news.astro                |    2 +-
 src/pages/index.astro                      |    2 +-
 src/pages/metabolic-check.astro            |    2 +-
 src/pages/our-story.astro                  |    2 +-
 src/pages/pricing.astro                    |    2 +-
 src/pages/programmes.astro                 |    2 +-
 src/pages/what-we-treat.astro              |    2 +-
 src/styles/base.css                        |   17 +-
 tasks/plan.md                              |   43 +
 tests/compliance.spec.ts                   |   67 ++
 tests/csp.spec.ts                          |  157 +++
 tests/fix1.spec.ts                         |    9 +-
 tests/helpers/dist.ts                      |    4 +-
 tests/p5-leads.spec.ts                     |  131 +++
 tests/p5-to-confirm.test.mjs               |   23 +
 tests/p5-video-cards.spec.ts               |   65 ++
 tests/pending-redirects.txt                |    7 +
 tests/prune-assets.test.mjs                |   46 +
 tests/redirects.spec.ts                    |   62 ++
 tests/switches-p5.spec.ts                  |  192 ++++
 tests/tracking.spec.ts                     |    7 +-
 tests/vercel-headers.test.mjs              |   47 +
 tests/walks-p5.spec.ts                     |  241 ++++
 vercel.json                                |   20 +
 56 files changed, 13603 insertions(+), 44 deletions(-)
```

Files to upload to Drive › 15 Navaneeth: `docs/reports/PHASE_5_REPORT.md`, `docs/claims-to-review.md`, `docs/data-to-confirm.md`, `docs/lighthouse/summary.md` (+ the 5 `*-mobile.html` reports), `tasks/plan.md`, and the picture folders `key/`, `390-light/`, `1440-light/` with their `steps.txt` and `README.md` from branch `shots/website-phase-5`.
