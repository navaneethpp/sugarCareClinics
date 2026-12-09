# SugarCARE website — rules for every Claude Code session

Read this before any work. The task prompt adds to these rules; it never removes them.

## Purpose
Fresh build of the public website sugarcareclinics.com (SugarCARE Clinics). Built from scratch:
no code from the old website and nothing from DM Pro.

## Stack
- Astro (static output, `build.format: 'file'` so pages build as `name.html`), TypeScript strict.
- Plain CSS. **Light mode only** (`<meta name="color-scheme" content="light">`, no dark theme).
- One integration: `@astrojs/sitemap`.
- Tests: Playwright (Chromium only) + `@axe-core/playwright`, `node:test` for scripts, own link checker.

## Folder map
| Path | What |
|---|---|
| `src/pages/` | one file per page; `name.astro` → `dist/name.html`. `_components.astro` = gallery (not routed) |
| `src/layouts/BaseLayout.astro` | every page: skip link, Header, `<main id="main">`, Footer, floating WhatsApp, Seo |
| `src/components/` | Header (+ phone menu), Footer, Seo, Button, SectionHeading, Card, Chip, ClinicCard, DoctorCard, Faq, NewsCard, CtaStrip, Breadcrumbs, Notice, FloatingWhatsApp, Icon |
| `src/styles/` | `tokens.css` (VERBATIM copy of design-source — never edit), `base.css`, `buttons.css` |
| `src/lib/` | `site-live.ts` (go-live switch), `format.ts` (the ONE phone/price formatter), `hours.ts`, `jsonld.ts`, `schemas.ts` (all data rules) |
| `src/data/` | `site.ts` (company facts — empty = not shown), `flags.ts` (switches, all OFF), `nav.ts` (header/footer links) |
| `src/content/<collection>/` | JSON entries for clinics, doctors, dietitians, programmes, news (empty in Phase 1) |
| `design-source/` | brand tokens, logo, demo v16 — REFERENCE ONLY, never shipped (see its README for image rules) |
| `scripts/` | live URL crawler, link checker, data validator, Lighthouse, screenshots |
| `tests/` | Playwright specs (`*.spec.ts`), unit tests (`*.test.mjs`, `*.test.ts`), `fixtures/` (made-up data only), `pending-links.txt` |
| `docs/url-map.csv` | every live address on the old site + proposed action |
| `docs/reports/` | phase reports |
| `docs/shots/<build>/` | screenshots, in their own commit |
| `docs/lighthouse/` | Lighthouse HTML reports |

## Commands
| Command | Does |
|---|---|
| `npm run dev` | dev server on port 4321 |
| `npm run build` | static build into `dist/`; the data check runs inside every `astro build` / `astro dev` (integration in `astro.config.mjs`) |
| `npm run preview` | serve `dist/` on port 4322 |
| `npm test` | unit tests + build + Playwright (both sizes) + link check + noindex check + gallery tests |
| `npm run test:gallery` | gallery build (`INCLUDE_GALLERY=1` → `dist-gallery/`, `/components.html`) + its Playwright checks |
| `npm run claims:after-live` | writes `docs/confirm/claims-to-review-after-live.csv` from a built `dist/`: one row per approved claim for its owner (after-launch review) |
| `npm run test:draft` | the review build `SHOW_DRAFT_CLAIMS=1` → `dist-draft/` (draft claims shown) + its Playwright checks |
| `npm run facts:sheet` | writes `docs/confirm/facts-to-confirm.csv`: one row per fact the live build would show and Jithin must confirm (`-- --check` fails when the committed file is out of date) |
| `npm run facts:apply -- <filled.csv>` | applies Jithin's answers (OK / CHANGE / REMOVE FROM SITE / NOT SURE). Dry run by default (writes nothing); `--write` applies; refuses the whole file on any bad row. Never commits, never touches claims |
| `npm run test:quick` | build + Playwright mobile-390 only |
| `npm run links` | builds, then checks every internal link in `dist/` and (while not live) that every page has noindex |
| `npm run urlmap` | re-crawl the live site → `docs/url-map.csv` (GET only, 1 req/s, 15 s timeout, 1 retry, max 300 URLs, ~3 min). On a STOP the committed CSV is left unchanged and the reason goes to `docs/url-map-STOPPED.md` |
| `npm run lh` | Lighthouse (mobile) on the preview home page → `docs/lighthouse/` |
| `npm run test:unit` | `node:test` unit tests only (`*.test.mjs` + `*.test.ts`, Node type stripping) |
| `node scripts/validate-data.ts [dir]` | check data files: schemas, unique slugs, doctor/dietitian references |
| `node scripts/screenshots.mjs <build>` | light screenshots at 390 + 1440 (+ `key/`) → `docs/shots/<build>/`; with `INCLUDE_GALLERY=1` also the gallery |

**Pending links:** `tests/pending-links.txt` lists pages the header/footer link to that are not built yet.
The link check fails on any other broken link. Remove a line when its page is built; Phase 5 needs the file empty.
**Gallery:** never in `dist/`, never in the sitemap, always noindex. Sample data there must look obviously fake.

`STRICT_URL_MAP=1 npm test` makes the url-map check fail while any "keep" address is not built (off until Phase 5).
Ports are strict: if 4321/4322 is taken, the server fails instead of moving to another port.

**Astro 7 + agents:** when Astro detects an AI agent, `astro dev` / `astro preview` start as a
*background* server and return at once (the lock lives in `.astro/`). For a foreground server you own,
add `--ignore-lock` (`npm run dev`, `npm run preview`, Playwright, Lighthouse and the screenshot script already do). If you started a
background one, stop it with `npx astro preview stop` / `npx astro dev stop` — only ever your own.

## Ports
- Dev **4321**, test preview **4322**. Check both are free first; if not, STOP and say what uses them.
- Other Claude Code sessions on this laptop use their own ports — never touch them.

## Never
- Add a git remote, run `vercel` or any deploy command. Pushing is allowed ONLY for `website/*` and `shots/*` branches (Jithin, 6 Dec 2026).
  Never push `main`, any tag or any `rel/*` branch; never force-push, merge, open a PR or deploy — Jithin does those.
- Install anything system-wide (`sudo`, `npm -g`) or change the system Node version (see `.nvmrc`).
- Print secrets (tokens, passwords, API keys, `.env` values) in code, logs, tests, screenshots or
  reports. If output would show one, write `SECRETS PRESENT in <file/command>` and the type only.
- Put patient data anywhere — tests and screenshots use made-up data only.
- Touch the live site except with plain GET requests from Node. Never POST, never submit a form,
  never open it in a browser that runs its scripts (fires the Meta pixel).
- Invent facts: clinic names, addresses, doctors, prices, phone numbers.
- Use cure / reversal / "diabetes-free" wording anywhere (copy, alt text, meta, file names). ONE exception (Jithin, 6 Dec 2026): the word "cure" may
  appear inside the home page's amber warning sentence "Be careful of any product that promises to cure diabetes or lets you stop medicines on
  your own." — that exact full sentence, as an exact-string entry in `tests/helpers/allow-list.ts`. Not a word-level or pattern exception: the
  same word in any other sentence, or one letter changed, still fails. Dr. Rakesh AND the lawyer sign it off before go-live — on 8 Dec 2026 Jithin decided it goes live as written, and they review it AFTER launch (`docs/confirm/claims-to-review-after-live.csv`).
- Set `PUBLIC_SITE_LIVE=true` before Jithin says the site goes live.

## Always
- **Go-live switch** `PUBLIC_SITE_LIVE` (default false). False: every page has
  `<meta name="robots" content="noindex, nofollow">` and `robots.txt` says `Disallow: /`.
  Only the exact string `true` turns it on (then indexing is allowed and robots.txt links the sitemap).
- **Claims** (FIX-2; Jithin's go-live decision of 8 Dec 2026: "Add the claims to the website. We will figure it out after live."): a claim row is APPROVED only when it carries a complete
  approval record (`approved_by`, `date`, `basis`, `review_status`: `src/lib/claim-approval.ts`; rows in `scripts/claims-to-review.mjs` and, for the six a page can hide, `src/data/gated-claims.ts`).
  `approved` is derived from the record. Every row except the GLP-1 rows carries Jithin's record and is shown as written; the list the owners answer after launch is
  `docs/confirm/claims-to-review-after-live.csv` (`npm run claims:after-live`). A shown claim WITHOUT a record fails a live build and the message names its id; a gated claim without a record is
  hidden (fallback wording, or the item is left out) except in the review build `SHOW_DRAFT_CLAIMS=1` → `dist-draft/`. GLP-1 rows count only while the glp1 switch is ON (page OFF, hard stop).
  `PUBLIC_SITE_LIVE=true` with `SHOW_DRAFT_CLAIMS=1` fails the build. Never type a gated claim's words in a page. Never reword a claim without its owner.
- **Pages with no live version** (Jithin, 8 Dec 2026): the old site has exactly two legal pages, `/privacy.html` and `/terms.html`. The other seven (`cookies`, `refunds`, `shipping`, `disclaimer`, `ai-use`, `grievance`, `accessibility`:
  `onLive: false` in `src/data/legal.ts`) are never linked, never in a sitemap, noindex, built in preview builds only (a live build deletes them: `src/lib/offlive.ts`).
- **No home sample collection** (Nirmal, 13 Nov 2026): the site never says we collect samples at home (tests fail on the phrases). Medicine home DELIVERY is a different service and stays. No "Endocrine" tag in JSON-LD.
- **Live addresses:** every address in `docs/url-map.csv` is kept at the same path in the new site,
  or gets a 301 — Jithin decides which. Never drop one on your own.
- **Facts only from `src/data/`:** clinics, phones (929… = WhatsApp, 799… = call) and prices are read
  from `src/data`, never typed into a page or invented.
- **Drafts behind switches that are OFF:** Malayalam pages, GLP-1 pages, each doctor page.
- **Brand:** tokens are `src/styles/tokens.css`, a byte-for-byte copy of `design-source/brand/tokens-light.css`
  (its dark block is inert: we never set `data-theme`). Use tokens by ROLE: `--sc-purple` = fill behind white text,
  `--brand-fg` = purple text/icons/borders. Orange ONLY in `.sc-rule` / `.sc-rule-short` (2.5px rule) and `.sc-brand`
  (wordmark) — never a button, background or warning (tests scan the built CSS). No gradients, no heavy shadows.
  Fonts self-hosted via `@fontsource` — no Google Fonts, CDNs, analytics, pixels or map embeds (no third-party requests, tested).
  Logo `public/sugarcare-logo.svg` as-is, ≥44px tall, never "Clinics" next to it. No emoji; icons via `Icon.astro`.
- **Images:** no AI faces; `banner.jpg` and `food/*` from the demo are NOT allowed; doctor photos only when that doctor's `consent` is true.
  - Exception (Jithin, 8 Dec 2026): banner.jpg is allowed as the home hero image only, until a real consented clinic photo replaces it. All other demo images (food/*) stay banned.
- **SEO:** every page passes `description` (build fails without) and `title` (except home). JSON-LD only via `src/lib/jsonld.ts` — no empty values, never ratings or reviews.
- **Screens:** light mode only; text 14px minimum; tap targets 44px minimum; check at 390 and 1440.
- **Verification before "done":** run every check and show the real output. Find the cause before
  fixing. Break each new rule once on purpose and confirm a test fails, then put it back.
- **Commits:** small commits on `main`, clear messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
  If interrupted, resume from the last commit; don't redo finished tasks.
- **Screenshots** in `docs/shots/<build-name>/<size>-light/` with `steps.txt` and a `README.md`,
  committed on their own ("docs: <build> screenshots").
- **Review:** one independent review sub-agent that didn't write the code, on every change.
  `/security-review` once there is a backend, secrets or user data (forms) — say in the report if skipped and why.
- If something is unclear, or a step fails twice, STOP and ask. Don't guess.

## Skills
Load before work and name them in the report's `Skills:` line; if one is not installed, say so and carry on:
incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion,
git-workflow-and-versioning, dmpro-build-safety (sections 5–6 only), requesting-code-review, playwright-cli.
Screen work adds: sugarcare-design, sugarcare-ux-checks, accessibility. Copy/marketing adds: sugarcare-marketing-compliance.

## Report (always)
Save `docs/reports/PHASE_<n>_REPORT.md`, commit it, and paste a short summary in chat:
`Skills:` line (loaded / missing) · environment checks · commits (sha + message) and tag · files created ·
test table (check | expected | actual, incl. break-once checks) · URL-map changes · timings if measured ·
review findings + fixes · screenshots path + commit sha · every assumption · what is NOT done ·
questions for Jithin.
