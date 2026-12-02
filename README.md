# sugarcareclinics.com — new website

Fresh static build of the SugarCARE Clinics website (Astro, plain CSS, light mode only).
Phase 0: skeleton, live URL inventory and test harness only — no real pages yet.

The site is **hidden from search engines** until `PUBLIC_SITE_LIVE=true` is set at go-live.

## Setup
Node version is pinned in `.nvmrc` (use it, e.g. `nvm use`).

```bash
npm ci
npx playwright install chromium   # once, project test browser
```

## Commands
| Command | Does |
|---|---|
| `npm run dev` | dev server → http://localhost:4321 |
| `npm run build` | static build into `dist/` |
| `npm run preview` | serve `dist/` → http://localhost:4322 |
| `npm test` | unit tests, build, Playwright (390 + 1440), link check |
| `npm run test:quick` | build + Playwright at 390 only |
| `npm run links` | check every link in `dist/` |
| `npm run urlmap` | re-crawl the live site (GET only) → `docs/url-map.csv` |
| `npm run lh` | Lighthouse (mobile) of the preview home page → `docs/lighthouse/` |

## Ports
- 4321 — dev server
- 4322 — preview server used by the tests and Lighthouse

See `CLAUDE.md` for the house rules.
