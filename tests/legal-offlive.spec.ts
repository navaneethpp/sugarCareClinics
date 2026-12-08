import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// FIX-2 follow-up 2, Task 9b (Jithin, 8 Dec 2026). The live site has exactly 2 legal pages: /privacy.html and /terms.html.
// Pages with NO live version are not published as drafts: out of the footer, the menus, the blog, both sitemaps, and linked from nowhere;
// noindex; they exist in preview builds only (a live build deletes them: tests/offlive-prune.test.ts).
// The seven are typed here on purpose (not imported from src/): if the data drifts, this fails.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal or draft build only');
const DIST = distDir();
const OFF = ['cookies', 'refunds', 'shipping', 'disclaimer', 'ai-use', 'grievance', 'accessibility'];
const LIVE = ['privacy', 'terms'];
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const f = path.join(dir, n); return statSync(f).isDirectory() ? files(f) : [f]; });
const rel = (f: string) => path.relative(DIST, f).split(path.sep).join('/');
const hrefsTo = (html: string, slug: string) => [...html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)].map((m) => m[1]).filter((h) => new RegExp(`^(https://sugarcareclinics\\.com)?/${slug}(\\.html)?(#.*)?$`).test(h));
test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'file checks, no browser: run once'); });

test('no built page links to any of the seven pages that have no live version (footer, menu, blog, contact, sitemap page, legal text)', () => {
  const bad: string[] = [];
  for (const f of files(DIST).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(f, 'utf8');
    for (const s of OFF) for (const h of hrefsTo(html, s)) bad.push(`${rel(f)} → ${h}`);
  }
  expect(bad).toEqual([]);
});

test('the footer Legal column links exactly Terms, Privacy and the HTML sitemap; both legal links answer 200 (the files are built)', () => {
  const home = readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const col = home.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
  const legal = col.match(/Legal<\/h2>[\s\S]*?<\/ul>/)?.[0] ?? '';
  const links = [...legal.matchAll(/<a [^>]*?href="([^"]+)"[^>]*>([^<]*)</g)].map((m) => `${m[2].trim()} → ${m[1]}`);
  expect(links).toEqual(['Terms of use → /terms.html', 'Privacy policy → /privacy.html', 'Sitemap → /sitemap.html']);
  for (const s of LIVE) expect(existsSync(path.join(DIST, `${s}.html`)), `${s}.html is built`).toBe(true);
});

test('blog posts keep the sentence "General information, not a substitute for your doctor’s advice." and drop only the link to the disclaimer page', () => {
  const posts = files(path.join(DIST, 'blog')).filter((x) => x.endsWith('.html'));
  expect(posts.length).toBeGreaterThan(2);
  for (const f of posts) {
    const html = readFileSync(f, 'utf8');
    expect(html, rel(f)).toContain('General information, not a substitute for your doctor’s advice.');
    expect(html, rel(f)).not.toMatch(/Medical disclaimer/);
    expect(html, rel(f)).toContain('More articles');
  }
});

test('contact page: no "Complaints" section pointing at a page that is not published', () => {
  const html = readFileSync(path.join(DIST, 'contact.html'), 'utf8');
  expect(html).not.toContain('How to raise a complaint');
  expect(html).not.toMatch(/<h2[^>]*>Complaints<\/h2>/);
});

test('the seven pages are noindex and in neither sitemap; Terms and Privacy are the only legal pages the sitemap page lists', () => {
  for (const s of OFF) {
    const f = path.join(DIST, `${s}.html`);
    if (!existsSync(f)) continue; // preview builds only: a build may leave them out
    expect(readFileSync(f, 'utf8'), s).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  }
  const xml = files(DIST).filter((f) => /sitemap.*\.xml$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
  for (const s of [...OFF, 'sitemap']) if (s !== 'sitemap') expect(xml, s).not.toMatch(new RegExp(`/${s}(\\.html)?<`));
  const smap = readFileSync(path.join(DIST, 'sitemap.html'), 'utf8');
  for (const s of OFF) expect(hrefsTo(smap, s), s).toEqual([]);
  for (const s of LIVE) expect(hrefsTo(smap, s).length, s).toBeGreaterThan(0);
});
