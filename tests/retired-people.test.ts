// FIX-2 follow-up 5 (Task 16, Jithin 8 Dec 2026 18:11), node:test. dietitians/mariyam and dietitians/shabna are the same people as
// dietitians/maryam-husna (Tirur) and dietitians/fathima-sabna (Chemmad). They are retired with the site's own "remove" mechanism
// (`removed: ["entry"]`, src/lib/removed.ts), files kept. The built pages are checked in tests/retired-people.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { visibleData, kept } from '../src/lib/removed.ts';

const { data, errors } = validateData(loadDir(path.join(process.cwd(), 'src/content')));
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
const RETIRED: [string, string][] = [['mariyam', 'dietitians/maryam-husna'], ['shabna', 'dietitians/fathima-sabna']];

test('the data still passes the data check (retired files are kept, not deleted)', () => assert.deepEqual(errors, []));

for (const [slug, dupOf] of RETIRED) {
  test(`dietitians/${slug}: retired (removed "entry"), reason recorded, follow-up 4 extras undone, consent false`, () => {
    const p = data.dietitians.find((x) => x.slug === slug);
    assert.ok(p, `${slug}: the file is kept`);
    assert.deepEqual(p.removed, ['entry']);
    assert.ok(p.notes.includes(`retired: duplicate of ${dupOf} (Jithin, 8 Dec 2026)`), `${slug}: reason note`);
    assert.equal(p.verified, false, 'back to its value before 39df403');
    assert.deepEqual(p.confirm, [], 'the follow-up 4 confirm note is removed');
    assert.equal(p.consent, false);
  });
}

test('the records they duplicate stay as they are: shown name, verified, at their clinic', () => {
  const at = (slug: string) => data.clinics.filter((c) => c.dietitians.includes(slug)).map((c) => c.slug);
  const m = data.dietitians.find((x) => x.slug === 'maryam-husna');
  const f = data.dietitians.find((x) => x.slug === 'fathima-sabna');
  assert.equal(m?.name, 'Dt. Maryam Husna'); assert.deepEqual(m?.removed, []); assert.equal(m?.verified, true); assert.deepEqual(at('maryam-husna'), ['tirur']);
  assert.equal(f?.name, 'Dt. Fathima Sabna'); assert.deepEqual(f?.removed, []); assert.equal(f?.verified, true); assert.deepEqual(at('fathima-sabna'), ['chemmad']);
});

test('(b) no two people any build can show (doctors and dietitians not retired) share a name, case and spaces ignored', () => {
  const names = [...kept(data.doctors), ...kept(data.dietitians)].map((p) => norm(p.name));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test('visibleData (used by docs/data-to-confirm.md) leaves retired people out', () => {
  const v = visibleData(data);
  assert.deepEqual(v.dietitians.map((d) => d.slug).filter((s) => s === 'mariyam' || s === 'shabna'), []);
  assert.equal(v.dietitians.length, data.dietitians.length - 2);
  assert.equal(v.doctors.length, data.doctors.length);
});

test('docs/data-to-confirm.md no longer lists the retired records', () => {
  const md = readFileSync('docs/data-to-confirm.md', 'utf8');
  assert.doesNotMatch(md, /\((mariyam|shabna)\)/);
  assert.match(md, /\(maryam-husna\)/);
  assert.match(md, /\(fathima-sabna\)/);
});
