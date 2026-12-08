// Exact-string allow-lists for the compliance checks (Jithin, 6 Dec 2026). Each entry is ONE full string, on ONE page. There is no
// word-level or regex exception: a changed letter, another sentence or another page is checked by the normal rule again.
// tests/allow-list.test.ts proves that (break-once checks). Typed here on purpose, NOT imported from src/: if the page copy drifts,
// the check fails instead of following it.

/** CLAUDE.md "Never": the word "cure" is banned everywhere EXCEPT inside this one sentence, on the home page (the amber warning in
 *  "Modern medicine, backed by evidence", demo row 41). Sign-off: Dr. Rakesh AND the lawyer, before go-live (docs/claims-to-review.md). */
export const CURE_SENTENCE = 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own.';
const CURE_FILE = 'index.html';

/** the text of a built file without the allowed sentence (only in the home page; only where it stands as a whole sentence) */
export function stripAllowedCure(file: string, text: string): string {
  if (file !== CURE_FILE) return text;
  const escaped = CURE_SENTENCE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'g'), '$1 ');
}

/** the compliance scan works on sentences: is this scanned sentence on this page the allowed one? (page as '/index.html') */
export const isAllowedCureSentence = (page: string, sentence: string): boolean => page === '/' + CURE_FILE && sentence === CURE_SENTENCE;

/** The "no % figures" rule (the "kg / % promise" check in tests/pages.spec.ts) is relaxed for these three lines ONLY: the HbA1c article's
 *  "How it is usually read" list, as the demo has it (row 115, Jithin 6 Dec 2026). Dr. Rakesh signs the post off before go-live. */
export const HBA1C_LINES = [
  'Below 5.7% — usual range',
  '5.7% to 6.4% — higher than usual (prediabetes range)',
  '6.5% or above — in the diabetes range',
];
const HBA1C_FILE = 'blog/hba1c.html';

/** the text of a built file without the three readings (only in blog/hba1c.html; each line whole) */
export function stripAllowedPercent(file: string, text: string): string {
  if (file !== HBA1C_FILE) return text;
  return HBA1C_LINES.reduce((t, line) => {
    const escaped = line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return t.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'g'), '$1 ');
  }, text);
}

/** Legal live text (Jithin pick A, 8 Dec 2026): the Terms page is the live site's text word for word, and one sentence says outcomes "are not a guarantee of
 *  results" (a denial, not a promise). The word "guarantee" stays banned everywhere else: this is ONE exact sentence on /terms.html. The lawyer reads it after live
 *  (docs/confirm/claims-to-review-after-live.csv, row legal-terms). */
export const GUARANTEE_SENTENCE = 'Patient stories and outcomes shared on our website and in our materials represent individual experiences and are not a guarantee of results.';
const GUARANTEE_FILE = 'terms.html';

/** the text of a built file without the allowed sentence (only in terms.html; only where it stands as a whole sentence) */
export function stripAllowedGuarantee(file: string, text: string): string {
  if (file !== GUARANTEE_FILE) return text;
  const escaped = GUARANTEE_SENTENCE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return text.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'g'), '$1 ');
}

/** the compliance scan works on sentences (it may add a closing full stop): is this scanned sentence on this page the allowed one? (page as '/terms.html') */
export const isAllowedGuaranteeSentence = (page: string, sentence: string): boolean => page === '/' + GUARANTEE_FILE && sentence.replace(/\.+$/, '.') === GUARANTEE_SENTENCE;
