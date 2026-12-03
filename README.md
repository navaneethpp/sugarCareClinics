# sugarcareclinics.com — new website

Fresh static build of the SugarCARE Clinics website (Astro, plain CSS, light mode only).
Phase 1: tokens, fonts, layout (header, menu, footer), data schemas, SEO base and shared components — no real pages or data yet.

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
| `npm run test:unit` | unit tests only (`node:test`) |
| `npm run test:gallery` | build the component gallery (`/components.html`, never published) and test it |
| `npm run links` | build, then check every link in `dist/` (and noindex on every page while not live) |
| `npm run urlmap` | re-crawl the live site (GET only) → `docs/url-map.csv` |
| `npm run lh` | Lighthouse (mobile) of the preview home page → `docs/lighthouse/` |
| `node scripts/screenshots.mjs <name>` | light screenshots at 390 + 1440 → `docs/shots/<name>/` (build first) |

`STRICT_URL_MAP=1 npm test` also fails while any live address marked "keep" is not built yet (turned on in Phase 5).

## Ports
- 4321 — dev server
- 4322 — preview server used by the tests and Lighthouse

See `CLAUDE.md` for the house rules.
