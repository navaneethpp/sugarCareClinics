// The fact catalogue behind docs/confirm/facts-to-confirm.csv and `npm run facts:apply` (FIX-2 Task 8).
// A fact = one thing the live build would show and that Jithin has to confirm. Its VALUE and its CONFIRMED flag stay where they already live
// (src/content/*.json, src/data/site.ts, src/data/videos.ts): this module only READS them and says which are still open. It makes no second copy.
// Each fact covers the go-live guard problems (src/lib/go-live.ts) that confirming it clears — tests/facts.test.ts checks the two lists agree.
// Out of scope on purpose: the draft claims (own approval path, src/data/gated-claims.ts), the lawyer's page reviews (src/data/legal.ts) and the people-name warnings.
import { formatPrice } from './format.ts';
import { placeMapUrl } from './format.ts';
import { gone } from './removed.ts';
import type { Clinic, Programme, Package, News, Post, Backer } from './schemas.ts';

export const GROUPS = ['Prices', 'Clinic addresses', 'Clinic hours', 'Phone and WhatsApp', 'Company facts', 'People names', 'Other'] as const;
export type Group = (typeof GROUPS)[number];
export const ANSWERS = ['OK', 'CHANGE', 'REMOVE FROM SITE', 'NOT SURE'] as const;
export type Answer = (typeof ANSWERS)[number];

/** what a fact is, i.e. how an answer is applied to the data (scripts/facts-io.ts) */
export type Kind =
  | 'clinic-entry' | 'clinic-address' | 'clinic-map'
  | 'programme-entry' | 'programme-price'
  | 'package-entry' | 'package-price' | 'package-separate'
  | 'news-entry' | 'post-entry' | 'post-signoff' | 'backer-entry' | 'backer-logo'
  | 'video-id' | 'video-audio'
  | 'site';

export interface Fact {
  id: string;
  kind: Kind;
  group: Group;
  /** collection + slug (or site / video id) the fact lives in */
  file: string;
  /** for company facts: the key in src/data/site.ts, e.g. "cin" or "refunds.refundWorkingDays" */
  key?: string;
  pages: string;
  what: string;
  value: string;
  source: string;
  /** still blocks a live build until answered */
  open: boolean;
  /** answered "REMOVE FROM SITE" earlier (data has removed: [...]) */
  removed: boolean;
  /** how many guard problems this fact covers while open */
  covers: number;
  canChange: boolean;
  canRemove: boolean;
  note: string;
}

export interface SiteFacts {
  cin: string; gstin: string; registeredOffice: string; pharmacyLicence: string; courtsCity: string;
  grievance: { name: string; email: string; phone: string };
  refunds: { appointmentNoticeHours: string; medicineReturnDays: string; refundWorkingDays: string };
  delivery: { areas: string; time: string; charges: string };
  removed?: readonly string[];
}
export interface VideoRow { id: string; youtubeId: string; title: string; verified: boolean; audioChecked: boolean; removed?: boolean }
export interface FactsInput {
  clinics: Clinic[]; programmes: Programme[]; packages: Package[]; news: News[]; posts: Post[]; backers: Backer[];
  site: SiteFacts;
  /** the videos the pages show (shownVideos() ignores removed ones; here every shown id, removed or not) */
  videos: VideoRow[];
}

const town = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const addressNote = (n: string) => /address/i.test(n);

/** known open questions, carried into the NOTE column (Jithin, 8 Dec) */
const NOTES: Record<string, string> = {
  'clinics/kondotty:address': 'Open question: the sheet says "near Relief Hospital", the site says "Bypass Road". Which one is right?',
  'clinics/calicut:address': 'No English address yet. Answer CHANGE and write it in CORRECT_VALUE.',
  'clinics/tirur:address': 'No English address yet. Answer CHANGE and write it in CORRECT_VALUE.',
  'clinics/kanjirathani:map': 'The link is a Google search, not the clinic\'s place. CHANGE with the place link from Google Maps (Share, copy link).',
  'backers/pedalstart:logo': 'Is PedalStart happy for us to show their logo and a link? OK only if they said yes.',
};
const SIGNOFF = 'OK only when Dr. Rakesh has read this post and signed it off.';
const NO_REMOVE_PACKAGE = 'Cannot be removed: the Metabolic Health Check page is built around it.';

function clinic(c: Clinic): Fact[] {
  const out: Fact[] = [];
  const base = { group: 'Other' as Group, file: `clinics/${c.slug}`, source: c.source, removed: gone(c), canChange: false, canRemove: c.type !== 'online', note: c.type === 'online' ? 'Cannot be removed: the menu and many pages link to online consultation.' : '' };
  const pages = c.ownPage === false ? '/clinics.html' : `/clinics.html, /${c.slug}.html`;
  out.push({ ...base, id: `clinics/${c.slug}:entry`, kind: 'clinic-entry', pages, what: `${c.name} — the clinic entry (name, town, phone line, hours)`, value: c.type === 'online' ? `${c.name} — ${c.tagline || 'online consultation'}` : `${c.name}, ${town(c.town)}`, open: !c.verified && !gone(c), covers: !c.verified ? 1 : 0 });
  if (c.type !== 'clinic') return out;
  const confirmAddr = (c.confirm ?? []).filter(addressNote);
  const addrOpen = !gone(c, 'address') && !gone(c) && (!c.address || c.addressVerified === false || confirmAddr.length > 0);
  out.push({
    ...base, group: 'Clinic addresses', id: `clinics/${c.slug}:address`, kind: 'clinic-address', pages,
    what: `${c.name} clinic — English address`, value: c.address || '(none yet — nothing is shown)', source: c.addressSource || c.source,
    open: addrOpen, removed: gone(c, 'address') || gone(c), canChange: true,
    covers: (!c.address ? 1 : c.addressVerified === false ? 1 : 0) + confirmAddr.length, note: NOTES[`clinics/${c.slug}:address`] ?? '',
  });
  const place = placeMapUrl(c.mapsUrl);
  const mapOpen = !gone(c, 'map') && !gone(c) && (!c.mapsUrl || !place || !c.mapsVerified);
  out.push({
    ...base, group: 'Clinic addresses', id: `clinics/${c.slug}:map`, kind: 'clinic-map', pages,
    what: `${c.name} clinic — "Get directions" map link`, value: c.mapsUrl || '(none yet — no button)', source: c.source,
    open: mapOpen, removed: gone(c, 'map') || gone(c), canChange: true, covers: !c.mapsUrl || !place || !c.mapsVerified ? 1 : 0, note: NOTES[`clinics/${c.slug}:map`] ?? '',
  });
  return out;
}

function programmes(list: Programme[]): Fact[] {
  return list.flatMap((p) => {
    const base = { group: 'Prices' as Group, file: `programmes/${p.slug}`, source: p.source, removed: gone(p), pages: '/index.html, /pricing.html, /programmes.html', canChange: false, canRemove: true, note: '' };
    return [
      { ...base, group: 'Other' as Group, id: `programmes/${p.slug}:entry`, kind: 'programme-entry' as Kind, what: `${p.name} — the programme card (name, summary)`, value: `${p.name} — ${p.summary}`, open: !p.verified && !gone(p), covers: p.verified ? 0 : 1 },
      { ...base, id: `programmes/${p.slug}:price`, kind: 'programme-price' as Kind, what: `${p.name} — price a month`, value: `${formatPrice(p.pricePerMonth.rupees)} a month`, open: !p.pricePerMonth.verified && !gone(p), covers: p.pricePerMonth.verified ? 0 : 1, canChange: true, note: 'REMOVE FROM SITE takes the whole programme off the site.' },
    ];
  });
}

function packages(list: Package[]): Fact[] {
  return list.flatMap((p) => {
    const base = { file: `packages/${p.slug}`, source: p.source, removed: gone(p), pages: '/index.html, /metabolic-check.html, /pricing.html, /programmes.html', canChange: false, canRemove: false, note: NO_REMOVE_PACKAGE };
    const out: Fact[] = [
      { ...base, group: 'Other', id: `packages/${p.slug}:entry`, kind: 'package-entry', what: `${p.name} — the page text`, value: p.name, open: !p.verified && !gone(p), covers: p.verified ? 0 : 1 },
      { ...base, group: 'Prices', id: `packages/${p.slug}:price`, kind: 'package-price', what: `${p.name} — price`, value: formatPrice(p.price.rupees), open: !p.price.verified && !gone(p), covers: p.price.verified ? 0 : 1, canChange: true },
    ];
    if (p.separatePrice) out.push({ ...base, group: 'Prices', id: `packages/${p.slug}:separatePrice`, kind: 'package-separate', what: `${p.name} — the same tests booked one by one`, value: formatPrice(p.separatePrice.rupees), open: !p.separatePrice.verified && !gone(p) && !gone(p, 'separatePrice'), removed: gone(p) || gone(p, 'separatePrice'), covers: p.separatePrice.verified ? 0 : 1, canChange: true, canRemove: true, note: 'REMOVE FROM SITE hides only this "if booked one by one" price.' });
    return out;
  });
}

const news = (list: News[]): Fact[] => list.map((n) => ({
  id: `news/${n.slug}:entry`, kind: 'news-entry', group: 'Other', file: `news/${n.slug}`, pages: '/in-the-news.html, /index.html, /our-story.html', what: `In the news — ${n.outlet}`,
  value: `${n.outlet} (${n.date}) — ${n.summary}`, source: n.source, open: !n.verified && !gone(n), removed: gone(n), covers: n.verified ? 0 : 1, canChange: false, canRemove: true, note: '',
}));

function posts(list: Post[]): Fact[] {
  return list.flatMap((p) => {
    const base = { group: 'Other' as Group, file: `posts/${p.slug}`, pages: `/blog/${p.slug}.html, /blog.html, /index.html, /sitemap.html`, source: p.source, removed: gone(p), canChange: false, canRemove: true };
    return [
      { ...base, id: `posts/${p.slug}:entry`, kind: 'post-entry' as Kind, what: `Blog post — "${p.title}" (the facts in it)`, value: p.title, open: !p.verified && !gone(p), covers: p.verified ? 0 : 1, note: '' },
      { ...base, id: `posts/${p.slug}:signoff`, kind: 'post-signoff' as Kind, what: `Blog post — "${p.title}" signed off by Dr. Rakesh`, value: p.signedOff ? 'signed off' : 'not signed off yet', open: !p.signedOff && !gone(p), covers: p.signedOff ? 0 : 1, note: SIGNOFF },
    ];
  });
}

function backers(list: Backer[]): Fact[] {
  return list.filter((b) => b.kind === 'organisation' || b.consent).flatMap((b) => {
    const base = { group: 'Other' as Group, file: `backers/${b.slug}`, pages: '/about.html, /our-story.html', source: b.source, removed: gone(b), canChange: false, canRemove: true };
    const out: Fact[] = [{ ...base, id: `backers/${b.slug}:entry`, kind: 'backer-entry', what: `Backed by — ${b.name}`, value: b.name + (b.url ? ` (${b.url})` : ''), open: !b.verified && !gone(b), covers: b.verified ? 0 : 1, note: '' }];
    if ((b.confirm ?? []).length) out.push({ ...base, id: `backers/${b.slug}:logo`, kind: 'backer-logo', what: `Backed by — ${b.name}: logo and link`, value: (b.confirm ?? []).join('; '), open: !gone(b), covers: (b.confirm ?? []).length, note: NOTES[`backers/${b.slug}:logo`] ?? '' });
    return out;
  });
}

const videos = (list: VideoRow[]): Fact[] => list.flatMap((v) => {
  const base = { group: 'Other' as Group, file: `videos/${v.id}`, pages: '/index.html, /metabolic-check.html', source: 'demo v16 (30 Nov 2026)', removed: v.removed === true, canChange: false, canRemove: true };
  return [
    { ...base, id: `videos/${v.id}:id`, kind: 'video-id' as Kind, what: `Video "${v.title}" — the YouTube id opens the right video`, value: v.youtubeId, open: !v.verified && !v.removed, covers: v.verified ? 0 : 1, canChange: true, note: 'OK only after opening the video on the SugarCARE YouTube channel and checking it is the right one.' },
    { ...base, id: `videos/${v.id}:audio`, kind: 'video-audio' as Kind, what: `Video "${v.title}" — someone watched it with sound`, value: v.audioChecked ? 'sound checked' : 'sound not checked', open: !v.audioChecked && !v.removed, covers: v.audioChecked ? 0 : 1, note: 'OK only after watching with sound: no cure or reversal claim, nobody shown without consent.' },
  ];
});

/** company facts the live build needs and the site does not have yet (each line is hidden while empty) */
export const SITE_KEYS: { key: string; what: string; pages: string; get: (s: SiteFacts) => string }[] = [
  { key: 'cin', what: 'Company CIN (corporate identity number)', pages: '/terms.html, /privacy.html, footer', get: (s) => s.cin },
  { key: 'gstin', what: 'GSTIN', pages: '/terms.html, footer', get: (s) => s.gstin },
  { key: 'registeredOffice', what: 'Registered office address', pages: '/terms.html, /privacy.html, /contact.html', get: (s) => s.registeredOffice },
  { key: 'pharmacyLicence', what: 'Pharmacy drug licence number', pages: '/shipping.html, /terms.html', get: (s) => s.pharmacyLicence },
  { key: 'grievanceName', what: 'Grievance officer — name', pages: '/grievance.html, /privacy.html', get: (s) => s.grievance.name },
  { key: 'grievanceContact', what: 'Grievance officer — email address (not a phone number)', pages: '/grievance.html, /privacy.html', get: (s) => s.grievance.email || s.grievance.phone },
  { key: 'courtsCity', what: 'City whose courts have jurisdiction (terms)', pages: '/terms.html', get: (s) => s.courtsCity },
  { key: 'refunds.appointmentNoticeHours', what: 'Refunds — hours of notice to cancel an appointment', pages: '/refunds.html', get: (s) => s.refunds.appointmentNoticeHours },
  { key: 'refunds.medicineReturnDays', what: 'Refunds — days to return medicines', pages: '/refunds.html', get: (s) => s.refunds.medicineReturnDays },
  { key: 'refunds.refundWorkingDays', what: 'Refunds — working days to pay a refund', pages: '/refunds.html', get: (s) => s.refunds.refundWorkingDays },
  { key: 'delivery.areas', what: 'Medicine delivery — areas', pages: '/shipping.html', get: (s) => s.delivery.areas },
  { key: 'delivery.time', what: 'Medicine delivery — time', pages: '/shipping.html', get: (s) => s.delivery.time },
  { key: 'delivery.charges', what: 'Medicine delivery — charges', pages: '/shipping.html', get: (s) => s.delivery.charges },
];

const site = (s: SiteFacts): Fact[] => SITE_KEYS.map((k) => {
  const v = k.get(s);
  const removed = !!s.removed?.includes(k.key);
  return { id: `site:${k.key}`, kind: 'site', group: 'Company facts', file: 'site', key: k.key, pages: k.pages, what: k.what, value: v || '(not given yet — the line is hidden)', source: 'not given yet', open: !v && !removed, removed, covers: v ? 0 : 1, canChange: true, canRemove: true, note: k.key === 'grievanceContact' ? 'A phone number is not accepted here: no staff phone numbers on the site.' : 'Nothing to confirm yet: answer CHANGE with the value, or REMOVE FROM SITE.' };
});

/** every fact (open, confirmed or removed), sorted by group then page then id */
export function buildFacts(input: FactsInput): Fact[] {
  const all = [...input.clinics.flatMap(clinic), ...programmes(input.programmes), ...packages(input.packages), ...news(input.news), ...posts(input.posts), ...backers(input.backers), ...videos(input.videos), ...site(input.site)];
  const order = (g: Group) => GROUPS.indexOf(g);
  return all.sort((a, b) => order(a.group) - order(b.group) || a.pages.localeCompare(b.pages) || a.id.localeCompare(b.id));
}
export const openFacts = (facts: Fact[]) => facts.filter((f) => f.open);

// ---------- answers: checks that need no files ----------
export const BANNED = [/\bcure[sd]?\b/i, /\bcuring\b/i, /\breversal\b/i, /\breverse[sd]?\b/i, /\bdiabetes[- ]free\b/i, /\bguarantee[sd]?\b/i, /\bbest\b/i, /\bno\.?\s?1\b/i, /\bnumber\s?(one|1)\b/i];
export const bannedWord = (text: string): string | null => {
  for (const re of BANNED) { const m = text.match(re); if (m) return m[0]; }
  return null;
};
/** "₹1,400", "Rs 1400", "1400" → 1400; null when it is not a whole number of rupees */
export function parseRupees(text: string): number | null {
  const t = text.replace(/[₹,\s]|rs\.?|inr/gi, '');
  if (!/^\d{1,6}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= 100000 ? n : null;
}
export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
export const looksLikePhone = (text: string) => /(?:\+?\d[\d\s-]{8,}\d)/.test(text);

/** normalise an answer typed in a sheet: case, spaces and "REMOVE" / "REMOVE FROM SITE" */
export function normaliseAnswer(raw: string): Answer | null {
  const t = raw.trim().replace(/\s+/g, ' ').toUpperCase();
  if (t === '' || t === 'NOT SURE') return 'NOT SURE';
  if (t === 'OK') return 'OK';
  if (t === 'CHANGE') return 'CHANGE';
  if (t === 'REMOVE FROM SITE') return 'REMOVE FROM SITE';
  return null;
}

// ---------- CSV (RFC 4180: quotes, commas and line breaks inside a cell) ----------
export const CSV_COLUMNS = ['id', 'group', 'pages', 'what', 'value_shown_now', 'where_the_value_came_from', 'JITHIN_ANSWER', 'CORRECT_VALUE', 'NOTE'] as const;
const cell = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
export function toCsv(facts: Fact[]): string {
  const rows = facts.map((f) => [f.id, f.group, f.pages, f.what, f.value, f.source, '', '', f.note]);
  return [CSV_COLUMNS.join(','), ...rows.map((r) => r.map(cell).join(','))].join('\r\n') + '\r\n';
}
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cur = '', quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') { if (src[i + 1] === '"') { cur += '"'; i++; } else quoted = false; } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && src[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some((c) => c !== '')) rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); if (row.some((c) => c !== '')) rows.push(row); }
  return rows;
}
