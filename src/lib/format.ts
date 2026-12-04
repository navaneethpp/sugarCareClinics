// The ONE place phone numbers and prices are formatted. Data stores digits / whole rupees only.

const TEN_DIGITS = /^[1-9]\d{9}$/;

/** text in Malayalam script → mark it lang="ml" (Noto Sans Malayalam). Addresses are shown as written, never translated. */
export const isMalayalam = (t?: string): boolean => !!t && /[\u0D00-\u0D7F]/.test(t);

/** a map link that opens the PLACE, for a Directions button; '' for a search link (the demo's Google search,
 *  still stored for Kanjirathani until Phase 6), an empty or a non-https link — then no button is shown */
export const placeMapUrl = (url?: string): string =>
  !url || !/^https:\/\//.test(url) || /\/\/(www\.)?google\.[a-z.]+\/(maps\/)?search\b/.test(url) ? '' : url;

function assertPhone(digits: string): void {
  if (typeof digits !== 'string' || !TEN_DIGITS.test(digits)) {
    throw new Error(`phone must be 10 digits, digits only (no +91, spaces or leading 0): "${digits}"`);
  }
}

/** "9292025379" → "92920 25379"; groups lets a number keep its familiar spacing, e.g. [3, 4, 3] → "799 4884 799". */
export function formatPhone(digits: string, groups: readonly number[] = [5, 5]): string {
  assertPhone(digits);
  if (groups.reduce((a, b) => a + b, 0) !== 10 || groups.some((g) => !Number.isInteger(g) || g < 1)) {
    throw new Error(`phone group sizes must add up to 10: [${groups.join(', ')}]`);
  }
  const parts: string[] = [];
  let i = 0;
  for (const g of groups) {
    parts.push(digits.slice(i, i + g));
    i += g;
  }
  return parts.join(' ');
}

/** tel: link for an Indian number. */
export function telHref(digits: string): string {
  assertPhone(digits);
  return `tel:+91${digits}`;
}

/** wa.me link, optionally with a prefilled message. */
export function waHref(digits: string, text?: string): string {
  assertPhone(digits);
  const base = `https://wa.me/91${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

const INR = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** 1799 → "₹1,799" (Indian grouping: 100000 → "₹1,00,000"). Prices are whole rupees. */
export function formatPrice(rupees: number): string {
  if (!Number.isInteger(rupees) || rupees < 0) throw new Error(`price must be whole rupees (integer ≥ 0): ${rupees}`);
  return `₹${INR.format(rupees)}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2026-11-28" → "28 November 2026". Read from the string itself, so no time zone can shift the day. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const month = m ? Number(m[2]) : 0;
  const day = m ? Number(m[3]) : 0;
  if (!m || month < 1 || month > 12 || day < 1 || day > 31) throw new Error(`date must be YYYY-MM-DD: ${iso}`);
  return `${day} ${MONTHS[month - 1]} ${m[1]}`;
}

/** 6 → "6 months", 12 → "1 year", 24 → "2 years" (whole years only, as the demo writes them). */
export function formatMonths(months: number): string {
  if (months % 12 === 0) return `${months / 12} year${months > 12 ? 's' : ''}`;
  return `${months} month${months === 1 ? '' : 's'}`;
}
