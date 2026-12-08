// Words of the legal and information pages, from demo v16 (P.terms, P.privacy, …). Every page is a DRAFT for the
// lawyer (src/data/legal.ts). Rules:
// - A line that needs a company fact (src/data/site.ts) returns null while the fact is empty, and is not shown.
//   Each empty fact is on docs/data-to-confirm.md (Nirmal; wording: lawyer).
// - The demo's bold lead-ins ("Programmes:") are h2 headings here. Links are rows of links, never inside a sentence.
// - Left out because their switch is OFF or they describe something this site does not do: report check and upload
//   lines, the Malayalam version, patient stories. See docs/reports/PHASE_3_REPORT.md.
import { site } from './site';
import { formatPhone } from '../lib/format';
import { trackingOn } from '../lib/tracking';
import { isOffLivePath } from '../lib/offlive';

export type Line = string | null;
export type Block = { p: Line } | { ul: Line[] } | { ol: Line[] } | { links: { label: string; href: string }[] };
export interface Section { h2?: string; blocks: Block[] }

const call = formatPhone(site.call.digits, site.call.groups);
const wa = formatPhone(site.whatsapp.digits);
/** the line only when every fact is filled */
const when = (facts: string[], line: () => string): Line => (facts.every((f) => f.trim()) ? line() : null);

// Measuring (Phase 4, tasks 4.2–4.3): the cookie policy and the privacy policy's "This website" follow the `tracking`
// switch (src/data/flags.ts, OFF). OFF = what this build does: nothing measured, no tracking or advertising cookies.
// ON = only after the visitor accepts in the cookie banner (src/components/CookieBanner.astro; allow-list
// src/lib/track-events.ts). Every sentence is on docs/claims-to-review.md (Nirmal + lawyer).
const youtube = 'When a page shows a video, it loads from youtube-nocookie.com only after you tap play. After that tap, YouTube may store its own data in your browser.';
const cookiesOff: Section[] = [
  { blocks: [{ p: 'Cookies are small files a website saves in your browser.' }] },
  { h2: 'What this website stores', blocks: [{ p: 'This website uses no tracking or advertising cookies, and it does not measure your visits.' }] },
  { h2: 'Videos', blocks: [{ p: youtube }] },
  { h2: 'Questions', blocks: [{ links: [{ label: 'Privacy policy', href: '/privacy.html' }, { label: 'Contact us', href: '/contact.html' }] }] },
];
const cookiesOn: Section[] = [
  { blocks: [{ p: 'Cookies are small files a website saves in your browser.' }] },
  { h2: 'What we store', blocks: [{ p: 'Your cookie choice (Accept or Reject) and the date you made it, in your browser, for 6 months. After 6 months, or when this policy changes, we ask again.' }] },
  { h2: 'What we measure, only after you accept', blocks: [
    { ul: ['Visits to some pages of this website.', 'Taps on the Call and WhatsApp buttons.'] },
    { p: when([site.analyticsTool], () => `We use ${site.analyticsTool} to count them.`) },
    { p: 'If you reject, nothing is measured.' },
    { p: 'Call and WhatsApp work the same whichever you choose.' },
  ] },
  { h2: 'What we never send', blocks: [{ p: 'We never send health details. Visits to pages about health topics and blog articles are not counted, and a tap on those pages is sent without the page address.' }] },
  { h2: 'Change your choice', blocks: [{ p: 'Use Cookie settings at the bottom of any page to change your choice at any time.' }] },
  { h2: 'Videos', blocks: [{ p: youtube }] },
  { h2: 'Questions', blocks: [{ links: [{ label: 'Privacy policy', href: '/privacy.html' }, { label: 'Contact us', href: '/contact.html' }] }] },
];
const privacyWebsite: Section = trackingOn
  ? { h2: 'This website', blocks: [
    { p: 'This website has no forms. It measures visits to some pages and taps on Call and WhatsApp only after you choose Accept in the cookie banner, and it never sends health details. When you call us or send a WhatsApp message, the details below apply.' },
    { p: youtube },
    { links: [{ label: 'Cookie policy', href: '/cookies.html' }] },
  ] }
  : { h2: 'This website', blocks: [
    { p: 'This website has no forms, and it uses no cookies or tracking. When you call us or send a WhatsApp message, the details below apply.' },
    { p: youtube },
    { links: [{ label: 'Cookie policy', href: '/cookies.html' }] },
  ] };

export const legalText: Record<string, Section[]> = {
  terms: [
    { blocks: [{ p: `These terms apply to sugarcareclinics.com and our WhatsApp services, run by ${site.legalName} (“SugarCARE”, “we”). By using them you agree to these terms.` }] },
    { h2: 'Our services', blocks: [{ p: 'We provide information, bookings, programmes, consultations by registered medical practitioners, lab tests and pharmacy services. Medical advice is given only by our doctors after a consultation.' }] },
    { h2: 'Your responsibilities', blocks: [{ p: 'Give accurate details, use the services lawfully, and book only for yourself or someone who has agreed. In an emergency, call 108 or go to the nearest hospital — do not rely on the website or WhatsApp.' }] },
    { h2: 'Payments', blocks: [{ p: 'Prices are on our Pricing page. Cancellations and refunds follow our refund policy.' }, { links: [{ label: 'Pricing', href: '/pricing.html' }, { label: 'Cancellation and refunds', href: '/refunds.html' }] }] },
    { h2: 'Content', blocks: [{ p: `All content on this site, including text, images, the SugarCARE name and logo, belongs to ${site.legalName}. You may not copy it for commercial use without our written permission.` }] },
    { h2: 'Liability', blocks: [{ p: 'We take reasonable care to keep information correct but it is general and may change. To the extent the law allows, we are not liable for indirect losses from using the website.' }] },
    { h2: 'Law and disputes', blocks: [{ p: 'These terms are governed by the laws of India.' }, { p: when([site.courtsCity], () => `Courts at ${site.courtsCity}, Kerala have jurisdiction.`) }] },
    { h2: 'Questions', blocks: [{ links: [{ label: 'Contact us', href: '/contact.html' }] }] },
  ],

  privacy: [
    { blocks: [{ p: `This notice explains what personal data ${site.legalName} (SugarCARE Clinics) collects, why, and your rights under the Digital Personal Data Protection Act, 2023 and the IT Rules.` }] },
    privacyWebsite,
    { h2: 'What we collect', blocks: [{ ul: [
      'Contact details: name, phone, WhatsApp number, email, address for delivery.',
      'Health information you or your doctor give us: history, readings, reports, prescriptions.',
      'Booking and payment records.',
    ] }] },
    { h2: 'Why we use it', blocks: [{ ul: [
      'To book visits, provide care, follow up on WhatsApp, deliver medicines and bill you.',
      'To answer questions you send.',
      'To meet legal duties (medical records, tax).',
      'For reminders and offers only if you agree.',
    ] }] },
    { h2: 'Who sees it', blocks: [{ p: 'Only our care team and service providers who work for us (for example hosting, WhatsApp messaging, labs, delivery), under contract. We do not sell your data. Health details are never used for ads.' }] },
    { h2: 'How long we keep it', blocks: [{ p: 'As long as needed for your care and as the law requires.' }] },
    { h2: 'Your rights', blocks: [
      { p: 'You can ask to see, correct or delete your data, withdraw consent, and name someone to act for you. Withdrawing is as easy as giving consent: reply “DELETE” on WhatsApp, or tell us on a call. You can also complain to the Data Protection Board of India.' },
      { links: [{ label: 'Grievance officer', href: '/grievance.html' }] },
    ] },
    { h2: 'Security', blocks: [{ p: 'We use access controls, encryption and logs, and keep logs for at least one year.' }] },
  ],

  refunds: [
    { h2: 'Programmes', blocks: [{ p: `Cancel any month by telling your coordinator or calling ${call} before the next billing date. The current month is not refunded once a visit or service has been used.` }] },
    { h2: 'Appointments', blocks: [{ p: when([site.refunds.appointmentNoticeHours], () => `Reschedule or cancel up to ${site.refunds.appointmentNoticeHours} hours before at no cost.`) }] },
    { h2: 'Lab tests', blocks: [{ p: 'Refundable if the sample has not been collected.' }] },
    { h2: 'Medicines', blocks: [{ p: when([site.refunds.medicineReturnDays], () => `Returns are accepted only for wrong or damaged items, reported within ${site.refunds.medicineReturnDays} days, as allowed by pharmacy rules.`) }] },
    { h2: 'How refunds are paid', blocks: [{ p: when([site.refunds.refundWorkingDays], () => `To the original payment method within ${site.refunds.refundWorkingDays} working days of approval.`) }] },
    { h2: 'Ask for a refund', blocks: [{ links: [{ label: 'Contact us', href: '/contact.html' }] }] },
  ],

  shipping: [
    { blocks: [{ p: 'Medicines are delivered by our licensed pharmacy only against a valid prescription.' }] },
    { h2: 'Delivery', blocks: [{ ul: [
      when([site.delivery.areas], () => `Areas: ${site.delivery.areas} (Kerala).`),
      when([site.delivery.time], () => `Time: usually ${site.delivery.time} working days after confirmation.`),
      when([site.delivery.charges], () => `Charges: ${site.delivery.charges}.`),
      'Payment: online or on delivery.',
    ] }] },
    { h2: 'Late or damaged parcels', blocks: [{ p: `If a parcel is late or damaged, tell us on WhatsApp ${wa}.` }] },
    { h2: 'Services', blocks: [{ p: 'Programmes and consultations are services; nothing is shipped for them.' }] },
  ],

  disclaimer: [
    { blocks: [{ p: 'The information on this website, in our blog and in automated replies is general and educational. It is not a diagnosis and does not replace advice from a doctor who has examined you.' }] },
    { h2: 'Your medicines', blocks: [{ p: 'Do not start, stop or change any medicine without speaking to your doctor.' }] },
    { h2: 'In an emergency', blocks: [{ p: 'Very low or very high sugar with symptoms, chest pain, breathlessness, confusion — call 108 or go to the nearest hospital now.' }] },
  ],

  'ai-use': [
    { blocks: [{ p: 'We use AI only to help our team work faster. It never decides your treatment.' }] },
    { h2: 'Where we use it', blocks: [{ ul: ['WhatsApp: AI may sort and translate messages so the right person replies sooner.'] }] },
    { h2: 'Your doctor decides', blocks: [{ p: 'AI helps our doctors and care team. A doctor decides your treatment and signs every prescription.' }] },
    { h2: 'Your data', blocks: [{ p: 'Your data is used only as described in our privacy policy.' }, { links: [{ label: 'Privacy policy', href: '/privacy.html' }] }] },
  ],

  grievance: [
    { blocks: [{ p: 'For complaints about our services, this website, or how we handle your personal data.' }] },
    { h2: 'How to raise a complaint', blocks: [{ ol: [
      `Call ${call} or send a WhatsApp message to ${wa}.`,
      'Say that you want to raise a complaint, and tell us what happened and when.',
      'We acknowledge complaints within 24 hours and aim to resolve them within 15 days.',
    ] }] },
    { h2: 'Grievance officer / Data protection contact', blocks: [{ ul: [
      when([site.grievance.name], () => `Name: ${site.grievance.name}`),
      when([site.grievance.email], () => `Email: ${site.grievance.email}`),
      when([site.grievance.phone], () => `Phone: ${site.grievance.phone}`),
      when([site.registeredOffice], () => `Address: ${site.registeredOffice}`),
    ] }] },
    { h2: 'If you are not satisfied', blocks: [{ p: 'You may approach the Data Protection Board of India.' }] },
  ],

  cookies: trackingOn ? cookiesOn : cookiesOff,

  accessibility: [
    { blocks: [{ p: 'We want everyone to be able to use this site, including older patients and people using screen readers.' }] },
    { h2: 'What we check', blocks: [
      { ul: ['Text size, button size and colour contrast.', 'Using every page with a keyboard only.', 'Using every page with a screen reader.', 'Pages on phones and on computers.'] },
      { p: 'Every page is checked with automated accessibility tests before it is published. Some problems can still get through — please tell us when you find one.' },
    ] },
    { h2: 'Tell us about a problem', blocks: [{ p: `If something doesn't work for you, tell us on WhatsApp ${wa}. Every action can also be done by phone: ${call}.` }] },
  ],
};

/** a section is shown only if at least one of its lines is */
export const shownBlocks = (blocks: Block[]) =>
  blocks
    .map((b) => ('ul' in b ? { ul: b.ul.filter(Boolean) } : 'ol' in b ? { ol: b.ol.filter(Boolean) } : 'links' in b ? { links: b.links.filter((l) => !isOffLivePath(l.href)) } : b))
    // a row of links to pages that have no live version (src/lib/offlive.ts) is dropped with them: no dead link, no empty list
    .filter((b) => ('p' in b ? b.p : 'ul' in b ? b.ul.length : 'ol' in b ? b.ol.length : 'links' in b ? b.links.length : true));
