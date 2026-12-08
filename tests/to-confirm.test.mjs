// docs/data-to-confirm.md generator (node:test). Fixture: tests/fixtures/valid (made-up data).
// Breaks it catches: an empty or unverified field missing from the list; a verified field still listed;
// people's clinics not worked out from the clinic entries; output that changes on every run (dirty git tree).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { toConfirmMarkdown, toConfirmRows } from '../scripts/to-confirm.mjs';

const { data } = validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid')));

test('lists every unverified and every empty field, with who can confirm it', () => {
  const md = toConfirmMarkdown(data);
  assert.match(md, /^# Data to confirm/m);
  assert.match(md, /### Clinic: Sample Clinic \(sample-town\)/);
  assert.match(md, /\| Address \| 1 Sample Road, Sample Town \| unverified \| Google profile \/ DM Pro \|/);
  assert.match(md, /### Clinic: Online consultation \(online\)/);
  assert.match(md, /\| Clinic opening hours \| unknown \(the sheet gives doctor timings only\) \| empty \| Jithin \|/);
  assert.match(md, /\| Consultation hours \(doctor timings\) \| Mon 9 am – 1 pm, 3 – 6:30 pm; Tue 9 am – 1 pm \| unverified \| DM Pro \|/);
  assert.match(md, /\| Map link \(Get directions\) \| https:\/\/maps\.app\.goo\.gl\/MadeUpSampleClinic \| unverified — tap it \| Jithin \|/);
  assert.match(md, /### Doctor: Dr\. Sample Name \(sample-name\)/);
  assert.match(md, /\| Registration no\. \| — \| empty \| DM Pro \|/);
  assert.match(md, /\| Clinics \| Online consultation, Sample Clinic \| unverified \| DM Pro \|/);
  assert.match(md, /\| Consent \(card and page\) \| no \| empty \| Jithin \|/);
  assert.match(md, /### Price: Sample Programme \(sample-programme\)/);
  assert.match(md, /\| Price a month \| ₹1,799 \| unverified \| Jithin \|/);
  assert.match(md, /### Price: Sample Check \(sample-check\)/);
  assert.match(md, /\| Price if booked test by test \| ₹1,999 \| unverified \| Jithin \|/);
});

test('a verified entry with a verified price drops out of the list', () => {
  const d = structuredClone(data);
  d.programmes[0].verified = true;
  d.programmes[0].pricePerMonth.verified = true;
  const rows = toConfirmRows(d).filter((r) => r.section.includes('sample-programme'));
  assert.deepEqual(rows, []);
});

test('the summary counts unverified and empty facts per entry', () => {
  const md = toConfirmMarkdown(data);
  assert.match(md, /\| Clinic: Sample Clinic \| \d+ \| \d+ \| \d+ \|/);
});

test('same data → same output (no dates or times in the file)', () => {
  assert.equal(toConfirmMarkdown(data), toConfirmMarkdown(structuredClone(data)));
});

test('company facts: unverified call-line hours get a row (who: Jithin)', async () => {
  const { siteRows } = await import('../scripts/to-confirm.mjs');
  const rows = siteRows({ cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'X', phone: 'X' }, investorEmail: 'X', analyticsTool: 'X', courtsCity: 'X', refunds: { appointmentNoticeHours: 'X', medicineReturnDays: 'X', refundWorkingDays: 'X' }, delivery: { areas: 'X', time: 'X', charges: 'X' }, patients: { text: '', verified: false }, callHours: { text: '9 am to 5 pm', verified: false } });
  assert.deepEqual(rows.map((r) => [r.field, r.value, r.status, r.who]), [['Call-line hours', '9 am to 5 pm', 'unverified', 'Jithin']]);
});

test('a verified clinic still lists its untapped map link and every CONFIRM note', () => {
  const d = structuredClone(data);
  const c = d.clinics.find((x) => x.slug === 'sample-town');
  c.verified = true;
  c.confirm = ['Mon morning ends at 12 noon? (made-up note)'];
  const rows = toConfirmRows(d).filter((r) => r.section.includes('sample-town')).map((r) => [r.field, r.status]);
  assert.deepEqual(rows, [
    ['Map link (Get directions)', 'unverified — tap it'],
    ['Clinic opening hours', 'empty'],
    ['To confirm', 'confirm'],
  ]);
});

test('company facts: verified call-line hours drop out', async () => {
  const { siteRows } = await import('../scripts/to-confirm.mjs');
  assert.deepEqual(siteRows({ cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'X', phone: 'X' }, investorEmail: 'X', analyticsTool: 'X', courtsCity: 'X', refunds: { appointmentNoticeHours: 'X', medicineReturnDays: 'X', refundWorkingDays: 'X' }, delivery: { areas: 'X', time: 'X', charges: 'X' }, patients: { text: '', verified: false }, callHours: { text: '8 am – 8 pm, all 7 days', verified: true } }), []);
});

test('names not confirmed are listed at the TOP (same list as the go-live warning); notes are listed but not counted as problems', () => {
  const d = structuredClone(data);
  d.doctors[0].nameCheck = 'full name: the sheet says "Dr Sample" (made-up)';
  d.clinics.find((x) => x.slug === 'sample-town').notes = ['Jithin to confirm the exact time (made-up)'];
  const md = toConfirmMarkdown(d);
  const top = md.indexOf('## Names not confirmed (go-live warning)');
  assert.ok(top > 0 && top < md.indexOf('## Summary'), 'names section comes before the summary');
  assert.match(md, /- Dr\. Sample Name \(doctors\/sample-name\): full name: the sheet says "Dr Sample" \(made-up\)/);
  assert.match(md, /\| Note \| Jithin to confirm the exact time \(made-up\) \| note \| Jithin \|/);
  assert.match(toConfirmMarkdown(data), /## Names not confirmed \(go-live warning\)\n\nNone\./);
});

test('consultation hours given for the clinic itself (no doctor listed) are labelled so, and Jithin confirms them', () => {
  const d = structuredClone(data);
  const c = d.clinics.find((x) => x.slug === 'sample-town');
  c.doctors = []; c.doctorHours = {};
  c.consultationHours = { sat: [{ open: '09:00', close: '12:00' }] };
  assert.match(toConfirmMarkdown(d), /\| Consultation hours \(given for the clinic\) \| Sat 9 am – 12 noon \| unverified \| Jithin \|/);
  // hours checked by Jithin while the rest of the entry is not: the hours row drops out, the others stay
  c.hoursVerified = true;
  const rows = toConfirmRows(d).filter((r) => r.section.includes('sample-town')).map((r) => r.field);
  assert.ok(!rows.includes('Consultation hours (given for the clinic)'));
  assert.ok(rows.includes('Address'));
});

test('a verified clinic whose English address is unverified demo text lists the address with its source', () => {
  const d = structuredClone(data);
  const c = d.clinics.find((x) => x.slug === 'sample-town');
  c.verified = true;
  c.addressVerified = false;
  c.addressSource = 'demo (made-up source)';
  const rows = toConfirmRows(d).filter((r) => r.section.includes('sample-town') && r.field.startsWith('Address'));
  assert.deepEqual(rows.map((r) => [r.field, r.value, r.status]), [['Address (from demo (made-up source))', '1 Sample Road, Sample Town', 'unverified']]);
});

// ---- Phase 3 rows ----
test('Phase 3: news, team, backers and posts from the demo get rows; hidden people say consent no', () => {
  const rows = toConfirmRows(data);
  const at = (sec) => rows.filter((r) => r.section.startsWith(sec)).map((r) => [r.field, r.status, r.who]);
  assert.deepEqual(at('News: Sample News'), [['Outlet, date, type and link', 'unverified', 'Jithin'], ['Summary (ours)', 'unverified', 'Jithin']]);
  assert.deepEqual(at('Team: Sample Founder'), [['Name and title', 'unverified', 'Jithin'], ['Consent (name and title on Our Story)', 'empty', 'Jithin']]);
  // a doctor on the team: name and consent come from the doctor entry
  assert.deepEqual(at('Team: Dr. Sample Name'), [['Name and title', 'unverified', 'Jithin'], ['Consent (from the doctor entry)', 'empty', 'Jithin']]);
  assert.deepEqual(at('Backer: Sample Fund'), [['Name, logo and link', 'unverified', 'Jithin']]);
  assert.deepEqual(at('Backer: Sample Angel'), [['Name and title', 'unverified', 'Jithin'], ['Consent (shown on Our Story and About)', 'empty', 'Jithin']]);
  const post = at('Blog post: Sample post title');
  assert.deepEqual(post[0], ['Text (from demo v16)', 'unverified', 'Dr. Rakesh']);
  assert.deepEqual(post[1], ['Signed off (whole post)', 'empty', 'Dr. Rakesh']);
});

test('Phase 3 company facts: every empty one is a row with who can confirm (Nirmal; investor email: Jithin)', async () => {
  const { siteRows } = await import('../scripts/to-confirm.mjs');
  const empty = { cin: '', gstin: '', registeredOffice: '', pharmacyLicence: '', grievance: { name: '', email: '', phone: '' }, investorEmail: '', analyticsTool: '', courtsCity: '', refunds: { appointmentNoticeHours: '', medicineReturnDays: '', refundWorkingDays: '' }, delivery: { areas: '', time: '', charges: '' }, callHours: { text: '', verified: false }, patients: { text: '60,000+', verified: false } };
  const rows = siteRows(empty);
  const by = Object.fromEntries(rows.map((r) => [r.field, r.who]));
  assert.equal(by['Investor and partner email (Our Story; empty → link to Contact)'], 'Jithin');
  assert.equal(by['Grievance officer name'], 'Nirmal (wording: lawyer)');
  assert.equal(by['Courts’ city for disputes (terms of use)'], 'Nirmal (wording: lawyer)');
  assert.equal(by['Delivery charges'], 'Nirmal (wording: lawyer)');
  assert.equal(by['Patients (Our Story)'], 'Jithin');
  // Phase 4: the analytics tool (cookie policy, tracking switch ON) — Jithin
  assert.equal(by['Analytics tool (cookie policy; shown only when the tracking switch is ON)'], 'Jithin');
  assert.equal(rows.length, 17);
});

test('legal pages not reviewed are listed for the lawyer', async () => {
  const { legalRows } = await import('../scripts/to-confirm.mjs');
  assert.deepEqual(legalRows([{ slug: 'terms', title: 'Terms of use', legalReviewed: false }, { slug: 'privacy', title: 'Privacy policy', legalReviewed: true }]).map((r) => [r.field, r.status]), [['Terms of use (/terms.html)', 'unverified — lawyer to review']]);
});

test('Malayalam pages: one note per page not read by a native reader, plus the missing-disclaimer note (never a blocker while the switch is OFF)', async () => {
  const { mlRows } = await import('../scripts/to-confirm.mjs');
  const rows = mlRows([{ slug: 'index', nativeReaderSignedOff: false }, { slug: 'our-story', nativeReaderSignedOff: true }]);
  assert.deepEqual(rows.map((r) => r.status), ['note', 'note']);
  assert.match(rows[0].field, /^\/ml\/ — a native Malayalam reader/);
  assert.match(rows[1].field, /not a substitute for a doctor/);
});

test('GLP-1 page: notes for the lawyer, Dr. Rakesh and the demo prices — only the guard blocks, and only when the switch is ON', async () => {
  const { glp1Rows } = await import('../scripts/to-confirm.mjs');
  const g = { lawyerReviewed: false, signedOff: false, pricesAsOn: '2026-11-30', prices: { detailedTests: 3499, programme: 19999 } };
  const rows = glp1Rows(g);
  assert.deepEqual(rows.map((r) => r.who), ['lawyer', 'Dr. Rakesh', 'Jithin']);
  assert.ok(rows.every((r) => r.status === 'note'));
  assert.match(rows[2].field, /3,499/);
  assert.match(rows[2].field, /19,999/);
  assert.deepEqual(glp1Rows({ ...g, lawyerReviewed: true, signedOff: true, prices: { detailedTests: 3499, programme: 19999 } }).map((r) => r.who), ['Jithin']);
});

test('videos: an unchecked id and unchecked sound are two rows each (Jithin; Jithin / Dr. Rakesh); a checked video drops out', async () => {
  const { videoRows } = await import('../scripts/to-confirm.mjs');
  const v = { id: 'a', title: 'A made-up video', youtubeId: 'AAAAAAAAAAA', verified: false, audioChecked: false };
  const rows = videoRows([v, { ...v, id: 'b', title: 'Checked one', verified: true, audioChecked: true }, { ...v, id: 'c', title: 'Sound only', verified: true }]);
  assert.deepEqual(rows.map((r) => [r.field.split(' — ')[0], r.who]), [['A made-up video', 'Jithin'], ['A made-up video', 'Jithin / Dr. Rakesh'], ['Sound only', 'Jithin / Dr. Rakesh']]);
  assert.match(toConfirmMarkdown(data, undefined, undefined, rows), /### Videos \(src\/data\/videos.ts\)/);
});

// Phase 4 FIX-1, task 6: the caption line under a video is a fact to confirm too (series / episode, language, length).
test('videos: the caption line under a video is one more row for Jithin (series/episode · language · length); a video with no caption data adds none and nothing crashes', async () => {
  const { videoRows } = await import('../scripts/to-confirm.mjs');
  const base = { youtubeId: 'AAAAAAAAAAA', verified: true, audioChecked: true };
  const wide = { ...base, id: 'w', title: 'A made-up podcast', caption: 'A made-up podcast — Made-Up Podcast Ep. 7', tag: 'Malayalam · 28 min' };
  const short = { ...base, id: 's', title: 'A made-up short', caption: 'A made-up short' };
  const bare = { ...base, id: 'b', title: 'No caption data at all' };
  const dashed = { ...base, id: 'd', title: 'Tea, coffee — how much sugar?', caption: 'Tea, coffee — how much sugar?' }; // a dash in the title is not a series
  const rows = videoRows([wide, short, bare, dashed]);
  assert.equal(rows.length, 1);
  assert.match(rows[0].field, /Made-Up Podcast Ep\. 7 · Malayalam · 28 min/);
  assert.equal(rows[0].status, 'unverified');
  assert.equal(rows[0].who, 'Jithin');
  assert.match(rows[0].section, /Videos/);
  assert.deepEqual(videoRows([]), []);
  assert.deepEqual(videoRows(undefined), []);
});

test('the generated docs carry the new rows: the podcast caption line (data-to-confirm.md) and the cookie / YouTube wording check (claims-to-review.md, approved by the go-live decision of 8 Dec)', async () => {
  const { readFileSync } = await import('node:fs');
  const root = path.resolve(import.meta.dirname, '..');
  const confirm = readFileSync(path.join(root, 'docs/data-to-confirm.md'), 'utf8');
  assert.match(confirm, /SugarCARE Podcast Ep\. 1 · Malayalam · 28 min[^\n]*\| unverified \| Jithin \|/);
  const claims = readFileSync(path.join(root, 'docs/claims-to-review.md'), 'utf8');
  const row = claims.split('\n').find((l) => l.includes('This website has no forms, and it uses no cookies or tracking.'));
  assert.ok(row, 'the privacy row is in the claims list');
  assert.match(row, /says no cookies while the next paragraph says YouTube may store its own data after a tap — lawyer to word/);
  assert.match(row, /\| yes \|$/); // Approved column: yes (go-live decision, 8 Dec 2026)
  const { CLAIMS } = await import('../scripts/claims-to-review.mjs');
  assert.equal(CLAIMS.find((c) => c.text === 'This website has no forms, and it uses no cookies or tracking.').approved, true);
});
