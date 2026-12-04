// Hours → words (doctor consultation timings; clinic opening hours are not known yet). Times in data are 24 h "HH:MM"; the site shows "9 am – 1 pm".
// "Open now" (in India time) lives in open-now.ts.

export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type Slot = { open: string; close: string };
export type Week = Partial<Record<Day, Slot[]>>;

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (h === 12 && m === 0) return '12 noon';
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

const suffix = (hhmm: string) => (hhmm === '12:00' ? 'noon' : Number(hhmm.slice(0, 2)) < 12 ? 'am' : 'pm');

/** "3 – 6:30 pm" (one am/pm when both ends share it), "10:30 am – 12 noon" */
export function formatSlot(s: Slot): string {
  const open = formatTime(s.open);
  const same = suffix(s.open) === suffix(s.close) && suffix(s.open) !== 'noon';
  return `${same ? open.replace(/ (am|pm)$/, '') : open} – ${formatTime(s.close)}`;
}

export function formatSlots(slots: Slot[]): string {
  return slots.map(formatSlot).join(', ');
}

const DAY_ORDER: Day[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SHORT: Record<Day, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

/** Doctor timings (doctor → week) → the clinic's consultation hours: per day, all doctors' slots in time order,
 *  overlapping or touching slots joined. No timings at all → undefined (not known). */
export function consultationWeek(byDoctor: Record<string, Week> | undefined): Required<Week> | undefined {
  const weeks = Object.values(byDoctor ?? {});
  if (!weeks.some((w) => DAY_ORDER.some((d) => (w[d] ?? []).length))) return undefined;
  const out = {} as Required<Week>;
  for (const d of DAY_ORDER) {
    const all = weeks.flatMap((w) => w[d] ?? []).sort((a, b) => a.open.localeCompare(b.open));
    const merged: Slot[] = [];
    for (const s of all) {
      const last = merged[merged.length - 1];
      if (last && s.open <= last.close) last.close = s.close > last.close ? s.close : last.close;
      else merged.push({ ...s });
    }
    out[d] = merged;
  }
  return out;
}

/** "Mon–Thu 10:30 am – 12 noon, 2:30 – 4:30 pm; Fri 2:30 – 4:30 pm" — days with the same timings grouped
 *  (a run of 3+ days as "Mon–Thu", otherwise "Tue, Thu, Sat"); days without timings left out. */
export function summariseWeek(week: Week): string {
  const groups: { days: Day[]; text: string }[] = [];
  for (const d of DAY_ORDER) {
    const slots = week[d] ?? [];
    if (!slots.length) continue;
    const text = formatSlots(slots);
    const g = groups.find((x) => x.text === text);
    if (g) g.days.push(d);
    else groups.push({ days: [d], text });
  }
  const label = (days: Day[]) => {
    const idx = days.map((d) => DAY_ORDER.indexOf(d));
    const run = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
    return run && days.length >= 3 ? `${SHORT[days[0]]}–${SHORT[days[days.length - 1]]}` : days.map((d) => SHORT[d]).join(', ');
  };
  return groups.map((g) => `${label(g.days)} ${g.text}`).join('; ');
}

/** a clinic's consultation hours: its doctors' timings plus any clinic-level consultation hours */
export function clinicConsultation(c: { doctorHours?: Record<string, Week>; consultationHours?: Week }): Required<Week> | undefined {
  return consultationWeek({ ...(c.doctorHours ?? {}), ...(c.consultationHours ? { '(clinic)': c.consultationHours } : {}) });
}
