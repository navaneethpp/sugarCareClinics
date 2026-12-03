// Opening hours → words. Times in data are 24 h "HH:MM"; the site shows "9 am – 1 pm".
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

export function formatSlots(slots: Slot[]): string {
  return slots.map((s) => `${formatTime(s.open)} – ${formatTime(s.close)}`).join(', ');
}
