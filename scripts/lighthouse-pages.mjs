#!/usr/bin/env node
// Phase 5 B1 — Lighthouse (mobile) on five pages → docs/lighthouse/<name>-mobile.html and docs/lighthouse/summary.md
//   node scripts/lighthouse-pages.mjs [--runs 3]       (build first: npm run build and PREVIEW_ALL_PEOPLE=1 npm run build)
// Pages: home, one clinic page, one doctor page, Our story, one blog post.
//   - The doctor page exists only in the test build with every person shown (dist-preview/, "consent ON", red preview bar);
//     the other four are measured in the normal build (dist/).
//   - SEO is measured with noindex OFF: each build is COPIED to a temp folder where the noindex <meta> is removed and robots.txt
//     allows everything. The committed build, the switch and the pages are not changed. (The go-live build itself cannot be made
//     here: it fails on purpose while facts are unconfirmed.)
//   - The copy is served with the headers of vercel.json (the real CSP etc.) and gzip, as the host does (scripts/serve-with-headers.mjs).
//   - Each page runs N times (default 3); the table uses the MEDIAN run by performance score.
// Uses the installed Chrome (CHROME_PATH, else Playwright's Chromium). Not part of npm test (slow).
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from './serve-with-headers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/lighthouse');
const runs = Number(process.argv[process.argv.indexOf('--runs') + 1]) || 3;
const chrome = process.env.CHROME_PATH || chromium.executablePath();

const PAGES = [
  { name: 'home', build: 'dist', url: '/' },
  { name: 'clinic-edappal', build: 'dist', url: '/edappal.html' },
  { name: 'doctor-rakesh', build: 'dist-preview', url: '/doctors/rakesh-kr.html' },
  { name: 'our-story', build: 'dist', url: '/our-story.html' },
  { name: 'blog-post', build: 'dist', url: null /* first post in blog/ */ },
];

const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

/** a copy of a build that may be indexed: no noindex meta, robots.txt allows all (for the SEO audit only) */
function indexableCopy(build) {
  const src = path.join(ROOT, build);
  if (!existsSync(src)) throw new Error(`${build}/ is missing — build it first (${build === 'dist-preview' ? 'PREVIEW_ALL_PEOPLE=1 ' : ''}npm run build)`);
  const dir = mkdtempSync(path.join(tmpdir(), `lh-${build}-`));
  cpSync(src, dir, { recursive: true });
  let stripped = 0;
  for (const f of walk(dir).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8');
    const next = html.replace(/<meta name="robots" content="noindex, nofollow">/g, '');
    if (next !== html) { writeFileSync(f, next); stripped++; }
  }
  writeFileSync(path.join(dir, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  console.log(`  ${build}: ${stripped} page(s) without noindex in the temporary copy`);
  return dir;
}

const lighthouse = (url, base) => new Promise((resolve) => {
  const args = [url, '--form-factor=mobile', '--output=json', '--output=html', `--output-path=${base}`, `--chrome-path=${chrome}`,
    '--chrome-flags=--headless=new --no-sandbox', '--only-categories=performance,accessibility,best-practices,seo', '--quiet'];
  const p = spawn(path.join(ROOT, 'node_modules/.bin/lighthouse'), args, { cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'] });
  p.on('exit', (c) => resolve(c ?? 1));
});

mkdirSync(OUT, { recursive: true });
const work = mkdtempSync(path.join(tmpdir(), 'lh-runs-'));
const copies = {};
const servers = {};
const rows = [];
try {
  for (const build of new Set(PAGES.map((p) => p.build))) {
    copies[build] = indexableCopy(build);
    servers[build] = await serve({ dir: copies[build], gzip: true });
  }
  for (const page of PAGES) {
    let url = page.url;
    if (!url) {
      const posts = readdirSync(path.join(copies[page.build], 'blog')).filter((f) => f.endsWith('.html')).sort();
      url = `/blog/${posts[0]}`;
    }
    const results = [];
    for (let i = 0; i < runs; i++) {
      const base = path.join(work, `${page.name}-${i}`);
      const code = await lighthouse(servers[page.build].url + url, base);
      if (code !== 0) throw new Error(`lighthouse failed for ${url} (exit ${code})`);
      const json = JSON.parse(readFileSync(`${base}.report.json`, 'utf8'));
      const s = Object.fromEntries(Object.entries(json.categories).map(([k, v]) => [k, Math.round((v.score ?? 0) * 100)]));
      results.push({ base, s, lcp: json.audits['largest-contentful-paint']?.displayValue, tbt: json.audits['total-blocking-time']?.displayValue, cls: json.audits['cumulative-layout-shift']?.displayValue, failed: Object.values(json.audits).filter((a) => a.score !== null && a.score < 1 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable' && a.scoreDisplayMode !== 'manual').map((a) => `${a.id} (${a.score})`) });
      console.log(`  ${page.name} run ${i + 1}/${runs}: perf ${results[i].s.performance}, a11y ${results[i].s.accessibility}, best ${results[i].s['best-practices']}, seo ${results[i].s.seo}`);
    }
    results.sort((a, b) => a.s.performance - b.s.performance);
    const mid = results[Math.floor(results.length / 2)];
    writeFileSync(path.join(OUT, `${page.name}-mobile.html`), readFileSync(`${mid.base}.report.html`));
    rows.push({ page: page.name, url, build: page.build, runs: results.map((r) => r.s.performance), ...mid });
  }
} finally {
  for (const s of Object.values(servers)) await s.close();
  for (const d of Object.values(copies)) rmSync(d, { recursive: true, force: true });
  rmSync(work, { recursive: true, force: true });
}

const md = [
  '# Lighthouse — mobile, Phase 5',
  '',
  `Median of ${runs} runs per page (by performance). Measured with noindex OFF in a temporary copy, served with the headers of \`vercel.json\` and gzip. Targets: performance ≥ 90, accessibility ≥ 95, SEO 100.`,
  '',
  '| Page | Build | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS | Perf runs |',
  '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.url} | ${r.build} | ${r.s.performance} | ${r.s.accessibility} | ${r.s['best-practices']} | ${r.s.seo} | ${r.lcp} | ${r.tbt} | ${r.cls} | ${r.runs.join(', ')} |`),
  '',
  ...rows.map((r) => `- ${r.url}: audits below 100 — ${r.failed.join(', ') || 'none'}`),
  '',
].join('\n');
writeFileSync(path.join(OUT, 'summary.md'), md);
console.log('\n' + md);
const bad = rows.filter((r) => r.s.performance < 90 || r.s.accessibility < 95 || r.s.seo < 100);
process.exit(bad.length ? 3 : 0);
