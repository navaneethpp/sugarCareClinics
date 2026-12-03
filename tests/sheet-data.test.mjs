// Clinic data from Jithin's "Clinics and Doctor Details" sheet (read 3 Dec 2026), node:test.
// tests/expected/clinic-sheet-2026-12-03.json is the sheet as given (real clinic data, not a made-up fixture).
// Breaks it catches: an address retyped / translated; a map link with a "?g_st=" tail; timings or doctor–clinic
// links drifting from the sheet; a CONFIRM item marked verified; a staff phone number put on a clinic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loadDir, validateData } from '../src/lib/schemas.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const sheet = JSON.parse(readFileSync(path.join(ROOT, 'tests/expected/clinic-sheet-2026-12-03.json'), 'utf8'));
const { data, errors } = validateData(loadDir(path.join(ROOT, 'src/content')));
const clinic = (slug) => data.clinics.find((c) => c.slug === slug);
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const full = (w) => Object.fromEntries(DAYS.map((d) => [d, w?.[d] ?? []]));

test('content passes the data check', () => assert.deepEqual(errors, []));

for (const [slug, s] of Object.entries(sheet.clinics)) {
  test(`${slug}: address (Malayalam, exactly as written), map link, doctors, timings, dietitians from the sheet`, () => {
    const c = clinic(slug);
    assert.ok(c, slug);
    assert.equal(c.address, s.address);
    assert.equal(c.mapsUrl, s.maps);
    assert.doesNotMatch(c.mapsUrl, /g_st=/);
    assert.equal(c.source, sheet.source);
    assert.equal(c.checkedOn, '2026-12-03');
    assert.equal(c.verified, true, 'sheet fields are verified');
    assert.equal(c.mapsVerified, false, 'map links: CONFIRM (Jithin taps each one)');
    assert.deepEqual(c.doctors, Object.keys(s.doctorHours));
    assert.deepEqual(Object.fromEntries(Object.entries(c.doctorHours).map(([k, w]) => [k, full(w)])), s.doctorHours);
    assert.deepEqual(c.dietitians, s.dietitians);
    assert.deepEqual(c.confirm, s.confirm);
    assert.equal(c.openingHours, undefined, 'the sheet gives doctor timings, not opening hours');
    assert.equal(c.phone, undefined, 'staff numbers never go on the site: 799 (call) and 929 (WhatsApp) only');
  });
}

test('Kanjirathani and Online consultation: not in the sheet — demo details kept, unverified', () => {
  for (const slug of ['kanjirathani', 'online-consultation']) {
    const c = clinic(slug);
    assert.match(c.source, /^demo-v16/, slug);
    assert.equal(c.verified, false, slug);
  }
  assert.equal(clinic('kanjirathani').ownPage, false, 'card only (Nirmal)');
});

test('doctors: degrees from the sheet (blank stays blank), source the sheet, consent still off', () => {
  for (const [slug, s] of Object.entries(sheet.doctors)) {
    const d = data.doctors.find((x) => x.slug === slug);
    assert.ok(d, slug);
    assert.equal(d.qualifications, s.qualifications, slug);
    assert.equal(d.source, sheet.source, slug);
    assert.equal(d.consent, false, slug);
  }
});

test('dietitians from the sheet exist, source the sheet, consent off', () => {
  for (const slug of Object.keys(sheet.dietitians)) {
    const d = data.dietitians.find((x) => x.slug === slug);
    assert.ok(d, slug);
    assert.equal(d.source, sheet.source, slug);
    assert.equal(d.consent, false, slug);
  }
});

test('a doctor timing can only be given for a doctor listed at that clinic', () => {
  const bad = structuredClone(loadDir(path.join(ROOT, 'src/content')));
  const k = bad.clinics.find((e) => e.data.slug === 'kondotty').data;
  k.doctorHours['not-here'] = { mon: [{ open: '09:00', close: '10:00' }] };
  assert.match(validateData(bad).errors.join('\n'), /clinics\/kondotty: timings for "not-here", who is not listed at this clinic/);
});

test('people from the sheet: verified; a name that differs from the sheet carries a CONFIRM note; demo-only role/about are flagged', () => {
  const people = [
    ...Object.entries(sheet.doctors).map(([slug, s]) => [data.doctors.find((x) => x.slug === slug), `Dr. ${s.sheetName.slice(3)}`]),
    ...Object.entries(sheet.dietitians).map(([slug, name]) => [data.dietitians.find((x) => x.slug === slug), name]),
  ];
  for (const [p, sheetName] of people) {
    assert.equal(p.verified, true, p.slug);
    if (p.name !== sheetName) assert.ok(p.confirm.some((n) => n.includes(`"${sheetName.replace(/^Dr\. /, 'Dr ')}"`) || n.includes(`"${sheetName}"`)), `${p.slug}: name differs from the sheet without a CONFIRM note`);
    if (p.about) assert.ok(p.confirm.some((n) => /about text/.test(n)), `${p.slug}: demo "about" text not flagged`);
  }
});

test('an "about" text never names a clinic the sheet does not link that person to', () => {
  const towns = data.clinics.map((c) => (c.type === 'online' ? 'Online consultation' : c.town));
  for (const p of [...data.doctors, ...data.dietitians].filter((x) => x.source === sheet.source)) {
    const mine = data.clinics.filter((c) => c.doctors.includes(p.slug) || c.dietitians.includes(p.slug)).map((c) => (c.type === 'online' ? 'Online consultation' : c.town));
    for (const t of towns) if (p.about.includes(t)) assert.ok(mine.includes(t), `${p.slug}: about names ${t}`);
  }
});
