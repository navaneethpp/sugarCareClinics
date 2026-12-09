// Header and footer links — labels copied from the demo (v16).
// Paths follow the live site's name.html addresses. Pages that do not exist yet are
// listed in tests/pending-links.txt (the link check fails on any other broken link).
import { flags, type Flag } from './flags.ts';
import { malayalamOn, glp1On } from '../lib/switches.ts';
import { isOffLivePath } from '../lib/offlive.ts';

export interface NavLink {
  label: string;
  href: string;
  /** only rendered when this flag is ON */
  flag?: Flag;
  /** the link opens a clinic page (src/content/clinics) — its slug is the clinic's, not a reserved page name */
  clinicPage?: true;
}

export const headerNav: NavLink[] = [
  { label: 'What we treat', href: '/what-we-treat.html' },
  { label: 'Weight care', href: '/weight-care.html' },
  { label: 'Programmes', href: '/programmes.html' },
  { label: 'Clinics', href: '/clinics.html' },
  { label: 'Check your report', href: '/report-check.html', flag: 'reportCheck' },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'Care',
    links: [
      { label: 'Our doctors', href: '/doctors.html' },
      { label: 'Our dietitians', href: '/dietitians.html' },
      { label: 'Metabolic Health Check', href: '/metabolic-check.html' },
      { label: 'What we treat', href: '/what-we-treat.html' },
      { label: 'Weight care', href: '/weight-care.html' },
      { label: 'GLP-1 care', href: '/glp1-care.html', flag: 'glp1' },
      { label: 'Programmes', href: '/programmes.html' },
      { label: 'Pricing', href: '/pricing.html' },
      { label: 'Clinics', href: '/clinics.html' },
      // was "Online consultation terms" → /online-consult.html (not a page, not a live address); Navaneeth, 4 Dec 2026.
      // In Care, not Legal: it opens the online clinic's page, not a policy (Phase 3 design review, 5 Dec 2026)
      { label: 'Online consultation', href: '/online-consultation.html', clinicPage: true },
      { label: 'Check your report', href: '/report-check.html', flag: 'reportCheck' },
      { label: 'Blog', href: '/blog.html' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about.html' },
      { label: 'Our story', href: '/our-story.html' },
      { label: 'In the news', href: '/in-the-news.html' },
      { label: 'Contact us', href: '/contact.html' },
      { label: 'Grievance officer', href: '/grievance.html' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Terms of use', href: '/terms.html' },
      { label: 'Privacy policy', href: '/privacy.html' },
      { label: 'Cookie policy', href: '/cookies.html' },
      { label: 'Cancellation and refunds', href: '/refunds.html' },
      { label: 'Shipping and delivery', href: '/shipping.html' },
      { label: 'Medical disclaimer', href: '/disclaimer.html' },
      { label: 'How we use AI', href: '/ai-use.html' },
      { label: 'Accessibility', href: '/accessibility.html' },
      { label: 'Sitemap', href: '/sitemap.html' },
    ],
  },
];

/** Phone menu, under Book a visit / Call: a short, lighter secondary list in footer order (Phase 3 design review, 5 Dec 2026).
 *  Built pages only — never a page from tests/pending-links.txt (tested). */
export const menuMore: NavLink[] = [
  { label: 'Our doctors', href: '/doctors.html' },
  { label: 'Pricing', href: '/pricing.html' },
  { label: 'Blog', href: '/blog.html' },
  { label: 'Our story', href: '/our-story.html' },
  { label: 'Contact us', href: '/contact.html' },
];

/** Drop links whose flag is OFF, and links to pages that have no live version (src/lib/offlive.ts: Task 9b). */
export const visible = (links: NavLink[]) => links.filter((l) => !isOffLivePath(l.href)).filter((l) => !l.flag || (l.flag === 'glp1' ? glp1On : l.flag === 'malayalam' ? malayalamOn : flags[l.flag]));
