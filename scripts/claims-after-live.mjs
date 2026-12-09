#!/usr/bin/env node
// Writes docs/confirm/claims-to-review-after-live.csv (FIX-2 follow-up 2, Task 9; Jithin, 8 Dec 2026): one row per APPROVED claim,
// sorted by owner, then page. The claims went live as written ("We will figure it out after live"); this is the list the owners
// read AFTER launch and answer KEEP / CHANGE / REMOVE. Nothing here changes the site. (A `claims:apply` script is later work.)
//   npm run build && node scripts/claims-after-live.mjs            (reads dist/, and dist-tracking/ when it exists)
// Rows come from the ONE claims list (scripts/claims-to-review.mjs): same ids, same words, same approval record.
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLAIMS, claimPages } from './claims-to-review.mjs';
import { mlPages } from '../src/data/ml.ts';
import { legalPages } from '../src/data/legal.ts';

export const COLUMNS = ['id', 'pages', 'claim_text_EN', 'claim_text_ML', 'owner', 'why_it_needs_review', 'status', 'REVIEW_ANSWER', 'CORRECT_TEXT', 'NOTE'];
export const OWNERS = ['Dr. Rakesh', 'Nirmal', 'Lawyer', 'Jithin'];
export const STATUS_LIVE = 'LIVE – approved by Jithin 8 Dec, review pending';
export const STATUS_NOT_SHOWN = 'APPROVED – approved by Jithin 8 Dec, review pending; not shown on the live site (its page or switch is off)';

// Owner rule (Jithin): health, outcome, treatment, remission, stats about disease → Dr. Rakesh · patient numbers, prices, discounts,
// "most chosen", service promises, hours → Nirmal · cure / warning wording, legal, grievance, privacy → Lawyer · names, backers, company facts → Jithin.
// The row's own `who` decides first; these exact-start overrides settle the rows whose `who` is blank but whose subject is not health.
const OWNER_BY_START = [
  ['Most chosen', 'Nirmal'],
  ['Your prescribed medicines from our licensed pharmacy', 'Nirmal'],
  ['Your doctor checks sugar, heart, kidneys and weight together', 'Nirmal'],
  ['Every page is checked with automated accessibility tests', 'Nirmal'],
  ['Our backers are investors', 'Jithin'],
  ['Our care team includes doctors', 'Jithin'],
  ['Our own care platform', 'Jithin'],
  ['Medical advice is given only by our doctors', 'Lawyer'],
  ['We use AI only to help', 'Lawyer'],
  ['AI helps our doctors and care team', 'Lawyer'],
  ['We do not sell your data', 'Lawyer'],
  ['We use access controls, encryption and logs', 'Lawyer'],
  ['reply “DELETE” on WhatsApp', 'Lawyer'],
  ['We acknowledge complaints within 24 hours', 'Lawyer'],
];
const OWNER_BY_WHO = { 'Dr. Rakesh': 'Dr. Rakesh', Nirmal: 'Nirmal', Jithin: 'Nirmal', 'Nirmal + lawyer': 'Lawyer', Lawyer: 'Lawyer', 'Dr. Rakesh + Lawyer': 'Lawyer', 'Jithin / Dr. Rakesh': 'Dr. Rakesh' };
export function ownerOf(c) {
  const hit = OWNER_BY_START.find(([s]) => c.text.startsWith(s));
  if (hit) return hit[1];
  return OWNER_BY_WHO[c.who ?? 'Dr. Rakesh'] ?? 'Dr. Rakesh';
}

// Plain-words reasons for the gated rows (their own `why` talks about the old hidden-until-approved switch).
const WHY_BY_KEY = {
  heroPatients: 'A patient number with no record on file behind it.',
  ourStoryPatients: 'The same patient number, on the Our Story page, with no record on file behind it.',
  cureWarning: 'The warning box uses the word "cure" (it warns AGAINST cure claims). Meta ad review also scans for "cure". The lawyer should word it.',
  hba1cLow: 'A medical cut-off figure (HbA1c %). Dr. Rakesh to confirm the number.',
  hba1cMid: 'A medical cut-off figure (HbA1c %). Dr. Rakesh to confirm the numbers.',
  hba1cHigh: 'A medical cut-off figure (HbA1c %). Dr. Rakesh to confirm the number.',
};
const plainWhy = (c) => {
  if (WHY_BY_KEY[c.key]) return WHY_BY_KEY[c.key];
  if (/^watch with sound/i.test(c.why)) return 'A video. A person must watch it with sound and check that nothing in it promises a cure or reversal and that no patient is shown without consent.';
  if (/^whole post/i.test(c.why)) return 'A whole article. The owner reads and signs off the whole post.';
  return cap(c.why.replace(/\s*[—-]\s*(sign off|says no cookies).*$/i, ''));
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? '' : '.');

// Notes Jithin asked for (8 Dec), keyed by the start of the claim's words.
const NOTE_BY_START = [
  ['60,000+ patients', 'No record on file for this number. The WhatsApp bot already says "thousands".'],
  ['patients across Kerala trust SugarCARE', 'The 60,000+ number again (Our Story card). No record on file; the WhatsApp bot already says "thousands".'],
  ['February 2026 numbers (three clinics, 40,000 patients)', 'The "over 40,000 patients" figure belongs to the Preventify network, not to SugarCARE alone.'],
  ['Kerala’s diabetes rate is about twice', 'There is an approved line elsewhere: "1 in 4 Keralites have diabetes". Dr. Rakesh is the gate for any diabetes-rate statistic.'],
  ['Kerala\'s diabetes rate is about twice', 'There is an approved line elsewhere: "1 in 4 Keralites have diabetes". Dr. Rakesh is the gate for any diabetes-rate statistic.'],
  ['Remission and Early Management Programme', 'Programme name uses "remission". Dr. Rakesh pending.'],
  ['Most chosen', 'Needs data behind it (how many patients choose this programme).'],
  ['Be careful of any product that promises to cure', 'Lawyer: wording. Meta also scans for "cure". It is the one sentence the house rules allow the word in (exact sentence, home page only).'],
];
const NOTE_BY_KEY = {
  'legal-privacy': 'Privacy mentions Meta Pixel / cookie settings; both OFF on new site. Terms has \'Note for legal review\' box.',
  'legal-terms': 'Privacy mentions Meta Pixel / cookie settings; both OFF on new site. Terms has \'Note for legal review\' box.',
};
const noteOf = (c) => NOTE_BY_KEY[c.key] ?? NOTE_BY_START.find(([s]) => c.text.startsWith(s))?.[1] ?? '';

const CLINIC_SLUGS = new Set(readdirSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/content/clinics')).map((f) => `/${f.replace(/\.json$/, '')}.html`));
/** "/, /about.html, every clinic page (10)": clinic pages are folded into one phrase, long lists end with "and N more" */
function pagesLabel(pages) {
  const clinic = pages.filter((p) => CLINIC_SLUGS.has(p));
  if (pages.length >= 30) return `every page (${pages.length})`;
  const other = pages.filter((p) => !CLINIC_SLUGS.has(p)).sort();
  const shown = other.slice(0, 6);
  return [...shown, ...(other.length > 6 ? [`and ${other.length - 6} more pages`] : []), ...(clinic.length > 2 ? [`every clinic page (${clinic.length})`] : clinic)].join(', ');
}
const mlPairs = mlPages.flatMap((p) => flat(p));
function flat(o) { return o && typeof o === 'object' ? ('ml' in o && 'en' in o ? [o] : Object.values(o).flatMap(flat)) : []; }
const mlOf = (text) => mlPairs.find((t) => t.en === text)?.ml ?? '';

const cell = (v) => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

/** the rows (pure: the page lists are passed in) */
export function afterLiveRows(claims, whereOff, whereOn, offLivePaths) {
  const rows = claims.filter((c) => c.approved).map((c) => {
    const pages = [...(c.when === 'on' ? whereOn : whereOff).get(c.text) ?? []];
    const live = pages.filter((p) => !offLivePaths.has(p));
    const shown = c.when !== 'on' && c.when !== 'glp1' && live.length > 0;
    return {
      id: c.id,
      pages: pagesLabel(pages) || (c.when === 'on' ? '— (tracking switch ON only)' : '— (no built page found)'),
      first: pages[0] ?? '~',
      en: c.text,
      ml: mlOf(c.text),
      owner: ownerOf(c),
      why: plainWhy(c),
      status: shown ? STATUS_LIVE : STATUS_NOT_SHOWN,
      note: noteOf(c),
    };
  });
  rows.sort((a, b) => OWNERS.indexOf(a.owner) - OWNERS.indexOf(b.owner) || a.first.localeCompare(b.first) || a.en.localeCompare(b.en));
  return rows;
}
/** Rows that are not claims (FIX-2 follow-up 6, Jithin 8 Dec 2026): the home hero picture is the demo's banner.jpg, a TEMPORARY
 *  exception to the "no AI faces / no banner.jpg" rule. Listed while the built home page shows it; gone once a real photo replaces it. */
export const HERO_BANNER = /\/_astro\/banner\.[\w-]+\.(avif|webp|jpe?g)\b/;
export function imageRows(homeHtml) {
  if (!HERO_BANNER.test(homeHtml)) return [];
  return [{
    id: 'image-hero-banner',
    pages: '/',
    first: '/',
    en: 'Home page hero picture (from design-source/demo-v16/img/banner.jpg)',
    ml: '',
    owner: 'Jithin',
    why: 'Hero image banner.jpg is a demo image (possibly AI-generated) — replace with a real consented clinic photo (Jithin)',
    status: STATUS_LIVE,
    note: 'Temporary exception Jithin gave in chat on 8 Dec 2026, until a real consented clinic photo replaces it. Not a claim: answer CHANGE when the new photo is ready.',
  }];
}
/** HOME-INTERACTIVE (9 Dec 2026): the DRAFT rows. Their words are on the home page only while the `homeInteractive` switch is ON (preview
 *  builds); none has an approval record. Listed here so each owner signs off BEFORE the switch is turned on; after the approved rows,
 *  sorted by owner. Plus the decisions that are Jithin's (not words): the AI photo, the shadow exception. */
export const DRAFT_OWNERS = ['Anjana', 'Dr. Rakesh', 'Native reader', 'Nidhin / Anjana', 'Jithin'];
export const STATUS_DRAFT = 'DRAFT – not on the live site: homeInteractive switch OFF (preview builds only); sign off before the switch is turned on';
export function draftRows(claims) {
  const rows = claims.filter((c) => c.when === 'homeInteractive').map((c) => {
    if (c.approved) throw new Error(`${c.id}: a homeInteractive row has an approval record — it is no longer a draft (move it to the approved rows)`);
    if (!DRAFT_OWNERS.includes(c.who)) throw new Error(`${c.id}: owner "${c.who}" is not one of ${DRAFT_OWNERS.join(', ')}`);
    return { id: c.id, pages: '/ (homeInteractive switch ON only)', first: '/', en: c.ml ? '' : c.text, ml: c.ml ? c.text : '', owner: c.who, why: cap(c.why), status: STATUS_DRAFT, note: c.note ?? '' };
  });
  rows.sort((a, b) => DRAFT_OWNERS.indexOf(a.owner) - DRAFT_OWNERS.indexOf(b.owner));
  return rows;
}
export const HOME_INTERACTIVE_DECISIONS = [
  {
    id: 'image-plate-photo',
    pages: '/ (homeInteractive switch ON only)', first: '/', en: 'Plate photo is AI-made (food only)', ml: '', owner: 'Jithin',
    why: 'The home plate photo (Keep eating Kerala food) is AI-made: food only, no person. OK to use it on the site?',
    status: STATUS_DRAFT, note: 'File src/assets/home/smarter-plate.webp (from the demo smarter.webp). The house rule bans AI faces; AI food photos are allowed by the brand guide.',
  },
  {
    id: 'decision-hi-shadow',
    pages: '/ (homeInteractive switch ON only)', first: '/', en: 'Soft shadow under the lifted plate part and the lifted body-map dot', ml: '', owner: 'Jithin',
    why: 'The brand rules say no heavy shadows. The 3D lift (move + soft shadow, only while a part is active) is the exception Jithin gave for these demos. Keep it?',
    status: STATUS_DRAFT, note: 'Shadow: drop-shadow(0 18px 18px 35% ink) + (0 4px 5px 20% ink) on the plate part; (0 10px 10px 35% ink) on the dot. Visitors who ask for less motion get no lift.',
  },
  {
    id: 'decision-hi-malayalam-on-en',
    pages: '/ (homeInteractive switch ON only)', first: '/', en: 'A Malayalam chat card on the English home page', ml: '', owner: 'Jithin',
    why: 'The brand guide says not to mix Malayalam and English in one view (a language toggle instead). This card shows a Malayalam chat on the English page, as the demo does. OK?',
    status: STATUS_DRAFT, note: 'The words are marked lang="ml" and use Noto Sans Malayalam (self-hosted). The malayalam switch (EN / മല toggle) stays OFF.',
  },
];
export const toCsv = (rows) =>
  [COLUMNS.join(','), ...rows.map((r) => [r.id, r.pages, r.en, r.ml, r.owner, r.why, r.status, '', '', r.note].map(cell).join(','))].join('\r\n') + '\r\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dist = path.join(root, 'dist');
  if (!existsSync(dist)) throw new Error('no dist/ — run npm run build first');
  const tracking = path.join(root, 'dist-tracking');
  const whereOff = claimPages(dist);
  const whereOn = existsSync(tracking) ? claimPages(tracking, 'on') : new Map();
  const offLive = new Set(legalPages.filter((l) => !l.onLive).map((l) => `/${l.slug}.html`));
  const rows = [...afterLiveRows(CLAIMS, whereOff, whereOn, offLive), ...imageRows(readFileSync(path.join(dist, 'index.html'), 'utf8')), ...draftRows(CLAIMS), ...HOME_INTERACTIVE_DECISIONS];
  const file = path.join(root, 'docs/confirm/claims-to-review-after-live.csv');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, toCsv(rows));
  const by = Object.fromEntries([...new Set([...OWNERS, ...DRAFT_OWNERS])].map((o) => [o, rows.filter((r) => r.owner === o).length]));
  console.log(`wrote ${file}: ${rows.length} rows`, JSON.stringify(by));
}
