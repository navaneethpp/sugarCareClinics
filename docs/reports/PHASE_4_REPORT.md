# Phase 4 report — review fixes, consent banner, cookie policy, videos, Malayalam scaffold, GLP-1 page

Date: 5 December 2026, cloud session. Site stays hidden (`PUBLIC_SITE_LIVE=false`). Not merged, not deployed, no vercel, no tag, Phase 5 not started.
Code: branch `claude/confident-tesla-9l92gf` @ **782eb37** (all code; this report is the only later commit). Screenshots: branch **`shots/phase-4`** @ cccf1c4 (orphan, own commits; GitHub accepted the name, so no `claude/shots-phase-4` fallback was needed).
Every switch that adds something is **OFF**: `tracking`, `malayalam`, `glp1` (and `reportCheck`). Nothing was added to the live site's behaviour.

**Skills:** loaded — incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion, git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review (one independent sub-agent), frontend-ui-engineering, sugarcare-design, sugarcare-ux-checks, accessibility-review, ux-copy, design-critique, planning-and-task-breakdown, sugarcare-marketing-compliance, playwright-cli. Missing: none.
`/security-review`: **not run** — static site, no backend, no forms, no secrets, and we store no user data (the only thing stored is the visitor's own cookie choice in their browser, and nothing is sent anywhere because no analytics tool is chosen).

## Environment
Node v24.22.3 (`/opt/node24/bin`) · `CHROME_PATH=/usr/bin/google-chrome` · ports 4321 / 4322 free before every run · `npm run urlmap` not run (url-map.csv unchanged) · all work local to the repo; pushes only to the session branch and `shots/phase-4`.

## Commits on `claude/confident-tesla-9l92gf` (oldest first; Part 1 + 2 + 3)
| sha | message |
|---|---|
| 1d07f35 | fix: email links wrap inside their column at 320px; cloud Chrome path for Playwright (4.0) |
| f7724cd 3968780 d47cf0e e3827f0 0a31c46 bd3fcf4 7bed74c 60785b7 dbd5f30 934c1dc | 4.1.1 … 4.1.10 (see "Fixes 1–15") |
| aaf7d10 82f3133 7b592c2 | claims follow-up · 60ch width (review) · interim report |
| c031635 a465537 23e8a6b cac9830 5b2635a 3cb4873 913e7a2 0aebad3 | 4.1.11 … 4.1.15 and the sweep timeout (Part 2) |
| 0a276f4 | feat: consent banner + tap hooks behind tracking switch (OFF) |
| 5465cec | feat: cookie policy page + privacy "This website" text by tracking switch |
| 0c5cbd8 | test: walk 4 lists /cookies.html now that nothing is pending |
| fc0a968 | feat: health-topic pages send page type "health-info" only, no path |
| c9ea5d1 | docs: progress — health-info change and break-once |
| b1aaefb | feat: click-to-play videos (home + Metabolic Health Check) and go-live guard for Phase 4 switches |
| 25440d6 | feat: Malayalam scaffold and GLP-1 care page behind switches (OFF) — **4.5 and 4.6 are one commit**: `astro.config.mjs` and `to-confirm.mjs` carry both, so splitting would have left a commit that does not build |
| 04daba1 | test: Phase 4 tap-only walks 1–4, no third-party request on any page in the tracking build; privacy links the cookie policy in both states |
| df96923 | fix: GLP-1 draft label no longer says Draft twice; unsupported comparison dropped; cookie policy says Call and WhatsApp work whichever you choose; screenshot script |
| 782eb37 | fix: review findings (see Review) |
Screenshots: branch `shots/phase-4` @ **cccf1c4** (taken from code commit 782eb37; the first set, 9761f19, was taken from df96923 and is superseded).

## Tests — base vs after (only new failures count)
Base = main da4b4e5 + `CHROME_PATH` only (the Task 4.0 base). After = **fresh clone of 782eb37, `npm ci && npm test`, exit 0**.
| Check | Expected | Base (da4b4e5) | At c9ea5d1 (full chain, start of Part 3) | After (782eb37, fresh clone) |
|---|---|---|---|---|
| Unit (`node --test`) | 0 fail | 186 pass, 0 fail | 195 / 0 | **212 / 0** |
| Playwright, normal build | 0 fail | 436 passed, **1 failed** (/contact.html @320 email), 224 skipped | 490 passed, 0 failed, 271 skipped | **513 passed, 0 failed**, 334 skipped (8.1 m) |
| Link check | 0 broken, pending list empty | 0 broken, 1 pending (/cookies.html) | 0 broken, 36 pages | **0 broken, 36 pages, pending 0**; noindex on all 36 |
| Gallery | pass | 38 | 38 | **38** |
| People preview | pass | 92 | 92 | **92** (90 skipped) |
| Tracking-ON build (`test:tracking`) | pass | — | 25 | **36** (18 skipped) |
| Switch build, Malayalam + GLP-1 (`test:switches`, now in `npm test`) | pass | — | — | **257** (139 skipped) |
Skips are build-mode gates (a test that belongs to another build), each paired with its own script in `npm test`.

### New checks (Part 3 + review) and break-once
| Check | Expected | Actual | Break-once (scratch worktree `/tmp/sc-break`, removed, `git status` clean) |
|---|---|---|---|
| No third-party request on load, every page: normal, tracking ON (before choice, after Accept, after Reject), switch build | none | none | **1.** pixel `<script src=connect.facebook.net…>` in layout → `all-pages /about.html` FAILS, lists the host |
| Accept and Reject same size and weight (360, 390, 844×390, 1440) | equal | equal | **2.** Reject smaller → 4 banner tests FAIL |
| Event allow-list: three events, three fields | nothing else | nothing else | **3.** `condition` field on call_tap → unit `buildEvent` (2) + `after Accept` Playwright test FAIL |
| GLP-1 page: no medicine/brand name (13 names + metformin, insulin), no kg/%, no before/after, no "eligible", no form, noindex | clean | clean | **4.** "Ozempic" on the page → `glp1.spec` medicine test FAILS naming the sentence |
| Videos: nothing from YouTube/Google before the tap; iframe only from youtube-nocookie.com after it | 0 then 1 | 0 then 1 | **5.** iframe in the markup → walk 1 "before the tap" FAILS |
| Walk 1 Home → tap play → nocookie iframe (stubbed) | yes | pass 390 + 1440 | (break 5) |
| Walk 2 Home → footer Cookie policy → back → Privacy → its cookie policy link | yes | pass 390 + 1440 (it found a real gap: the privacy page had no link in the OFF state — fixed in 04daba1) | link removed → FAIL (seen before the fix) |
| Walk 3 (tracking build) Home → Reject → footer Cookie settings → Accept → clinic page → tap Call → adapter gets `call_tap {path, clinic, pageType}` only | exact object | pass 390 + 1440 | (break 3) |
| Walk 4 Home → phone menu → Our story (secondary list) → Backed by → backer's site (new tab, stubbed) | yes | pass 390 + 1440 | — |
| Walk 5 (switch build) Home → മലയാളം → page in ml → EN → same page in en | yes | pass | — |
| Switch OFF: no /ml/ page, no toggle, no hreflang, no Malayalam letter; no "GLP-1"/glp1 in any built file or file name | none | none — **the new GLP-1 OFF test first FAILED on every page: an HTML comment in `BaseLayout` named GLP-1. Fixed (now a JS comment).** | comment restored → 38 pages FAIL |
| /ml/ pages (ON): lang ml, h1, landmarks, noindex, 26/22/19 px, line-height ≥ 1.69, Noto Sans Malayalam, numbers Plus Jakarta, axe, 14/44 px, no sideways scroll at 320/360/390/1440/844×390, no English word beyond names | pass | pass (3 pages) | — |
| GLP-1 page (ON): axe, 14/44 px, no sideways at 5 sizes, no third party; every Dr. Rakesh claim on the page | pass | pass | (break 4) |
| Go-live guard on a **real live build** with all switches forced on: refused, lists cookie policy, ml pages, glp1 (both flags), 10 videos × 2, TEST_TRACKING, TEST_SWITCHES (new, review finding 4) | listed | listed | **C.** `glp1` option dropped from `astro.config.mjs` → the test FAILS |
| Tap hooks exist only with tracking ON (review 3) | none in normal build | none | **A.** `tap()` without the switch check → FAILS |
| 404 page: no banner, no hooks, no events (review 1) | none | none | **B.** 404 not excluded → unit + Playwright FAIL |
| Banner keyboard focus (review 2): Cookie settings → focus in banner; choice → focus back; auto banner never takes focus | yes | pass | — |
| Part 2: health-topic pages send only `health-info`, no path, no page_view | yes | pass | A/B in `/tmp` (Part 2 note) |

## Fixes 1–15 (Part 1 + 2) — done / not done, and the screenshot that shows it
All **done**. Screenshot folder: `shots/phase-4/key/` (full pages in `390-light/`, `1440-light/`).
| # | Fix | Commit | Screenshot |
|---|---|---|---|
| 4.0 | email wraps at 320; cloud Chrome path | 1d07f35 | contact-320.png |
| 4.1.1 | phone h2 26 px under a 34 px h1 | f7724cd | post-top-390.png |
| 4.1.2 | dated news note: new words, weight 400, amber, label Note | 3968780 aaf7d10 | home-news-390.png |
| 4.1.3 | home news strip: 3 on phones, 6 at 1440 | d47cf0e | home-news-390.png, home-news-1440.png |
| 4.1.4 | 1440: heroes start at the logo's left edge, one width (+ 60ch paragraphs, review) | e3827f0 82f3133 | our-story-top-1440.png |
| 4.1.5 | Backed by: PedalStart tile, partners-only subtitle | 0a31c46 | backed-by-1440.png |
| 4.1.6 | blog cards "Read article" + arrow | bd3fcf4 | home-blog-1440.png |
| 4.1.7 | phone menu secondary list | 7bed74c | menu-open-390.png |
| 4.1.8 | social icons + icon call 44×44 with names (already met; test added) | 60785b7 | footer-390.png, footer-1440.png |
| 4.1.9 | Online consultation Legal → Care | dbd5f30 | footer-390.png |
| 4.1.10 | titles: Nirmal "Co-founder and CEO"; "Co-founder" casing, Dr. Rakesh's title | 934c1dc a465537 | data only (both people hidden, no consent) |
| 4.1.11 | menu list in footer order (c031635); post breadcrumb Home › Blog (23e8a6b) | | menu-open-390.png, post-top-390.png |
| 4.1.12 | post kicker brand purple | 5b2635a | post-top-390.png |
| 4.1.13 | Our story h1 → h2 → h3 | 3cb4873 | our-story-top-1440.png |
| 4.1.14 | home blog card titles wrap plainly | 913e7a2 | home-blog-1440.png |
| 4.1.15 | news note as wide as the card grid at 1440 | 0aebad3 | home-news-1440.png |
(The 4.1.x labels are the ones in the commit messages; if your numbering differs, the screenshot column still shows each change.)

## Switches
| Switch | Default | What ON adds | Guard condition (live build FAILS when…) |
|---|---|---|---|
| `tracking` | OFF | consent banner, footer "Cookie settings", tap hooks (`data-track` …) and the tracker; ON texts of the cookie policy and privacy "This website". No tool ships; nothing is sent until an adapter registers | no analytics tool named (`site.analyticsTool`), or cookie policy `legalReviewed` false, or `src/lib/track-events.ts` missing |
| `malayalam` | OFF | /ml.html + /ml/our-story.html + /ml/metabolic-check.html, header toggle EN \| മലയാളം, hreflang en/ml, Noto Sans Malayalam | any /ml/ page with `nativeReaderSignedOff` false |
| `glp1` | OFF | /glp1-care.html (English, amber DRAFT, noindex even live, no form, left out of every event, footer link) | `lawyerReviewed` false **or** `signedOff` (Dr. Rakesh) false |
| `reportCheck` | OFF | (Phase 1; untouched) | — |
| always | — | — | cookie policy `legalReviewed` false · a shown video with `verified` or `audioChecked` false · `TEST_TRACKING`, `TEST_SWITCHES`, `PREVIEW_ALL_PEOPLE` set |
Test builds: `TEST_TRACKING=1` → `dist-tracking/`; `TEST_SWITCHES=malayalam,glp1` → `dist-switches/`. Both are refused by the guard (tested on a real live build). `npm test` now ends with `test:switches`.

## Event allow-list (`src/lib/track-events.ts` is the only place)
- **Events:** `page_view`, `call_tap`, `whatsapp_tap`. Nothing else.
- **Fields:** `path` (no query, no hash), `clinic` (a clinic slug or `site`), `pageType` (`home, clinic, clinics, health-info, blog, people, company, legal, pricing, other`). No condition, symptom, test, result, programme, blog topic, medicine, name, number or IP.
- **Health-info pages** (What we treat, Weight care, Programmes, Metabolic Health Check, every blog post, every /ml/ page): no `page_view`; a tap carries **no path** and `pageType: "health-info"` whatever the page.
- **Pages excluded from every event:** the GLP-1 page (when built), every /ml/ page, the 404 page. No banner, no hooks, `buildEvent` returns null.
- **Unknown-type pages ("other")** never send a path. Addresses are normalised (case, query, hash, `//`, trailing `/`, `.html`) in one helper.
- Sent only: switch ON **and** visitor pressed Accept **and** an adapter is registered. Reject stops events at once. Choice stored in the visitor's browser (`sc-consent`: choice, date, policy version), 6 months, asked again on a new policy version. No third-party request on any page, in any build (tested before choice, after Accept, after Reject).
- Layer 2 (Meta survival): no pixel, no CAPI, no health event, no audience data leaves the site. See compliance table.

## Differences from the demo, and why (B26)
**Videos** — no ‹ › scroll buttons (the row scrolls by touch/keyboard; arrows can follow); poster is a plain self-hosted lavender SVG, not the YouTube thumbnail (a thumbnail is a request to ytimg.com before the tap); no dark gradient over the poster (no gradients); the wide video's caption drops "Dr. Rakesh K.R, CMO" (no consent for his name on a page); added an "Open on YouTube" link after the tap and the line "Videos play from YouTube only when you tap them." The Rakesh doctor-page video is not built (that page is behind consent). Metabolic Health Check gets the demo's three "Why these tests matter" videos.
**Consent banner / cookie policy** — the demo has no banner; words differ from the demo's footer note (accepted assumption 1). Cookie policy is a new DRAFT page (text in `legal-text.ts`).
**Malayalam** — only pages with Malayalam text in the demo: home (`/ml.html`), `/ml/metabolic-check.html`, `/ml/our-story.html`. Left out so no English or invented number appears: prices, patient count, chat examples, FAQ, clinic cards, legal links and the legal column, the "not a substitute for a doctor's advice" line (the demo has no Malayalam for it), the Metabolic Check lead (it contains a price). Nav links with no Malayalam pair go to the English page (marked `hreflang="en"`). Every string is a verbatim `<span class="m">` from the demo; the English twin is never shown.
**GLP-1 page** — changes:
1. no "Check if you may qualify" form, no 3-step checker, no consent tick → **Call 799 4884 799 + WhatsApp** buttons (top and bottom) and "We do not collect your details on this page";
2. never "eligible" (the demo said "qualify" — kept, always with "a specialist decides who qualifies after tests");
3. no medicine or brand names; "release insulin" → "manage sugar after meals" (the word "insulin" is banned by the site's own list);
4. no kg/% promise, no before/after; "work best" → "work well"; "Many people do [lose weight]" → "It varies from person to person, and we cannot promise a result";
5. "many people do better with them" (in "What if I don't qualify?") removed — an unsupported comparison;
6. new FAQ "Is this injection for everyone?" — "No. Not everyone qualifies … some people should not take it at all … if a GLP-1 medicine is not right for you, we say so";
7. the demo's "Draft — not yet reviewed…" label → amber DRAFT label + "Not yet reviewed by our lawyer or Dr. Rakesh. This page may change." (the demo's wording said "Draft" twice on the page);
8. the Malayalam note ("English only for now") dropped — the page is English and says nothing in Malayalam;
9. Step 1 price from `src/content/packages`; ₹3,499 / ₹19,999 and "prices as on 30 November 2026" typed in `src/data/glp1.ts` from the demo (the only place), listed in data-to-confirm for Jithin;
10. "Keep the 'a specialist decides' line" — kept, in the lead and in the FAQ.
**New words (all need the lawyer / Dr. Rakesh):** banner heading + text, cookie policy ON/OFF text, "Call and WhatsApp work the same whichever you choose.", "Videos play from YouTube only when you tap them.", GLP-1 draft line, "Is this injection for everyone?" answer, "Talk to our team … We do not collect your details on this page.", "Will I lose weight?" answer.

## Compliance (sugarcare-marketing-compliance) — verdict per new or changed page
| Page | Verdict | Notes / fixes |
|---|---|---|
| Home (video strip) | **CAUTION** | Video titles are health questions ("Do diabetes medicines damage the kidneys?") — a fear hook if the audio ends on fear (Lens 5). Our tests cannot hear audio: each video has a "watch with sound" row (Jithin / Dr. Rakesh) and the guard blocks go-live until `audioChecked` is true. No faces, no thumbnails, nothing loads before the tap |
| Metabolic Health Check | **CAUTION** | same three videos; copy unchanged otherwise |
| /cookies.html | **CLEAR** (DRAFT, lawyer) | no claims; says what is stored, what is measured, what is never sent, how to change it, that Call/WhatsApp work either way |
| /privacy.html "This website" | **CLEAR** (DRAFT, lawyer) | YouTube line + link to the cookie policy in both states |
| Consent banner | **CLEAR** | Accept = Reject, no pre-tick, no dark pattern. ★ lawyer: heading "We use cookies" while only a browser-storage record is kept (review 12) |
| /ml/ pages (ON) | **CAUTION** | text is the demo's, not read by a native reader (flag false; guard blocks). Scanned: none of മുക്തി, റിവേഴ്സൽ, മാറ്റിയെടുക്ക…, പൂർണ്ണമായി നിയന്ത്രി… appears. No banner on /ml/ (no Malayalam words exist) → no measuring there at all |
| /glp1-care.html (ON) | **CAUTION → HARD STOP for go-live until the lawyer reads it** | ★ describing a prescription-only medicine class to the public (Drugs & Magic Remedies Act, Schedule H advertising rules) is for the lawyer, whole page. Fixed in this phase: no names, no promise, no before/after, no "eligible", "individual results may vary", DRAFT, noindex even live, no form, no events, not in the sitemap, one unsupported comparison removed. Remaining: "GLP-1 medicines can help some adults…" is an outcome sentence for Dr. Rakesh |
| **Layer 2 — the event list** | **CLEAR** | 3 events, 3 fields, no pixel/CAPI, health pages send no path or page view, GLP-1 and /ml/ send nothing. **CAUTION for the future tool:** it must not be Meta Pixel/CAPI or anything shared with an ad platform (Health & Wellness categorisation); leadership decision, not made here |

## UX pass (sugarcare-ux-checks) at 390 and 1440 — severity 1 (nit) … 4 (blocker)
Personas: **(a)** son on his phone who rejects and still wants to call — Reject sits next to Accept, equal; the Call bar is never covered; after Reject focus returns to the page; the cookie policy says "Call and WhatsApp work the same whichever you choose" (added after this pass found the question unanswered). **No issue left.**
**(b)** returning visitor who changes their mind — footer "Cookie settings" reopens the banner and now moves focus into it (review 2); Reject stops events at once. [2, not fixed] the reopened banner does not show the current choice — needs new words from the lawyer.
**(c)** Malayalam reader (ON build) — page, toggle, numbers and sizes behave (tests). [2] nav items without a Malayalam page lead to English pages (marked `hreflang="en"`); [2] no consent text in Malayalam, so /ml/ pages have no banner and measure nothing; [2] "Menu"/"Close menu"/logo names now carry `lang="en"` (review 10), the other aria labels do not have a Malayalam twin; [1] "BP", "HbA1c", "WhatsApp" stay Latin (names and medical short forms).
**(d)** patient reading the cookie policy — plain words, headings, DRAFT notice, Last updated. [2, not fixed] the ON text says what is counted but not who receives the counts or that it is not used for advertising ("Do you send my visit to Facebook?"): no tool is chosen, so any sentence now would be a guess → question 2 below.
Checks: **B1** first screen of each new page shows what it is and one next step — pass. **B2** each page ends on a next step — pass (GLP-1: Call + WhatsApp). **B3** choice made last week, reopened today: stored with date and version, re-asked at 6 months or a new policy version, tested — pass. **B5** back/links — pass (walks). **B6** storage blocked: banner shows, nothing crashes, Accept counts for this page only (tested); a video missing its id is a **build error**, and a bad id tapped does nothing (tested) — pass. **B12** play a video, then Back — no crash, no autoplay (tested) — pass. **B24** answers: *"Do you send my visit to Facebook?"* — OFF: "does not measure your visits … no tracking or advertising cookies"; ON: partly (see d). *"Can I still WhatsApp you if I say no?"* — answered after this pass. *"How do I change my choice?"* — "Change your choice" section + footer button. *"Does the video use my data before I press play?"* — "loads … only after you tap play". *"Is this injection for everyone?"* — GLP-1 FAQ, first in the list after "What is a GLP-1 medicine?". **B26** differences vs the demo — table above. Nothing rated [3]/[4] remains.
Design critique + accessibility review of the screenshots found and fixed: duplicate "Draft" on the GLP-1 label; the banner's policy link was a 15 px tap target (now its own 44 px row); Cookie settings left focus in the footer; the capture-only video stub had an encoding glitch. Accepted: [1] on first load at 390 the banner covers the hero's Book button — both banner buttons and the Call bar stay reachable.

## Review (one independent sub-agent that did not write the code, whole phase diff da4b4e5..HEAD)
| # | Sev | Finding | Fix |
|---|---|---|---|
| 1 | 4 | 404 page had banner + tracker; after Accept an event could carry a visitor-typed path | **fixed** — 404 excluded (no banner, no hooks, no events); unknown-type pages never send a path; address normalised once; unit + Playwright tests, break-once B |
| 2 | 3 | banner focus: Cookie settings left focus in the footer; a choice dropped focus to body | **fixed** — focus in on open, back on choice; test |
| 3 | 3 | `data-track` hooks shipped with tracking OFF | **fixed** — `tap()` returns nothing when OFF; `data-page-type` too; OFF test flipped to "none", break-once A |
| 4 | 3 | go-live build test did not cover the Phase 4 guards end to end | **fixed** — two real live builds (all switches forced on; shipped switches), break-once C |
| 5 | 2 | tracking-ON build carried the GLP-1 path in the tracker JS | **fixed** — the tracker names no GLP-1 path; the build passes it only when the switch is ON; test greps `dist-tracking` |
| 6 | 2 | Malayalam font CSS/files shipped with the switch OFF | **fixed** — imported only by the /ml/ view |
| 7 | 2 | exclusion/health rules matched exact `.html` paths only | **fixed** — see 1 |
| 8 | 2 | unused typed phone number in `glp1.ts` | **fixed** — deleted (the page reads `site.call`) |
| 9 | 2 | banner policy link under 44 px | **fixed**, and the 44 px test now includes links |
| 10 | 2 | English accessible names inside Malayalam header | **partly fixed** — `lang="en"` on menu/close/logo names; other labels have no Malayalam twin |
| 11 | 1 | stale comment in ml.ts | **fixed** |
| 12 | 1 | banner heading "We use cookies" though only browser storage is used | **not changed** — it is the demo's heading; question for the lawyer |
| 13 | 1 | adapters share one event object | **fixed** (frozen copy per adapter, tested); a late-registered adapter still misses the first `page_view` — noted |
| 14 | 1 | claims for a switch that is OFF must still be approved before go-live | **not changed** — safe, over-strict; note for Jithin |
Checked and fine (reviewer): no request before consent or a tap; allow-list enforced by the one constructor; no secrets or IDs; no OFF-switch text in the normal build; no banned word or medicine name; all 88 Malayalam strings verbatim from the demo; every sign-off flag false; every guard condition fails the live build; consent logic (equal buttons, 6 months, versions, storage blocked, Esc is not Accept).

## data-to-confirm.md and claims-to-review.md (generated; replaced by the build / `node scripts/claims-to-review.mjs`)
- **data-to-confirm.md** gained: *Videos* — 20 rows (10 ids to verify on the channel: Jithin; 10 "watched with sound": Jithin / Dr. Rakesh); *Legal pages* — the cookie policy (lawyer); *Company facts* — "Analytics tool" (Jithin, shown only when tracking ON); *Malayalam pages* — one note per page for a native reader + the missing Malayalam disclaimer/legal/banner words (Nirmal + lawyer + native reader); *GLP-1 care page* — lawyer reads the whole page, Dr. Rakesh signs the clinical lines, Jithin confirms prices/counts. The notes do not block go-live by themselves; the guard blocks on the flags above.
- **claims-to-review.md**: 118 rows, **0 approved**. New this phase: a dozen cookie/privacy/banner rows (Nirmal + lawyer, marked by switch state), 10 video rows ("Watch with sound: no cure/reversal claim, no patient shown without consent — Jithin / Dr. Rakesh"), 14 GLP-1 rows (13 Dr. Rakesh: conditions, safety list, side effects, tests, year table, FAQs; 1 lawyer: the whole page).

## Screenshots
Branch `shots/phase-4` (orphan, separate commit): `key/` has banner 390 / 1440 / 844×390 (-on), banner reopened 390 (-on), cookies top 390 (OFF) and (-on), privacy "This website" 390 (OFF and -on), video before and after tap 390, home news 390 + 1440, Our story top 1440, Backed by 1440, home blog cards 1440, phone menu open 390, contact 320, blog post top 390, footer 390 + 1440, ml home 390 (-on), GLP-1 top 390 (-on); `390-light/` and `1440-light/` hold full pages. Each folder has `steps.txt`; `README.md`: "demo v16 facts, unverified; test builds marked -on; no patient data". Made by `scripts/screenshots-phase4.mjs`.

## Assumptions
Accepted by you: (1) banner words differ from the demo; (2) no path on health pages; (3) a choice that cannot be stored counts for that page only; (4) the `cookieSettings` switch is gone (merged into `tracking`).
Mine, for you to confirm:
5. The Malayalam home is `/ml.html` (Astro cannot build `/ml/index.html` under `build.format: 'file'` here); the other two are `/ml/<slug>.html`.
6. /ml/ pages and the GLP-1 page are excluded from **all** events and show **no banner** (stricter than "health-info only"): there is no Malayalam banner text and an English banner would mix languages.
7. Nav links with no Malayalam page lead to English pages instead of being hidden.
8. The GLP-1 prices, counts and date are typed once in `src/data/glp1.ts` from demo v16 and flagged for Jithin; Step 1 uses the package price.
9. Tap hooks and `data-page-type` exist only with tracking ON (review 3).
10. 4.5 and 4.6 share one commit; screenshots from one commit's code (README names it).
11. Videos: ids are the demo's, `verified` and `audioChecked` false for all 10.

## NOT done
- No analytics tool is chosen and no adapter exists — measuring cannot send anything yet (by design).
- No native-reader check of Malayalam; no Malayalam banner, disclaimer or legal words (so /ml/ pages measure nothing and carry no legal line).
- GLP-1 page not read by the lawyer or Dr. Rakesh; the cookie policy and privacy are DRAFT.
- Video ‹ › buttons; the Rakesh doctor-page video; the reopened banner showing the current choice; the "not used for advertising / not sent to Facebook" sentence.
- Review items 12 and 14 not changed (above). No tag, no merge, no Phase 5, `npm run urlmap` not run.

## Questions for Jithin
1. Which analytics tool (if any)? It must not be Meta Pixel/CAPI or share data with an ad platform. Until named, the cookie policy cannot say who receives the counts.
2. Lawyer: (a) is "We use cookies" the right heading for a browser-storage record? (b) approve a sentence for "Do you send my visit to Facebook?" once the tool is known; (c) read the GLP-1 page as a whole (prescription-medicine advertising).
3. Dr. Rakesh: sign off the 13 GLP-1 clinical lines; watch the 10 videos with sound.
4. Who is the native Malayalam reader, and who writes the Malayalam disclaimer and banner words?
5. Are ₹3,499 (detailed tests) and ₹19,999 (one-year programme) right, and the counts (7 visits, 12 calls, 13 sessions, 23 contacts, 7 reviews)?
6. Keep `shots/phase-4` as the shots branch? Tag `phase-4-done` after your review?

## Files for Navaneeth to upload to Drive › 15 Navaneeth
`docs/reports/PHASE_4_REPORT.md` · `docs/data-to-confirm.md` · `docs/claims-to-review.md` · the screenshots' `key/` folder from branch `shots/phase-4`.
