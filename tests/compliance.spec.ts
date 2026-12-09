import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { isAllowedCureSentence, isAllowedGuaranteeSentence } from './helpers/allow-list';
import { scanDir, sentences, pageText, TERMS } from '../scripts/compliance-scan.mjs';
import { FINDINGS, coveredBy } from '../scripts/compliance-findings.mjs';

// Phase 5 B5 — compliance rules on the BUILT pages (normal build; with SW_ALL=1 the every-switch-ON test build, dist-all/, which
// adds the GLP-1 page, the Malayalam pages and the cookie texts). No browser: it reads the built files.
//   1. the words the rules forbid never appear (cure, reverse/reversal, diabetes-free, free from diabetes, guarantee, best, no.1,
//      100%, and the four Malayalam words); "remission" and "specialist" may appear only where a row of
//      scripts/compliance-findings.mjs lists them for review
//   2. every other number or outcome claim the scan finds is listed there (a new, unreviewed claim fails), and no row is stale
//   3. an outcome line carries "Individual results may vary" on the same page
//   4. no photograph of anyone: the only images are the logo, the self-hosted video posters (no frames, alt="") and the press logo
const ALL = process.env.SW_ALL === '1';
import { DRAFT } from './helpers/draft'; // FIX-2: the review build shows the draft claims; the normal build too once every row carries its approval record (8 Dec)
const DIR = distDir();
const build = ALL ? 'all' : 'both';
const NEVER = ['cure', 'reverse', 'reversal', 'diabetes-free', 'free from diabetes', 'guarantee', 'best', 'no.1', '100%', 'റിവേഴ്സൽ', 'മുക്തി', 'പൂർണ്ണമായി', 'മാറ്റിയെടുക്കാം'];

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'file checks: one size is enough'); });

const htmlFiles = (d = DIR): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? htmlFiles(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
const pages = () => htmlFiles().map((f) => ({ page: '/' + path.relative(DIR, f).split(path.sep).join('/'), html: readFileSync(f, 'utf8') }));

test.describe(`B5 compliance — ${ALL ? 'every switch ON (dist-all/)' : `${path.basename(DIR)}/`}`, () => {
  test('forbidden words: none on any page, in any alt text, title, description or file name (EN and Malayalam)', () => {
    const labels = new Set(NEVER);
    const hits: string[] = [];
    for (const { page, html } of pages()) for (const s of sentences(pageText(html))) for (const [label, re] of TERMS as [string, RegExp][]) {
      if (labels.has(label) && re.test(s) && !(label === 'cure' && isAllowedCureSentence(page, s)) && !(label === 'guarantee' && isAllowedGuaranteeSentence(page, s))) hits.push(`${page} [${label}] ${s.slice(0, 160)}`); // the one exact-string exception: tests/helpers/allow-list.ts
    }
    expect(hits).toEqual([]);
  });

  test('"remission" and "specialist" appear only where a findings row lists them', () => {
    const found = scanDir(DIR) as Map<string, { terms: Set<string> }>;
    const unlisted = [...found].filter(([s, r]) => (r.terms.has('remission') || r.terms.has('specialist')) && !coveredBy(s, build)).map(([s]) => s);
    expect(unlisted).toEqual([]);
  });

  test('every number or outcome claim the scan finds is listed in scripts/compliance-findings.mjs (docs/claims-to-review.md)', () => {
    const found = scanDir(DIR) as Map<string, unknown>;
    const unlisted = [...found.keys()].filter((s) => !coveredBy(s, build));
    expect(unlisted, 'a claim nobody has reviewed: add a row (rule + safe wording + who) or change the page').toEqual([]);
    console.log(`B5 | scan of ${path.basename(DIR)}: ${found.size} sentence(s) with a listed word or a number / outcome claim, all covered by ${new Set([...found.keys()].map((s) => coveredBy(s, build)?.id)).size} row(s)`);
  });

  test('no stale row: every row of the findings list still matches something in this build', () => {
    const found = [...(scanDir(DIR) as Map<string, unknown>).keys()];
    const all = pages().map((p) => pageText(p.html)).join('\n');
    const stale = FINDINGS.filter((f) => f.build === 'both' || ALL).filter((f) => DRAFT || !f.draft).filter((f) => (f.kind === 'manual' ? !f.match.test(all) : !found.some((s) => f.match.test(s) && coveredBy(s, build)?.id === f.id))).map((f) => f.id);
    expect(stale).toEqual([]);
  });

  test('draft claims (FIX-2): their findings rows match in the builds that show them (the review build; the normal build once the rows are approved)', () => {
    const found = [...(scanDir(DIR) as Map<string, unknown>).keys()];
    const all = pages().map((p) => pageText(p.html)).join('\n');
    const draftRows = FINDINGS.filter((f) => f.draft);
    expect(draftRows.map((f) => f.id).sort()).toEqual(['cure-warning', 'hba1c-readings', 'patients-60000', 'patients-60000-hero']);
    for (const f of draftRows) {
      const present = f.kind === 'manual' ? f.match.test(all) : found.some((s) => f.match.test(s));
      expect(present, `${f.id} ${DRAFT ? 'must be in the review build' : 'must NOT be in the normal build'}`).toBe(DRAFT);
    }
  });

  test('an outcome line carries the disclaimer on the same page ("What we aim for" → "Individual results may vary")', () => {
    const bad = pages().filter(({ html }) => /What we aim for/.test(html) && !/Individual results may vary/.test(html)).map((p) => p.page);
    expect(bad).toEqual([]);
  });

  // ONE exception (FIX-2 follow-up 6, Jithin in chat, 8 Dec 2026, TEMPORARY): the demo banner, converted at build, as the home hero —
  // on /index.html only, until a real consented clinic photo replaces it (after-live row image-hero-banner).
  test('no photograph of anyone: only the logo, the self-hosted video posters and the press logo are images (+ the home hero banner, home only)', () => {
    const allowed = [/^\/sugarcare-logo\.svg$/, /^\/img\/video\/poster-(?:tall|wide)\.svg$/, /^\/img\/backers\/pedalstart\.png$/];
    const heroBanner = /^\/_astro\/banner\.[\w-]+\.jpg$/;
    // HOME-INTERACTIVE (9 Dec 2026): the plate photo — food only, no person (AI-made: after-live row image-plate-photo) — on the home page,
    // and only in the build with the homeInteractive switch ON (PREVIEW_HOME_INTERACTIVE=1); the normal build has no such image
    const platePhoto = process.env.PREVIEW_HOME_INTERACTIVE === '1' ? /^\/_astro\/smarter-plate\.[\w-]+\.jpg$/ : null;
    const bad: string[] = [];
    for (const { page, html } of pages()) for (const m of html.matchAll(/<img\b[^>]*\ssrc="([^"]+)"/g)) {
      if (allowed.some((re) => re.test(m[1])) || (page === '/index.html' && (heroBanner.test(m[1]) || platePhoto?.test(m[1])))) continue;
      bad.push(`${page}: ${m[1]}`);
    }
    expect(bad).toEqual([]);
  });
});
