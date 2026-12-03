// "Open now" line for a clinic, in India time (Asia/Kolkata, UTC+5:30, no daylight saving).
// Runs in the visitor's browser (the site is built once, so the build day would be wrong) and in tests
// with a pinned clock. Hours unknown (nothing in data) → null: the page then shows no line, never "Closed".
import { formatTime, type Day, type Week } from './hours.ts';

const ORDER: Day[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAMES: Record<Day, string> = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };
const IST_OFFSET_MIN = 330;

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function openStatus(hours: Week | undefined, now: Date): string | null {
  if (!hours || !ORDER.some((d) => (hours[d] ?? []).length > 0)) return null;
  const ist = new Date(now.getTime() + IST_OFFSET_MIN * 60_000);
  const dayIndex = ist.getUTCDay();
  const today = ORDER[dayIndex];
  const nowMin = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const slots = hours[today] ?? [];

  const current = slots.find((s) => minutes(s.open) <= nowMin && nowMin < minutes(s.close));
  if (current) return `Open now until ${formatTime(current.close)}`;
  const later = slots.find((s) => minutes(s.open) > nowMin);
  if (later) return `Opens at ${formatTime(later.open)} today`;

  for (let i = 1; i <= 7; i++) {
    const d = ORDER[(dayIndex + i) % 7];
    const first = (hours[d] ?? [])[0];
    if (!first) continue;
    const when = i === 1 ? 'tomorrow' : NAMES[d];
    return `${slots.length ? 'Closed for today' : 'Closed today'}. Opens ${when} at ${formatTime(first.open)}`;
  }
  return null;
}
