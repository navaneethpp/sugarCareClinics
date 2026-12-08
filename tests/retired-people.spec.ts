import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// FIX-2 follow-up 5 (Task 16, Jithin 8 Dec 2026 18:11): dietitians/mariyam and dietitians/shabna are retired — duplicates of
// dietitians/maryam-husna (Tirur) and dietitians/fathima-sabna (Chemmad). The files stay, with `removed: ["entry"]`.
// Runs in every build it is part of: normal (dist/), people preview (dist-preview/), every switch ON (dist-all/).
// Breaks it catches: (a) a retired person on any built page, sitemap or JSON-LD; (b) two people shown under the same name.

const ROOT = process.cwd();
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const people = [
  ...readJsonDir('doctors').map((p) => ({ ...p, kind: 'doctors' })),
  ...readJsonDir('dietitians').map((p) => ({ ...p, kind: 'dietitians' })),
];
const retired = people.filter((p) => (p.removed ?? []).includes('entry'));
/** Jithin, 8 Dec 2026 18:11 — typed here on purpose: un-retiring one in the data must make guard (a) fail, not shrink its list */
const RETIRED_BY_DECISION = [{ kind: 'dietitians', slug: 'mariyam' }, { kind: 'dietitians', slug: 'shabna' }];
const guarded = [...RETIRED_BY_DECISION, ...retired.filter((p) => !RETIRED_BY_DECISION.some((r) => r.kind === p.kind && r.slug === p.slug))];
const files = (d: string): string[] => readdirSync(d).flatMap((n) => { const f = path.join(d, n); return statSync(f).isDirectory() ? files(f) : [f]; });
/** "Dt.  Maryam husna " and "dt. maryam Husna" are the same shown name */
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

test('the retired people are exactly dietitians/mariyam and dietitians/shabna (typed here, not read from src/)', async ({}, info) => {
  test.skip(info.project.name !== 'mobile-390', 'reads files only: run once');
  expect(retired.map((p) => `${p.kind}/${p.slug}`).sort()).toEqual(['dietitians/mariyam', 'dietitians/shabna']);
});

test('(a) a retired person is on no built page, sitemap or JSON-LD: no profile file, no link, no id', async ({}, info) => {
  test.skip(info.project.name !== 'mobile-390', 'reads files only: run once');
  const dir = distDir();
  expect(existsSync(dir), dir).toBe(true);
  const hits: string[] = [];
  for (const p of guarded) if (existsSync(path.join(dir, p.kind, `${p.slug}.html`))) hits.push(`${p.kind}/${p.slug}.html is built`);
  for (const f of files(dir).filter((x) => /\.(html|xml|txt|json|webmanifest)$/.test(x))) {
    const raw = readFileSync(f, 'utf8');
    for (const p of guarded) if (new RegExp(`/${p.kind}/${p.slug}(\\.html)?\\b`).test(raw)) hits.push(`${path.relative(dir, f)}: /${p.kind}/${p.slug}`);
  }
  expect(hits).toEqual([]);
});

test('(b) no two people are shown under the same name (cards and profile pages; case and spaces ignored)', async ({ page }) => {
  const shown: string[] = [];
  for (const url of ['/doctors.html', '/dietitians.html', '/']) {
    await page.goto(url);
    const names = (await page.locator('.doctor-card .dc-name').allInnerTexts()).map(norm);
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    expect(dupes, `${url}: the same name on two cards`).toEqual([]);
  }
  const dir = distDir();
  for (const kind of ['doctors', 'dietitians']) {
    const d = path.join(dir, kind);
    if (!existsSync(d)) continue;
    for (const f of readdirSync(d).filter((x) => x.endsWith('.html'))) {
      const h1 = readFileSync(path.join(d, f), 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '') ?? '';
      shown.push(norm(h1));
    }
  }
  expect(shown.filter((n, i) => shown.indexOf(n) !== i), 'two profile pages with the same name').toEqual([]);
});
