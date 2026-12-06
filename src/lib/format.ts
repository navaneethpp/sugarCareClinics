// The ONE place phone numbers and prices are formatted. Data stores digits / whole rupees only.

const TEN_DIGITS = /^[1-9]\d{9}$/;

/** Map links that open the PLACE (allow-list): a Google Maps short link (maps.app.goo.gl/…) or a /maps/place/ link.
 *  Anything else — the demo's Google search (still stored for Kanjirathani until Phase 6), ?q=, /dir/, http, empty —
 *  is not a place: no Directions button and no JSON-LD hasMap. */
export const PLACE_MAP_URL = /^https:\/\/(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+|(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?\/maps\/place\/[^?#\s]+)$/;
export const placeMapUrl = (url?: string): string => (url && PLACE_MAP_URL.test(url) ? url : '');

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

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EMAIL = /[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"'.,;:!?)]+/g;

/** The ONE way a visible email address is written on a page (Phase 4 FIX-1): HTML for `set:html`.
 *  A line may break before "@" and before each "." and nowhere else, so on a 320px phone the address wraps as
 *  "marketing@sugarcareclinics" / ".com", never "…clinics.c" / "om". The <wbr> adds no character (copy and paste, screen
 *  readers and the link's href are unchanged); each part keeps overflow-wrap: break-word as the last fallback (base.css .em).
 *  Anything else in the text is escaped and left as it is. */
export function emailBreaks(text: string): string {
  // one wrapper: a link is often a flex row (icon + text), and every direct child of a flex row would become its own item
  let out = '';
  let last = 0;
  for (const m of text.matchAll(EMAIL)) {
    const start = m.index ?? 0;
    out += escapeHtml(text.slice(last, start));
    out += m[0].split(/(?=[@.])/).map((part) => `<span class="em">${escapeHtml(part)}</span>`).join('<wbr>');
    last = start + m[0].length;
  }
  return `<span class="em-text">${out + escapeHtml(text.slice(last))}</span>`;
}
