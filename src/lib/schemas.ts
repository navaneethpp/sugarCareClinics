// Data schemas for src/content/* — used by Astro (content.config.ts), by the build-time
// validator (scripts/validate-data.ts) and by tests. One place for every data rule.
import { z } from 'astro/zod';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

// ---- building blocks ----
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug: lower-case words joined by "-"');
/** 10-digit Indian mobile or landline (STD code + number), digits only; formatted by src/lib/format.ts */
export const phone = z.string().regex(/^[1-9]\d{9}$/, 'phone: 10 digits, digits only (no +91, spaces or leading 0)');
/** whole rupees */
export const price = z.number().int('price: whole rupees (integer)').nonnegative('price: 0 or more');
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date: YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'date: not a real date');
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
const week = z.object(Object.fromEntries(DAYS.map((d) => [d, z.array(slot)])) as Record<Day, z.ZodArray<typeof slot>>).strict();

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
    doctors: z.array(slug).default([]),
    dietitians: z.array(slug).default([]),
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
  photo: z.string().regex(/^\/[\w/.-]+\.(jpe?g|png|webp|avif)$/i, 'photo: site path to a .jpg/.png/.webp/.avif').optional(),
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
    date: z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, 'date: YYYY-MM or YYYY-MM-DD'),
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

/** Field rules + unique slugs + references that must exist. */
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
