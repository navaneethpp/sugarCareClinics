// JSON-LD helpers. Only fields with real values are output: empty strings / arrays are dropped.
// Never ratings or reviews (no AggregateRating, review, reviewRating) — assertNoEmptyOrRatings guards it.
// Pure functions: facts are passed in (from src/data), nothing is invented here.

import { placeMapUrl } from './format.ts';
import { AUTHOR } from './blog.ts';

type Json = Record<string, any>;

interface SiteFacts {
  brand: string;
  legalName: string;
  alternateNames: readonly string[];
  url: string;
  logo: string;
  call: { digits: string };
  social: readonly { name: string; url: string }[];
}

const CONTEXT = 'https://schema.org';
const DAYS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' } as const;
type Day = keyof typeof DAYS;

const abs = (site: SiteFacts, p: string) => new URL(p, site.url.endsWith('/') ? site.url : `${site.url}/`).href;
const phone = (digits: string) => (digits ? `+91-${digits}` : '');

/** Remove empty values recursively ('' , [], {}, null, undefined). Keeps 0 and false. */
export function clean<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((v) => clean(v)).filter((v) => !isEmpty(v)) as T;
  }
  if (value && typeof value === 'object') {
    const out: Json = {};
    for (const [k, v] of Object.entries(value)) {
      const c = clean(v);
      if (!isEmpty(c)) out[k] = c;
    }
    return out as T;
  }
  return value;
}
function isEmpty(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.keys(v as object).length === 0;
  return false;
}

// ratings and reviews are never published (keys or types); lastReviewed / reviewedBy are fine
const FORBIDDEN_KEYS = /^(aggregateRating|review|reviews|reviewRating|rating|ratingValue|bestRating|worstRating|ratingCount|reviewCount)$/i;
const FORBIDDEN_TYPES = /^(AggregateRating|Rating|Review|EmployerAggregateRating|CriticReview|UserReview)$/;
/** Throws if a block has an empty value or any rating/review field or type. Used by Seo before output. */
export function assertNoEmptyOrRatings(block: unknown, where = '$'): void {
  if (Array.isArray(block)) return block.forEach((b, i) => assertNoEmptyOrRatings(b, `${where}[${i}]`));
  if (block && typeof block === 'object') {
    for (const [k, v] of Object.entries(block)) {
      if (FORBIDDEN_KEYS.test(k)) throw new Error(`JSON-LD must not contain ratings or reviews: ${where}.${k}`);
      if (k === '@type' && typeof v === 'string' && FORBIDDEN_TYPES.test(v)) throw new Error(`JSON-LD must not contain ratings or reviews: ${where} is a ${v}`);
      if (isEmpty(v)) throw new Error(`JSON-LD has an empty value at ${where}.${k}`);
      assertNoEmptyOrRatings(v, `${where}.${k}`);
    }
  }
}

export function organization(site: SiteFacts): Json {
  return clean({
    '@context': CONTEXT,
    '@type': 'MedicalOrganization',
    name: site.brand,
    legalName: site.legalName,
    alternateName: [...site.alternateNames],
    url: abs(site, '/'),
    logo: abs(site, site.logo),
    telephone: phone(site.call.digits),
    sameAs: site.social.map((s) => s.url),
  });
}

interface ClinicFacts {
  name: string;
  town: string;
  slug: string;
  type: 'clinic' | 'online';
  address?: string;
  mapsUrl?: string;
  phone?: string;
  /** clinic opening hours (not doctors' consultation hours) */
  openingHours?: Partial<Record<Day, { open: string; close: string }[]>>;
}

/** The ONE public name of a clinic, used by its page h1 and its MedicalClinic block (NAP: same name everywhere):
 *  "SugarCARE Kondotty"; the online service keeps its own name. Exact Google profile names: to confirm. */
export function clinicDisplayName(c: { name: string; town: string; type?: string }): string {
  return c.type === 'online' ? c.name : `SugarCARE ${c.town}`;
}

export function medicalClinic(c: ClinicFacts, site: SiteFacts): Json {
  // clinic OPENING hours only — doctors' consultation hours are not opening hours (none known yet → left out)
  const hours = Object.entries(c.openingHours ?? {}).flatMap(([d, slots]) =>
    (slots ?? []).map((s) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAYS[d as Day]}`,
      opens: s.open,
      closes: s.close,
    })),
  );
  return clean({
    '@context': CONTEXT,
    '@type': 'MedicalClinic',
    name: clinicDisplayName(c),
    url: abs(site, `/${c.slug}.html`),
    telephone: phone(c.phone || site.call.digits),
    address: c.type === 'online' ? undefined : {
      '@type': 'PostalAddress',
      streetAddress: c.address,
      addressLocality: c.town,
      addressRegion: 'Kerala',
      addressCountry: 'IN',
    },
    hasMap: placeMapUrl(c.mapsUrl) || undefined, // never a search link
    openingHoursSpecification: hours,
    parentOrganization: { '@type': 'MedicalOrganization', name: site.brand },
  });
}

interface PersonFacts {
  name: string;
  slug: string;
  role?: string;
  qualifications?: string;
}

export function physician(d: PersonFacts, site: SiteFacts): Json {
  return clean({
    '@context': CONTEXT,
    '@type': 'Physician',
    name: d.name,
    url: abs(site, `/doctors/${d.slug}.html`),
    jobTitle: d.role,
    hasCredential: d.qualifications,
    worksFor: { '@type': 'MedicalOrganization', name: site.brand },
  });
}

export function faqPage(items: { q: string; a: string }[]): Json {
  return clean({
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  });
}

/** a blog post. Author: always the care team (an Organization, never a person). Empty date → left out. */
export function article(a: { headline: string; description: string; url: string; datePublished: string; dateModified?: string }, site: SiteFacts): Json {
  return clean({
    '@context': CONTEXT,
    '@type': 'Article',
    headline: a.headline,
    description: a.description,
    url: abs(site, a.url),
    datePublished: a.datePublished || undefined,
    dateModified: a.dateModified || undefined,
    author: { '@type': 'Organization', name: AUTHOR },
    publisher: { '@type': 'MedicalOrganization', name: site.brand },
  });
}

export function breadcrumbList(items: { name: string; path: string }[], site: SiteFacts): Json {
  return clean({
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((i, n) => ({
      '@type': 'ListItem',
      position: n + 1,
      name: i.name,
      item: abs(site, i.path),
    })),
  });
}
