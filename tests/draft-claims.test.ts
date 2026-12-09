// FIX-2 Task 1: the draft-claims switch, as pure functions (node:test). Claims here are MADE UP; the real rows are in
// src/data/gated-claims.ts and are checked against the built site in tests/draft-claims.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimOn, claimWords, groupOn, liveWithDraftProblems, draftRequested, evidenceWarning, patientCount } from '../src/lib/draft-claims.ts';
import { gatedClaims, gatedKeys, claimGroups, ASK_DOCTOR, type GatedClaim } from '../src/data/gated-claims.ts';

const made: GatedClaim = { text: 'MADE-UP claim A.', fallback: 'made-up fallback A.', why: 'test', approved: false };
const noFallback: GatedClaim = { text: 'MADE-UP claim B.', fallback: '', why: 'test', approved: false };

test('switch: only the exact string "1" turns the review build on', () => {
  assert.equal(draftRequested({ SHOW_DRAFT_CLAIMS: '1' }), true);
  for (const v of [undefined, '', '0', 'true', 'TRUE', 'yes', ' 1', '1 ']) assert.equal(draftRequested({ SHOW_DRAFT_CLAIMS: v }), false, String(v));
});

test('an unapproved claim is hidden by default and shown in the review build', () => {
  assert.equal(claimOn(made, false), false);
  assert.equal(claimOn(made, true), true);
  assert.equal(claimWords(made, false), 'made-up fallback A.');
  assert.equal(claimWords(made, true), 'MADE-UP claim A.');
});

test('a claim without a fallback shows nothing by default (the page leaves the item out)', () => {
  assert.equal(claimWords(noFallback, false), '');
  assert.equal(claimWords(noFallback, true), 'MADE-UP claim B.');
});

test('turning a claim on later = approved:true on its row, and nothing else: it then shows without the switch', () => {
  const row = { ...made, approved: false };
  assert.equal(claimWords(row, false), 'made-up fallback A.');
  row.approved = true; // the one edit
  assert.equal(claimOn(row, false), true);
  assert.equal(claimWords(row, false), 'MADE-UP claim A.');
});

test('a group (heading + list) shows only when EVERY claim in it is on', () => {
  const claims = { a: { ...made, approved: true }, b: { ...made, approved: false }, c: { ...made, approved: true } };
  assert.equal(groupOn(['a', 'c'] as never, claims, false), true);
  assert.equal(groupOn(['a', 'b', 'c'] as never, claims, false), false, 'one unapproved line hides the whole list');
  assert.equal(groupOn(['a', 'b', 'c'] as never, claims, true), true, 'review build shows all');
  assert.equal(groupOn([] as never, claims, true), false, 'an empty group is never "on"');
});

test('PUBLIC_SITE_LIVE=true together with SHOW_DRAFT_CLAIMS=1 is a problem, and it lists the unapproved claims', () => {
  const problems = liveWithDraftProblems(true, true, { a: made, b: { ...noFallback, who: 'Dr. Rakesh' }, c: { ...made, text: 'MADE-UP approved claim C.', approved: true } });
  assert.match(problems[0], /cannot be combined/);
  assert.equal(problems.filter((p) => p.startsWith('draft claim not approved')).length, 2);
  assert.ok(problems.some((p) => p.includes('MADE-UP claim A.')));
  assert.ok(problems.some((p) => p.includes('MADE-UP claim B.') && p.includes('Dr. Rakesh')));
  assert.ok(!problems.some((p) => p.includes('MADE-UP approved claim C.')), 'an approved claim is not listed');
  // even when everything is approved the combination is refused
  assert.ok(liveWithDraftProblems(true, true, { c: { ...made, approved: true } }).length > 0);
});

test('no problem when only one of the two is set', () => {
  assert.deepEqual(liveWithDraftProblems(true, false), []);
  assert.deepEqual(liveWithDraftProblems(false, true), []);
  assert.deepEqual(liveWithDraftProblems(false, false), []);
});

// ---- the real rows ----
// (review fix, 8 Dec) no test pins the real rows to approved:false: turning a claim on is ONE edit, approved:true on its row.
// While a row is unapproved, tests/draft-claims.spec.ts checks the default build hides it; once approved, those checks step aside.
test('every real gated claim has its words, a fallback decision and a reason', () => {
  for (const k of gatedKeys) {
    assert.ok(gatedClaims[k].text.length > 10, `${k}: text`);
    assert.ok(gatedClaims[k].why.length > 5, `${k}: why`);
    assert.equal(typeof gatedClaims[k].approved, 'boolean', `${k}: approved`);
  }
});

// FIX-2 follow-up 2 (8 Dec 2026): the real rows now carry Jithin's go-live record, so they show without the switch. The HIDDEN path
// is still tested, on the real rows with the record taken away (a copy; the data file is not touched).
const noRecord = <T extends GatedClaim>(c: T): T => ({ ...c, approval: undefined, approved: false });

test('the amber warning: with its record = the approved-list sentence on every build; without it = the fallback wording; both end "Ask your doctor first."', () => {
  assert.equal(evidenceWarning(false), `${gatedClaims.cureWarning.text} ${ASK_DOCTOR}`);
  assert.equal(evidenceWarning(true), `${gatedClaims.cureWarning.text} ${ASK_DOCTOR}`);
  const hidden = { cureWarning: noRecord(gatedClaims.cureWarning) };
  const off = evidenceWarning(false, hidden);
  assert.equal(off, `${gatedClaims.cureWarning.fallback} ${ASK_DOCTOR}`);
  assert.doesNotMatch(off, /\bcur(e|es|ed|ing)\b/i);
  assert.equal(evidenceWarning(true, hidden), `${gatedClaims.cureWarning.text} ${ASK_DOCTOR}`, 'the review build shows it whatever the record');
  assert.match(evidenceWarning(false), /\bcure\b/);
});

test('the patient count: shown while its claim is on; "" hides the item (record taken away)', () => {
  assert.equal(patientCount('60,000+', 'heroPatients', false), '60,000+');
  assert.equal(patientCount('60,000+', 'ourStoryPatients', false), '60,000+');
  const hidden = { heroPatients: noRecord(gatedClaims.heroPatients), ourStoryPatients: noRecord(gatedClaims.ourStoryPatients) };
  assert.equal(patientCount('60,000+', 'heroPatients', false, hidden), '');
  assert.equal(patientCount('60,000+', 'ourStoryPatients', false, hidden), '');
  assert.equal(patientCount('60,000+', 'heroPatients', true, hidden), '60,000+');
});

test('the HbA1c group names exactly the three readings, and no fallback exists for them; one record missing hides the whole list', () => {
  assert.deepEqual([...claimGroups['hba1c-readings']], ['hba1cLow', 'hba1cMid', 'hba1cHigh']);
  for (const k of claimGroups['hba1c-readings']) assert.equal(gatedClaims[k].fallback, '', k);
  assert.equal(groupOn(claimGroups['hba1c-readings'], gatedClaims, false), true);
  const oneMissing = { ...gatedClaims, hba1cMid: noRecord(gatedClaims.hba1cMid) };
  assert.equal(groupOn(claimGroups['hba1c-readings'], oneMissing, false), false);
  assert.equal(groupOn(claimGroups['hba1c-readings'], oneMissing, true), true);
});

test('every fallback is free of the words the rules ban', () => {
  const banned = /\b(cur(e|es|ed|ing)|revers(e|es|ed|al|ing)|diabetes-free|guarantee[sd]?|best|no\.? ?1)\b/i;
  for (const k of gatedKeys) assert.doesNotMatch(gatedClaims[k].fallback, banned, k);
});
