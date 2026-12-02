# SugarCARE website v1 — Phase 0 report

Setup, live URL list and test harness. Local only: no remote, no push, no deploy.
Date: 2 Dec 2026. Folder: `~/sugarcare-website`, branch `main`.

## Skills
`Skills:` loaded — dmpro-build-safety (sections 5–6 applied). **Not installed on this laptop:**
incremental-implementation, systematic-debugging, test-driven-development, verification-before-completion,
git-workflow-and-versioning, requesting-code-review, playwright-cli — their rules were followed as written in
the Phase 0 prompt (one task per commit, test first, find cause before fixing, real output before "done",
one review sub-agent, Playwright used directly for browser checks and screenshots).

## Step 0 — checks
| Check | Result |
|---|---|
| Folder | `/home/navaneeth/sugarcare-website`, empty (no hidden files) ✅ |
| Node / npm / git | v24.22.3 / 11.19.1 / 2.43.0. Current Astro (7.4.14) needs Node ≥ 22.23.4 ✅ |
| OS / CPU / RAM | Pop!_OS 24.04 LTS, Intel i3-1125G4 (4 cores / 8 threads), 15 GiB RAM (~6.3 GiB available) |
| Free disk (home) | 8.9 GiB at start (97% used) — above the 3 GB limit, but tight ⚠️ |
| Ports 4321 / 4322 | both free at start ✅ (free again at the end) |
| Other sessions | Claude desktop with 3 Claude Code sessions (7 processes, mostly idle), Brave. No other test suites or dev servers. Load avg ~1.0 |
| DM Pro CLAUDE.md | read (only) from `~/DMPro-nav/CLAUDE.md` (identical copies in every `~/DMPro-nav-wt/*`). Nothing in DM Pro folders edited |

## Commits (main) and tag
| sha | message |
|---|---|
| a556c2a | chore: astro skeleton |
| e788eb8 | feat: live url inventory script |
| 9db1e2b | test: smoke, axe and url map checks |
| 763bdd7 | docs: timings |
| 541b7f3 | fix: 44px tap target for links on placeholder pages |
| d93665e | docs: phase 0 screenshots |
| c5fb6b2 | fix: review findings for switch, ports and checks |
| af7930c | fix: crawler never overwrites the url map on a STOP |
| (this commit) | docs: phase 0 report |

Tag: `phase-0-done` on the final commit. No remote added, nothing pushed.

## Files created
- Config: `package.json`, `package-lock.json`, `.nvmrc` (v24.22.3), `astro.config.mjs`, `tsconfig.json` (astro strict), `playwright.config.ts`, `.gitignore`
- Site: `src/layouts/Base.astro`, `src/lib/site-live.ts`, `src/pages/index.astro`, `src/pages/404.astro`, `src/pages/robots.txt.ts`, `src/data/.gitkeep`
- Scripts: `scripts/crawl-live-urls.mjs`, `scripts/lib/url-utils.mjs`, `scripts/lib/html-utils.mjs`, `scripts/check-links.mjs`, `scripts/lighthouse.mjs`, `scripts/screenshots.mjs`
- Tests: `tests/url-utils.test.mjs`, `tests/html-utils.test.mjs`, `tests/check-links.test.mjs`, `tests/smoke.spec.ts`, `tests/url-map.spec.ts`
- Docs: `CLAUDE.md`, `README.md`, `docs/url-map.csv`, `docs/url-variants.csv`, `docs/url-map-summary.md`, `docs/timings.md`, `docs/lighthouse/home-mobile.html`, `docs/shots/phase-0/**`, this report

## Test table
| Check | Expected | Actual |
|---|---|---|
| Build | `dist/index.html`, `dist/404.html`, robots `Disallow: /` | ✅ all present; `noindex, nofollow` on both pages |
| Switch `PUBLIC_SITE_LIVE=true` (scratch build, not kept) | no noindex; robots allows + links sitemap | ✅ `Allow: /` + `Sitemap: https://sugarcareclinics.com/sitemap-index.xml`, 0 robots metas |
| Switch `PUBLIC_SITE_LIVE=1` | stays hidden (only exact `true` turns it on) | ✅ `Disallow: /` |
| Unit tests (`node:test`) | written first, red, then green | red: module missing / `parseCsv is not a function` / 3 review tests; green: **25/25** |
| Smoke spec | written first, red, then green | red: 8/8 failed (no config/server); green: **16/16** (8 × 2 sizes) |
| url-map spec (report only) | prints count, passes | ✅ "1 of 14 live addresses built (report only)" |
| url-map spec, `STRICT_URL_MAP=1` | fails while pages are missing | ✅ 1 failed, lists 13 missing addresses |
| Link check | 0 broken | ✅ 2 pages, 1 internal link, 0 broken |
| `npm test` | passes | ✅ exit 0 (22 unit + 17 Playwright + link check) |
| **Break 1:** remove noindex meta | smoke fails | ✅ 4 failed (home + 404 × 2 sizes): `Expected "noindex, nofollow"`, element not found. Restored, no diff |
| **Break 2:** link to `/missing.html` | link check fails | ✅ exit 1: `BROKEN / <a> /missing.html`. Restored, no diff |
| **Break 3:** text `#bbb` on white | axe fails | ✅ 4 failed: `serious: color-contrast` (h1, p). Restored, no diff |
| **Break 4** (added after review): raw page in `public/` without noindex | link/noindex check fails | ✅ exit 1: `NO NOINDEX /raw-test.html`. File removed |
| Smoke with `PUBLIC_SITE_LIVE=true` (new live assertions) | passes: no robots meta, robots.txt has `Sitemap:` | ✅ 16/16; dist rebuilt hidden afterwards |
| Port 4322 busy (my own dummy listener) | preview fails, does not move to 4323 | ✅ error, nothing on 4323 |
| After the breaks and fixes | everything green | ✅ `npm test` exit 0 (25 unit + 17 Playwright + link + noindex) |
| Fresh clone `/tmp/scw-check`: `npm ci && npm test` | passes | ✅ npm ci 6.1 s, npm test exit 0; folder deleted after |
| Lighthouse mobile (home) | report in docs/lighthouse/ | ✅ Perf 100 · A11y 100 · Best practices 100 · SEO 54 (low on purpose: noindex while not live) |
| Crawl repeatability | same site → same CSV | ✅ two back-to-back runs: `url-map.csv` and `url-variants.csv` byte-identical |

`/security-review` was **not run** in this phase, as the prompt says: no backend, no secrets, no user data, no forms.

## Live URL list (docs/url-map.csv)
- **23 rows**: 18 live pages answering 200 (all HTML, no PDFs found) + 5 removed paths.
- Sitemap `https://sugarcareclinics.com/sitemap.xml` (listed in robots.txt) has **14 URLs — all 14 are in the CSV**.
- First status: 200 × 18, 404 × 5. No crawled address redirects at its primary URL.
- proposed_action: **keep 14 · keep-404 5 · ? 4**.
- **"?" rows (Jithin decides):**
  - `/index.html` — same content as `/`, canonical points to `/` (linked from the home page).
  - `/partner.html`, `/privacy.html`, `/terms.html` — `meta robots: noindex` on live, not in the sitemap (linked from the home page).
- **Removed paths:** `/kanjirathani.html`, `/vattamkulam.html`, `/competitive-analysis.html`, `/index-demo.html`, `/CLAUDE.md` — all **404**, none linked from any live page.
- **Redirects / variants on live** (every 200 page):
  - `http://sugarcareclinics.com/…` → **308** to `https://sugarcareclinics.com/<same path>` (18/18).
  - `https://www.sugarcareclinics.com/…` → **TLS error `ERR_TLS_CERT_ALTNAME_INVALID`** (18/18): the certificate does not cover `www`.
  - `http://www.sugarcareclinics.com/…` → **308** to `https://www.…` — i.e. into the broken certificate (18/18).
  - without `.html` (e.g. `/about`) → **404** (17/17); `/index.html` → 200.
- Sitemap vs links: nothing is in the sitemap without a link; 4 pages are linked but not in the sitemap (the 4 "?" rows).
- Home page og:image: `https://sugarcareclinics.com/assets/img/og-image-v2.png?v=2`.
- Crawl: 168 GET requests, ~2 min 50 s, 1 request/second, plain Node fetch, never a browser.

## Timings
See `docs/timings.md`.

| Step | Time |
|---|---|
| First npm install (astro + sitemap) | 43.9 s |
| Playwright Chromium install | 1 min 15 s |
| Dev server start (to first 200) | 2.0 s |
| First build / second build | 1.35 s / 1.05 s |
| `npm test` | 7.3 s |
| `npm run test:quick` | 5.0 s |
| `npm run lh` | 12.5 s |
| `npm run urlmap` | ~2 min – 2 min 50 s |

## Review (independent sub-agent)
One general-purpose sub-agent that did not write the code reviewed it read-only, with no network access to the live site.
It found no blocking bugs, no secrets, no patient data and no git remote. It confirmed GET only, the host boundary
(look-alike hosts and subdomains are rejected), 1 request/second including hops and retries, the CSV format, and
that the tests are not vacuous.

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | Crawler throws when its request budget (2000) is used up → nothing written | risk | **Fixed** (af7930c): budget exhaustion becomes a STOP |
| 2 | STOP checks ran after the committed CSV/summary had been overwritten | risk | **Fixed** (af7930c): on a STOP, outputs are left unchanged and the reason goes to git-ignored `docs/url-map-STOPPED.md`; a missing sitemap stops before crawling |
| 3 | A malformed `Location` header would crash the run | risk | **Fixed** (af7930c) |
| 4 | Trailing-slash URLs that 301 to `/dir/` would be fetched as `/dir` and not parsed | risk | **Not fixed**: the live site has no directory-style URLs. Revisit if the crawler is reused |
| 5 | `isSameSite` ignored ports | nit | **Fixed** + unit test |
| 5 | Other crawler nits: Retry-After ignored, no body size cap, CSV formula injection, robots.txt not honoured (own site) | nit | Not fixed. Low value for a one-off read-only crawl of our own site |
| 6 | Only `/` and the 404 page were checked for noindex; a page skipping `Base.astro` or a raw file in `public/` would be indexable | risk | **Fixed**: link check now fails if any built page lacks noindex while not live (+ unit test, break 4) |
| 7 | The switch could come on silently from a git-ignored `.env`, and the build never printed its state | risk | **Fixed**: every build prints the switch state (a loud banner when live). No second confirmation variable added; see question 5 |
| 8 | When live, the sitemap would list `/about`, not `/about.html` | risk | **Fixed**: sitemap `serialize` appends `.html` (checked with a temporary page) |
| 10 | The 404 test would fail in live mode, and live mode had no real assertions | bug (at go-live) | **Fixed**: live mode asserts no robots meta and a `Sitemap:` line (16/16 with `PUBLIC_SITE_LIVE=true`) |
| 11 | Screenshot script could leave the preview running if the browser failed to launch | risk | **Fixed**; also checks that the server is up and returns the expected status |
| 12 | `npm run preview` without `--ignore-lock` holds 4322 in the background under an agent; Vite could silently move to the next port | risk | **Fixed**: `dev`/`preview` scripts use `--ignore-lock`; strict ports (tested) |
| 13 | `decodeURIComponent` crash on a bad `%` in the link checker | nit | **Fixed** + unit test |
| 13 | Screenshots use 2× scale, while Playwright uses 3×; `process.cwd()` in url-map spec | nit | Not fixed (cosmetic) |
| 14 | README/CLAUDE.md gaps (`links` builds first; `STRICT_URL_MAP`; crawl limits; `test:unit`; screenshots) | nit | **Fixed** |

## Assumptions
1. **Astro 7.4.14** (current release) with `@astrojs/sitemap` 3.7.7; the project was written by hand to match the minimal template rather than via `npm create astro` (that tool expects an empty folder and would download an extra CLI).
2. **Astro 7 backgrounds `astro dev`/`astro preview` when it detects an AI agent.** Playwright, Lighthouse and the screenshot script use `--ignore-lock` to get a foreground server they own and stop. Documented in CLAUDE.md. `npm run dev` / `npm run preview` are unchanged for people.
3. Go-live switch: only the exact string `true` turns it on; it is read by Vite from the shell or a `.env` file (`.env*` is git-ignored).
4. The sitemap integration builds `sitemap-index.xml` + `sitemap-0.xml` (the 404 page is filtered out). The old site used `/sitemap.xml` — see questions.
5. Crawler: www/apex and http/https count as the same site; addresses are compared without query string, fragment or trailing slash; queries are noted in `notes`. `/` and `/index.html` being identical is treated as expected (only `/index.html` is "?").
6. Link checker: own ~100-line script instead of linkinator — offline, no extra dependency, understands this site's `name.html` layout, never fetches external sites.
7. Playwright browsers live in the per-user cache `~/.cache/ms-playwright` (no sudo, not system-wide). Installing Chromium 1255 made Playwright remove an older unreferenced `chromium-1148` from that cache; no other project on this laptop had a Playwright install linked to it, so nothing else depended on it (another project can re-download it with `npx playwright install` if ever needed).
8. While Astro 7's preview was auto-backgrounding during the first Playwright run, it held port 4322 (my own process, cwd = this repo). I stopped it with `astro preview stop`. A dev server I started for the timing (pid in this repo) was stopped by pid. No other session's process or port was touched.
9. Added a 44px minimum height to links on the placeholder pages so the 404 page's "Go to the home page" link meets the tap rule (plain CSS, no brand styling).
10. Lighthouse 13.6 is a project dev-dependency and runs on Playwright's Chromium.
11. `docs/url-variants.csv` is an extra output (one row per http/www/.html check) so the main CSV stays readable.

## Not done (by design)
- No real pages, copy, brand styling, fonts or tokens (Phase 1, from the sugarcare-design skill).
- No data in `src/data/` (clinics, phones, prices).
- No Vercel project, no deploy, no git remote, no push.
- No redirects/301s for live addresses yet; `STRICT_URL_MAP` stays off until Phase 5.
- No `/security-review` (no backend, secrets or user data).
- No dark mode (light only, by decision).

## Questions for Jithin
1. **www is broken on live:** `https://www.sugarcareclinics.com` fails with a certificate error, and `http://www` redirects into it. Should the new site's host serve `www` with a valid certificate and 301 it to the apex?
2. The four "?" rows: keep `/partner.html`, `/privacy.html`, `/terms.html` as noindex pages at the same address? And `/index.html` — keep it as a duplicate of `/` (canonical to `/`) or 301 it to `/`?
3. The old sitemap lives at `/sitemap.xml`; Astro's sitemap is `/sitemap-index.xml`. Add `/sitemap.xml` (copy or 301) so Search Console's saved sitemap keeps working?
4. Addresses without `.html` 404 on live today. On the new host, should `/about` 301 to `/about.html` (friendlier), or stay 404 as now?
5. Go-live safety: today the switch turns on with `PUBLIC_SITE_LIVE=true` alone (from the shell or a `.env` file), and the build prints a loud banner. Do you also want a second confirmation (e.g. the build fails unless `CONFIRM_GO_LIVE=yes`)?
6. Disk is 97% full (~8 GB free). Fine for now, but builds with images in later phases will need more room.
