import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { site } from '../src/data/site';
import { distDir } from './helpers/dist';

// FIX-2 Tasks 2 and 4 on the BUILT site (reads dist/, no browser): while PUBLIC_SITE_LIVE is not "true" every page is noindex and
// robots.txt says Disallow: /; /sitemap.xml exists and lists only pages that are built and indexable.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal build only');
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'file checks, no browser: run once'); });

const DIST = distDir();
const htmlFiles = (dir: string, base = dir): string[] =>
  readdirSync(dir).flatMap((n) => { const f = path.join(dir, n); return statSync(f).isDirectory() ? htmlFiles(f, base) : n.endsWith('.html') ? [path.relative(base, f).split(path.sep).join('/')] : []; });
const read = (f: string) => readFileSync(path.join(DIST, f), 'utf8');

test('every built page has <meta name="robots" content="noindex, nofollow"> while the site is not live', () => {
  const pages = htmlFiles(DIST);
  expect(pages.length).toBeGreaterThan(30);
  const missing = pages.filter((f) => !/<meta name="robots" content="noindex, nofollow"\s*\/?>/.test(read(f)));
  expect(missing).toEqual([]);
});

test('robots.txt while not live: Disallow: / and no Sitemap line', () => {
  expect(read('robots.txt')).toBe('User-agent: *\nDisallow: /\n');
});

test('/sitemap.xml exists, is the same index Astro writes, and points at sitemap files that exist', () => {
  expect(existsSync(path.join(DIST, 'sitemap.xml'))).toBe(true);
  expect(read('sitemap.xml')).toBe(read('sitemap-index.xml'));
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(0);
  for (const l of locs) {
    expect(l.startsWith(`${site.url}/`), l).toBe(true);
    expect(existsSync(path.join(DIST, new URL(l).pathname)), l).toBe(true);
  }
});

test('the sitemap lists only built, indexable pages: no 404, gallery, GLP-1, Malayalam or people pages (switches OFF, nobody has consent)', () => {
  const urls = [...read('sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls.length).toBeGreaterThan(25); // the 7 pages with no live version are out of the sitemap (8 Dec 2026)
  const bad: string[] = [];
  for (const u of urls) {
    const p = new URL(u).pathname;
    const file = p === '/' ? 'index.html' : p.replace(/^\//, '');
    if (!file.endsWith('.html') || !existsSync(path.join(DIST, file))) bad.push(`${u}: not a built page`);
    if (/(^|\/)(404|glp1-care|components)\.html$/.test(file) || /^ml\//.test(file)) bad.push(`${u}: must not be listed`);
    if (/^(doctors|dietitians)\//.test(file)) bad.push(`${u}: a people page without consent`);
    if (!u.startsWith(`${site.url}/`)) bad.push(`${u}: not on ${site.url}`);
  }
  expect(bad).toEqual([]);
  // and the other way round: every built page except the error page is listed
  const listed = new Set(urls.map((u) => { const p = new URL(u).pathname; return p === '/' ? 'index.html' : p.replace(/^\//, ''); }));
  // the 7 pages with no live version (src/data/legal.ts onLive:false) are built in preview builds but never listed (8 Dec 2026)
  const unlisted = htmlFiles(DIST).filter((f) => f !== '404.html' && !listed.has(f));
  expect(unlisted).toEqual(['accessibility.html', 'ai-use.html', 'cookies.html', 'disclaimer.html', 'grievance.html', 'refunds.html', 'shipping.html']);
});
