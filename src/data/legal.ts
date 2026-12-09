// Legal and information pages (Phase 3, from demo v16's legal text). Every legal page is a DRAFT until the lawyer
// reviews it: legalReviewed stays false until then, and a live build (PUBLIC_SITE_LIVE=true) fails while any is false.
// lastUpdated = the day this page's text last changed (shown as "Last updated: …").

export interface LegalPage {
  slug: string;
  /** has a live version at this same address on the old site (Jithin, 8 Dec 2026: only /privacy.html and /terms.html do). Only these are published and linked;
   *  the others exist in preview builds only: noindex, in no menu, footer, sitemap or link, and a live build deletes them (src/lib/offlive.ts). */
  onLive: boolean;
  title: string;
  /** shown in the head and on sitemap.html */
  description: string;
  lastUpdated: string;
  legalReviewed: boolean;
  /** FIX-2 follow-up 3 (Jithin's pick A, 8 Dec 2026): the page is the CURRENT LIVE text, word for word, from this file; the go-live guard compares the words */
  source?: string;
  /** why legalReviewed is true while the lawyer has not read it */
  reviewNote?: string;
}

/** recorded on a page that carries the live text of the old site (Jithin, 8 Dec 2026) */
export const LIVE_TEXT_REVIEW = 'Same text as current live site — Jithin, 8 Dec 2026; lawyer review after live';

/** demo label on every draft page ("Draft — for lawyer review"): the notice's own label says Draft, so the text does not repeat it */
export const draftNotice = 'For lawyer review. This page may change.';

export const legalPages: LegalPage[] = [
  { slug: 'terms', onLive: true, title: 'Terms & Conditions', description: 'The Terms & Conditions of SugarCARE Clinics, issued by HomoRx Healthtech Pvt Ltd. Effective 2 May 2026.', lastUpdated: '2026-05-02', legalReviewed: true, source: 'docs/legal-source/terms.txt', reviewNote: LIVE_TEXT_REVIEW },
  { slug: 'privacy', onLive: true, title: 'Privacy Policy', description: 'The Privacy Policy of SugarCARE Clinics, issued by HomoRx Healthtech Pvt Ltd. Effective 1 May 2026.', lastUpdated: '2026-05-01', legalReviewed: true, source: 'docs/legal-source/privacy.txt', reviewNote: LIVE_TEXT_REVIEW },
  { slug: 'cookies', onLive: false, title: 'Cookie policy', description: 'What the SugarCARE Clinics website stores in your browser, what it measures and how to change your choice. Draft for lawyer review.', lastUpdated: '2026-12-05', legalReviewed: false },
  { slug: 'refunds', onLive: false, title: 'Cancellation and refunds', description: 'How to cancel a SugarCARE programme, appointment, lab test or medicine order, and how to ask for a refund. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'shipping', onLive: false, title: 'Shipping and delivery', description: 'How SugarCARE’s licensed pharmacy delivers prescribed medicines, and what to do if a parcel is late or damaged. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'disclaimer', onLive: false, title: 'Medical disclaimer', description: 'The SugarCARE Clinics website gives general information, not a diagnosis. In an emergency call 108. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'ai-use', onLive: false, title: 'How we use AI', description: 'How SugarCARE uses AI to help its team work faster — and why a doctor always decides your treatment. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'grievance', onLive: false, title: 'Grievance officer', description: 'How to raise a complaint about SugarCARE Clinics’ services, this website or your personal data. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'accessibility', onLive: false, title: 'Accessibility', description: 'What we check so everyone can use the SugarCARE Clinics website, and how to tell us about a problem. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
];

export const legalPage = (slug: string): LegalPage => {
  const p = legalPages.find((x) => x.slug === slug);
  if (!p) throw new Error(`legal page "${slug}" is missing from src/data/legal.ts`);
  return p;
};

/** cookie policy version: the consent banner asks every visitor again when this changes (and after 6 months).
 *  Change it whenever what the site measures, or the cookie policy's meaning, changes. */
export const cookiePolicy = { version: '2026-12-05' };

/** "In the news" page: when the list was last checked (demo: "Coverage found on 30 Nov 2026") */
export const newsPage = { lastUpdated: '2026-11-30' };
