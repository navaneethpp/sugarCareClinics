// Measuring: THE allow-list (Phase 4, task 4.2). Used by the tracker in the browser, by the build (tap hooks) and by
// tests. Nothing outside this file may decide what is sent.
// - Events: page_view, call_tap, whatsapp_tap. Nothing else.
// - Fields: path (no query string, no hash), clinic (a clinic slug or "site"), pageType (a generic page type).
// - Never a condition, symptom, test, result, programme, blog topic or anything GLP-1: page types are generic, and
//   on a health-topic page no page_view is sent, a tap carries no path, and the page type is always "health-info"
//   (never the topic, never the page's own type).
// The tracker sends NOTHING unless the `tracking` switch is ON, the visitor accepted, and an adapter is registered
// (none ships in Phase 4 — the tool is not chosen yet).

export const EVENTS = ['page_view', 'call_tap', 'whatsapp_tap'] as const;
export type TrackEvent = (typeof EVENTS)[number];
export const FIELDS = ['path', 'clinic', 'pageType'] as const;

export const PAGE_TYPES = ['home', 'clinic', 'clinics', 'health-info', 'blog', 'people', 'company', 'legal', 'pricing', 'other'] as const;
export type PageType = (typeof PAGE_TYPES)[number];

/** One spelling of a page address for every rule below: no query, no hash, lower case, no doubled or trailing slash, no ".html"
 *  ("/GLP1-care.html?x=1", "//weight-care/" and "/weight-care" are all "/weight-care"). */
export const normPath = (path: string): string => {
  const p = path.split(/[?#]/)[0].toLowerCase().replace(/\/{2,}/g, '/').replace(/\.html$/, '').replace(/\/$/, '');
  return p === '' || p === '/index' ? '/' : p;
};

/** health-topic pages: never a page_view; a tap there carries no path and the page type "health-info". Every blog post and
 *  every /ml/ page counts too. (The GLP-1 page is not listed here: it is excluded altogether, see below.) */
export const HEALTH_TOPIC_PATHS = ['/what-we-treat', '/weight-care', '/programmes', '/metabolic-check', '/ml'] as const;
export const HEALTH_TOPIC_PREFIXES = ['/blog/', '/ml/'] as const;

/** pages EXCLUDED from every event: no page_view and no tap either — the Malayalam pages (no consent banner there: the demo
 *  has no Malayalam for it, and an English banner on a Malayalam page would mix two languages) and the 404 page (its
 *  address is whatever the visitor typed). The GLP-1 page is excluded too, but only the build knows its address
 *  (`extra`, src/lib/excluded.ts): nothing about a switch that is OFF may be written in the shipped tracker. */
export const EXCLUDED_PATHS = ['/ml', '/404'] as const;
export const EXCLUDED_PREFIXES = ['/ml/'] as const;
export const isExcluded = (path: string, extra: readonly string[] = []) => {
  const p = normPath(path);
  return (EXCLUDED_PATHS as readonly string[]).includes(p) || EXCLUDED_PREFIXES.some((x) => p.startsWith(x)) || extra.map(normPath).includes(p);
};

export const isHealthTopic = (path: string) => {
  const p = normPath(path);
  return (HEALTH_TOPIC_PATHS as readonly string[]).includes(p) || HEALTH_TOPIC_PREFIXES.some((x) => p.startsWith(x));
};

const COMPANY = ['/about', '/our-story', '/in-the-news', '/contact'];
const LEGAL = ['/terms', '/privacy', '/cookies', '/refunds', '/shipping', '/disclaimer', '/ai-use', '/grievance', '/accessibility', '/sitemap'];

/** a generic type for the page at `path` (clinic slugs = src/content/clinics file names) */
export function pageTypeFor(path: string, clinicSlugs: readonly string[]): PageType {
  const p = normPath(path);
  if (p === '/') return 'home';
  if (isHealthTopic(p)) return 'health-info';
  if (p === '/clinics') return 'clinics';
  if (p === '/blog') return 'blog';
  if (p === '/pricing') return 'pricing';
  if (/^\/(doctors|dietitians)(\/|$)/.test(p)) return 'people';
  if (COMPANY.includes(p)) return 'company';
  if (LEGAL.includes(p)) return 'legal';
  const slug = /^\/([a-z0-9-]+)$/.exec(p)?.[1];
  if (slug && clinicSlugs.includes(slug)) return 'clinic';
  return 'other';
}

export interface EventInput { path: string; clinic: string; pageType: string }
export type EventPayload = { event: TrackEvent; path?: string; clinic: string; pageType: PageType };

/** the only way to make an event: null when anything is outside the allow-list. `extra` = more excluded pages (the build knows
 *  the GLP-1 page's address, the shipped tracker does not). A page of an unknown type ("other": whatever address the
 *  visitor reached) never sends its path, because the path could be anything. */
export function buildEvent(name: string, input: EventInput, extra: readonly string[] = []): EventPayload | null {
  if (!(EVENTS as readonly string[]).includes(name)) return null;
  if (isExcluded(input.path, extra)) return null;
  if (!(PAGE_TYPES as readonly string[]).includes(input.pageType)) return null;
  if (!/^[a-z0-9-]+$/.test(input.clinic)) return null;
  const path = input.path.split(/[?#]/)[0];
  if (!/^\/[a-z0-9\-/]*(\.html)?$/.test(path)) return null;
  const health = isHealthTopic(path) || input.pageType === 'health-info';
  if (name === 'page_view' && health) return null;
  // a health-topic path always says "health-info", whatever type the caller passed; the type alone never names the topic
  const type = health ? 'health-info' : (input.pageType as PageType);
  const out: EventPayload = { event: name as TrackEvent, clinic: input.clinic, pageType: type };
  if (!health && type !== 'other') out.path = path;
  return out;
}

// ---- the visitor's choice (localStorage) ----
export const CONSENT = { key: 'sc-consent', months: 6 } as const;
export type Choice = 'accepted' | 'rejected';

export const choiceRecord = (choice: Choice, now: number, version: string) =>
  JSON.stringify({ choice, date: new Date(now).toISOString(), version });

/** the stored choice, or null: missing, unreadable, another policy version, or older than 6 months */
export function readChoice(raw: string | null, now: number, version: string): Choice | null {
  if (!raw) return null;
  let r: unknown;
  try { r = JSON.parse(raw); } catch { return null; }
  if (!r || typeof r !== 'object') return null;
  const { choice, date, version: v } = r as Record<string, unknown>;
  if (choice !== 'accepted' && choice !== 'rejected') return null;
  if (v !== version || typeof date !== 'string') return null;
  const t = Date.parse(date);
  if (Number.isNaN(t) || t > now) return null;
  const until = new Date(t);
  until.setUTCMonth(until.getUTCMonth() + CONSENT.months);
  return now < until.getTime() ? choice : null;
}
