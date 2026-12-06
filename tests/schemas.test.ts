// Data schema + cross-reference tests (node:test). Fixtures: tests/fixtures/valid (made-up data).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { loadDir, validateData } from '../src/lib/schemas.ts';

const VALID = path.join(import.meta.dirname, 'fixtures/valid');
const VALIDATOR = path.join(import.meta.dirname, '../scripts/validate-data.ts');

/** copy the valid fixture to a temp dir, let the test break one file, return the dir */
function brokenCopy(edit: (dir: string) => void): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'sc-data-'));
  cpSync(VALID, dir, { recursive: true });
  edit(dir);
  return dir;
}
function patchJson(dir: string, rel: string, fn: (o: any) => void) {
  const f = path.join(dir, rel);
  const o = JSON.parse(readFileSync(f, 'utf8'));
  fn(o);
  writeFileSync(f, JSON.stringify(o, null, 2));
}
const errorsFor = (dir: string) => validateData(loadDir(dir)).errors.join('\n');

test('valid fixture passes', () => {
  const r = validateData(loadDir(VALID));
  assert.deepEqual(r.errors, []);
  assert.equal(r.data.clinics.length, 2);
  assert.equal(r.data.doctors[0].consent, false);
});

test('consent defaults to false when left out', () => {
  const r = validateData(loadDir(VALID));
  assert.equal(r.data.dietitians[0].consent, false);
});

// Phase 2: every entry and every price carries verified (default false) — the go-live guard reads it.
test('verified defaults to false on every entry and every price', () => {
  const r = validateData(loadDir(VALID));
  for (const name of ['clinics', 'doctors', 'dietitians', 'programmes', 'packages', 'news'] as const) {
    assert.ok(r.data[name].length > 0, `${name}: fixture has an entry`);
    for (const e of r.data[name]) assert.equal((e as any).verified, false, `${name}/${(e as any).slug}`);
  }
  assert.equal(r.data.programmes[0].pricePerMonth.verified, false);
  assert.equal(r.data.packages[0].price.verified, false);
  assert.equal(r.data.packages[0].separatePrice?.verified, false);
});

test('timings, address and map link may be unknown (left out) — unknown is not "closed"', () => {
  const dir = brokenCopy((d) => patchJson(d, 'clinics/sample-town.json', (o) => { delete o.doctorHours; o.address = ''; delete o.mapsUrl; }));
  try {
    const r = validateData(loadDir(dir));
    assert.deepEqual(r.errors, []);
    const c = r.data.clinics.find((x) => x.slug === 'sample-town')!;
    assert.deepEqual(c.doctorHours, {});
    assert.equal(c.openingHours, undefined);
    assert.equal(c.mapsVerified, false);
    assert.deepEqual(c.confirm, []);
    assert.equal(c.ownPage, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Phase 3: team, backers, posts — defaults that keep people hidden and posts unpublished until signed off
test('Phase 3 collections: consent, verified and signedOff default to false; empty dates and reviewer allowed', () => {
  const r = validateData(loadDir(VALID));
  assert.deepEqual(r.errors, []);
  assert.equal(r.data.team.length, 2);
  for (const t of r.data.team) assert.equal(t.verified, false, t.slug);
  assert.equal(r.data.team.find((t) => t.slug === 'sample-founder')!.consent, false);
  assert.equal(r.data.backers.find((b) => b.slug === 'sample-angel')!.consent, false);
  const p = r.data.posts[0];
  assert.equal(p.signedOff, false);
  assert.equal(p.datePublished, '');
  assert.equal(p.reviewedBy, '');
  assert.equal(r.data.news[0].featured, false);
});

const CASES: [string, (d: string) => void, RegExp][] = [
  ['missing required field (clinic name)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => delete o.name), /clinics\/sample-town\.json.*name/],
  ['missing source', (d) => patchJson(d, 'doctors/sample-name.json', (o) => delete o.source), /doctors\/sample-name\.json.*source/],
  ['missing checkedOn', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => delete o.checkedOn), /checkedOn/],
  ['bad phone (spaces)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '799 4884 799')), /phone/],
  ['bad phone (9 digits)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '799488479')), /phone/],
  ['bad phone (+91)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '+917994884799')), /phone/],
  ['non-integer price', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => (o.pricePerMonth.rupees = 1799.5)), /pricePerMonth/],
  ['price as text', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => (o.pricePerMonth.rupees = '₹1,799')), /pricePerMonth/],
  ['price as a bare number (no verified flag)', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => (o.pricePerMonth = 1799)), /pricePerMonth/],
  ['package price verified not a boolean', (d) => patchJson(d, 'packages/sample-check.json', (o) => (o.price.verified = 'yes')), /price\.verified/],
  ['entry verified not a boolean', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.verified = 'no')), /verified/],
  ['package without its prices-as-on date', (d) => patchJson(d, 'packages/sample-check.json', (o) => delete o.pricesAsOn), /pricesAsOn/],
  ['unknown doctor slug in a clinic (packages folder present)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.doctors.push('ghost')), /unknown doctor "ghost"/],
  ['duplicate slug', (d) => writeFileSync(path.join(d, 'clinics/copy.json'), readFileSync(path.join(d, 'clinics/sample-town.json'))), /duplicate slug "sample-town"/],
  ['unknown doctor slug in a clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.doctors.push('nobody')), /unknown doctor "nobody"/],
  ['unknown dietitian slug in a clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.dietitians.push('nobody')), /unknown dietitian "nobody"/],
  ['online consultation with a street address', (d) => patchJson(d, 'clinics/online.json', (o) => (o.address = '1 Sample Road')), /address/],
  // follow-up 4 Dec: English pages never show Malayalam while the switch is OFF — Malayalam goes in addressMl only
  ['Malayalam letters in the (English) address', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.address = 'സാമ്പിൾ റോഡ്')), /address: English only/],
  ['addressMl without Malayalam letters', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.addressMl = '1 Sample Road')), /addressMl: Malayalam only/],
  ['bad slug', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.slug = 'Sample Town')), /slug/],
  ['bad opening time', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.doctorHours['sample-name'].mon[0].open = '9am')), /hours/],
  ['close before open', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.doctorHours['sample-name'].tue[0] = { open: '13:00', close: '09:00' })), /hours/],
  ['consent not a boolean', (d) => patchJson(d, 'doctors/sample-name.json', (o) => (o.consent = 'yes')), /consent/],
  ['unknown field (typo)', (d) => patchJson(d, 'doctors/sample-name.json', (o) => (o.qualification = 'MBBS')), /qualification/],
  ['news link not https', (d) => patchJson(d, 'news/sample-news.json', (o) => (o.url = 'http://news.example.test/a')), /url/],
  ['photo from another host (protocol-relative)', (d) => patchJson(d, 'doctors/sample-name.json', (o) => (o.photo = '//cdn.other.test/x.jpg')), /photo/],
  ['photo path with ..', (d) => patchJson(d, 'doctors/sample-name.json', (o) => (o.photo = '/../x.jpg')), /photo/],
  ['impossible date (31 Feb)', (d) => patchJson(d, 'doctors/sample-name.json', (o) => (o.checkedOn = '2026-02-31')), /checkedOn/],
  ['impossible news date (month 13)', (d) => patchJson(d, 'news/sample-news.json', (o) => (o.date = '2026-13')), /date/],
  ['slug does not match the file name', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.slug = 'other-town')), /file name/],
  ['clinic slug that is a site page', (d) => {
    patchJson(d, 'clinics/sample-town.json', (o) => (o.slug = 'about'));
    cpSync(path.join(d, 'clinics/sample-town.json'), path.join(d, 'clinics/about.json'));
    rmSync(path.join(d, 'clinics/sample-town.json'));
  }, /reserved/],
  ['same doctor twice in a clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.doctors.push('sample-name')), /doctors/],
  ['overlapping hours on one day', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.doctorHours['sample-name'].mon = [{ open: '09:00', close: '13:00' }, { open: '12:00', close: '15:00' }])), /hours/],
  ['timings for a doctor not listed at the clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.doctorHours.nobody = { mon: [] })), /timings for "nobody", who is not listed at this clinic/],
  ['bad clinic opening time', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.openingHours = { mon: [{ open: '9am', close: '13:00' }] })), /hours/],
  ['empty CONFIRM note', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.confirm = [''])), /confirm/],
  // Phase 3
  ['team member on a doctor entry that does not exist', (d) => patchJson(d, 'team/sample-doctor-member.json', (o) => (o.doctor = 'nobody')), /team\/sample-doctor-member: unknown doctor "nobody"/],
  ['team member on a doctor entry with its own name (name comes from the doctor)', (d) => patchJson(d, 'team/sample-doctor-member.json', (o) => (o.name = 'Other Name')), /name and consent come from the doctor entry/],
  ['team member with neither a name nor a doctor', (d) => patchJson(d, 'team/sample-founder.json', (o) => delete o.name), /name: required/],
  ['team member without a title', (d) => patchJson(d, 'team/sample-founder.json', (o) => delete o.title), /title/],
  ['backer link not https', (d) => patchJson(d, 'backers/sample-fund.json', (o) => (o.url = 'http://fund.example.test')), /url/],
  ['backer logo hot-linked from another host', (d) => patchJson(d, 'backers/sample-fund.json', (o) => (o.logo = 'https://fund.example.test/logo.png')), /logo/],
  ['backer logo without alt text', (d) => patchJson(d, 'backers/sample-fund.json', (o) => delete o.logoAlt), /logoAlt/],
  ['post reviewer who is not a doctor or dietitian', (d) => patchJson(d, 'posts/sample-post.json', (o) => (o.reviewedBy = 'nobody')), /reviewedBy "nobody" is not a doctor or dietitian/],
  ['post with an unknown body block', (d) => patchJson(d, 'posts/sample-post.json', (o) => o.body.push({ img: '/x.jpg' })), /body/],
  ['post with a made-up date format', (d) => patchJson(d, 'posts/sample-post.json', (o) => (o.datePublished = '4 Dec 2026')), /datePublished/],
  ['post links block pointing to another website', (d) => patchJson(d, 'posts/sample-post.json', (o) => o.body.push({ links: [{ label: 'X', href: 'https://example.test/x' }] })), /href/],
  ['post links block with an empty label', (d) => patchJson(d, 'posts/sample-post.json', (o) => o.body.push({ links: [{ label: '', href: '/clinics.html' }] })), /label/],
  ['post video block with an id that is not in src/data/videos.ts', (d) => patchJson(d, 'posts/sample-post.json', (o) => o.body.push({ video: 'no-such-video' })), /posts\/sample-post: video "no-such-video" is not in src\/data\/videos\.ts/],
  ['post with an author field (author is fixed)', (d) => patchJson(d, 'posts/sample-post.json', (o) => (o.author = 'Dr. Someone')), /author/],
];

for (const [name, edit, expected] of CASES) {
  test(`fails: ${name}`, () => {
    const dir = brokenCopy(edit);
    try {
      assert.match(errorsFor(dir), expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test('a post video block with an id that IS in src/data/videos.ts passes', () => {
  const dir = brokenCopy((d) => patchJson(d, 'posts/sample-post.json', (o) => o.body.push({ video: 'what-is-hba1c' })));
  try { assert.doesNotMatch(errorsFor(dir), /video/); } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a footer link that opens a clinic page (Online consultation) does not reserve that clinic\'s slug', async () => {
  const { RESERVED_SLUGS } = await import('../src/lib/schemas.ts');
  assert.equal(RESERVED_SLUGS.has('online-consultation'), false);
  assert.equal(RESERVED_SLUGS.has('about'), true);
});

test('validator CLI: exit 0 on the valid fixture, exit 1 with the reason on a broken one', () => {
  const ok = spawnSync(process.execPath, [VALIDATOR, VALID], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  const dir = brokenCopy((d) => patchJson(d, 'clinics/sample-town.json', (o) => o.doctors.push('nobody')));
  try {
    const bad = spawnSync(process.execPath, [VALIDATOR, dir], { encoding: 'utf8' });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /unknown doctor "nobody"/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
