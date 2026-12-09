// FIX-2 follow-up 2, Task 9 (Jithin, 8 Dec 2026): every claim row except GLP-1 goes live as written, with an approval RECORD.
// The guard reads `approved`, which is derived from the record. Break it: delete a record, or fill it half → the live build fails naming the claim's id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { CLAIMS } from '../scripts/claims-to-review.mjs';
import { gatedClaims } from '../src/data/gated-claims.ts';
import { GO_LIVE_APPROVAL, hasApproval, claimId, REVIEW_STATUSES } from '../src/lib/claim-approval.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';

const glp1 = CLAIMS.filter((c: any) => c.when === 'glp1');
// HOME-INTERACTIVE (9 Dec 2026): draft rows, shown only while the homeInteractive switch is ON (preview builds) — no approval record yet
const hiDraft = CLAIMS.filter((c: any) => c.when === 'homeInteractive');
const rest = CLAIMS.filter((c: any) => c.when !== 'glp1' && c.when !== 'homeInteractive');

test('the approval record: all four fields, a real date, a known status', () => {
  assert.equal(hasApproval(GO_LIVE_APPROVAL), true);
  assert.deepEqual(GO_LIVE_APPROVAL, { approved_by: 'Jithin', date: '2026-12-08', basis: 'go-live decision – review after launch', review_status: 'pending' });
  for (const bad of [undefined, null, {}, { ...GO_LIVE_APPROVAL, approved_by: '' }, { ...GO_LIVE_APPROVAL, basis: ' ' }, { ...GO_LIVE_APPROVAL, date: '8 Dec 2026' }, { ...GO_LIVE_APPROVAL, date: '2026-02-31' }, { ...GO_LIVE_APPROVAL, date: '2026-13-45' }, { ...GO_LIVE_APPROVAL, review_status: 'maybe' }]) {
    assert.equal(hasApproval(bad as any), false, JSON.stringify(bad));
  }
  for (const s of REVIEW_STATUSES) assert.equal(hasApproval({ ...GO_LIVE_APPROVAL, review_status: s }), true);
});

test('claim ids: stable, "c-" + 8 hex, a gated claim keeps its key; every row has a unique id', () => {
  assert.match(claimId('Some exact words.'), /^c-[0-9a-f]{8}$/);
  assert.equal(claimId('Some exact words.'), claimId('Some exact words.'));
  assert.notEqual(claimId('Some exact words.'), claimId('Some exact words'));
  assert.equal(claimId('whatever', 'heroPatients'), 'heroPatients');
  const ids = CLAIMS.map((c: any) => c.id);
  assert.ok(ids.every((i: unknown) => typeof i === 'string' && i.length > 3));
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
});

test('every claim row except GLP-1 is approved by Jithin (8 Dec 2026, review pending); no GLP-1 row is', () => {
  assert.ok(glp1.length > 0 && rest.length > 100);
  for (const c of rest as any[]) {
    assert.equal(c.approved, true, `not approved: ${c.id} "${c.text}"`);
    assert.deepEqual(c.approval, GO_LIVE_APPROVAL, c.id);
  }
  for (const c of glp1 as any[]) {
    assert.equal(c.approved, false, `GLP-1 row approved: ${c.id}`);
    assert.equal(c.approval, undefined, c.id);
  }
  // the GLP-1 title row is one of them: the page stays off
  assert.ok(glp1.some((c: any) => c.who === 'Lawyer'));
});

test('HOME-INTERACTIVE draft rows: none is approved, none has a record, each names its owner', () => {
  assert.ok(hiDraft.length > 0);
  for (const c of hiDraft as any[]) {
    assert.equal(c.approved, false, `draft row approved: ${c.id}`);
    assert.equal(c.approval, undefined, c.id);
    assert.ok(['Anjana', 'Dr. Rakesh', 'Native reader', 'Nidhin / Anjana', 'Jithin'].includes(c.who), `${c.id}: owner ${c.who}`);
  }
});

test('the six gated claims (hero 60,000+, Our Story count, amber warning, three HbA1c readings) carry the record too, and their words are unchanged', () => {
  for (const [key, c] of Object.entries(gatedClaims)) {
    assert.equal(c.approved, true, key);
    assert.deepEqual((c as any).approval, GO_LIVE_APPROVAL, key);
  }
  assert.equal(gatedClaims.cureWarning.text, 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own.');
  assert.equal(gatedClaims.heroPatients.text, '60,000+ patients in Kerala');
  assert.equal(gatedClaims.hba1cLow.text, 'Below 5.7% — usual range');
  assert.equal(CLAIMS.filter((c: any) => c.key === 'cureWarning').length, 1);
});

test('the claim rows are the ones the report listed: 137 rows today (143 − 2 home-sample rows (Task 10) − 6 sentences that only the old draft Privacy/Terms text had + 2 rows for the live Privacy/Terms pages (Task 12)) = 123 approved + 14 GLP-1', () => {
  // + the HOME-INTERACTIVE draft rows (9 Dec 2026): plate 5, body map 7, WhatsApp cards 7
  assert.equal(CLAIMS.length, 137 + 19);
  assert.equal(rest.length, 123);
  assert.equal(glp1.length, 14);
  assert.equal(hiDraft.length, 19);
});

// ---- the guard ----
const site = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X',
  grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true }, patients: { text: '1,000+', verified: true }, courtsCity: 'X', analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' }, delivery: { areas: 'X', time: 'X', charges: 'X' },
};
const data = () => {
  const d = structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data) as any;
  for (const list of Object.values(d)) for (const e of list as any[]) e.verified = true;
  for (const p of d.programmes) p.pricePerMonth.verified = true;
  for (const p of d.packages) { p.price.verified = true; if (p.separatePrice) p.separatePrice.verified = true; }
  d.clinics.find((c: any) => c.type === 'online').tagline = 'Video consultation';
  for (const c of d.clinics) c.mapsVerified = true;
  for (const c of d.clinics.filter((x: any) => x.type === 'clinic')) { c.addressVerified = true; }
  return d;
};
const claimProblems = (claims: any[], opts: any = {}) => goLiveProblems(data(), site as any, { claims, ...opts }).filter((p) => p.startsWith('claims:'));

test('guard, real rows: with the shipped switches OFF the claims step passes (GLP-1 rows are not shown, so they do not count)', () => {
  assert.deepEqual(claimProblems(CLAIMS, { glp1: { on: false, lawyerReviewed: true, signedOff: true }, tracking: false }), []);
});

test('guard: delete ONE approval record → exactly that claim blocks, and the message names its id', () => {
  const rows = CLAIMS.map((c: any) => ({ ...c }));
  const victim = rows.find((c: any) => c.text.startsWith('Doctors call this cardio-kidney-metabolic'))!;
  delete victim.approval; victim.approved = false;
  const p = claimProblems(rows, { glp1: { on: false, lawyerReviewed: true, signedOff: true } });
  assert.equal(p.length, 1);
  assert.match(p[0], new RegExp(`claims: not approved — "Doctors call this cardio-kidney-metabolic \\(CKM\\) health\\." \\(id ${victim.id}\\)`));
});

test('guard: a NEW claim row without a record blocks (the guard did not go soft)', () => {
  const rows = [...CLAIMS, { id: claimId('A new promise.'), text: 'A new promise.', approved: false }];
  const p = claimProblems(rows, { glp1: { on: false, lawyerReviewed: true, signedOff: true } });
  assert.equal(p.length, 1);
  assert.match(p[0], /"A new promise\." \(id c-[0-9a-f]{8}\)/);
});

test('guard: GLP-1 rows count only when the glp1 switch is ON; tracking-only rows only when tracking is ON', () => {
  const g = { id: 'c-glp1test', text: 'GLP-1 line', approved: false, when: 'glp1' };
  const t = { id: 'c-trktest', text: 'Tracking line', approved: false, when: 'on' };
  assert.deepEqual(claimProblems([g, t], { glp1: { on: false, lawyerReviewed: true, signedOff: true }, tracking: false }), []);
  assert.equal(claimProblems([g, t], { glp1: { on: true, lawyerReviewed: true, signedOff: true }, tracking: false }).length, 1);
  assert.equal(claimProblems([g, t], { glp1: { on: false, lawyerReviewed: true, signedOff: true }, tracking: true }).length, 1);
  // no switch info given at all (older callers): every row counts, as before
  assert.equal(claimProblems([g, t]).length, 2);
});

test('wiring: the live build passes the real claim rows to the go-live guard (astro.config.mjs), so a row without a record blocks a live build', async () => {
  const { readFileSync } = await import('node:fs');
  const cfg = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(cfg, /claims:\s*CLAIMS/);
  assert.match(cfg, /import\s*\{[^}]*\bCLAIMS\b[^}]*\}\s*from\s*'\.\/scripts\/claims-to-review\.mjs'/);
});

// ---- FIX-2 follow-up 3, Task 11: the 60,000+ guard line follows the claim approval (one source of truth) ----
import { patientCountApproved } from '../src/lib/go-live.ts';
import { site as realSite } from '../src/data/site.ts';
const patientLine = (claims: any[]) => goLiveProblems(data(), realSite as any, { claims, glp1: { on: false, lawyerReviewed: true, signedOff: true } }).filter((p) => /patient count/.test(p));

test('Task 11: heroPatients and ourStoryPatients approved (Task 9) → no "patient count not verified" line; site.ts is NOT hand-set (verified stays false)', () => {
  assert.equal(realSite.patients.verified, false);
  assert.equal(patientCountApproved(CLAIMS), true);
  assert.deepEqual(patientLine(CLAIMS), []);
});

test('Task 11 (break once): remove the approval record of heroPatients → the line comes back and names the count', () => {
  const rows = CLAIMS.map((c: any) => (c.id === 'heroPatients' ? { ...c, approval: undefined, approved: false } : { ...c }));
  assert.equal(patientCountApproved(rows), false);
  assert.deepEqual(patientLine(rows), ['site: patient count "60,000+" not verified']);
});

test('Task 11: the Our Story card counts too — remove only ourStoryPatients\' record → the line comes back', () => {
  const rows = CLAIMS.map((c: any) => (c.id === 'ourStoryPatients' ? { ...c, approval: undefined, approved: false } : { ...c }));
  assert.deepEqual(patientLine(rows), ['site: patient count "60,000+" not verified']);
});

test('Task 11: without claim rows (old callers) the old rule stands: unverified blocks', () => {
  assert.equal(patientCountApproved([]), false);
  assert.equal(patientCountApproved(undefined), false);
});

test('Task 11: the data-to-confirm sheet reads the same source (no "Patients (Our Story)" row while approved)', async () => {
  const { siteRows } = await import('../scripts/to-confirm.mjs');
  assert.equal(siteRows(realSite as any, patientCountApproved(CLAIMS)).some((r: any) => r.field === 'Patients (Our Story)'), false);
  assert.equal(siteRows(realSite as any, false).some((r: any) => r.field === 'Patients (Our Story)'), true);
});
