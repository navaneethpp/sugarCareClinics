// Opening-hours helpers for the clinic card (node:test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime, formatSlots, todayLine, dayInKerala } from '../src/lib/hours.ts';

test('formatTime: 12-hour clock, minutes only when needed', () => {
  assert.equal(formatTime('09:00'), '9 am');
  assert.equal(formatTime('13:00'), '1 pm');
  assert.equal(formatTime('18:30'), '6:30 pm');
  assert.equal(formatTime('12:00'), '12 noon');
  assert.equal(formatTime('00:15'), '12:15 am');
});

test('formatSlots: one or more slots, en dash between open and close', () => {
  assert.equal(formatSlots([{ open: '09:00', close: '13:00' }]), '9 am – 1 pm');
  assert.equal(formatSlots([{ open: '09:00', close: '13:00' }, { open: '15:00', close: '18:30' }]), '9 am – 1 pm, 3 pm – 6:30 pm');
});

test('todayLine: hours for that day, or "Closed today"', () => {
  const hours = { mon: [{ open: '09:00', close: '13:00' }], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] };
  assert.equal(todayLine(hours, 'mon'), 'Open today 9 am – 1 pm');
  assert.equal(todayLine(hours, 'tue'), 'Closed today');
  assert.equal(todayLine(undefined, 'tue'), 'Closed today');
});

test('dayInKerala uses India time, not the server clock', () => {
  // 2026-12-06 is a Sunday; 20:00 UTC Sunday = 01:30 Monday in India
  assert.equal(dayInKerala(new Date('2026-12-06T20:00:00Z')), 'mon');
  assert.equal(dayInKerala(new Date('2026-12-06T10:00:00Z')), 'sun');
});
