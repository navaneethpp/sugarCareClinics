import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { p5Rows, whoBucket } from '../scripts/to-confirm.mjs';

// Phase 5 B6: the QA decisions are in docs/data-to-confirm.md, grouped by who signs off.
test('every address in tests/pending-redirects.txt is a "decide" row for Jithin, and none else is invented', () => {
  const pending = readFileSync('tests/pending-redirects.txt', 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const rows = p5Rows(process.cwd()).filter((r) => r.field.startsWith('Old address '));
  assert.deepEqual(rows.map((r) => r.field.split(':')[0].replace('Old address ', '')), pending);
  assert.ok(rows.every((r) => r.who === 'Jithin' && r.status === 'decide'));
});

test('whoBucket: the first sign-off person named decides the group', () => {
  assert.equal(whoBucket('Dr. Rakesh'), 'Dr. Rakesh');
  assert.equal(whoBucket('lawyer'), 'Lawyer');
  assert.equal(whoBucket('lawyer + Dr. Rakesh (name: Jithin)'), 'Lawyer');
  assert.equal(whoBucket('Nirmal (wording: lawyer)'), 'Nirmal');
  assert.equal(whoBucket('Jithin / Dr. Rakesh'), 'Dr. Rakesh');
  assert.equal(whoBucket('Jithin (names the reader)'), 'Jithin');
  assert.equal(whoBucket('DM Pro'), 'Jithin (data held in DM Pro or the Google profile)');
  assert.equal(whoBucket('Google profile / DM Pro'), 'Jithin (data held in DM Pro or the Google profile)');
});
