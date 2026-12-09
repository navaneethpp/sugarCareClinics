// FIX-2 Task 6: six people get their confirmed full names (Jithin's sheet, 8 Dec 2026). Name field only: consent stays false.
// Expected values are typed here on purpose (not read from src/): if the data drifts, the check fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { nameWarnings } from '../src/lib/go-live.ts';

const load = (dir: string) =>
  readdirSync(path.join('src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join('src/content', dir, f), 'utf8')));
const doctors = load('doctors');
const dietitians = load('dietitians');
const bySlug = (list: any[], slug: string) => { const p = list.find((x) => x.slug === slug); assert.ok(p, `${slug} missing`); return p; };

const SHEET = 'Clinics and Doctor Details sheet, 8 Dec 2026';
const CONFIRMED: [string, string, string, string][] = [
  ['doctors', 'sameena-mn', 'Dr. Sameena M N', SHEET],
  ['doctors', 'mimitha-am', 'Dr. Mimitha A.M', SHEET],
  ['doctors', 'krishnendu-uk', 'Dr. Krishnendu U.K', SHEET],
  ['doctors', 'liminu-p', 'Dr. Liminu P', SHEET],
  ['doctors', 'neelima-p', 'Dr. Neelima P', SHEET],
  ['dietitians', 'anjana-sakthidharan', 'Dt. Anjana Sakthidharan', 'Jithin, 8 Dec 2026'],
];

for (const [kind, slug, name, source] of CONFIRMED) {
  test(`${kind}/${slug}: name "${name}", source "${source}", name verified, consent still false`, () => {
    const p = bySlug(kind === 'doctors' ? doctors : dietitians, slug);
    assert.equal(p.name, name);
    assert.equal(p.source, source);
    assert.equal(p.nameCheck, '', 'name is verified: no open name note');
    assert.equal(p.verified, true);
    assert.equal(p.consent, false, 'consent is Jithin\'s to give, not part of this change');
    assert.equal(p.checkedOn, '2026-12-08');
    assert.ok(p.about.includes(name), 'the profile text uses the same name');
  });
}

test('names are trimmed, single-spaced and in title case ("Sameena M N", not "SAMEENA  M N")', () => {
  for (const p of [...doctors, ...dietitians]) {
    assert.equal(p.name, p.name.trim(), p.slug);
    assert.doesNotMatch(p.name, /\s{2,}/, `${p.slug}: double space`);
    assert.doesNotMatch(p.name, /\b[A-Z]{4,}\b/, `${p.slug}: ALL-CAPS word in "${p.name}"`);
    assert.doesNotMatch(String(p.about ?? ''), /\s{2,}/, `${p.slug}: double space in about`);
  }
});

test('nobody is shown on the public build: every doctor and dietitian still has consent false', () => {
  for (const p of [...doctors, ...dietitians]) assert.equal(p.consent, false, p.slug);
});

test('no new person: the same 11 doctors and 12 dietitians as before', () => {
  assert.deepEqual(doctors.map((d) => d.slug).sort(), ['ajay-biju', 'ajmal', 'ameena-ok', 'fiyas-jasim-pk', 'krishnendu-uk', 'liminu-p', 'mimitha-am', 'mufeeda', 'neelima-p', 'rakesh-kr', 'sameena-mn']);
  assert.equal(dietitians.length, 12);
});

test('the go-live warning list is empty: every full name is confirmed (follow-up 4, Jithin 8 Dec 17:29)', () => {
  assert.deepEqual(nameWarnings({ doctors, dietitians }), []);
});

test('the other people keep today\'s names', () => {
  assert.equal(bySlug(doctors, 'ameena-ok').name, 'Dr. Ameena O K');
  assert.equal(bySlug(doctors, 'fiyas-jasim-pk').name, 'Dr. Fiyas Jasim P K');
  assert.equal(bySlug(doctors, 'ajay-biju').name, 'Dr. Ajay Biju');
  assert.equal(bySlug(doctors, 'ajmal').name, 'Dr. Ajmal');
  assert.equal(bySlug(doctors, 'mufeeda').name, 'Dr. Mufeeda');
  assert.equal(bySlug(doctors, 'rakesh-kr').name, 'Dr. Rakesh K R');
});

// FIX-2 follow-up 4 (Jithin, 8 Dec 2026 17:29): the last four names. Ids (= URLs) stay; name and its source only; consent stays false.
// mariyam = Dt. Maryam Husna (Tirur), shabna = Dt. Fathima Sabna (Chemmad); Dr. Ameena O K and Dr. Fiyas Jasim P K kept as they are.
const FOLLOW_UP_4: [string, string, string][] = [
  ['dietitians', 'mariyam', 'Dt. Maryam Husna'],
  ['dietitians', 'shabna', 'Dt. Fathima Sabna'],
  ['doctors', 'ameena-ok', 'Dr. Ameena O K'],
  ['doctors', 'fiyas-jasim-pk', 'Dr. Fiyas Jasim P K'],
];
for (const [kind, slug, name] of FOLLOW_UP_4) {
  test(`${kind}/${slug}: shows "${name}", source "Jithin, 8 Dec 2026", name verified, same id, consent still false`, () => {
    const p = bySlug(kind === 'doctors' ? doctors : dietitians, slug);
    assert.equal(p.slug, slug);
    assert.equal(p.name, name);
    assert.equal(p.source, 'Jithin, 8 Dec 2026');
    assert.equal(p.checkedOn, '2026-12-08');
    assert.equal(p.nameCheck, '', 'name is verified: no open name note');
    // follow-up 5 (Task 16): mariyam and shabna are retired duplicates; their follow-up 4 extras (verified, confirm note) are undone
    const retired = slug === 'mariyam' || slug === 'shabna';
    assert.equal(p.verified, !retired);
    assert.equal(p.consent, false, 'consent is Jithin\'s to give, not part of this change');
    assert.ok(p.about.includes(name), 'the profile text uses the same name');
  });
}

test('follow-up 4: the old short names are gone from the data, and nobody moved clinic', () => {
  for (const p of dietitians) assert.doesNotMatch(`${p.name} ${p.about ?? ''}`, /Mariyam|\bShabna\b/, p.slug);
  const clinics = readdirSync('src/content/clinics').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join('src/content/clinics', f), 'utf8')));
  const at = (slug: string) => clinics.filter((c) => [...(c.doctors ?? []), ...(c.dietitians ?? [])].includes(slug)).map((c) => c.slug).sort();
  assert.deepEqual(at('mariyam'), [], 'mariyam is at no clinic (Jithin: same person as Tirur\'s Dt. Maryam Husna)');
  assert.deepEqual(at('shabna'), [], 'shabna is at no clinic (Jithin: same person as Chemmad\'s Dt. Fathima Sabna)');
  assert.deepEqual(at('maryam-husna'), ['tirur']);
  assert.deepEqual(at('fathima-sabna'), ['chemmad']);
  assert.deepEqual(at('ameena-ok'), ['areekode']);
  assert.deepEqual(at('fiyas-jasim-pk'), ['tirur']);
});
