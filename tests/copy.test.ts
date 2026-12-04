// Copy helpers (node:test). Breaks it catches: "0 doctors see patients here" on a clinic that has consultation
// hours but no doctor listed (e.g. Kanjirathani, if it ever gets its own page).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clinicDoctorsNoNames } from '../src/data/copy.ts';

test('Doctors row without names: one / several doctors; nothing at all for zero (the page then says "call")', () => {
  assert.equal(clinicDoctorsNoNames(1), 'One doctor sees patients here at the consultation hours above. Doctor profiles are coming soon.');
  assert.equal(clinicDoctorsNoNames(3), '3 doctors see patients here at the consultation hours above. Doctor profiles are coming soon.');
  assert.equal(clinicDoctorsNoNames(0), '');
});
