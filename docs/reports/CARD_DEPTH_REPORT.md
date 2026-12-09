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
