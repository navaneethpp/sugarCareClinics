// Doctor timings → a clinic's consultation hours (node:test).
// Breaks it catches: overlapping doctors' timings shown twice or out of order; a gap between doctors hidden;
// a week summary that groups days with different timings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clinicConsultation, consultationWeek, formatSlots, formatTime, summariseWeek } from '../src/lib/hours.ts';

test('formatTime: 12-hour clock, minutes only when needed', () => {
  assert.equal(formatTime('09:00'), '9 am');
  assert.equal(formatTime('13:00'), '1 pm');
  assert.equal(formatTime('18:30'), '6:30 pm');
  assert.equal(formatTime('12:00'), '12 noon');
  assert.equal(formatTime('00:15'), '12:15 am');
});

const s = (open: string, close: string) => ({ open, close });

test('consultationWeek: merges doctors per day, in time order; overlapping or touching slots join, gaps stay', () => {
  const w = consultationWeek({
    a: { mon: [s('10:00', '14:00'), s('15:00', '19:00')], tue: [s('09:30', '11:00')] },
    b: { mon: [s('09:00', '13:00'), s('15:00', '19:00')], tue: [s('11:30', '18:00')], wed: [s('09:00', '15:00')] },
    c: { wed: [s('15:00', '18:00')] },
  });
  assert.deepEqual(w.mon, [s('09:00', '14:00'), s('15:00', '19:00')]);
  assert.deepEqual(w.tue, [s('09:30', '11:00'), s('11:30', '18:00')]);
  assert.deepEqual(w.wed, [s('09:00', '18:00')]);
  assert.deepEqual(w.sun, []);
});

test('consultationWeek: no timings → undefined (nothing shown, never "No consultation" every day)', () => {
  assert.equal(consultationWeek({}), undefined);
  assert.equal(consultationWeek(undefined), undefined);
});

test('summariseWeek: consecutive days with the same timings are grouped', () => {
  const tt = [s('10:30', '12:00'), s('14:30', '16:30')];
  assert.equal(
    summariseWeek({ mon: tt, tue: tt, wed: tt, thu: tt, fri: [s('14:30', '16:30')], sat: [s('10:00', '13:00')], sun: [] }),
    'Mon–Thu 10:30 am – 12 noon, 2:30 – 4:30 pm; Fri 2:30 – 4:30 pm; Sat 10 am – 1 pm',
  );
  assert.equal(summariseWeek({ tue: [s('15:00', '19:00')], thu: [s('15:00', '19:00')], sat: [s('15:00', '19:00')] }), 'Tue, Thu, Sat 3 – 7 pm');
});

test('formatSlots: one am/pm when both ends share it; noon spelled out', () => {
  assert.equal(formatSlots([s('09:00', '13:00'), s('15:00', '18:30')]), '9 am – 1 pm, 3 – 6:30 pm');
  assert.equal(formatSlots([s('10:30', '12:00'), s('12:00', '13:00')]), '10:30 am – 12 noon, 12 noon – 1 pm');
});

test('clinicConsultation: doctor timings plus clinic-level consultation hours (a clinic with no listed doctor)', () => {
  assert.deepEqual(clinicConsultation({ doctorHours: {}, consultationHours: { mon: [s('09:00', '20:00')] } })?.mon, [s('09:00', '20:00')]);
  assert.deepEqual(clinicConsultation({ doctorHours: { a: { mon: [s('09:00', '13:00')] } }, consultationHours: { mon: [s('12:00', '20:00')] } })?.mon, [s('09:00', '20:00')]);
  assert.equal(clinicConsultation({ doctorHours: {} }), undefined);
});
