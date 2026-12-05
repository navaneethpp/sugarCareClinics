// Legal and information pages (Phase 3, from demo v16's legal text). Every legal page is a DRAFT until the lawyer
// reviews it: legalReviewed stays false until then, and a live build (PUBLIC_SITE_LIVE=true) fails while any is false.
// lastUpdated = the day this page's text last changed (shown as "Last updated: …").

export interface LegalPage {
  slug: string;
  title: string;
  /** shown in the head and on sitemap.html */
  description: string;
  lastUpdated: string;
  legalReviewed: boolean;
}

/** demo label on every draft page ("Draft — for lawyer review"): the notice's own label says Draft, so the text does not repeat it */
export const draftNotice = 'For lawyer review. This page may change.';

export const legalPages: LegalPage[] = [
  { slug: 'terms', title: 'Terms of use', description: 'Terms for using the SugarCARE Clinics website and WhatsApp services, run by HomoRx Healthtech Private Limited. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'privacy', title: 'Privacy policy', description: 'What personal data SugarCARE Clinics (HomoRx Healthtech Private Limited) keeps, why, who sees it and your rights. Draft for lawyer review.', lastUpdated: '2026-12-05', legalReviewed: false },
  { slug: 'cookies', title: 'Cookie policy', description: 'What the SugarCARE Clinics website stores in your browser, what it measures and how to change your choice. Draft for lawyer review.', lastUpdated: '2026-12-05', legalReviewed: false },
  { slug: 'refunds', title: 'Cancellation and refunds', description: 'How to cancel a SugarCARE programme, appointment, lab test or medicine order, and how to ask for a refund. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'shipping', title: 'Shipping and delivery', description: 'How SugarCARE’s licensed pharmacy delivers prescribed medicines, and what to do if a parcel is late or damaged. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'disclaimer', title: 'Medical disclaimer', description: 'The SugarCARE Clinics website gives general information, not a diagnosis. In an emergency call 108. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'ai-use', title: 'How we use AI', description: 'How SugarCARE uses AI to help its team work faster — and why a doctor always decides your treatment. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'grievance', title: 'Grievance officer', description: 'How to raise a complaint about SugarCARE Clinics’ services, this website or your personal data. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
  { slug: 'accessibility', title: 'Accessibility', description: 'What we check so everyone can use the SugarCARE Clinics website, and how to tell us about a problem. Draft for lawyer review.', lastUpdated: '2026-12-04', legalReviewed: false },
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
