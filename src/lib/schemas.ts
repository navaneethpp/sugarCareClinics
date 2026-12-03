// Data schemas for src/content/* — used by Astro (content.config.ts), by the build-time
// validator (scripts/validate-data.ts) and by tests. One place for every data rule.
import { z } from 'astro/zod';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { headerNav, footerColumns } from '../data/nav.ts';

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
/** where the fact came from, and when someone last checked it */
const provenance = {
  source: z.string().trim().min(3, 'source: say where this fact came from'),
  checkedOn: isoDate,
};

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
    address: z.string().trim().default(''),
    mapsUrl: httpsUrl.optional(),
    /** clinic's own number if it has one; otherwise the booking line is used */
    phone: phone.optional(),
    hours: week,
    doctors: uniqueSlugs.default([]),
    dietitians: uniqueSlugs.default([]),
    ...provenance,
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.type === 'clinic' && !c.address) ctx.addIssue({ code: 'custom', path: ['address'], message: 'address: required for a clinic' });
    if (c.type === 'clinic' && !c.mapsUrl) ctx.addIssue({ code: 'custom', path: ['mapsUrl'], message: 'mapsUrl: required for a clinic' });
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
  /** page and card are shown ONLY when true (written consent on file) */
  consent: z.boolean().default(false),
  ...provenance,
};
export const doctorSchema = z.object(personFields).strict();
export const dietitianSchema = z.object(personFields).strict();

export const programmeSchema = z
  .object({
    slug,
    name: text,
    pricePerMonth: price,
    recommendedMonths: z.number().int().positive().optional(),
    summary: text,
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
    ...provenance,
  })
  .strict();

export const SCHEMAS = {
  clinics: clinicSchema,
  doctors: doctorSchema,
  dietitians: dietitianSchema,
  programmes: programmeSchema,
  news: newsSchema,
} as const;
export type CollectionName = keyof typeof SCHEMAS;
export type Clinic = z.infer<typeof clinicSchema>;
export type Doctor = z.infer<typeof doctorSchema>;
export type Dietitian = z.infer<typeof dietitianSchema>;
export type Programme = z.infer<typeof programmeSchema>;
export type News = z.infer<typeof newsSchema>;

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
  'index', '404', 'components', 'robots', 'sitemap', 'sitemap-index', 'sitemap-0', 'doctors', 'dietitians', 'news',
  ...[...headerNav, ...footerColumns.flatMap((c) => c.links)].map((l) => l.href.replace(/^\//, '').replace(/\.html.*$/, '')),
]);

/** Field rules + slug = file name + unique slugs + reserved names + references that must exist. */
export function validateData(raw: RawData) {
  const errors: string[] = [];
  const data = { clinics: [] as Clinic[], doctors: [] as Doctor[], dietitians: [] as Dietitian[], programmes: [] as Programme[], news: [] as News[] };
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
  }
  return { errors, data };
}
