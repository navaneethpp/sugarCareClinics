// Go-live guard (node:test). A live build must not show an unchecked fact or leave a required field empty.
// Breaks it catches: unverified clinic/price/consented person passing; empty address/map/hours passing;
// a consented doctor without qualifications or registration number; preview builds made live;
// people WITHOUT consent (never shown) wrongly blocking go-live.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { goLiveProblems, goLiveWarnings, nameWarnings, astroMode } from '../src/lib/go-live.ts';

const fixture = () => structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data);
const fullSite = { cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievanceOfficer: 'X', callHours: { text: '9 am to 5 pm', verified: true } };

/** everything verified and filled */
function allGood() {
  const d = fixture();
  for (const list of Object.values(d)) for (const e of list as any[]) e.verified = true;
  for (const p of d.programmes) p.pricePerMonth.verified = true;
  for (const p of d.packages) { p.price.verified = true; if (p.separatePrice) p.separatePrice.verified = true; }
  d.clinics.find((c) => c.type === 'online')!.tagline = 'Video consultation';
  for (const c of d.clinics) c.mapsVerified = true;
  return d;
}

test('all verified and filled → no problems', () => {
  assert.deepEqual(goLiveProblems(allGood(), fullSite), []);
});

test('unverified facts are listed: clinic, programme price, package price, news', () => {
  const d = allGood();
  d.clinics[1].verified = false;
  d.programmes[0].pricePerMonth.verified = false;
  d.packages[0].separatePrice!.verified = false;
  d.news[0].verified = false;
  const p = goLiveProblems(d, fullSite).join('\n');
  assert.match(p, /clinics\/sample-town: not verified/);
  assert.match(p, /programmes\/sample-programme: price a month not verified/);
  assert.match(p, /packages\/sample-check: price if booked test by test not verified/);
  assert.match(p, /news\/sample-news: not verified/);
});

test('required public fields: clinic address, map link, consultation hours; online tagline; company facts', () => {
  const d = allGood();
  const c = d.clinics.find((x) => x.slug === 'sample-town')!;
  c.address = ''; delete c.mapsUrl; c.doctorHours = {};
  d.clinics.find((x) => x.type === 'online')!.tagline = '';
  const p = goLiveProblems(d, { ...fullSite, cin: '' }).join('\n');
  assert.match(p, /clinics\/sample-town: address is empty/);
  assert.match(p, /clinics\/sample-town: map link is empty/);
  assert.match(p, /clinics\/sample-town: consultation hours are empty/);
  assert.match(p, /clinics\/online: tagline is empty/);
  assert.match(p, /site: CIN is empty/);
});

test('an English address taken from the demo (addressVerified false) blocks go-live until checked', () => {
  const d = allGood();
  const c = d.clinics.find((x) => x.slug === 'sample-town')!;
  c.addressVerified = false;
  c.addressSource = 'demo (made-up source)';
  assert.match(goLiveProblems(d, fullSite).join('\n'), /clinics\/sample-town: address not verified \(demo \(made-up source\)\)/);
  c.addressVerified = true;
  assert.deepEqual(goLiveProblems(d, fullSite), []);
});

test('people: only consented (shown) people count; they need verification, qualifications and (doctors) a registration no.', () => {
  const d = allGood();
  d.doctors[0].verified = false; // consent false in the fixture → not shown → no problem
  assert.deepEqual(goLiveProblems(d, fullSite), []);
  d.doctors[0].consent = true;
  d.doctors[0].registrationNo = '';
  const p = goLiveProblems(d, fullSite).join('\n');
  assert.match(p, /doctors\/sample-name: not verified/);
  assert.match(p, /doctors\/sample-name: registration no\. is empty/);
  d.dietitians[0].consent = true;
  d.dietitians[0].qualifications = '';
  assert.match(goLiveProblems(d, fullSite).join('\n'), /dietitians\/sample-dietitian: qualifications is empty/);
});

test('PREVIEW_ALL_PEOPLE is never allowed in a live build', () => {
  assert.match(goLiveProblems(allGood(), fullSite, { previewAllPeople: true }).join('\n'), /PREVIEW_ALL_PEOPLE/);
});

test('call-line hours: shown on the site, so they must be verified (or left empty → not shown, no problem)', () => {
  const d = allGood();
  assert.match(goLiveProblems(d, { ...fullSite, callHours: { text: '9 am to 5 pm', verified: false } }).join('\n'), /site: call-line hours not verified/);
  assert.deepEqual(goLiveProblems(d, { ...fullSite, callHours: { text: '', verified: false } }), []);
});

test('health claims and business terms not yet approved block go-live; approved ones do not', () => {
  const claims = [
    { text: 'Remission and Early Management Programme', approved: false },
    { text: 'No contract. Cancel any month. Pay at the clinic.', approved: true },
  ];
  const p = goLiveProblems(allGood(), fullSite, { claims });
  assert.deepEqual(p, ['claims: not approved — "Remission and Early Management Programme"']);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { claims: claims.map((c) => ({ ...c, approved: true })) }), []);
});

test('astroMode: the mode Vite reads .env files for, including a custom --mode', () => {
  assert.equal(astroMode(['node', 'astro', 'build']), 'production');
  assert.equal(astroMode(['node', 'astro', 'preview']), 'production');
  assert.equal(astroMode(['node', 'astro', 'dev']), 'development');
  assert.equal(astroMode(['node', 'astro', 'build', '--mode', 'staging']), 'staging');
  assert.equal(astroMode(['node', 'astro', 'build', '--mode=staging']), 'staging');
});

test('clinic opening hours are not shown, so they do not block go-live (the sheet gives doctor timings only)', () => {
  const d = allGood();
  assert.equal(d.clinics.find((x) => x.slug === 'sample-town')!.openingHours, undefined);
  assert.deepEqual(goLiveProblems(d, fullSite), []);
});

test('map links must be tapped and confirmed; every CONFIRM note blocks go-live', () => {
  const d = allGood();
  const c = d.clinics.find((x) => x.slug === 'sample-town')!;
  c.mapsVerified = false;
  c.confirm = ['Mon morning ends at 12 noon? (made-up note)'];
  assert.deepEqual(goLiveProblems(d, fullSite), [
    'clinics/sample-town: map link not verified (tap it)',
    'clinics/sample-town: to confirm — Mon morning ends at 12 noon? (made-up note)',
  ]);
});

test('a map link that is not a place link (a Google search) blocks go-live even when marked verified', () => {
  const d = allGood();
  const c = d.clinics.find((x) => x.slug === 'sample-town')!;
  c.mapsUrl = 'https://www.google.com/maps/search/?api=1&query=Sample%20Town';
  c.mapsVerified = true;
  assert.deepEqual(goLiveProblems(d, fullSite), ['clinics/sample-town: map link is a search, not a place (no Directions button)']);
});

test('a CONFIRM note on a person counts only when that person is shown (consent)', () => {
  const d = allGood();
  d.doctors[0].confirm = ['full name (made-up note)'];
  assert.deepEqual(goLiveProblems(d, fullSite), []);
  d.doctors[0].consent = true; d.doctors[0].registrationNo = 'X'; d.doctors[0].qualifications = 'X';
  assert.deepEqual(goLiveProblems(d, fullSite), ['doctors/sample-name: to confirm — full name (made-up note)']);
});

test('unconfirmed full names are a WARNING listed for Jithin, never a failure — even for a shown (consented) person', () => {
  const d = allGood();
  d.doctors[0].nameCheck = 'full name: the sheet says "Dr Sample" (made-up)';
  d.dietitians[0].nameCheck = 'same person as Dt. Other? (made-up)';
  assert.deepEqual(goLiveWarnings(d), [
    'doctors/sample-name: Dr. Sample Name — full name: the sheet says "Dr Sample" (made-up)',
    'dietitians/sample-dietitian: Dt. Sample Dietitian — same person as Dt. Other? (made-up)',
  ]);
  d.doctors[0].consent = true; d.doctors[0].registrationNo = 'X'; d.doctors[0].qualifications = 'X';
  assert.deepEqual(goLiveProblems(d, fullSite), []);
  assert.deepEqual(goLiveWarnings(allGood()), []);
});

test('name warnings come as data (no re-parsing of the printed line): a dash or colon in the note is kept whole', () => {
  const d = allGood();
  d.doctors[0].nameCheck = 'full name — "A: B" (made-up)';
  assert.deepEqual(nameWarnings(d), [{ ref: 'doctors/sample-name', name: 'Dr. Sample Name', why: 'full name — "A: B" (made-up)' }]);
});

test('a clinic NOTE is information only (verified data with a remark), never a go-live problem', () => {
  const d = allGood();
  d.clinics.find((x) => x.slug === 'sample-town')!.notes = ['Jithin to confirm the exact time (made-up)'];
  assert.deepEqual(goLiveProblems(d, fullSite), []);
});

test('clinic-level consultation hours (no doctor listed) count as consultation hours', () => {
  const d = allGood();
  const c = d.clinics.find((x) => x.slug === 'sample-town')!;
  c.doctorHours = {};
  c.consultationHours = { mon: [{ open: '09:00', close: '20:00' }] };
  assert.deepEqual(goLiveProblems(d, fullSite), []);
});
