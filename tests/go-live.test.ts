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
const fullSite = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X',
  grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true },
  patients: { text: '1,000+', verified: true },
  courtsCity: 'X',
  analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' },
  delivery: { areas: 'X', time: 'X', charges: 'X' },
};

/** everything verified and filled */
function allGood() {
  const d = fixture();
  for (const list of Object.values(d)) for (const e of list as any[]) e.verified = true;
  for (const p of d.programmes) p.pricePerMonth.verified = true;
  for (const p of d.packages) { p.price.verified = true; if (p.separatePrice) p.separatePrice.verified = true; }
  d.clinics.find((c) => c.type === 'online')!.tagline = 'Video consultation';
  for (const c of d.clinics) c.mapsVerified = true;
  for (const p of d.posts) p.signedOff = true;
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
  // Phase 4: the measuring test build is never live either
  assert.match(goLiveProblems(allGood(), fullSite, { testTracking: true }).join('\n'), /TEST_TRACKING/);
});

test('tracking switch ON: the cookie policy must name the analytics tool (OFF: empty is fine)', () => {
  const reviewed = [{ slug: 'cookies', title: 'Cookie policy', legalReviewed: true }];
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { tracking: false }), []);
  assert.match(goLiveProblems(allGood(), fullSite, { tracking: true, legal: reviewed }).join('\n'), /analytics tool \(cookie policy\) is empty/);
  assert.deepEqual(goLiveProblems(allGood(), { ...fullSite, analyticsTool: 'Example Tool' }, { tracking: true, legal: reviewed }), []);
});

test('TEST_SWITCHES (a test build with switches forced on) is never allowed in a live build', () => {
  assert.match(goLiveProblems(allGood(), fullSite, { testSwitches: ['malayalam', 'glp1'] }).join('\n'), /TEST_SWITCHES=malayalam,glp1/);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { testSwitches: [] }), []);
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
  assert.deepEqual(p, ['claims: not approved — "Remission and Early Management Programme"']); // a row without an id: no id part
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

// ---- Phase 3: legal pages, company facts the legal pages need, posts, backers, news, shown team ----
const legal = [{ slug: 'privacy', title: 'Privacy policy', legalReviewed: true }, { slug: 'terms', title: 'Terms of use', legalReviewed: true }];

test('Phase 3: all reviewed, signed off and verified → no problems', () => {
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { legal }), []);
});

test('a legal page not reviewed by the lawyer blocks go-live', () => {
  const l = legal.map((x) => (x.slug === 'terms' ? { ...x, legalReviewed: false } : x));
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { legal: l }), ['legal/terms: Terms of use not reviewed by the lawyer (legalReviewed false)']);
});

test('company facts the legal pages need: CIN, GSTIN, registered office, grievance officer name and a contact', () => {
  const p = goLiveProblems(allGood(), { ...fullSite, gstin: '', registeredOffice: '', grievance: { name: '', email: '', phone: '' } }).join('\n');
  assert.match(p, /site: GSTIN is empty/);
  assert.match(p, /site: registered office is empty/);
  assert.match(p, /site: grievance officer name is empty/);
  assert.match(p, /site: grievance officer email or phone is empty/);
  // a phone alone is a contact
  assert.deepEqual(goLiveProblems(allGood(), { ...fullSite, grievance: { name: 'X', email: '', phone: '9999999999' } }), []);
});

test('legal facts hidden while empty (courts, refund terms, delivery terms) block go-live: a reviewed page must not ship without them', () => {
  const p = goLiveProblems(allGood(), {
    ...fullSite, courtsCity: '',
    refunds: { appointmentNoticeHours: '', medicineReturnDays: '1', refundWorkingDays: '' },
    delivery: { areas: '', time: 'X', charges: '' },
  }).join('\n');
  assert.match(p, /site: courts' city \(terms\) is empty/);
  assert.match(p, /site: refunds — appointment notice hours is empty/);
  assert.match(p, /site: refunds — refund working days is empty/);
  assert.doesNotMatch(p, /medicine return days/);
  assert.match(p, /site: delivery — areas is empty/);
  assert.match(p, /site: delivery — charges is empty/);
  assert.doesNotMatch(p, /delivery — time/);
});

test('a built blog post not signed off (or not verified) blocks go-live', () => {
  const d = allGood();
  d.posts[0].signedOff = false;
  assert.deepEqual(goLiveProblems(d, fullSite), ['posts/sample-post: not signed off by Dr. Rakesh']);
  d.posts[0].verified = false;
  assert.match(goLiveProblems(d, fullSite).join('\n'), /posts\/sample-post: not verified/);
});

test('backers: an organisation is always shown, so it must be verified (and its CONFIRM notes cleared); a person only with consent', () => {
  const d = allGood();
  const org = d.backers.find((b) => b.slug === 'sample-fund')!;
  const angel = d.backers.find((b) => b.slug === 'sample-angel')!;
  org.verified = false;
  org.confirm = ['OK to use logo + link (made-up)'];
  angel.verified = false; // consent false → hidden → no problem
  assert.deepEqual(goLiveProblems(d, fullSite), ['backers/sample-fund: not verified', 'backers/sample-fund: to confirm — OK to use logo + link (made-up)']);
  angel.consent = true;
  assert.match(goLiveProblems(d, fullSite).join('\n'), /backers\/sample-angel: not verified/);
});

test('team: a shown person (consent ON — their own, or the doctor entry\'s) needs a verified name and title', () => {
  const d = allGood();
  for (const t of d.team) t.verified = false;
  assert.deepEqual(goLiveProblems(d, fullSite), []); // nobody has consent
  d.team.find((t) => t.slug === 'sample-founder')!.consent = true;
  assert.deepEqual(goLiveProblems(d, fullSite), ['team/sample-founder: name or title not verified']);
  d.doctors.find((x) => x.slug === 'sample-name')!.consent = true; // the doctor-linked member is now shown too
  assert.match(goLiveProblems(d, fullSite).join('\n'), /team\/sample-doctor-member: name or title not verified/);
});

test('the patient count shown on Our Story must be verified', () => {
  assert.deepEqual(goLiveProblems(allGood(), { ...fullSite, patients: { text: '1,000+', verified: false } }), ['site: patient count "1,000+" not verified']);
  assert.deepEqual(goLiveProblems(allGood(), { ...fullSite, patients: { text: '', verified: false } }), []);
});

// ---- Phase 4 (task 4.x guard): cookie policy, tracking, Malayalam, GLP-1, videos ----
const allLegal = [{ slug: 'cookies', title: 'Cookie policy', legalReviewed: true }, ...legal];
const okVideo = { id: 'v1', title: 'A video', verified: true, audioChecked: true };

test('guard: the cookie policy not reviewed blocks go-live (switch OFF or ON)', () => {
  const l = allLegal.map((x) => (x.slug === 'cookies' ? { ...x, legalReviewed: false } : x));
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { legal: l }), ['legal/cookies: Cookie policy not reviewed by the lawyer (legalReviewed false)']);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { legal: allLegal }), []);
});

test('guard: tracking ON needs the analytics tool, a reviewed cookie policy and the event allow-list file — every reason listed', () => {
  const l = allLegal.map((x) => (x.slug === 'cookies' ? { ...x, legalReviewed: false } : x));
  const p = goLiveProblems(allGood(), fullSite, { tracking: true, legal: l, allowListPresent: false });
  assert.deepEqual(p, [
    'legal/cookies: Cookie policy not reviewed by the lawyer (legalReviewed false)',
    'site: analytics tool (cookie policy) is empty while the tracking switch is ON',
    'tracking is ON but the cookie policy is not reviewed by the lawyer',
    'tracking is ON but the event allow-list file (src/lib/track-events.ts) is missing',
  ]);
  assert.deepEqual(goLiveProblems(allGood(), { ...fullSite, analyticsTool: 'Example Tool' }, { tracking: true, legal: allLegal, allowListPresent: true }), []);
  // OFF: none of the three matters
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { tracking: false, legal: allLegal, allowListPresent: false }), []);
});

test('guard: Malayalam ON needs every /ml/ page signed off by a native reader (OFF: ignored)', () => {
  const pages = [{ slug: 'index', nativeReaderSignedOff: true }, { slug: 'pricing', nativeReaderSignedOff: false }, { slug: 'contact', nativeReaderSignedOff: false }];
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { malayalam: { on: true, pages } }), [
    'ml/pricing: Malayalam text not signed off by a native reader (nativeReaderSignedOff false)',
    'ml/contact: Malayalam text not signed off by a native reader (nativeReaderSignedOff false)',
  ]);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { malayalam: { on: false, pages } }), []);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { malayalam: { on: true, pages: pages.map((p) => ({ ...p, nativeReaderSignedOff: true })) } }), []);
});

test('guard: GLP-1 ON needs the lawyer AND Dr. Rakesh to have signed the page (OFF: ignored)', () => {
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { glp1: { on: true, lawyerReviewed: false, signedOff: false } }), [
    'glp1: the GLP-1 page is not reviewed by the lawyer (lawyerReviewed false)',
    'glp1: the GLP-1 page is not signed off by Dr. Rakesh (signedOff false)',
  ]);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { glp1: { on: true, lawyerReviewed: true, signedOff: false } }), ['glp1: the GLP-1 page is not signed off by Dr. Rakesh (signedOff false)']);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { glp1: { on: true, lawyerReviewed: true, signedOff: true } }), []);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { glp1: { on: false, lawyerReviewed: false, signedOff: false } }), []);
});

test('guard: a shown video must be verified (id opens the right video) AND have its sound checked', () => {
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { videos: [okVideo] }), []);
  assert.deepEqual(goLiveProblems(allGood(), fullSite, { videos: [{ ...okVideo, verified: false }, { ...okVideo, id: 'v2', title: 'Two', audioChecked: false }] }), [
    'videos/v1: A video — YouTube id not verified (verified false)',
    'videos/v2: Two — sound not checked (audioChecked false)',
  ]);
});
