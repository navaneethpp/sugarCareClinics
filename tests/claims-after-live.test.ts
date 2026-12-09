// FIX-2 follow-up 2, Task 9: docs/confirm/claims-to-review-after-live.csv — one row per approved claim, for the owners to answer after launch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { CLAIMS } from '../scripts/claims-to-review.mjs';
import { COLUMNS, OWNERS, STATUS_LIVE, STATUS_NOT_SHOWN, ownerOf, afterLiveRows, imageRows } from '../scripts/claims-after-live.mjs';
import { parseCsv } from '../src/lib/facts.ts';

const FILE = path.join(import.meta.dirname, '../docs/confirm/claims-to-review-after-live.csv');
const rows = () => { const [head, ...body] = parseCsv(readFileSync(FILE, 'utf8')); return { head, body: body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))) }; };
const approved = CLAIMS.filter((c: any) => c.approved) as any[];

// FIX-2 follow-up 6 (Jithin, 8 Dec 2026): one row that is not a claim — the hero image, to be replaced after launch.
const IMAGE_ROW = 'image-hero-banner';
test('the after-live list carries the hero image row: owner Jithin, the agreed words, live on the home page', () => {
  const r = rows().body.filter((x) => x.id === IMAGE_ROW);
  assert.equal(r.length, 1);
  assert.equal(r[0].owner, 'Jithin');
  assert.equal(r[0].pages, '/');
  assert.equal(r[0].why_it_needs_review, 'Hero image banner.jpg is a demo image (possibly AI-generated) — replace with a real consented clinic photo (Jithin)');
  assert.match(r[0].status, /^LIVE/);
  assert.equal(r[0].REVIEW_ANSWER, '');
});

test('imageRows: the hero row is listed only while the built home page shows the converted banner', () => {
  assert.equal(imageRows('<img src="/_astro/banner.AbC_12.webp">').length, 1);
  assert.equal(imageRows('<img src="/_astro/clinic-team.AbC_12.webp">').length, 0);
  assert.equal(imageRows('<p>no picture</p>').length, 0);
});

test('the CSV has the agreed columns and ONE row per approved claim: same count, same ids, the exact words', () => {
  const { head, body: all } = rows();
  const body = all.filter((r) => r.id !== IMAGE_ROW);
  assert.deepEqual(head, COLUMNS);
  assert.deepEqual(COLUMNS, ['id', 'pages', 'claim_text_EN', 'claim_text_ML', 'owner', 'why_it_needs_review', 'status', 'REVIEW_ANSWER', 'CORRECT_TEXT', 'NOTE']);
  assert.equal(body.length, approved.length);
  assert.equal(body.length, 123);
  assert.deepEqual(body.map((r) => r.id).sort(), approved.map((c) => c.id).sort());
  const byId = new Map(approved.map((c) => [c.id, c]));
  for (const r of body) assert.equal(r.claim_text_EN, byId.get(r.id).text, `${r.id}: the words are the site's words, not rewritten`);
});

test('no GLP-1 claim is in the list (none is approved)', () => {
  const glp1 = new Set((CLAIMS as any[]).filter((c) => c.when === 'glp1').map((c) => c.id));
  assert.ok(glp1.size > 0);
  for (const r of rows().body) assert.ok(!glp1.has(r.id), r.id);
});

test('owners: only the four, and the rows are sorted by owner (Dr. Rakesh, Nirmal, Lawyer, Jithin)', () => {
  const { body } = rows();
  for (const r of body) assert.ok(OWNERS.includes(r.owner), `${r.id}: ${r.owner}`);
  const order = body.map((r) => OWNERS.indexOf(r.owner));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(OWNERS.every((o) => body.some((r) => r.owner === o)), 'every owner has rows');
});

test('owner rule: patient numbers, prices, "most chosen", service promises → Nirmal; cure / warning, legal, privacy → Lawyer; names, backers, company facts → Jithin; health → Dr. Rakesh', () => {
  const by = (start: string) => ownerOf(approved.find((c) => c.text.startsWith(start))!);
  assert.equal(by('60,000+ patients'), 'Nirmal');
  assert.equal(by('Most chosen'), 'Nirmal');
  assert.equal(by('No contract. Cancel any month'), 'Nirmal');
  assert.equal(by('Be careful of any product that promises to cure'), 'Lawyer');
  assert.equal(by('This Privacy Policy is issued by'), 'Lawyer');
  assert.equal(by('These Terms & Conditions constitute'), 'Lawyer');
  assert.equal(by('We acknowledge complaints within 24 hours'), 'Lawyer');
  assert.equal(by('Our backers are investors'), 'Jithin');
  assert.equal(by('Our care team includes doctors'), 'Jithin');
  assert.equal(by('Below 5.7%'), 'Dr. Rakesh');
  assert.equal(by('Remission and Early Management Programme'), 'Dr. Rakesh');
  assert.equal(by('Kerala’s diabetes rate is about twice'), 'Dr. Rakesh');
  assert.equal(by('Weight is a medical condition'), 'Dr. Rakesh');
});

test('status and answer columns: every row says LIVE or APPROVED-not-shown; the answer columns are blank for the owner to fill', () => {
  for (const r of rows().body) {
    assert.ok([STATUS_LIVE, STATUS_NOT_SHOWN].includes(r.status), r.id);
    assert.equal(r.REVIEW_ANSWER, '', r.id);
    assert.equal(r.CORRECT_TEXT, '', r.id);
    assert.ok(r.why_it_needs_review.length > 10, r.id);
    assert.ok(r.pages.length > 0, r.id);
  }
  assert.ok(rows().body.filter((r) => r.status === STATUS_LIVE).length > 90);
  assert.equal(STATUS_LIVE, 'LIVE – approved by Jithin 8 Dec, review pending');
});

test('the notes Jithin asked for are on the right rows', () => {
  const note = (start: string) => rows().body.find((r) => r.claim_text_EN.startsWith(start))!.NOTE;
  assert.match(note('60,000+ patients'), /no record on file/i);
  assert.match(note('60,000+ patients'), /thousands/);
  assert.match(note('February 2026 numbers'), /40,000/);
  assert.match(note('February 2026 numbers'), /Preventify/);
  assert.match(note('Kerala’s diabetes rate is about twice'), /1 in 4 Keralites/);
  assert.match(note('Kerala\'s diabetes rate is about twice'), /Dr\. Rakesh/);
  assert.match(note('Remission and Early Management Programme'), /Dr\. Rakesh pending/);
  assert.match(note('Most chosen'), /data/i);
  assert.match(note('Be careful of any product that promises to cure'), /lawyer/i);
  assert.match(note('Be careful of any product that promises to cure'), /Meta/);
});

test('afterLiveRows: a made-up approved claim on a page that is not live is listed as not shown; an unapproved one is left out', () => {
  const mk = (id: string, text: string, approved: boolean, who?: string) => ({ id, text, approved, why: 'made-up reason', who });
  const where = new Map([['A', ['/refunds.html']], ['B', ['/refunds.html', '/']], ['C', ['/']]]);
  const out = afterLiveRows([mk('c-a', 'A', true), mk('c-b', 'B', true), mk('c-c', 'C', false)], where, new Map(), new Set(['/refunds.html']));
  assert.equal(out.length, 2);
  assert.equal(out.find((r: any) => r.id === 'c-a').status, STATUS_NOT_SHOWN);
  assert.equal(out.find((r: any) => r.id === 'c-b').status, STATUS_LIVE);
});
