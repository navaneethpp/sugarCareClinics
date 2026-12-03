// "Open now" line for a clinic, worked out in India time (node:test, pinned clock).
// Breaks it catches: build-server/visitor time zone used instead of Asia/Kolkata; unknown hours shown as
// "Closed"; wrong next opening day after closing time or on a closed day; closing minute counted as open.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStatus } from '../src/lib/open-now.ts';

// Mon–Sat 9–1 and 3–6:30, Sunday closed (made-up hours)
const week = {
  mon: [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }],
  tue: [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }],
  wed: [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }],
  thu: [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }],
  fri: [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }],
  sat: [{ open: '09:00', close: '13:00' }],
  sun: [],
};
// India is UTC+5:30. 2026-12-07 is a Monday.
const ist = (isoLocal: string) => new Date(`${isoLocal}+05:30`);

test('weekday, inside a slot: "Open now until …"', () => {
  assert.equal(openStatus(week, ist('2026-12-07T10:15')), 'Open now until 1 pm');
  assert.equal(openStatus(week, ist('2026-12-07T15:00')), 'Open now until 6:30 pm');
});

test('before opening and between slots: "Opens at … today"', () => {
  assert.equal(openStatus(week, ist('2026-12-07T07:30')), 'Opens at 9 am today');
  assert.equal(openStatus(week, ist('2026-12-07T13:00')), 'Opens at 3 pm today'); // closing minute is closed
  assert.equal(openStatus(week, ist('2026-12-07T14:10')), 'Opens at 3 pm today');
});

test('after closing (8 pm): closed for today, next opening tomorrow', () => {
  assert.equal(openStatus(week, ist('2026-12-07T20:00')), 'Closed for today. Opens tomorrow at 9 am');
});

test('Sunday (a closed day): "Closed today", next opening Monday', () => {
  assert.equal(openStatus(week, ist('2026-12-06T11:00')), 'Closed today. Opens tomorrow at 9 am');
  // Saturday 8 pm → skips Sunday
  assert.equal(openStatus(week, ist('2026-12-05T20:00')), 'Closed for today. Opens Monday at 9 am');
});

test('uses India time whatever the visitor clock: 20:00 UTC Sunday is 1:30 am Monday in India', () => {
  assert.equal(openStatus(week, new Date('2026-12-06T20:00:00Z')), 'Opens at 9 am today');
});

test('unknown hours (none in data) → no line at all, never "Closed"', () => {
  assert.equal(openStatus(undefined, ist('2026-12-07T10:00')), null);
  assert.equal(openStatus({ mon: [], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] }, ist('2026-12-07T10:00')), null);
});
