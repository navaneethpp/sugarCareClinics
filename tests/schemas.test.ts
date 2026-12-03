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

const CASES: [string, (d: string) => void, RegExp][] = [
  ['missing required field (clinic name)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => delete o.name), /clinics\/sample-town\.json.*name/],
  ['missing source', (d) => patchJson(d, 'doctors/sample-name.json', (o) => delete o.source), /doctors\/sample-name\.json.*source/],
  ['missing checkedOn', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => delete o.checkedOn), /checkedOn/],
  ['bad phone (spaces)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '799 4884 799')), /phone/],
  ['bad phone (9 digits)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '799488479')), /phone/],
  ['bad phone (+91)', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.phone = '+917994884799')), /phone/],
  ['non-integer price', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => (o.pricePerMonth = 1799.5)), /pricePerMonth/],
  ['price as text', (d) => patchJson(d, 'programmes/sample-programme.json', (o) => (o.pricePerMonth = '₹1,799')), /pricePerMonth/],
  ['duplicate slug', (d) => writeFileSync(path.join(d, 'clinics/copy.json'), readFileSync(path.join(d, 'clinics/sample-town.json'))), /duplicate slug "sample-town"/],
  ['unknown doctor slug in a clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.doctors.push('nobody')), /unknown doctor "nobody"/],
  ['unknown dietitian slug in a clinic', (d) => patchJson(d, 'clinics/sample-town.json', (o) => o.dietitians.push('nobody')), /unknown dietitian "nobody"/],
  ['clinic without address', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.address = '')), /address/],
  ['bad slug', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.slug = 'Sample Town')), /slug/],
  ['bad opening time', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.hours.mon[0].open = '9am')), /hours/],
  ['close before open', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.hours.tue[0] = { open: '13:00', close: '09:00' })), /hours/],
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
  ['overlapping hours on one day', (d) => patchJson(d, 'clinics/sample-town.json', (o) => (o.hours.mon = [{ open: '09:00', close: '13:00' }, { open: '12:00', close: '15:00' }])), /hours/],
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
