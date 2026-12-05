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

/** health-topic pages (every /ml/ page too): never a page_view; a tap there carries no path and the page type "health-info". Every blog post (/blog/…) counts too. */
export const HEALTH_TOPIC_PATHS = ['/what-we-treat.html', '/weight-care.html', '/programmes.html', '/metabolic-check.html', '/glp1-care.html', '/ml.html'] as const;
export const HEALTH_TOPIC_PREFIXES = ['/blog/', '/ml/'] as const;

/** pages EXCLUDED from every event (Phase 4): no page_view and no tap either — the GLP-1 page and the Malayalam pages
 *  (they show no consent banner: the demo has no Malayalam for it, and an English banner on a Malayalam page would mix
 *  two languages). A tap there is never sent, whatever the visitor chose elsewhere. */
export const EXCLUDED_PATHS = ['/glp1-care.html', '/ml.html'] as const;
export const EXCLUDED_PREFIXES = ['/ml/'] as const;
export const isExcluded = (path: string) => {
  const p = path.split(/[?#]/)[0];
  return (EXCLUDED_PATHS as readonly string[]).includes(p) || EXCLUDED_PREFIXES.some((x) => p.startsWith(x));
};

const clean = (path: string) => path.split(/[?#]/)[0];

export const isHealthTopic = (path: string) => {
  const p = clean(path);
  return (HEALTH_TOPIC_PATHS as readonly string[]).includes(p) || HEALTH_TOPIC_PREFIXES.some((x) => p.startsWith(x));
};

const COMPANY = ['/about.html', '/our-story.html', '/in-the-news.html', '/contact.html'];
const LEGAL = ['/terms.html', '/privacy.html', '/cookies.html', '/refunds.html', '/shipping.html', '/disclaimer.html', '/ai-use.html', '/grievance.html', '/accessibility.html', '/sitemap.html'];

/** a generic type for the page at `path` (clinic slugs = src/content/clinics file names) */
export function pageTypeFor(path: string, clinicSlugs: readonly string[]): PageType {
  const p = clean(path);
  if (p === '/' || p === '/index.html') return 'home';
  if (isHealthTopic(p)) return 'health-info';
  if (p === '/clinics.html') return 'clinics';
  if (p === '/blog.html') return 'blog';
  if (p === '/pricing.html') return 'pricing';
  if (/^\/(doctors|dietitians)(\.html|\/)/.test(p)) return 'people';
  if (COMPANY.includes(p)) return 'company';
  if (LEGAL.includes(p)) return 'legal';
  const slug = /^\/([a-z0-9-]+)\.html$/.exec(p)?.[1];
  if (slug && clinicSlugs.includes(slug)) return 'clinic';
  return 'other';
}

export interface EventInput { path: string; clinic: string; pageType: string }
export type EventPayload = { event: TrackEvent; path?: string; clinic: string; pageType: PageType };

/** the only way to make an event: null when anything is outside the allow-list */
export function buildEvent(name: string, input: EventInput): EventPayload | null {
  if (!(EVENTS as readonly string[]).includes(name)) return null;
  if (isExcluded(input.path)) return null;
  if (!(PAGE_TYPES as readonly string[]).includes(input.pageType)) return null;
  if (!/^[a-z0-9-]+$/.test(input.clinic)) return null;
  const path = clean(input.path);
  if (!/^\/[a-z0-9\-/]*(\.html)?$/.test(path)) return null;
  const health = isHealthTopic(path) || input.pageType === 'health-info';
  if (name === 'page_view' && health) return null;
  // a health-topic path always says "health-info", whatever type the caller passed; the type alone never names the topic
  const out: EventPayload = { event: name as TrackEvent, clinic: input.clinic, pageType: health ? 'health-info' : (input.pageType as PageType) };
  if (!health) out.path = path;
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
