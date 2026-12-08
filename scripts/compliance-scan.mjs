#!/usr/bin/env node
// Phase 5 B5 — compliance scan of the BUILT site (what a visitor reads, hears or has read out to them).
//   node scripts/compliance-scan.mjs <dir> [<dir> ...]          (default: dist dist-all)
// Finds, on every built page:
//   1. the words the marketing-compliance rules forbid or that need a second look (EN + Malayalam list below)
//   2. every number or outcome claim (counts, percentages, years, "since", "of 10", "more than ...")
// and prints one row per distinct sentence with the pages it is on. It changes nothing; the findings are listed (with the rule
// broken and a suggested safe wording) in scripts/compliance-findings.mjs → docs/claims-to-review.md, and tests/compliance.spec.ts
// fails when the scan finds a sentence nobody has listed there.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** [label, regex] — Latin words match whole words, case-insensitive */
export const TERMS = [
  ['cure', /\bcur(?:e|es|ed|ing|able)\b/i],
  ['reverse', /\brevers(?:e|es|ed|ing|al|ible)\b/i],
  ['reversal', /\breversal\b/i],
  ['remission', /\bremission\b/i],
  ['diabetes-free', /\bdiabetes[- ]free\b/i],
  ['free from diabetes', /\bfree from diabetes\b/i],
  ['guarantee', /\bguarant(?:ee|eed|ees|y)\b/i],
  ['best', /\bbest\b/i],
  ['specialist', /\bspecialists?\b/i],
  ['no.1', /\bno\.?\s?1\b|\bnumber\s?(?:one|1)\b/i],
  ['100%', /100\s?%/],
  ['റിവേഴ്സൽ', /റിവേഴ്സൽ/],
  ['മുക്തി', /മുക്തി/],
  ['പൂർണ്ണമായി', /പൂർണ്ണമായി/],
  ['മാറ്റിയെടുക്കാം', /മാറ്റിയെടുക്കാം/],
];

/** numbers and outcome words that make a claim (prices, phone numbers, times, dates and addresses are facts from src/data and are
 *  skipped here; they are covered by the data-to-confirm list) */
export const NUMBER_CLAIM = [
  ['percent', /\d[\d.,]*\s?%/],
  ['count', /\b\d[\d,]*\+?\s+(?:patients?|people|clinics?|doctors?|dietitians?|years?|months?|weeks?|days?|lakh|crore|reviews?|tests?|visits?|cases?|families|members?|centres?|centers?|districts?|towns?|cities|kg|minutes?|hours?)\b/i],
  ['count-ml', /\d[\d,]*\+?\s*(?:മാസ|വർഷ|ആഴ്ച|ദിവസ|മണിക്കൂർ|രോഗി|ക്ലിനിക്|ഡോക്ടർ|ശതമാന)/],
  ['of-ten', /\b\d+\s+(?:of|in|out of)\s+\d+\b/i],
  ['plus', /\b\d[\d,]*\+/],
  ['since', /\b(?:since|established|founded)\s+(?:in\s+)?(?:19|20)\d\d\b/i],
  // strong outcome words count on their own; the weaker ones ("control", "only", "first" ...) count only next to a number
  ['outcome', /\b(?:proven|effective(?:ly)?|improv(?:e|ed|es|ing|ement)|reduc(?:e|ed|es|ing|tion)|lower(?:ed|s|ing)?|success(?:ful|fully)?|painless|trusted|leading|largest)\b/i],
  ['outcome-number', /\b(?:controlled|control|normal|healthier|lose|lost|loss|safe|first|only)\b/i],
  ['aim', /\b(?:aim|goal|promise|ensure|make sure)\b/i],
];

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const decode = (s) => s.replace(/&#39;|&#x27;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));

/** the words of a page: visible text + alt / title / aria-label attributes + <title> + meta description + image and link file names */
export function pageText(html) {
  const meta = [...html.matchAll(/<meta\s+(?:name|property)="(?:description|og:description|og:title)"\s+content="([^"]*)"/gi)].map((m) => m[1]);
  const attrs = [...html.matchAll(/\s(?:alt|title|aria-label|data-title)="([^"]+)"/gi)].map((m) => m[1]);
  const title = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)].map((m) => m[1]);
  const files = [...html.matchAll(/\s(?:src|href|poster)="([^"#?]+\.(?:jpe?g|png|webp|svg|avif|gif|pdf))"/gi)].map((m) => path.basename(m[1]).replace(/[-_.]/g, ' '));
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/i, ' ')
    .replace(/<\/(?:p|li|h[1-6]|div|section|tr|td|th|dd|dt|figcaption|summary|a|button|span)>/gi, '. ')
    .replace(/<[^>]+>/g, ' ');
  return [...title, ...meta, body, ...attrs, ...files].map(decode).join('\n').replace(/[ \t]+/g, ' ');
}

/** split into sentences (full stop, ?, !, the Malayalam/Hindi danda, line breaks) */
export const sentences = (text) => text.split(/(?<=[.?!।])\s+|\n+/).map((s) => s.replace(/\s+/g, ' ').replace(/^[.\s]+/, '').trim()).filter((s) => s.length > 2);

const isFact = (s) => /(?:₹|Rs\.?\s?\d|\+91|\b\d{3}\s?\d{4}\s?\d{3}\b|\b\d{1,2}(?::\d\d)?\s?(?:am|pm)\b|\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\b.*\d|\b\d{6}\b)/i.test(s);

/** scan one built folder → Map(sentence → { terms:Set, numbers:Set, pages:Set }) */
/** The two legal pages are the live site's text word for word (docs/legal-source/, Jithin pick A, 8 Dec 2026). Their numbers (dates, 7 years, 30 days) and the
 *  "individual results vary" line are the lawyer's text, not site claims: the live build compares every word with docs/legal-source and needs the approval
 *  records legal-privacy / legal-terms; the lawyer reads them after live (docs/confirm/claims-to-review-after-live.csv). Their numbers and outcome words are not scanned here as site claims;
 *  "remission" and "specialist" ARE still scanned on them. */
export const LEGAL_LIVE_FILES = ['privacy.html', 'terms.html'];

export function scanDir(dir) {
  const found = new Map();
  for (const file of walk(dir).filter((f) => f.endsWith('.html'))) {
    const legal = LEGAL_LIVE_FILES.includes(path.relative(dir, file));
    const page = '/' + path.relative(dir, file).split(path.sep).join('/').replace(/^index\.html$/, '');
    const html = readFileSync(file, 'utf8');
    for (const s of new Set(sentences(pageText(html)))) {
      const terms = TERMS.filter(([l, re]) => re.test(s) && (!legal || l === 'remission' || l === 'specialist')).map(([l]) => l);
      // a number claim is a number WITH a claim word; a sentence that only carries a price, phone number or opening time is a fact
      // a sentence that only carries a price, phone number or opening time is a fact — unless it also has a percent or an outcome word
      const factOnly = isFact(s) && !terms.length && !/%/.test(s) && !NUMBER_CLAIM.find(([l]) => l === 'outcome')[1].test(s);
      const nums = factOnly || legal ? [] : NUMBER_CLAIM.filter(([l, re]) => re.test(s) && (l === 'outcome-number' || l === 'aim' ? /\d/.test(s) : true)).map(([l]) => l);
      if (!terms.length && !nums.length) continue;
      const r = found.get(s) ?? { terms: new Set(), numbers: new Set(), pages: new Set() };
      terms.forEach((t) => r.terms.add(t)); nums.forEach((n) => r.numbers.add(n)); r.pages.add(page);
      found.set(s, r);
    }
  }
  return found;
}

/** the same scan over several folders; a page address is prefixed with the folder name when it is not in the first one only */
export function scanDirs(dirs) {
  const out = new Map();
  dirs.forEach((dir, i) => {
    for (const [s, r] of scanDir(dir)) {
      const o = out.get(s) ?? { terms: new Set(), numbers: new Set(), pages: new Set(), builds: new Set() };
      r.terms.forEach((t) => o.terms.add(t)); r.numbers.forEach((n) => o.numbers.add(n)); r.pages.forEach((p) => o.pages.add(p)); o.builds.add(path.basename(dir));
      out.set(s, o);
    }
  });
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dirs = (process.argv.slice(2).length ? process.argv.slice(2) : ['dist', 'dist-all']).map((d) => path.resolve(d));
  const res = scanDirs(dirs);
  const rows = [...res].sort((a, b) => [...a[1].pages][0].localeCompare([...b[1].pages][0]) || a[0].localeCompare(b[0]));
  const words = rows.filter(([, r]) => r.terms.size);
  console.log(`scanned ${dirs.map((d) => path.basename(d)).join(', ')}: ${words.length} sentence(s) with a listed word, ${rows.length - words.length} more with a number or outcome claim`);
  for (const [s, r] of rows) console.log(JSON.stringify({ terms: [...r.terms], numbers: [...r.numbers], builds: [...r.builds], pages: [...r.pages], s }));
}
