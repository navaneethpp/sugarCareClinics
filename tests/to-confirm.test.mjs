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
  assert.match(md, /\| Opening hours \| — \| empty \| Google profile \/ DM Pro \|/); // online fixture: all days empty = not known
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
  assert.match(md, /\| Clinic: Sample Clinic \| \d+ \| \d+ \|/);
});

test('same data → same output (no dates or times in the file)', () => {
  assert.equal(toConfirmMarkdown(data), toConfirmMarkdown(structuredClone(data)));
});

test('company facts: unverified call-line hours get a row (who: Jithin)', async () => {
  const { siteRows } = await import('../scripts/to-confirm.mjs');
  const rows = siteRows({ cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievanceOfficer: 'X', callHours: { text: '9 am to 5 pm', verified: false } });
  assert.deepEqual(rows.map((r) => [r.field, r.value, r.status, r.who]), [['Call-line hours', '9 am to 5 pm', 'unverified', 'Jithin']]);
});
