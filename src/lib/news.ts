// News order and dates — one place, so the full page, the home strip and the Our story strip agree.

interface Dated { date: string; order: number }

/** newest first; items on the same day keep the data order */
export const sortNews = <T extends Dated>(list: T[]): T[] => [...list].sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);

/** the strip on home and Our story: the demo's 6 featured items, newest first */
export const stripNews = <T extends Dated & { featured: boolean }>(list: T[]): T[] => sortNews(list.filter((n) => n.featured)).slice(0, 6);

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-10" → "Oct 2026"; "2026-02-09" → "9 Feb 2026" (as the demo shows them) */
export function newsDate(date: string): string {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(date);
  const month = m ? Number(m[2]) : 0;
  if (!m || month < 1 || month > 12) throw new Error(`news date must be YYYY-MM or YYYY-MM-DD: ${date}`);
  return m[3] ? `${Number(m[3])} ${SHORT[month - 1]} ${m[1]}` : `${SHORT[month - 1]} ${m[1]}`;
}
