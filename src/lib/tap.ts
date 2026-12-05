// Tap hooks (Phase 4, task 4.2): with the `tracking` switch ON, every Call and WhatsApp link carries data-track ("call" | "whatsapp"), data-clinic
// (the clinic's slug, or "site") and data-page-type. Plain data attributes: they do nothing unless the tracker runs
// (switch ON + visitor accepted + an adapter registered). Usage: <a href={h} {...tap(Astro.url, h)}>
import { pageTypeFor } from './track-events';
import { excludedHere } from './excluded';
import { trackingOn } from './tracking';

// clinic slugs = the file names in src/content/clinics (the data check enforces slug = file name)
const clinicSlugs = Object.keys(import.meta.glob('../content/clinics/*.json')).map((f) => f.split('/').pop()!.replace(/\.json$/, ''));

export const pageType = (url: URL) => pageTypeFor(url.pathname, clinicSlugs);

/** the hook attributes for a link to `href`; {} for any other link, and on a page excluded from every event (GLP-1, /ml/) */
export function tap(url: URL, href: string, clinic = 'site'): Record<string, string> {
  const kind = href.startsWith('tel:') ? 'call' : /^https:\/\/wa\.me\//.test(href) ? 'whatsapp' : null;
  if (!trackingOn || !kind || excludedHere(url.pathname)) return {};
  return { 'data-track': kind, 'data-clinic': clinic, 'data-page-type': pageType(url) };
}
