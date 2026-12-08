// Data schemas for src/content/* — used by Astro (content.config.ts), by the build-time
// validator (scripts/validate-data.ts) and by tests. One place for every data rule.
import { z } from 'astro/zod';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { headerNav, footerColumns } from '../data/nav.ts';
import { videos } from '../data/videos.ts';
import { claimGroups } from '../data/gated-claims.ts';

// ---- building blocks ----
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug: lower-case words joined by "-"');
/** 10-digit Indian mobile or landline (STD code + number), digits only; formatted by src/lib/format.ts */
export const phone = z.string().regex(/^[1-9]\d{9}$/, 'phone: 10 digits, digits only (no +91, spaces or leading 0)');
/** whole rupees */
export const price = z.number().int('price: whole rupees (integer)').nonnegative('price: 0 or more');
/** true only for a real calendar date (Date.parse would roll 31 Feb over to 3 Mar) */
const realDate = (y: number, m: number, d = 1) => {
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date: YYYY-MM-DD')
  .refine((s) => realDate(...(s.split('-').map(Number) as [number, number, number])), 'date: not a real date');
const text = z.string().trim().min(1, 'required');
const httpsUrl = z.url().refine((u) => u.startsWith('https://'), 'url: must start with https://');
/** where the fact came from, when someone last checked it, and whether it was checked against DM Pro /
 *  the Google profile (false until someone has). The go-live guard refuses a live build with unverified facts. */
const provenance = {
  source: z.string().trim().min(3, 'source: say where this fact came from'),
  checkedOn: isoDate,
  verified: z.boolean().default(false),
  /** items still to CONFIRM even when the entry is verified (each one blocks go-live while shown) */
  confirm: z.array(z.string().trim().min(1, 'confirm: empty note')).default([]),
  /** remarks on data that IS verified (e.g. "Jithin to confirm the exact time") — listed, never block go-live */
  notes: z.array(z.string().trim().min(1, 'notes: empty note')).default([]),
};
/** Jithin's "REMOVE FROM SITE" answers (docs/confirm, `npm run facts:apply`): "entry" = the whole item is left out of the site;
 *  clinics also "address" / "map", packages "separatePrice". A removed fact no longer blocks a live build (src/lib/removed.ts). */
const removable = { removed: z.array(z.enum(['entry', 'address', 'map', 'separatePrice'])).default([]) };
/** a price: whole rupees + its own verified flag */
export const priceField = z.object({ rupees: price, verified: z.boolean().default(false) }).strict();

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'hours: time as HH:MM (24 h)');
const slot = z.object({ open: time, close: time }).strict().refine((s) => s.open < s.close, 'hours: close must be after open');
export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Day = (typeof DAYS)[number];
/** slots in time order and not overlapping */
const daySlots = z.array(slot).refine(
  (list) => list.every((s, i) => i === 0 || list[i - 1].close <= s.open),
  'hours: slots must be in time order and must not overlap',
);
const week = z.object(Object.fromEntries(DAYS.map((d) => [d, daySlots])) as Record<Day, typeof daySlots>).strict();
const uniqueSlugs = z.array(slug).refine((a) => new Set(a).size === a.length, 'listed twice');

// ---- collections ----
export const clinicSchema = z
  .object({
    /** = live address: "calicut" → /calicut.html */
    slug,
    name: text,
    town: text,
    /** online consultation is a clinic with type "online" */
    type: z.enum(['clinic', 'online']).default('clinic'),
    /** for online consultation: the line shown instead of an address ("Video consultation from anywhere") */
    tagline: z.string().trim().default(''),
    /** English address, shown on the card and the clinic page; empty = not known yet (nothing shown); required
     *  before go-live. English only: Malayalam never reaches an English page (follow-up, 4 Dec 2026) */
    address: z.string().trim().default('').refine((a) => !/[\u0D00-\u0D7F]/.test(a), 'address: English only (Malayalam goes in addressMl)'),
    /** where the English address came from when it is not from the entry's own source (e.g. "demo-v16 (30 Nov 2026)") */
    addressSource: z.string().trim().default(''),
    /** false = the English address is not checked yet (blocks go-live) even if the rest of the entry is verified */
    addressVerified: z.boolean().default(true),
    /** the address in Malayalam as given (sheet); NOT shown while the Malayalam switch is OFF */
    addressMl: z.string().trim().default('').refine((a) => !a || /[\u0D00-\u0D7F]/.test(a), 'addressMl: Malayalam only'),
    /** left out = not known yet ("Get directions" hidden); required before go-live */
    mapsUrl: httpsUrl.optional(),
    /** true only after someone has tapped the map link and checked it lands on this clinic */
    mapsVerified: z.boolean().default(false),
    /** clinic's own number if it has one; otherwise the booking line is used */
    phone: phone.optional(),
    /** clinic OPENING hours — not known yet (the sheet gives doctor timings only); not shown on pages */
    openingHours: week.optional(),
    doctors: uniqueSlugs.default([]),
    /** doctor timings at this clinic: doctor slug → week. Shown merged as "Consultation hours", without names
     *  unless that doctor has consent. Empty = not known (pages then say "Timings: call …", never "Closed"). */
    doctorHours: z.record(slug, week.partial()).default({}),
    /** consultation hours given for the clinic as a whole (no doctor listed there, e.g. Kanjirathani); merged
     *  with doctorHours into the "Consultation hours" shown */
    consultationHours: week.partial().optional(),
    /** those clinic-level hours were checked (Jithin) even though the rest of the entry is still demo data */
    hoursVerified: z.boolean().default(false),
    dietitians: uniqueSlugs.default([]),
    /** false = card on the clinics list but no page of its own (e.g. an address the live site no longer has) */
    ownPage: z.boolean().default(true),
    /** position in lists (demo order); lower first */
    order: z.number().int().nonnegative().default(999),
    ...removable,
    ...provenance,
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.type === 'online' && c.address) ctx.addIssue({ code: 'custom', path: ['address'], message: 'address: online consultation has no street address (use tagline)' });
  });

const personFields = {
  slug,
  name: text,
  role: text,
  qualifications: z.string().trim().default(''),
  registrationNo: z.string().trim().default(''),
  /** site path of a consented photo, e.g. /img/doctors/x.jpg */
  // our own site path only: no "//other-host", no ".."
  photo: z.string().regex(/^\/(?!\/)(?!.*\.\.)[\w/.-]+\.(jpe?g|png|webp|avif)$/i, 'photo: site path to a .jpg/.png/.webp/.avif on this site').optional(),
  languages: z.array(text).default([]),
  /** days and times they see patients, e.g. "Mon, Thu 10 am – 1 pm" (empty = not known) */
  days: z.string().trim().default(''),
  /** short "about" text (from the demo / approved by Dr. Rakesh); empty = not shown */
  about: z.string().trim().default(''),
  /** why the FULL NAME is not confirmed yet (e.g. sheet vs demo); empty = confirmed. A live build prints a
   *  warning listing these (Jithin, 3 Dec 2026: keep the names we have, warn before go-live) — never a failure */
  nameCheck: z.string().trim().default(''),
  /** page and card are shown ONLY when true (written consent on file) */
  consent: z.boolean().default(false),
  /** position in lists (demo order); lower first */
  order: z.number().int().nonnegative().default(999),
  /** ["entry"] = retired: never built, listed or counted (src/lib/removed.ts), file kept (FIX-2 follow-up 5) */
  ...removable,
  ...provenance,
};
export const doctorSchema = z.object(personFields).strict();
export const dietitianSchema = z.object(personFields).strict();

export const programmeSchema = z
  .object({
    slug,
    /** card heading, e.g. "Diabetes Control Programme" */
    name: text,
    /** name on the pricing page, e.g. "Diabetes Remission and Early Management Programme" */
    fullName: text,
    pricePerMonth: priceField,
    recommendedMonths: z.number().int().positive().optional(),
    summary: text,
    /** small tag on the card (demo: "Most chosen") — a claim: listed for review */
    badge: z.string().trim().optional(),
    ...removable,
    ...provenance,
  })
  .strict();

/** one-off packages, e.g. the Metabolic Health Check */
export const packageSchema = z
  .object({
    slug,
    name: text,
    price: priceField,
    /** what the same tests and consultation cost when booked one by one */
    separatePrice: priceField.optional(),
    /** "Prices as on …" line */
    pricesAsOn: isoDate,
    ...removable,
    ...provenance,
  })
  .strict();

export const newsSchema = z
  .object({
    slug,
    outlet: text,
    /** YYYY-MM or YYYY-MM-DD */
    date: z
      .string()
      .regex(/^\d{4}-\d{2}(-\d{2})?$/, 'date: YYYY-MM or YYYY-MM-DD')
      .refine((s) => realDate(...(s.split('-').map(Number) as [number, number, number?])), 'date: not a real date'),
    kind: text,
    /** our own one-line summary */
    summary: text,
    url: httpsUrl,
    /** demo order, used when two items have the same date (lists are newest first) */
    order: z.number().int().nonnegative().default(999),
    /** one of the items in the home and Our Story strips (demo: 6) */
    featured: z.boolean().default(false),
    ...removable,
    ...provenance,
  })
  .strict();

/** people behind the company (Our Story team). Shown ONLY with consent. A doctor on the team reuses the doctor
 *  entry (name and consent come from it); others carry their own name and consent. `verified` covers name + title. */
export const teamSchema = z
  .object({
    slug,
    /** doctor slug: name and consent are read from src/content/doctors */
    doctor: slug.optional(),
    name: z.string().trim().default(''),
    /** title exactly as the demo gives it */
    title: text,
    consent: z.boolean().default(false),
    order: z.number().int().nonnegative().default(999),
    ...provenance,
  })
  .strict()
  .superRefine((t, ctx) => {
    if (t.doctor && (t.name || t.consent)) ctx.addIssue({ code: 'custom', path: ['doctor'], message: 'doctor: name and consent come from the doctor entry — leave name and consent out' });
    if (!t.doctor && !t.name) ctx.addIssue({ code: 'custom', path: ['name'], message: 'name: required (or give a doctor slug)' });
  });

/** "Backed by": an organisation (shown, with its self-hosted logo and https link) or a person (shown only with consent) */
export const backerSchema = z
  .object({
    slug,
    name: text,
    kind: z.enum(['organisation', 'person']),
    /** a person's title, e.g. their company role; empty = not shown */
    title: z.string().trim().default(''),
    url: httpsUrl.optional(),
    /** our own copy of the logo, e.g. /img/backers/pedalstart.png (never hot-linked) */
    logo: z.string().regex(/^\/img\/[\w/.-]+\.(png|svg|webp)$/, 'logo: site path under /img/').optional(),
    /** text the logo stands for (alt) */
    logoAlt: z.string().trim().default(''),
    /** people only: shown ONLY when true */
    consent: z.boolean().default(false),
    order: z.number().int().nonnegative().default(999),
    ...removable,
    ...provenance,
  })
  .strict()
  .superRefine((b, ctx) => {
    if (b.logo && !b.logoAlt) ctx.addIssue({ code: 'custom', path: ['logoAlt'], message: 'logoAlt: required with a logo' });
    if (b.kind === 'organisation' && b.consent) ctx.addIssue({ code: 'custom', path: ['consent'], message: 'consent: for people only' });
  });

/** a blog post body block; inline text may use **bold** only (src/lib/inline.ts); links go in a `links` block (44 px rows) */
/** a heading or list that belongs to a draft claim group (src/data/gated-claims.ts claimGroups): built only while every claim in the group is approved (or in the SHOW_DRAFT_CLAIMS=1 review build) */
const claimGroup = z.enum(Object.keys(claimGroups) as [keyof typeof claimGroups, ...(keyof typeof claimGroups)[]]);
const block = z.union([
  z.object({ p: text }).strict(),
  z.object({ h2: text, claim: claimGroup.optional() }).strict(),
  z.object({ ul: z.array(text).min(1) }).strict(),
  /** the lines of a draft claim group as a list (the words live in src/data/gated-claims.ts, once); built only while the group is approved */
  z.object({ claimList: claimGroup }).strict(),
  /** a click-to-play video: an id from src/data/videos.ts */
  z.object({ video: slug }).strict(),
  /** a row of links to pages on this site (shown as 44px taps, never inside a sentence) */
  z.object({ links: z.array(z.object({ label: text, href: z.string().regex(/^\/[a-z0-9/-]*\.html(#[a-z0-9-]+)?$/, 'href: a page on this site, e.g. /clinics.html') }).strict()).min(1) }).strict(),
]);

/** blog posts (/blog/<slug>.html). Author is always "SugarCARE care team". A live build needs signedOff (Dr. Rakesh). */
export const postSchema = z
  .object({
    slug,
    title: text,
    description: text,
    /** small label above the title on cards (demo: "Beyond sugar") */
    kicker: z.string().trim().default(''),
    /** empty = not known (no date shown, none in JSON-LD) */
    datePublished: z.union([isoDate, z.literal('')]).default(''),
    /** doctor or dietitian slug; their name is shown only with their consent */
    reviewedBy: z.union([slug, z.literal('')]).default(''),
    reviewedOn: z.union([isoDate, z.literal('')]).default(''),
    /** Dr. Rakesh has read and signed off the whole post */
    signedOff: z.boolean().default(false),
    body: z.array(block).min(1),
    order: z.number().int().nonnegative().default(999),
    ...removable,
    ...provenance,
  })
  .strict();

export const SCHEMAS = {
  clinics: clinicSchema,
  doctors: doctorSchema,
  dietitians: dietitianSchema,
  programmes: programmeSchema,
  packages: packageSchema,
  news: newsSchema,
  team: teamSchema,
  backers: backerSchema,
  posts: postSchema,
} as const;
export type CollectionName = keyof typeof SCHEMAS;
export type Clinic = z.infer<typeof clinicSchema>;
export type Doctor = z.infer<typeof doctorSchema>;
export type Dietitian = z.infer<typeof dietitianSchema>;
export type Programme = z.infer<typeof programmeSchema>;
export type News = z.infer<typeof newsSchema>;
export type Package = z.infer<typeof packageSchema>;
export type TeamMember = z.infer<typeof teamSchema>;
export type Backer = z.infer<typeof backerSchema>;
export type Post = z.infer<typeof postSchema>;
export type PostBlock = z.infer<typeof block>;

type RawEntry = { file: string; data: unknown };
export type RawData = Record<CollectionName, RawEntry[]>;

/** Read <root>/<collection>/*.json (missing folders = empty). */
export function loadDir(root: string): RawData {
  const out = {} as RawData;
  for (const name of Object.keys(SCHEMAS) as CollectionName[]) {
    const dir = path.join(root, name);
    out[name] = existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith('.json'))
          .sort()
          .map((f) => {
            const file = `${name}/${f}`;
            try {
              return { file, data: JSON.parse(readFileSync(path.join(dir, f), 'utf8')) };
            } catch (e) {
              return { file, data: { __parseError: (e as Error).message } };
            }
          })
      : [];
  }
  return out;
}

/** Page names a clinic slug may not take (a clinic page lives at /<slug>.html, next to these). */
export const RESERVED_SLUGS = new Set([
  'index', '404', 'components', 'robots', 'sitemap', 'sitemap-index', 'sitemap-0', 'doctors', 'dietitians', 'news', 'blog',
  ...[...headerNav, ...footerColumns.flatMap((c) => c.links)].filter((l) => !l.clinicPage).map((l) => l.href.replace(/^\//, '').replace(/\.html.*$/, '')),
]);

/** Field rules + slug = file name + unique slugs + reserved names + references that must exist. */
export function validateData(raw: RawData) {
  const errors: string[] = [];
  const data = { clinics: [] as Clinic[], doctors: [] as Doctor[], dietitians: [] as Dietitian[], programmes: [] as Programme[], packages: [] as Package[], news: [] as News[], team: [] as TeamMember[], backers: [] as Backer[], posts: [] as Post[] };
  for (const name of Object.keys(SCHEMAS) as CollectionName[]) {
    const seen = new Map<string, string>();
    for (const { file, data: d } of raw[name]) {
      if (d && typeof d === 'object' && '__parseError' in d) {
        errors.push(`${file}: not valid JSON (${(d as { __parseError: string }).__parseError})`);
        continue;
      }
      const r = SCHEMAS[name].safeParse(d);
      if (!r.success) {
        for (const issue of r.error.issues) {
          const where = issue.path.length ? issue.path.join('.') : '(entry)';
          const extra = issue.code === 'unrecognized_keys' ? ` ${(issue as { keys: string[] }).keys.join(', ')}` : '';
          errors.push(`${file}: ${where}: ${issue.message}${extra}`);
        }
        continue;
      }
      const entry = r.data as { slug: string };
      if (path.basename(file) !== `${entry.slug}.json`) errors.push(`${file}: file name must be the slug ("${entry.slug}.json")`);
      if (name === 'clinics' && RESERVED_SLUGS.has(entry.slug)) errors.push(`${file}: slug "${entry.slug}" is reserved (a site page already uses /${entry.slug}.html)`);
      if (seen.has(entry.slug)) errors.push(`${file}: duplicate slug "${entry.slug}" (also in ${seen.get(entry.slug)})`);
      else seen.set(entry.slug, file);
      (data[name] as unknown[]).push(entry);
    }
  }
  const doctorSlugs = new Set(data.doctors.map((d) => d.slug));
  const dietitianSlugs = new Set(data.dietitians.map((d) => d.slug));
  for (const c of data.clinics) {
    for (const s of c.doctors) if (!doctorSlugs.has(s)) errors.push(`clinics/${c.slug}: unknown doctor "${s}"`);
    for (const s of c.dietitians) if (!dietitianSlugs.has(s)) errors.push(`clinics/${c.slug}: unknown dietitian "${s}"`);
    for (const s of Object.keys(c.doctorHours)) if (!c.doctors.includes(s)) errors.push(`clinics/${c.slug}: timings for "${s}", who is not listed at this clinic`);
  }
  for (const t of data.team) if (t.doctor && !doctorSlugs.has(t.doctor)) errors.push(`team/${t.slug}: unknown doctor "${t.doctor}"`);
  for (const p of data.posts) if (p.reviewedBy && !doctorSlugs.has(p.reviewedBy) && !dietitianSlugs.has(p.reviewedBy)) errors.push(`posts/${p.slug}: reviewedBy "${p.reviewedBy}" is not a doctor or dietitian`);
  // a post's video block must name a video that exists (otherwise the page build fails later without saying which post)
  const videoIds = new Set(videos.map((v) => v.id));
  for (const p of data.posts) for (const b of p.body) if ('video' in b && !videoIds.has(b.video)) errors.push(`posts/${p.slug}: video "${b.video}" is not in src/data/videos.ts`);
  return { errors, data };
}
