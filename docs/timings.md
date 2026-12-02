# Phase 0 timings on this laptop

Measured 2 Dec 2026 with `time` (wall clock, "real"), in the Claude Code session that built Phase 0.

**Machine:** Pop!_OS 24.04 LTS, Intel Core i3-1125G4 (4 cores / 8 threads, 2.0 GHz), 15 GiB RAM
(~6 GiB available), NVMe disk 97% full (8.3–8.9 GiB free). Node v24.22.3, npm 11.19.1.

**Also running at the time:** the Claude desktop app with 3 Claude Code sessions (7 claude processes,
mostly idle), Brave browser. No other test suites or dev servers were running. Load average 1.0 at the
start, 1.5–2.1 during the test runs. During `npm run lh` and the dev-server start the live-URL crawler
(network-bound, 1 request/second) was running in the background.

| Step | Command | Time | Notes |
|---|---|---|---|
| First npm install | `npm install astro@7.4.14 @astrojs/sitemap@3.7.7` | **43.9 s** | 190 packages, empty npm cache for these versions |
| Dev deps install | `npm install -D @playwright/test @axe-core/playwright lighthouse` | 9.4 s | packages already in the npm cache |
| Playwright browser install | `npx playwright install chromium` | **1 min 15 s** | Chromium + headless shell, ~126 MiB download, into `~/.cache/ms-playwright` |
| Dev server start | `astro dev --port 4321 --ignore-lock` → first HTTP 200 on `/` | **2.0 s** | Astro itself reports "ready in 162 ms" |
| First build | `astro build` | **1.35 s** | 2 pages + robots.txt + sitemap |
| Second build | `astro build` | **1.05 s** | |
| Full test | `npm test` | **7.3 s** | 22 unit + 17 Playwright (both sizes) + link check; includes a build |
| Quick test | `npm run test:quick` | **5.0 s** | 9 Playwright tests at 390; includes a build |
| Lighthouse | `npm run lh` | **12.5 s** | build + preview + Lighthouse 13.6 mobile |
| Live URL crawl | `npm run urlmap` | **1 min 59 s – 2 min 49 s** | 114 → 168 requests at 1/s (second figure after adding www/http-www checks) |

Lighthouse (mobile, placeholder home page): Performance 100, Accessibility 100, Best Practices 100,
SEO 54 — the SEO score is low **on purpose** while `PUBLIC_SITE_LIVE` is false (noindex + `Disallow: /`).
Report: `docs/lighthouse/home-mobile.html`.

These numbers are for an almost empty site; expect build and test times to grow with real pages.
