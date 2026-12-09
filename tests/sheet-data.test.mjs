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
// Jithin's answers later on 3 Dec (11:57): map links checked (2 replaced), Chemmad kept, Dr. Rakesh, Kanjirathani hours
const answers = JSON.parse(readFileSync(path.join(ROOT, 'tests/expected/jithin-answers-2026-12-03.json'), 'utf8'));
// Jithin, 4 Dec (09:40): Kanjirathani 9 am – 6 pm Mon–Sat; Chemmad (Dr Sameena) new timings, Sat afternoon CONFIRM
const dec4 = JSON.parse(readFileSync(path.join(ROOT, 'tests/expected/jithin-answers-2026-12-04.json'), 'utf8'));
// Jithin's follow-up (4 Dec): English addresses = the demo's wording (demo-v16, 30 Nov); the sheet's Malayalam is kept
// in addressMl (never shown while the Malayalam switch is OFF)
const demo = JSON.parse(readFileSync(path.join(ROOT, 'tests/expected/demo-addresses-2026-11-30.json'), 'utf8'));
const { data, errors } = validateData(loadDir(path.join(ROOT, 'src/content')));
const clinic = (slug) => data.clinics.find((c) => c.slug === slug);
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const full = (w) => Object.fromEntries(DAYS.map((d) => [d, w?.[d] ?? []]));

test('content passes the data check', () => assert.deepEqual(errors, []));

for (const [slug, s] of Object.entries(sheet.clinics)) {
  test(`${slug}: Malayalam address kept as written (addressMl), map link, doctors, timings, dietitians from the sheet`, () => {
    const c = clinic(slug);
    assert.ok(c, slug);
    assert.equal(c.addressMl, s.address);
    assert.equal(c.mapsUrl, answers.mapsReplaced[slug] ?? s.maps);
    assert.doesNotMatch(c.mapsUrl, /g_st=/);
    assert.equal(c.source, slug === 'chemmad' ? dec4.chemmad.source : sheet.source);
    assert.equal(c.checkedOn, slug === 'chemmad' ? '2026-12-04' : '2026-12-03'); // Chemmad timings re-checked 4 Dec
    assert.equal(c.verified, true, 'sheet fields are verified');
    assert.equal(c.mapsVerified, answers.mapsVerified.includes(slug), 'map links tapped by Jithin');
    const hours = slug === 'padinjarangadi' ? { ...s.doctorHours, 'rakesh-kr': answers.rakesh.padinjarangadi }
      : slug === 'chemmad' ? { 'sameena-mn': dec4.chemmad['sameena-mn'] } : s.doctorHours;
    assert.deepEqual(c.doctors, Object.keys(hours));
    assert.deepEqual(Object.fromEntries(Object.entries(c.doctorHours).map(([k, w]) => [k, full(w)])), hours);
    assert.deepEqual(c.dietitians, s.dietitians);
    // Chemmad (4 Dec): Jithin's new timings, verified; Saturday afternoon confirmed at 10:42 → no CONFIRM left.
    // Address CONFIRMs (follow-up, 4 Dec): Kondotty sheet vs demo; Calicut and Tirur have no English address
    assert.deepEqual(c.confirm, demo.confirm[slug] ?? []);
    assert.deepEqual(c.notes, []);
    assert.equal(c.openingHours, undefined, 'the sheet gives doctor timings, not opening hours');
    assert.equal(c.phone, undefined, 'staff numbers never go on the site: 799 (call) and 929 (WhatsApp) only');
  });
}

test('English addresses: exactly the demo wording, source demo-v16, not verified; Calicut and Tirur empty', () => {
  for (const [slug, en] of Object.entries(demo.clinics)) {
    const c = clinic(slug);
    assert.equal(c.address, en, slug);
    assert.doesNotMatch(c.address, /[\u0D00-\u0D7F]/, `${slug}: no Malayalam in the English address`);
    if (slug === 'kanjirathani') continue; // Phase 6: left as it is (whole entry is demo data, not verified)
    // an empty address has no source (the demo gives none for Calicut and Tirur — review, 4 Dec)
    assert.equal(c.addressSource, en ? demo.source : '', slug);
    assert.equal(c.addressVerified, false, slug);
  }
  assert.equal(clinic('online-consultation').tagline, demo.online);
  assert.equal(clinic('online-consultation').address, '');
});

test('Kanjirathani: consultation 9 am – 6 pm Mon–Sat, none Sunday (Jithin, 4 Dec) — hours verified, no CONFIRM; still card only', () => {
  const c = clinic('kanjirathani');
  assert.deepEqual(full(c.consultationHours), dec4.kanjirathani.consultationHours);
  assert.deepEqual(c.confirm, []);
  assert.equal(c.hoursVerified, true, 'Jithin verified the hours');
  assert.deepEqual(c.notes, [`consultation hours: ${dec4.kanjirathani.source}`]);
  // the rest of the entry (address "Peekay’s Clinic", map search link) is still demo data: not verified
  assert.equal(c.verified, false);
  assert.equal(c.mapsVerified, false);
  assert.equal(c.checkedOn, '2026-12-04');
});

test('Dr. Rakesh K R: MBBS, MD; Padinjarangadi Mon–Fri 4 – 6 pm and online (Jithin); verified; consent off', () => {
  const r = data.doctors.find((d) => d.slug === 'rakesh-kr');
  assert.equal(r.name, 'Dr. Rakesh K R');
  assert.equal(r.qualifications, answers.rakesh.qualifications);
  assert.equal(r.source, answers.rakesh.source);
  assert.equal(r.verified, true);
  assert.equal(r.consent, false);
  // Jithin confirmed degrees, timings and online only: the demo role and about text stay a CONFIRM item (review, 4 Dec)
  assert.deepEqual(r.confirm, [answers.rakesh.roleAboutConfirm]);
  assert.equal(r.nameCheck, '', 'Jithin gave his full name');
  assert.ok(clinic('online-consultation').doctors.includes('rakesh-kr'));
});

test('Kanjirathani and Online consultation: not in the sheet — demo details kept, unverified', () => {
  for (const slug of ['kanjirathani', 'online-consultation']) {
    const c = clinic(slug);
    assert.match(c.source, /^demo-v16/, slug);
    assert.equal(c.verified, false, slug);
  }
  assert.equal(clinic('kanjirathani').ownPage, false, 'card only (Nirmal)');
});

// FIX-2 (8 Dec 2026): six people have their full name confirmed (tests/names-fix2.test.ts); their source is the 8 Dec confirmation
const CONFIRMED_8_DEC = ['Clinics and Doctor Details sheet, 8 Dec 2026', 'Jithin, 8 Dec 2026'];
const sheetOrConfirmed = (src) => src === sheet.source || CONFIRMED_8_DEC.includes(src);

test('doctors: degrees from the sheet (blank stays blank), source the sheet, consent still off', () => {
  for (const [slug, s] of Object.entries(sheet.doctors)) {
    const d = data.doctors.find((x) => x.slug === slug);
    assert.ok(d, slug);
    assert.equal(d.qualifications, s.qualifications, slug);
    assert.ok(sheetOrConfirmed(d.source), `${slug}: source ${d.source}`);
    assert.equal(d.consent, false, slug);
  }
});

test('dietitians from the sheet exist, source the sheet, consent off', () => {
  for (const slug of Object.keys(sheet.dietitians)) {
    const d = data.dietitians.find((x) => x.slug === slug);
    assert.ok(d, slug);
    assert.ok(sheetOrConfirmed(d.source), `${slug}: source ${d.source}`);
    assert.equal(d.consent, false, slug);
  }
});

test('a doctor timing can only be given for a doctor listed at that clinic', () => {
  const bad = structuredClone(loadDir(path.join(ROOT, 'src/content')));
  const k = bad.clinics.find((e) => e.data.slug === 'kondotty').data;
  k.doctorHours['not-here'] = { mon: [{ open: '09:00', close: '10:00' }] };
  assert.match(validateData(bad).errors.join('\n'), /clinics\/kondotty: timings for "not-here", who is not listed at this clinic/);
});

test('people from the sheet: verified; a name that differs from the sheet carries a name check (warning); demo-only role/about are flagged', () => {
  const people = [
    ...Object.entries(sheet.doctors).map(([slug, s]) => [data.doctors.find((x) => x.slug === slug), `Dr. ${s.sheetName.slice(3)}`]),
    ...Object.entries(sheet.dietitians).map(([slug, name]) => [data.dietitians.find((x) => x.slug === slug), name]),
  ];
  for (const [p, sheetName] of people) {
    assert.equal(p.verified, true, p.slug);
    // a name that differs from the sheet: a go-live WARNING (nameCheck), not a failure (Jithin: keep the names we have)
    if (CONFIRMED_8_DEC.includes(p.source)) assert.equal(p.nameCheck, '', `${p.slug}: full name confirmed 8 Dec 2026, so no name check`);
    else if (p.name !== sheetName) assert.match(p.nameCheck, new RegExp(`"(${sheetName.replace(/^Dr\. /, 'Dr ')}|${sheetName})"`), `${p.slug}: name differs from the sheet without a name check`);
    else assert.equal(p.nameCheck, '', p.slug);
    assert.ok(!p.confirm.some((n) => /full name/.test(n)), `${p.slug}: names are warnings, not CONFIRM items`);
    if (p.about) assert.ok(p.confirm.some((n) => /about text/.test(n)), `${p.slug}: demo "about" text not flagged`);
  }
});

test('an "about" text never names a clinic the sheet does not link that person to', () => {
  const towns = data.clinics.map((c) => (c.type === 'online' ? 'Online consultation' : c.town));
  for (const p of [...data.doctors, ...data.dietitians].filter((x) => sheetOrConfirmed(x.source) || x.source === answers.rakesh.source)) {
    const mine = data.clinics.filter((c) => c.doctors.includes(p.slug) || c.dietitians.includes(p.slug)).map((c) => (c.type === 'online' ? 'Online consultation' : c.town));
    for (const t of towns) if (p.about.includes(t)) assert.ok(mine.includes(t), `${p.slug}: about names ${t}`);
  }
});
