# CARD-DEPTH report — soft top tint + soft shadow on cards, behind a preview-only switch (OFF) (9 Dec 2026)

**Status:** the switch `cardDepth` is built and **OFF**.
- **Switch OFF:** every built file (all 38 pages, CSS, JS, pictures, sitemap) is **byte-identical to the base build at `deead17`**. This is tested on every `npm test`; the footer's year is the only text treated as neutral.
- **Switch ON:** only in a preview build, `PREVIEW_CARD_DEPTH=1`, with the same guards as `PREVIEW_HOME_INTERACTIVE`. A live build, a Vercel production build and any Vercel build that is not a Preview all refuse it.
- **Full `npm test` at the final code sha `040c1a3`:** **exit 0, 0 failures in every stage** (17:55:59 → 18:19:04, 23 min 5 s).
- **Live-build dry run with the switch OFF:** **0 blocking, 0 warnings**.
- **Review:** an independent sub-agent reviewed it; its findings are fixed (`040c1a3`).
- **Screenshots:** branch `shots/website-card-depth` (`dacfcd2`).
- **Not changed:** `PUBLIC_SITE_LIVE` is still false and every other switch is still OFF. `CLAUDE.md` is not edited.
- **Not done:** no merge, deploy, vercel command or DNS change.

**Two places where the build differs from the brief (questions 1 and 2 at the end):**
- The **WhatsApp chat cards** and the two **lavender cards** get the **shadow only, no tint**. With the tint, a grey text on them falls under 4.5:1 at the darkest point, for any tint from 5 to 7 %.
- The **tokens are in `src/styles/card-depth.css`, not in `tokens.css`**. `CLAUDE.md` says `tokens.css` is a byte-for-byte copy that is never edited, and an OFF build may not change any shipped file.

**Skills:**
- **Loaded:** sugarcare-core (its short checklist of ux-checks, design, copy, accessibility, build safety and planning), sugarcare-design, test-driven-development, incremental-implementation.
- **NOT loaded as full skills; their rules were followed through sugarcare-core and this repo's own tooling:**
  - systematic-debugging: used as a practice. Each failure was traced to its cause before any fix: the CSS link order, the contrast fail, the three weak breaks.
  - verification-before-completion: every claim in this report comes with a real run.
  - git-workflow-and-versioning: small commits, push only the two allowed branches.
  - dmpro-build-safety: no database, roles, money or stock. Sections 5–6 were followed: switch OFF, break once, shots on their own branch, review.
  - requesting-code-review: one independent review sub-agent.
  - frontend-ui-engineering, sugarcare-ux-checks (full), accessibility, design-critique: covered by sugarcare-core, sugarcare-design, the contrast tests and the review.
  - playwright-cli: this repo's own Playwright was used.

  Not loading them was a judgement made to save context in a long session. I'm saying so here rather than leaving them off the line.

## Environment checks
- `git fetch`: `origin/website/home-interactive` = local HEAD = `deead17`. ✔
- `git status`: **not clean** at the start:
  - `.gitignore` had 2 uncommitted lines (`.vercel`, `.env*`);
  - an empty untracked file `No` was in the repo root.

  I stopped and asked. Answer: "Option 1: commit it". So:
  - the 2 lines were committed as `716e87f` "chore: ignore .vercel and .env* (local Vercel link files)", on top of `deead17`;
  - the empty `No` was deleted;
  - `website/card-depth` was branched from `716e87f`.

  The code is the same as `deead17`, because the commit only changes `.gitignore`. `.env.local` was not opened. `website/home-interactive` was not pushed: `716e87f` reaches origin only through `website/card-depth`.
- Ports 4321 / 4322: free. Node `v24.22.3` (= `.nvmrc`).
- The session restarted once during the final `npm test`. The scratchpad was cleared. The repo and its commits were intact, and the full run was started again from the start.

## Commits (`website/card-depth`)
| sha | message |
|---|---|
| `716e87f` | chore: ignore .vercel and .env* (local Vercel link files) |
| `be72ea2` | feat(card-depth): cardDepth switch (OFF); PREVIEW_CARD_DEPTH=1 for preview builds only |
| `01aa633` | feat(card-depth): soft top tint + soft shadow on the IN cards, switch ON only |
| `340047d` | test(card-depth): OFF = every dist file identical to deead17; ON = IN cards only, tint range, contrast, print, no orange; test:card-depth in npm test |
| `040c1a3` | fix(card-depth): review findings — chat card shadow on header + body only, no chat tint (4.34:1), contrast check layers see-through backgrounds, golden file ignores the footer year |
| (this commit) | docs: CARD-DEPTH report |
| `dacfcd2` on `shots/website-card-depth` | docs: website-card-depth screenshots |

No tag.

## Files
- **New:**
  - `src/styles/card-depth.css`: the one shared style, with its own tokens.
  - `src/data/card-depth-decision.ts`: Jithin's decision row `decision-card-depth`.
  - `src/env.d.ts`: types for the three compile-time constants.
  - `tests/card-depth.spec.ts`, `tests/card-depth.test.ts`, `tests/helpers/golden.ts`.
  - `tests/expected/dist-deead17.sha256`: 121 files.
  - this report.
- **Changed:**
  - **Switch and guards:** `src/data/flags.ts`, `src/lib/switches.ts`, `src/lib/go-live.ts`, `astro.config.mjs`.
  - **Stylesheet link (ON only):** `src/layouts/BaseLayout.astro`.
  - **The mark on each IN card:**
    - components: `src/components/{ClinicCard,Tiles,Steps,ProgrammeCards,CheckBox,NewsCard,PostCard,ChatStories,WeightBlock,PeopleList}.astro`;
    - pages: `src/pages/[clinic].astro`, `src/pages/our-story.astro`.
  - **Tests and scripts:** `tests/go-live-build.test.mjs`, `tests/expected/README.md`, `package.json` (`test:card-depth`, added to `npm test`).
  - `.gitignore`: `dist-card-depth/`.

## Task 1 — Inventory (IN = gets the style)
| Component (file) | Shows on (normal build) | IN / OUT | Why |
|---|---|---|---|
| Clinic card (`ClinicCard.astro`, `.clinic-card`) | `/`, `/clinics.html` | **IN** | white bordered card |
| Online-consultation clinic card (same component, `.clinic-card-online`) | `/`, `/clinics.html` | **IN — shadow only** | lavender fill: there is no white for the tint to fade into, and on a lavender card the tint takes grey text under 4.5:1 (see the contrast table) |
| Condition / "what we treat" tile (`Tiles.astro`, `.tile`) | `/`, `/what-we-treat.html`, clinic pages | **IN** | white bordered card |
| Step card (`Steps.astro`, `ol.steps > li`) | `/`, `/metabolic-check.html`, clinic pages | **IN** | white bordered card; the purple number circle is not a header |
| Programme / price card (`ProgrammeCards.astro`, `.plan`) | `/`, `/programmes.html` | **IN** | white bordered card (the starred one keeps its 2 px purple border) |
| Metabolic check: tests box (`CheckBox.astro`, `.pkg-tests`) | `/`, `/programmes.html`, `/metabolic-check.html`, clinic pages | **IN** | white bordered box |
| Metabolic check: price + booking box (`CheckBox.astro`, `.pkg-buy`) | same | **IN — shadow only** | lavender fill: its grey label "Metabolic Health Check" measured **4.23:1** with the tint on `/programmes.html` (lavender section), and about 4.29:1 even at 5 % |
| News card (`NewsCard.astro`, `.news-card`) | `/in-the-news.html`, `/our-story.html` | **IN** | white bordered card |
| Blog card (`PostCard.astro`, `.post-card`) | `/`, `/blog.html` | **IN** | white bordered card |
| WhatsApp chat card (`ChatStories.astro`, `figure.chat`) | `/` | **IN — shadow only, on the header + chat body** | Shadow: on the purple header and the chat body (the card itself), not on the figure, whose caption sits below the card. **Tint: none.** The grey time in the patient's bubble (a see-through lavender) is **4.34:1** at the darkest point of a 6 % tint (4.27–4.41 for 5–7 %). |
| Weight-care point card (`WeightBlock.astro`, `.pts > li`) | `/`, `/weight-care.html` | **IN** | white bordered card |
| Clinic page fact card (`[clinic].astro`, `.cp-facts > li`) | clinic pages (e.g. `/chemmad.html`) | **IN** | white bordered card |
| Our-story card (`our-story.astro`, `.story-card`) | `/our-story.html` | **IN** | white bordered card |
| Our-story team card (`our-story.astro`, `.team-card`) | people-preview build only | **IN** | white bordered card (built only in the people preview) |
| Our-story backer box (`our-story.astro`, `.bk`) | `/our-story.html` | **IN** | white bordered box (the PedalStart logo has a white background; at the logo's height the tint is about 1 %) |
| Doctors / dietitians contact box (`PeopleList.astro`, `.people-empty`) | `/doctors.html`, `/dietitians.html` | **IN** | white bordered contact / booking box |
| Doctor card (`DoctorCard.astro`) | `/doctors.html` etc. (none shown yet) | OUT | no box: a photo tile + text, no border |
| Video cards (`VideoPlayer.astro`, `.yt-box`) | `/`, `/metabolic-check.html` | OUT | the poster picture fills the whole box: a tint would sit under it (invisible) or over it (tinting a photo) |
| FAQ items (`Faq.astro`) | many pages | OUT | not boxed (a line under each question) |
| Notice / amber warnings (`Notice.astro`, `.legal-note`) | many pages, legal pages | OUT | banners / alerts and legal pages (OUT by default) |
| Buttons, chips, form fields, cookie banner, header, footer, action bar, floating WhatsApp | everywhere | OUT | OUT by default |
| Plate (`PlateDiagram` / `PlatePhoto`), body map / CKM figure, home hero photo | `/` | OUT | OUT by default (photo / figure) |
| Chat bubbles, quick-reply chips, plate and body-map pop-up boxes | `/` | OUT | parts inside a card, or pop-ups (not cards) |
| Malayalam page items (`MlPageView.astro`, `.ml-item`) | `/ml/…` | OUT | behind the `malayalam` switch (OFF); not built |
| GLP-1 page boxes (`[glp1page].astro`) | `/glp1-care.html` | OUT | behind the `glp1` switch (OFF, hard stop); not built |
| Generic `Card.astro` | gallery only | OUT | used on no page |

## Task 2 — The style (switch ON only): exact values
One stylesheet, `src/styles/card-depth.css`, linked by `BaseLayout` only while the switch is ON. One attribute, `data-card-depth` (values: empty = tint + shadow; `shadow-only`; `headed` = chat card).
```css
:root {
  --card-depth-tint: var(--sc-purple-06);      /* = rgba(74, 47, 160, 0.06): #4A2FA0 at 6 % */
  --card-depth-tint-end: rgb(74 47 160 / 0);   /* the same purple, clear: the card's own white shows */
  --card-depth-stop: 25%;                      /* ends at 25 % of the card's height */
  --card-depth-shadow: 0 1px 2px rgb(26 14 80 / 0.06), 0 10px 24px -10px rgb(26 14 80 / 0.16);
}
[data-card-depth] {
  background-image: linear-gradient(to bottom, var(--card-depth-tint) 0%, var(--card-depth-tint-end) var(--card-depth-stop)) !important;
  box-shadow: var(--card-depth-shadow);
}
[data-card-depth='shadow-only'], [data-card-depth='headed'] { background-image: none !important; }
[data-card-depth='headed'] { box-shadow: none; }
[data-card-depth='headed'] > .chat-bar, [data-card-depth='headed'] > .chat-body { box-shadow: var(--card-depth-shadow); }
@media print {
  [data-card-depth], [data-card-depth] > .chat-bar, [data-card-depth] > .chat-body { background-image: none !important; box-shadow: none !important; }
}
```
- **The tint is a layer over the card's own background colour,** which is not changed.
- **`!important` is used on the tint only.** The site links this stylesheet *before* the cards' own stylesheets, and every card sets `background:`, which would wipe the tint.
- **Not touched:** borders, radius, text, colours and hover. There is no animation. Tested.
- **No orange:** checked in the stylesheet and on the built CSS.
- **How the cards get the mark:** compile-time constants (`__CARD_DEPTH__`, `__CARD_DEPTH_SHADOW_ONLY__`, `__CARD_DEPTH_HEADED__`, set in `astro.config.mjs`); OFF they are `{}`.
  - The first try was a small shared helper module. That changed the order in which Astro links the cards' stylesheets in 13 pages, so OFF was no longer byte-identical. I found that cause before changing the approach.

## How to turn it ON for a Vercel preview (Jithin)
1. In Vercel, go to Project → Settings → Environment Variables. Add `PREVIEW_CARD_DEPTH` = `1`.
   - Tick **Preview** only (not Production, not Development).
   - Limit it to the branch `website/card-depth`. Without a branch limit it turns on for **every** branch's preview, `main`'s included.
2. Redeploy that branch's preview.
3. To turn it off again, delete the variable and redeploy.

Even if the variable is ticked for Production by mistake, the production build stops with `PREVIEW_CARD_DEPTH=1 on a Vercel production build`. A live build (`PUBLIC_SITE_LIVE=true`) stops with `PREVIEW_CARD_DEPTH=1 turns the cardDepth switch on — preview builds only, never live` and `cardDepth: Jithin's decision not recorded — decision-card-depth`.

**Local preview:**
```
PREVIEW_CARD_DEPTH=1 npx astro build && npx astro preview --port 4322 --ignore-lock --outDir dist-card-depth
```
It can be combined with `PREVIEW_HOME_INTERACTIVE=1`; the build then goes to `dist-home-interactive/`. Combined with the gallery, people-preview, draft or `TEST_SWITCHES` builds, it adds the style to those folders too; those are local test builds only and are not tested together.

## Tests — `npm test` at `040c1a3` vs the base (`b31ea28`, last full run in HOME_INTERACTIVE_REPORT.md)
Final run: **exit 0**, 17:55:59 → 18:19:04 (23 min 5 s). **0 failures in every stage.**

| stage | base `b31ea28` | `040c1a3` | why it changed |
|---|---|---|---|
| unit | 389 / 0 fail | **399** / 0 fail | +10: `tests/card-depth.test.ts` 7 (committed OFF; values; Vercel production / non-preview refused; flag ON; output folder; live refuses the variable; decision blocks live while ON); `tests/go-live-build.test.mjs` +3 real builds (live + variable fails; Vercel production refused; Vercel preview builds the marks + stylesheet and the normal build has neither) |
| Playwright default (both sizes) | 834 passed, 525 skipped | **838** passed, **559** skipped | +4: the 2 OFF tests of `card-depth.spec.ts` (every `dist/` file = base build; no trace of the switch) × 2 sizes. +34 skipped: the 17 ON tests × 2 sizes (they run in the new stage below) |
| link check / noindex (dist) | 0 broken (1925 internal links) / 38 pages | 0 broken (1925) / 38 pages | same |
| gallery | 38 | 38 | same |
| people preview | 150 passed, 90 skipped | 150 / 90 | same |
| tracking | 39 | 39 (21 skipped) | same |
| switches | 267 | 267 (145 skipped) | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 passed, 18 skipped | 20 / 18 | same |
| draft | 189 | 189 (41 skipped) | same |
| home-interactive | 157 passed, 19 skipped + 0 broken (1965 links) / 38 noindex | 157 / 19 + 0 broken (1965) / 38 | same |
| **card-depth (new: `PREVIEW_CARD_DEPTH=1` → `dist-card-depth/`)** | — | **122 passed, 4 skipped** + link check 0 broken (1963 internal links) / noindex on all 38 pages | `card-depth.spec.ts` ON 17 × 2 = 34 and `csp.spec.ts` on the ON build 44 × 2 = 88 (0 CSP violations, 0 third-party requests). Skipped: the 2 OFF tests × 2 sizes. Links 1963 = 1925 + the stylesheet link on 38 pages |

The ON tests (`tests/card-depth.spec.ts`) check:
- every page links the stylesheet once, in `<head>`, with no inline style;
- the stylesheet holds only the tint and the shadow, with no border, radius, orange, hover or animation; print has none of them;
- the only gradient in the built CSS is the card-depth one, and orange is still only in the rule and the wordmark;
- on every built page, the mark is only on IN cards and every IN card has it;
- per page (`/`, clinics, programmes, blog, in-the-news, what-we-treat, metabolic-check, weight-care, our-story, `/chemmad.html`, doctors), on each IN card:
  - the tint is purple 5–7 % and ends at 20–30 %;
  - the shadow is exact;
  - shadow-only and chat cards have no tint;
  - OUT elements have neither;
  - no stray gradient;
  - text is ≥ 4.5:1 on the darkest point;
- print: no tint and no shadow;
- borders and radii are the same with the stylesheet disabled.

## Break-once (each new rule broken on purpose once; the file was put back from a copy after each; `git status` clean after)
A scratch script applied each break, ran the named test (desktop-1440 for the browser tests) and put the file back.

| # | Rule broken | Test that must fail | Result |
|---|---|---|---|
| C1 | stylesheet linked while OFF | OFF: no trace + byte-identical | FAILED |
| C2 | the mark printed while OFF | OFF: byte-identical + no trace | FAILED |
| C3 | `cardDepth: true` committed | unit: committed OFF | FAILED |
| C4 | Vercel production check removed | unit: production refused | FAILED |
| C5 | same, on a real build | real build: production refused | FAILED |
| C6 | Vercel allow-list (Preview only) removed | unit | FAILED |
| C7 | "never into dist" removed | unit: output folder | FAILED |
| C8 | go-live preview line removed | unit: live refuses the variable | FAILED |
| C9 | same, on a real build | real live build | FAILED |
| C10 | decision line removed | unit: switch ON blocks live until recorded | FAILED |
| C11 | `cardDepth` not passed to the guard in `astro.config.mjs` | real live build | FAILED |
| C12 | the mark on an OUT element (Notice) | ON: mark only on IN cards | FAILED |
| C13 | the mark missing on step cards | ON: every IN card marked | FAILED |
| C14 | tint 10 % | ON: tint 5–7 % | FAILED |
| C15 | tint ends at 40 % | ON: stop 20–30 % | FAILED |
| C16b | chat cards tinted again | ON `/`: chat cards have no tint | FAILED |
| C17 | print block removed | ON: print has no tint, no shadow | FAILED |
| C18 | orange in the tint | ON: stylesheet has no orange | FAILED |
| C19 | a `:hover` rule added | ON: no hover / animation | FAILED |
| C20 | 4 px radius added, plain rule | ON: border and radius unchanged | **first try PASSED.** Cause: this stylesheet is linked before the cards' own stylesheets, so a plain rule there loses and the radius never changed (the break did nothing, the test was right). Break re-made with `!important` (C20b) → FAILED |
| C21 | heavier shadow (16 % → 40 %) | ON: shadow exact | FAILED |
| C22 | a gradient on the Notice banner | ON: OUT elements have no gradient | **first try PASSED**: same cause as C20 (the Notice's own `background:` won). Re-made with `!important` (C22b) → FAILED |
| C23 | a text colour that passes on white (4.74:1) but not on the tint (4.28:1) | ON: contrast on the darkest point | **first try PASSED**: the colour was put on `.tile p.fine`, which no tile on `/what-we-treat.html` uses. Re-made on `.tile p` (C23b) → FAILED (`.tile: 4.34:1 …`) |
| C24 | the lavender price box tinted again | ON `/programmes.html` | FAILED |
| C25 | stylesheet linked twice | ON: linked once, in `<head>` | FAILED |
| C26 | chat card shadow back on the figure (round the caption) | ON `/`: no shadow on the figure, shadow on header + body | FAILED (review fix) |
| C27 | a see-through background under tile text (purple 22 %: 4.75:1 without the tint, 4.34:1 with it) | ON: contrast layers see-through backgrounds | FAILED (`.tile: 4.34:1 "From early warning signs…"`); the old check skipped it (review fix) |
| C28 | "never into dist" by the last path part only (`./dist/.` slips through) | unit: output folder | FAILED (review fix) |

C1–C25 ran on `340047d`; C16b, C17, C22b, C26–C28 ran again on the review-fix code.

## Contrast (switch ON, darkest point of the tint = 6 % `#4A2FA0` over the card's own background; lowest text per card and colour)
Measured by `tests/card-depth.spec.ts` in the browser, both sizes. Any see-through background between the text and the card is layered on top. Pass = 4.5:1.

**Tinted cards** (asserted ≥ 4.5:1). The darkest point on white is `rgb(244, 243, 249)`.

| Card | Text colour | Lowest | Example |
|---|---|---|---|
| clinic card | ink `#1A0E50` / purple `#4A2FA0` / muted `#5C5478` | 15.53 / 8.61 / **6.34** | "Timings and doctor days" |
| tile (what we treat) | ink / muted | 15.53 / **6.34** | |
| step card | ink / muted | 15.53 / **6.34** | |
| programme card | ink / purple / muted; "Most chosen" chip (purple on its see-through lavender) | 15.53 / 8.61 / **6.34**; 8.07 | |
| metabolic check tests box | ink / muted | 15.53 / **6.34** | |
| news card | ink / purple / muted | 15.53 / 8.61 / **6.34** | |
| blog card | ink / purple / muted | 15.53 / 8.61 / **6.34** | |
| weight-care point card | ink / muted | 15.53 / **6.34** | |
| clinic page fact card | ink / muted / faint `#6E668C` | 15.53 / 6.34 / **4.82** | "Call to book" (`/chemmad.html`) |
| our-story card | ink / muted | 15.53 / **6.34** | |
| backer box | purple | **8.61** | "pedalstart.com" |
| doctors / dietitians contact box | ink / purple | 15.53 / **8.61** | |

Lowest tinted text anywhere: **4.82:1** (faint grey on a clinic-page fact card).

**Shadow-only cards.** They have no tint; they are measured here as if tinted 6 %, which is why they have none.

| Card | Lowest if tinted | Text |
|---|---|---|
| price + booking box (`.pkg-buy`, lavender, on the lavender section of `/programmes.html`) | **4.23** ✗ | "Metabolic Health Check" (faint) |
| online-consultation clinic card (lavender) | 5.94 | muted (it would pass; it has no tint because there is no white for the tint to fade into, same rule as the price box) |
| WhatsApp chat body | **4.34** ✗ | the time "10:04" (faint) in the patient's see-through bubble |

## Review — independent sub-agent (read-only, from git objects; did not write the code), on `716e87f..340047d`
Verdict: **"OK with fixes"**. It confirmed:
- the OFF path (constants only in templates; the unused stylesheet is pruned; the full file list is compared);
- the guards, the inventory and the CSS;
- the measured 4.23:1.

| # | Finding | What was done (`040c1a3`) |
|---|---|---|
| 1 Important | Chat card: the shadow and radius were on the figure, so they wrapped the caption under the card | **Fixed:** shadow on `.chat-bar` + `.chat-body` (the card), none on the figure, radius rule removed. Tested (C26). Blur room: it extends about 2 px sideways and 12 px down, and the scroll row has 4 px side padding with the caption below the card, so it is not clipped. |
| 2 Important | The OFF golden test would fail on 1 Jan 2027 (`Footer.astro` prints the build year) | **Fixed:** `distManifest()` hashes `© <year> ` as `© YYYY ` in HTML; regeneration in `tests/expected/README.md`. The older golden `tests/expected/home-main-c7e4d88.html` (HOME-INTERACTIVE) has the **same year problem**. It is not touched here; question 5 below. |
| 3 Important | The contrast check skipped text with any background on the way to the card, so chat cards were never checked. The patient bubble's time is 4.34:1 at the darkest point. | **Fixed:** see-through backgrounds are layered, not skipped (C27). The chat cards now have **no tint** (question 1). |
| 4 Minor | Literal colour where the token `--sc-purple-06` exists | **Fixed:** the tint uses `--sc-purple-06`. |
| 5 Minor | References to a file that no longer exists, and to this report | **Fixed:** comment corrected; this report written. |
| 6 Minor | "never dist" compared the last path part only (`./dist/.` passed) | **Fixed** for `cardDepthOutDir` (resolved folder name; C28). The same weakness is in the older `homeInteractiveOutDir`, which is not touched here (noticed, out of scope). |
| 7 Minor | Combined with other test builds, the style silently goes into those folders | Documented above (local test builds only). |
| 8 Minor | The Vercel Preview variable turns it on for every branch's preview | Documented above: limit it to `website/card-depth`. |
| 9 Minor | The PedalStart logo has a white background on the backer box | Noted in the inventory: about 1 % tint at the logo's height, practically invisible. |

The fixes were not given to a second review agent. They were checked by the tests, break-once (C16b, C17, C22b, C26–C28) and the final full run.

## Live-build dry run (switch OFF)
Scratch worktree at `040c1a3`, removed after; the main checkout was untouched.
1. All 76 rows of the facts sheet were filled with made-up values, by the same rule as `allOk` in `tests/facts.test.ts`.
2. `node scripts/facts-apply.ts <filled.csv> --write`.
3. `PUBLIC_SITE_LIVE=true astro build` (no `PREVIEW_*` variable), into a folder inside the worktree:
```
60 confirmed, 16 changed, 0 removed, 0 still not confirmed — live build will PASS
  the live build still has 0 problem(s): 0 on this sheet, 0 draft claims (own approval), 0 legal pages (lawyer's review), 0 patient count (a claim)
*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***
18:19:28 [sugarcare-data-check] data check passed: clinics 10, doctors 11, dietitians 12, programmes 4, packages 1, news 11, team 2, backers 5, posts 4
18:19:28 [sugarcare-data-check] go-live check passed
18:19:30 [sugarcare-offlive-prune] live build: left out the pages that have no live version: cookies.html, refunds.html, shipping.html, disclaimer.html, ai-use.html, grievance.html, accessibility.html
18:19:30 [build] 38 page(s) built in 1.36s
18:19:30 [build] Complete!
```
**Exit 0, 0 blocking lines, 0 warnings.** The live output has 0 card-depth files and 0 `data-card-depth` marks.

## Screenshots
Branch `shots/website-card-depth` (orphan, its own commit `dacfcd2`), folders `1440-light/` and `390-light/`.
- Each picture is there twice: `-on` (switch ON) and `-off` (switch OFF = today's site).
- Pages: home (whole page), clinics, programmes, blog list.
- Close-ups at scale 2: clinic cards, chat cards, programme cards, a blog card.
- `steps.txt` in each folder, and a `README.md`.
- None of them are on the feature branch or under `docs/`.

## For Jithin — the rule it breaks, and the line you would add if you approve
- **Breaks** `CLAUDE.md` → Always → Brand: "No gradients, no heavy shadows." The brand skill says the same ("Gradients of any kind" / "Heavy or stacked shadows", under "Never do these").
- **If you approve,** add this under that Brand bullet (like the banner.jpg exception), and record `decision-card-depth` in `src/data/card-depth-decision.ts`:

  > - Exception (Jithin, <date>): the `cardDepth` card style — a top tint of brand purple 6 % (`--sc-purple-06`) fading to clear at 25 % of the card's height, and the soft two-layer shadow `0 1px 2px` ink 6 % + `0 10px 24px -10px` ink 16 %, on the cards listed in `docs/reports/CARD_DEPTH_REPORT.md` only (`src/styles/card-depth.css`). No other gradient, no other shadow; never on buttons, chips, banners, header, footer or photos; none in print.

  Then turn the switch on in `src/data/flags.ts` in its own change. Tests must move with it:
  - the OFF golden becomes the ON build;
  - `tests/brand.spec.ts` "built CSS has no gradients" must allow exactly `card-depth`;
  - the unit test "committed OFF" goes.

## Assumptions
1. "Tint to the card's white" is built as a tint to **clear**, so the card's own background shows through. On white cards that is the same thing; it also keeps the colour of any card the tint lies on.
2. **Lavender cards and chat cards get the shadow only**, because the brief's hard rule (≥ 4.5:1 at the darkest point) cannot hold there for any tint from 5 to 7 % (measured).
3. Tokens in `card-depth.css`, not `tokens.css` (`CLAUDE.md`: never edit it; OFF byte-identity).
4. The team card (people-preview build only) is IN, for consistency.
5. "Byte-identical to deead17's build" is checked on every file of `dist/`, with the footer year treated as neutral (otherwise the golden file breaks every 1 January).

## NOT done
- Merge, PR, deploy, setting the variable in Vercel: Jithin.
- The `CLAUDE.md` exception line: only if Jithin approves; not edited.
- Recording `decision-card-depth`.
- `/security-review`: skipped. There is no backend, secret or form, and the change is CSS plus attributes only.
- Safari: not tested; this repo tests Chromium only.
- Other preview builds combined with the switch (gallery, people, draft, `TEST_SWITCHES`).

## Questions for Jithin
1. **WhatsApp chat cards:** the brief wanted the tint to start under the purple header. With the tint, the grey time in the patient's bubble is 4.34:1 at the darkest point (4.27–4.41 for 5–7 %), so they have the **shadow only**. Options:
   - keep it like this;
   - accept the tint because at the bubble's real position (45–60 px down) it is about 4.56–4.63:1;
   - darken that time text from `--sc-faint` to `--sc-muted`, which is a change to the live chat cards too.
2. **Lavender cards** (the metabolic-check price box and the online-consultation clinic card): shadow only, for the same reason (4.23:1). OK?
3. Do you approve the card style for the live site? If yes, add the exception line above.
4. Should video cards get the shadow (not the tint)? They are OUT now, because the poster fills the box.
5. `tests/expected/home-main-c7e4d88.html` (HOME-INTERACTIVE golden) will fail on 1 Jan 2027 because of the footer year, as the review found for this one. Fix it the same way, in its own change?

---

# Follow-up 1 — `pageGradient`: a slowly drifting brand-colour page background, solid white cards (9 Dec 2026)

A new preview-only switch, **`pageGradient` (OFF)**, independent of `cardDepth` and `homeInteractive`. Base: `website/card-depth` @ `64a2346`.

**Skills:** all 13 loaded — incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion,
git-workflow-and-versioning, dmpro-build-safety (sections 5–6), requesting-code-review, frontend-ui-engineering, sugarcare-design,
sugarcare-ux-checks, accessibility-review (in place of `accessibility`, Navaneeth OK 9 Dec), design-critique, playwright-cli. None missing.

**Environment:** branch clean at `64a2346`; ports 4321 / 4322 free before each server I started (only my own `astro preview` used, stopped
after each run); Node per `.nvmrc`; nothing installed. `CLAUDE.md` and `tokens.css` not edited. `PUBLIC_SITE_LIVE=true` only in the scratch
dry-run worktree (removed).

## The STOP, and the decision
The first contrast probe (18 pages, 1440 + 390) failed: the fine-print grey `#6E668C` is 3.75:1 on purple 20 % (13 elements: bylines,
breadcrumb separators, `.fine` notes, doctor-card role lines). I stopped and listed options. **Navaneeth, 9 Dec — option 3:** purple 20 %,
orange 25 %, the two fields never overlap (with a 0 / 25 / 50 / 75 / 100 % test), and when ON only the fine-print grey on text that sits
directly on the page shows in the existing secondary grey `#5C5478` (`--sc-muted`); fine print inside white cards unchanged; no new colour,
no `tokens.css` edit. The re-run probe passed on all pages (below), so the brief continued.

## Commits (`website/card-depth`)
| sha | message |
|---|---|
| `4fd54b9` | feat(page-gradient): pageGradient switch (OFF); PREVIEW_PAGE_GRADIENT=1 for preview builds only |
| `6dfc9b0` | feat(page-gradient): drifting purple 20 % / orange 25 % page background, solid white cards, fine print on the page in the secondary grey — switch ON only |
| `9a42aa9` | test(page-gradient): OFF = base build; ON = layer, fields, no overlap over the loop, reduced motion, print, white cards, nothing else changes, contrast; test:page-gradient in npm test |
| `65f9477` | test(page-gradient): the light bands must be see-through (asserted, not only allowed) |
| `1615c45` | test(page-gradient): log the lowest contrast per text colour and field; scripts/fps-scroll.mjs |
| `fe51c9a` | docs(page-gradient): fps-scroll.mjs header says what it really measures |
| `4420d79` | fix(page-gradient): review findings — figures on a white panel, .pp-facts dt remapped, fields placed from the top left, contrast on every page |
| (this) | docs: CARD-DEPTH follow-up 1 report |

Shots: `shots/website-card-depth` @ **`5be57e3`** (`followup-1/`). No tag.

## Files
- **New:** `src/styles/page-gradient.css`; `src/data/page-gradient-decision.ts` (decision row `decision-page-gradient`, owner Jithin);
  `tests/page-gradient.spec.ts`; `tests/page-gradient.test.ts` (8 unit tests); `tests/helpers/card-inventory.ts` (IN / PAGES moved out of
  `card-depth.spec.ts`, shared); `scripts/fps-scroll.mjs` (`npm run fps:page-gradient`, not in `npm test`).
- **Changed:** `src/data/flags.ts` (`pageGradient: false`); `src/lib/switches.ts` (`pageGradientSwitch`, `pageGradientOutDir`, same guards as
  cardDepth); `src/lib/go-live.ts` (preview line + decision line); `astro.config.mjs` (switch, output folder `dist-page-gradient/`, the card
  mark when cardDepth OR pageGradient is ON); `src/layouts/BaseLayout.astro` (stylesheet link + `<div class="page-bg" aria-hidden="true">`
  first in `<body>`, both only when ON); `tests/go-live-build.test.mjs` (+3 real builds); `tests/card-depth.spec.ts` (imports the inventory);
  `tests/helpers/brand.ts` (orange pattern — see below); `package.json` (`test:page-gradient` in `npm test`, `fps:page-gradient`);
  `.gitignore` (`dist-page-gradient/`, `dist-all-three/`).

**Brand-helper fix found on the way:** the orange scanner `ORANGE` in `tests/helpers/brand.ts` ended in `#e86a1a\b`, so it missed orange
with an alpha (`#e86a1a40`) and `rgb(232 106 26 / …)` — exactly how a minifier writes a see-through field. It now catches both;
`brand.spec.ts` still passes (the live CSS has no such value).

## The look (switch ON only) — exact values
| what | value |
|---|---|
| layer | `<div class="page-bg" aria-hidden="true">` first in `<body>`; `position: fixed; inset: 0; z-index: -1; overflow: hidden; pointer-events: none` |
| purple field (`::before`) | `#4A2FA0`, radial `closest-side`: **20 %** at the centre → 16 % at 25 % → 10 % at 50 % → 4 % at 75 % → 0 at the edge. Box `left -15vw, top -15vh, 75vw × 75vh` (centre 22.5 / 22.5 % of the screen, radius 37.5 %) |
| orange field (`::after`) | `#E86A1A`, radial `closest-side`: **25 %** → 20 % → 12.5 % → 5 % → 0. Box `left 65vw, top 65vh, 45vw × 45vh` (centre 87.5 / 87.5 %, radius 22.5 %) — purple is 2.8× its area |
| drift | one loop **50 s**, `ease-in-out`, infinite; keyframes 0 % / 100 % at rest, 50 %: purple `translate(8vw, 6vh)`, orange `translate(-8vw, -6vh)`; transform only; `will-change: transform` |
| never overlap | sizes, places and travel all in vw / vh → in screen-% both fields are circles; straight opposite paths, so they are closest at 50 %: centres 72.2 apart vs radii 37.5 + 22.5 = 60 → **12.2 % of the screen to spare** (tested ≥ 5) |
| reduced motion | `animation: none; will-change: auto` — the fields stay, static |
| print | layer `display: none`; no card shadow → plain white |
| light bands | `.blk-lav` → `transparent` (the page shows). Dark bands, header, footer, buttons, chips, form fields, the plate photo unchanged |
| IN cards | solid white `--surface-2` + `background-image: none` (no tint, also with cardDepth ON) + shadow `0 1px 2px rgb(26 14 80 / .06), 0 10px 24px -10px rgb(26 14 80 / .16)` (the existing cardDepth shadow); borders unchanged. Chat cards: shadow on the purple header bar and on the chat body, chat body white |
| fine print on the page | `.fine` (not inside a card), `.byline`, breadcrumb `›`, `.dc-role`, `.dc-clinics`, `.pp-facts dt` → `--sc-muted` `#5C5478` |
| figures | the body map (homeInteractive) and the CKM circles are drawn in see-through purple; they sit on a plain white panel (`--surface-2`, radius `--r-lg`), so a field behind never blurs their outline (review finding, see below) |

## How to turn it ON (Jithin)
- **Vercel:** Project → Settings → Environment Variables → `PREVIEW_PAGE_GRADIENT` = `1`, environment **Preview only** (best: limited to the
  branch `website/card-depth`), redeploy that branch. A Production build with it fails; a Vercel build that is not a Preview fails; a live
  build (`PUBLIC_SITE_LIVE=true`) with it fails and names `decision-page-gradient`. Add `PREVIEW_CARD_DEPTH=1` and
  `PREVIEW_HOME_INTERACTIVE=1` too to see all three together.
- **Laptop:** `PREVIEW_PAGE_GRADIENT=1 npx astro build` (goes to `dist-page-gradient/`, never `dist/`), then
  `npx astro preview --port 4322 --ignore-lock --outDir dist-page-gradient`.

## Contrast (switch ON) — lowest text per colour and field, at the darkest point of each field
Darkest points measured from the layer's pixels over the whole loop (asserted = the peaks over white ±2): purple 20 % = `rgb(218, 213, 235)`,
orange 25 % = `rgb(248, 217, 197)`. Every text node and `::before / ::after` text with no opaque background between it and the page, on
**all 38 pages** (+ the 21 doctor / dietitian profiles in the people-preview build) = 59 pages, at 1440 and 390, 1704 measurements. Opacity,
SVG `fill` and the SVG shapes under SVG text count; `<details>` opened; inactive controls (`aria-disabled`, WCAG 1.4.3 exempt) skipped.

| text colour | on purple 20 % | on orange 25 % | lowest at |
|---|---|---|---|
| ink `#1A0E50` | 12.02 | 12.86 | 390 `/404.html` h1 |
| brand `#4A2FA0` (links, labels) | 6.66 | 7.13 | 390 `/accessibility.html` breadcrumb "Home" |
| brand `#4A2FA0` on a see-through chip | 6.27 | 6.70 | 390 `/dietitians.html` initials chip |
| secondary grey `#5C5478` (incl. remapped fine print) | **4.91** | 5.25 | 390 `/404.html` p.muted |
| fine-print grey `#6E668C` | — none left on the page (all inside white cards) | — | |

Floor 4.5:1 (3:1 for 24 px+ bold): **0 failures.** Text tokens unchanged.

## Performance — `scripts/fps-scroll.mjs`, home at 390 (mobile, dpr 3), 4× CPU throttle, 5 s scroll, median of 3 runs
| build | rAF frames/s (main thread) | dropped frames | gaps > 33 ms | p95 frame gap | presented frames/s (compositor) | scrolled in 5 s | flag |
|---|---|---|---|---|---|---|---|
| OFF (normal build) | 59.8 | 3 | 0 | 16.8 ms | 60.0 | 5960 px | ok |
| pageGradient ON | 59.8 | 3 | 0 | 16.8 ms | 60.2 | 5950 px | ok |
| all three ON | 59.4 | 5 | 1 | 16.8 ms | 60.2 | 5960 px | ok |
| homeInteractive + cardDepth ON, pageGradient OFF | 59.8 | 3 | 0 | 16.7 ms | 60.0 | 5960 px | ok |

**ON is not below 45 fps.** Caveats: headless Chromium composites in software, and the 4× throttle slows the main thread, not the
compositor or raster, which is where the layer costs. So this shows the scroll stays smooth on a slow phone CPU, not the exact cost on a real
phone GPU. The headline is the main-thread rate and the dropped frames: the compositor count favours ON, because a running animation presents
a frame every vsync anyway. A touch gesture does not scroll an emulated phone in headless Chromium, so the scroll uses the default gesture.
The script refuses to start if 4322 is already in use (tested). Chrome traces kept locally, not committed.

## Tests
`npm test` at **`4420d79`**: **exit 0**, 19:40:43 → 20:13:13 (32 min 30 s). **0 failures in every stage.** Compared with `040c1a3` (above):

| stage | `040c1a3` | `4420d79` | why it changed |
|---|---|---|---|
| unit | 399 / 0 fail | **410** / 0 fail | +11: `tests/page-gradient.test.ts` 8 + 3 real builds in `tests/go-live-build.test.mjs` |
| Playwright default (both sizes) | 838 passed, 559 skipped | **842** passed, **731** skipped | +4: the 2 OFF tests × 2 sizes; +172 skipped: the ON tests of `page-gradient.spec.ts`, skipped in the normal build |
| link check / noindex (dist) | 0 broken (1925) / 38 | 0 broken (1925) / 38 | same |
| gallery | 38 | 38 | same |
| people preview | 150 / 90 | 150 / 90 | same |
| tracking | 39 (21 skipped) | 39 (21) | same |
| switches | 267 (145 skipped) | 267 (145) | same |
| csp-all | 140 | 140 | same |
| walks-all | 4 | 4 | same |
| switches-all | 20 / 18 | 20 / 18 | same |
| draft | 189 (41 skipped) | 189 (41) | same |
| home-interactive | 157 / 19 + 0 broken (1965) / 38 | 157 / 19 + 0 broken (1965) / 38 | same |
| card-depth | 122 / 4 + 0 broken (1963) / 38 | 122 / 4 + 0 broken (1963) / 38 | same (inventory moved to a helper) |
| **page-gradient (new)** — `PREVIEW_PAGE_GRADIENT=1` → `dist-page-gradient/` | — | **260 passed, 4 skipped** (+ CSP) + 0 broken (1963 links) / 38 noindex | `page-gradient.spec.ts` ON + `csp.spec.ts` |
| page-gradient, all three switches → `dist-all-three/` | — | **260 passed, 4 skipped** + 0 broken (2041 links) / 38 noindex | same specs with homeInteractive + cardDepth ON |
| page-gradient + people preview (profiles) | — | **82 passed** | contrast on every page incl. 21 profiles, fine-print guard, page list |

**`tests/page-gradient.spec.ts`** (runs on three builds in `npm test`: pageGradient alone, all three switches, and pageGradient +
people preview for the profile pages):
- **OFF:** every `dist/` file byte-identical to the base build (`tests/expected/dist-deead17.sha256`, 121 files; the build at `64a2346`
  equals it — checked in a worktree); no page-gradient file, no layer, no card mark.
- **ON, files:** every page links the stylesheet once in `<head>`, one layer first in `<body>`, `aria-hidden`, no inline style (CSP); exactly
  the base build's pages (+ profiles in the people build); the only gradients are the two fields (+ the card-depth tint when it is ON); both
  fields placed from the top left in vw / vh; orange only in `.page-bg::after`, never text, a button or a border; no hover or transition;
  every fine-print rule of the site is either remapped or listed as on a white surface (a new one fails).
- **ON, the layer:** fixed, full viewport, `z-index` < 0, `pointer-events: none`, a tap in the middle hits content; stops are brand colours,
  peaks 20 % / 25 %, clear at the edge, no step over 40 % of the peak, no two stops at one place; purple > 1.5 × orange.
- **ON, movement:** only the two fields animate; 40–60 s, infinite, ease-in-out, transform / opacity only, one loop; keyframes 0 / 50 / 100 %
  at rest at the ends (a straight path); at 0 / 25 / 50 / 75 / 100 %: travel ≤ 10 %, no scaling, the geometry has ≥ 5 % to spare, and **0
  pixels** where the two fields overlap; darkest pixels = the peaks.
- **Reduced motion:** no layer animation, `animation-name: none`, `will-change: auto`, fields still drawn. **Print:** layer `display: none`,
  white body, no gradient or card shadow on any rendered element (`/`, programmes).
- **Every page (38):** IN cards white, no tint, the shadow (chat cards: bar + white body); light bands transparent; figures on a white panel;
  and a diff of every element's computed look with `page-gradient.css` enabled vs disabled — the only changes allowed are card background /
  shadow, the band going transparent, the figure panel, and fine print going from `#6E668C` to `#5C5478` on the page (never inside a card).
- **Contrast:** the table above, on every page.

## Break-once (each broken on purpose once, the right test failed, the file put back from a copy; `git status` clean after every run)
| # | break | caught by |
|---|---|---|
| P1 | stylesheet linked while OFF | OFF: base build + no trace ✘ |
| P2 | layer printed while OFF | OFF ✘ |
| P3 | `pageGradient: true` committed | unit "committed OFF" ✘ |
| P4 / P5 | Vercel production check removed | unit ✘ / real build ✘ |
| P6 | Vercel allow-list (Preview only) removed | unit ✘ |
| P7 | "never into dist" removed | unit ✘ |
| P8 / P9 | go-live preview line removed | unit ✘ / real build ✘ |
| P10 | decision line removed | unit ✘ |
| P11 | config not passing pageGradient to the guard | real build ✘ |
| P12 | purple 25 % | the layer ✘ |
| P13 | a hard stop | the layer ✘ |
| P14 | fields overlap (orange 95 %) | movement ✘ |
| P15 | loop 20 s | movement ✘ |
| P16 | filter animated | movement ✘ |
| P17 | travel 20 % | movement ✘ |
| P18 | reduced-motion rule removed | reduced motion ✘ |
| P19 | print rule removed | print ✘ |
| P20 | layer catches taps | the layer ✘ |
| P21 | layer in front (`z-index: 0`) | the layer ✘ |
| P22 | cards not white | per page ✘ |
| P23 | tint kept with cardDepth ON (all-three build) | per page ✘ |
| P24 | light band not see-through | per page ✘ |
| P25 | an OUT element changed (button shadow) | per page diff ✘ |
| P26 | fine print on the page left in `#6E668C` | contrast ✘ (`/in-the-news.html`) |
| P27 | fine print inside a card changed (`.cp-k`) | per page ✘ |
| P28 | orange text (`h2`) | built CSS ✘ |
| P29 | layer twice | every built page ✘ |
| P30 | the old orange pattern (misses `#e86a1a40`) | built CSS ✘ |
| N1 / N1b | `.pp-facts dt` not remapped (people build) | fine-print guard ✘ / profile pages contrast ✘ |
| N2 | a new fine-print rule nobody placed | fine-print guard ✘ |
| N3 | orange field placed from right / bottom | built CSS ✘ |
| N4 | fields < 5 % apart | movement (geometry) ✘ |
| N5 | a curved path (extra keyframe) | movement (keyframes) ✘ |
| N6 | figure panel gone + CKM label lighter (SVG `fill` read) | contrast `/` ✘ |
| N7 / N8 | figure panel removed (PG build / all-three body map) | per page `/` ✘ |
| N9 | `will-change` kept with reduced motion | reduced motion ✘ |
| N10 / N11 | another gradient in the site / a third one in page-gradient.css | built CSS ✘ |
| N12 | see-through text (`opacity` on breadcrumbs) | contrast `/clinics.html` ✘ |
| N13 | closed FAQ answers lighter (details opened for the check) | contrast `/` ✘ |
| — | fps script with 4322 busy | refused: "port 4322 is in use" |

First tries that did not count (fixed, then re-run): N6–N8, N12, N13 at first ran no test (my `-g` pattern started with `^`); N6 at first
did not change the label (the component's scoped rule outranks a plain selector; the break needed `!important`). A first contrast version
passed with no layer at all (it measured on white) — an assertion now checks the darkest points equal the peaks.

## Review — independent sub-agent (read-only; did not write the code), on `64a2346..fe51c9a`
Verdict: **Ready with fixes; no Critical.** Fixed in `4420d79`:
1. SVG text not checked (read `color`, not `fill`; shapes under it ignored) → `fill` + the shapes under the text + opacity.
2. Contrast on 18 of 38 pages, diff on 11 → both on all 38, + a people-preview stage for the profiles.
3. `.pp-facts dt` (doctor profiles) not remapped → added; a guard now lists every fine-print rule.
4. fps script: no free-port check, weak headline → refuses a busy port; headline = main thread + dropped frames.
5. Report section missing → this section.
6. See-through figures change under a moving field → looked at 1440 / 390: at 390 the purple field blurred the body map's outline → white
   panel behind the figures (and a test).
Minor, fixed: orange field anchored right / bottom (with a phone's toolbar the faint edges could just touch) → left / top; the 5 samples now
backed by a keyframe-shape check and geometry; no gradient-file check → added; `<details>` and opacity in the contrast check;
`will-change` under reduced motion; `seek()` only the layer; unused imports. Not changed (noted): hover / focus colours are not walked; the drift runs on every page (battery) — part of what Jithin
judges; lavender IN cards become white (question 3 below).

## Live-build dry run (all switches OFF) — scratch worktree at `4420d79`, removed after
Facts sheet filled with made-up answers (`facts:apply --write` in the worktree only), `PUBLIC_SITE_LIVE=true` build: **exit 0, "go-live check
passed", 0 blocking**; no page-gradient file, no layer, no card mark; no `noindex`. (The live + `PREVIEW_PAGE_GRADIENT=1` refusal is a real
build in `tests/go-live-build.test.mjs`.)

## Screenshots — `shots/website-card-depth` @ `5be57e3`, folder `followup-1/`
`1440-light/`, `390-light/`: home (whole page), programmes, clinics — `-all-on` (homeInteractive + cardDepth + pageGradient) vs `-pg-off`
(the same, pageGradient OFF). `movement/`: home at 1440 at 0 s, 20 s and 40 s, and the three side by side. `steps.txt` in each folder, README
updated. Whole pages are stitched screen by screen, because a full-page capture would stretch the vh-sized fields.

## For Jithin — the 3 brand rules this breaks, and the lines you would add if you approve
1. **`CLAUDE.md` → Always → Brand: "No gradients, no heavy shadows."** The page fields are gradients.
2. **`CLAUDE.md` → Always → Brand: "Orange ONLY in `.sc-rule` / `.sc-rule-short` … and `.sc-brand` … — never a button, background or
   warning."** The orange field is a background.
3. **Brand skill (`sugarcare-design`), "The one rule": white-dominant, brand colour about 10 % of a surface, 20 % a hard ceiling; "Orange as
   a background fill" under Never.** Purple reaches 20 % at its centre and orange 25 %.

If you approve, add under the Brand bullet (like the banner.jpg exception) and record `decision-page-gradient` in
`src/data/page-gradient-decision.ts`:
> - Exception (Jithin, <date>): the `pageGradient` page background — one fixed layer behind the content with a soft brand-purple field (up to
>   20 % at its centre) and a soft brand-orange field (up to 25 %), never overlapping, drifting on a 50 s loop (none with reduced motion,
>   none in print), with solid white cards. This is the only gradient and the only orange background allowed; orange is still never text,
>   a button, a border or a warning.

Then the switch goes on in its own change, and tests move with it: the OFF golden becomes the ON build; `tests/brand.spec.ts` (and
`orangeMisuse` in `tests/helpers/brand.ts`) must allow exactly the `.page-bg::after` field; the unit test "committed OFF" goes. The brand
skill would need the same exception to stay consistent.

## Assumptions
1. "Darkest point" = the field's peak over white (both measured from pixels and asserted): the fields never overlap, so no point is darker.
2. "Body map stays unchanged" = its own drawing unchanged; it now sits on a white panel instead of the (now see-through) lavender band.
3. Light bands are all `.blk-lav` sections; dark bands keep their fill.
4. Text that sits on a see-through chip (e.g. initials) counts as on the page, with the chip layered over the field.
5. Inactive controls (the row arrows at an end, `aria-disabled`, 45 % opacity) are exempt — they look the same with the switch OFF.
6. fps measured headless; the numbers are relative (OFF vs ON), not a phone benchmark.

## NOT done
- Merge, PR, deploy, setting the variable in Vercel, DNS: Jithin.
- The `CLAUDE.md` / brand-skill exception lines: only if Jithin approves; not edited. Recording `decision-page-gradient`.
- A real-phone fps check (GPU compositing) and Safari / iOS (`vh` with the moving toolbar): this repo tests Chromium only.
- Hover / focus colours in the contrast walk.
- Other preview builds combined with this switch beyond the three tested (gallery, draft, `TEST_SWITCHES`).
- `/security-review`: skipped — no backend, secret or form; CSS, one decorative element and build switches only.

## Questions for Jithin
1. Keep the moving background for the live site? If yes, the exception line above.
2. Movement: 50 s loop, 8 % / 6 % travel — slower, faster, or static?
3. Lavender cards (metabolic-check price box, online-consultation clinic card) and the chat body turn **white** while ON (the brief's
   "solid white"). Keep them white, or keep their lavender?
4. The body map and CKM picture now sit on a white panel. OK, or would you rather they float on the background?
