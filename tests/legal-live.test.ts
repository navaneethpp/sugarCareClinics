// FIX-2 follow-up 3, Task 12 (Jithin's pick A, 8 Dec 2026): Privacy and Terms = the current live text, word for word, recorded as reviewed-by-decision.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { legalPages } from '../src/data/legal.ts';
import { legalLive } from '../src/data/legal-live.ts';
import { parseLegalSource, tokens, diffAgainstSource, legalSourceProblems } from '../src/lib/legal-source.ts';
import { CLAIMS } from '../scripts/claims-to-review.mjs';

const src = (s: string) => readFileSync(`docs/legal-source/${s}.txt`, 'utf8');
const REASON = 'Same text as current live site — Jithin, 8 Dec 2026; lawyer review after live';

test('the source files carry their URL and the copy line on top, and the text is the whole page (11 numbered sections each)', () => {
  assert.match(src('privacy'), /^SOURCE: https:\/\/sugarcareclinics\.com\/privacy\.html\ncopied 8 Dec 2026 .* from Navaneeth's browser\./);
  assert.match(src('terms'), /^SOURCE: https:\/\/sugarcareclinics\.com\/terms\.html\ncopied 8 Dec 2026 .* from Navaneeth's browser\./);
  for (const s of ['privacy', 'terms']) assert.equal(parseLegalSource(src(s)).sections.filter((x) => x.h2).length, 11, s);
});

test('effective dates are kept: Privacy 1 May 2026, Terms 2 May 2026; the Terms keep the "Note for legal review" box', () => {
  assert.ok(tokens(legalLive.privacy as any).includes('p: Effective date: May 1, 2026'));
  assert.ok(tokens(legalLive.terms as any).includes('p: Effective date: May 2, 2026'));
  assert.ok(tokens(legalLive.terms as any).some((t) => t.startsWith('note: Note for legal review: These Terms have been drafted')));
  assert.ok(!tokens(legalLive.privacy as any).some((t) => t.startsWith('note:')));
});

test('word for word: src/data/legal-live.ts equals docs/legal-source for both pages', () => {
  for (const s of ['privacy', 'terms']) assert.equal(diffAgainstSource(legalLive[s], src(s)), '', s);
  assert.deepEqual(legalSourceProblems(legalPages, legalLive), []);
});

test('both live pages stay at their URLs and show the live title', () => {
  for (const s of ['privacy', 'terms']) {
    assert.ok(legalPages.find((p) => p.slug === s)!.onLive);
    assert.equal(legalPages.find((p) => p.slug === s)!.title, legalLive[s].title);
  }
});

test('both are recorded as reviewed (by decision) with the reason; no other page is', () => {
  for (const p of legalPages as any[]) {
    if (p.slug === 'privacy' || p.slug === 'terms') { assert.equal(p.legalReviewed, true, p.slug); assert.equal(p.reviewNote, REASON, p.slug); assert.equal(p.source, `docs/legal-source/${p.slug}.txt`); }
    else { assert.equal(p.legalReviewed, false, p.slug); assert.equal(p.source, undefined, p.slug); }
  }
});

test('break once: ONE changed word in a page → the guard names the page and the item', () => {
  for (const s of ['privacy', 'terms']) {
    const page = structuredClone(legalLive[s]) as any;
    const b = page.sections.find((x: any) => x.h2).blocks[0];
    if (b.p) b.p = b.p.replace(/\b(\w+)\b/, '$1x'); else b.ul[0] = b.ul[0].replace(/\b(\w+)\b/, '$1x');
    const p = legalSourceProblems(legalPages, { ...legalLive, [s]: page });
    assert.equal(p.length, 1, s);
    assert.match(p[0], new RegExp(`^legal/${s}: the page text differs from docs/legal-source/${s}\\.txt \\(at item \\d+`));
  }
});

test('break once: a dropped line, an added line and a changed heading are all caught; a missing source file blocks', () => {
  const t = structuredClone(legalLive.terms) as any;
  t.sections[3].blocks.pop();
  assert.equal(legalSourceProblems(legalPages, { ...legalLive, terms: t }).length, 1);
  const t2 = structuredClone(legalLive.terms) as any; t2.sections[2].h2 = '2. Subscription & Billing';
  assert.equal(legalSourceProblems(legalPages, { ...legalLive, terms: t2 }).length, 1);
  const t3 = structuredClone(legalLive.terms) as any; t3.sections[1].blocks.push({ p: 'An extra sentence.' });
  assert.equal(legalSourceProblems(legalPages, { ...legalLive, terms: t3 }).length, 1);
  const empty = mkdtempSync(path.join(tmpdir(), 'legal-'));
  assert.match(legalSourceProblems(legalPages, legalLive, empty).join('\n'), /legal\/privacy: marked as the live text but docs\/legal-source\/privacy\.txt is missing/);
  rmSync(empty, { recursive: true, force: true });
});

test('Task 12 rows: both pages are in the after-live CSV, owner Lawyer, with the agreed note', async () => {
  const { parseCsv } = await import('../src/lib/facts.ts');
  const t = parseCsv(readFileSync('docs/confirm/claims-to-review-after-live.csv', 'utf8'));
  const head = t[0];
  const col = (n: string) => head.indexOf(n);
  for (const s of ['privacy', 'terms']) {
    const r = t.slice(1).filter((x) => x[col('id')] === `legal-${s}`);
    assert.equal(r.length, 1, s);
    assert.equal(r[0][col('owner')], 'Lawyer');
    assert.equal(r[0][col('NOTE')], 'Privacy mentions Meta Pixel / cookie settings; both OFF on new site. Terms has \'Note for legal review\' box.');
    assert.match(r[0][col('status')], /^LIVE/);
  }
});

test('a legal page marked as reviewed needs a source file or a review note (no hand-set "reviewed")', async () => {
  const { legalSourceProblems } = await import('../src/lib/legal-source.ts');
  const live = { x: { title: 't', sections: [] } } as never;
  assert.deepEqual(legalSourceProblems([{ slug: 'x', legalReviewed: true }], live), ['legal/x: marked as reviewed but has neither a source file (docs/legal-source/) nor a review note']);
  assert.deepEqual(legalSourceProblems([{ slug: 'x', legalReviewed: true, reviewNote: 'Lawyer, 1 Jan' }], live), []);
  assert.deepEqual(legalSourceProblems([{ slug: 'x', legalReviewed: false }], live), []);
});
