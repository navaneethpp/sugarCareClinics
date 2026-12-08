// Company facts — the ONLY source for these on the site. Never type them into a page.
// Facts nobody has given us stay EMPTY strings; pages show nothing for empty fields.
// Source: Phase 1 prompt "Known facts you may use" + demo v16 footer (2 Dec 2026).

export const site = {
  brand: 'SugarCARE Clinics',
  legalName: 'HomoRx Healthtech Private Limited',
  alternateNames: ['Preventify', 'SugarCARE Clinics by Preventify'],
  url: 'https://sugarcareclinics.com',
  /** home page <title> and footer brand line, from the demo */
  homeTitle: 'SugarCARE Clinics — diabetes, BP and weight care in Kerala',
  homeDescription:
    'Doctor-led care for diabetes, BP, cholesterol, weight, thyroid and kidney health in your own town in Kerala. Tests, home sample pickup, medicines delivered home and a care team on WhatsApp.',
  brandLine: 'Doctor-led diabetes and metabolic care in your own town.',
  logo: '/sugarcare-logo.svg',

  /** booking / enquiries line — shown 3-4-3 as in the demo */
  call: { digits: '7994884799', groups: [3, 4, 3] as const },
  /** when the call line (799) is answered — every day, Sunday too (Jithin, 3 Dec 2026). Clinics are closed on
   *  Sunday; the call line is not. Shown apart from each clinic's consultation hours. Empty text = not shown. */
  callHours: { text: '8 am – 8 pm, all 7 days', verified: true },
  /** WhatsApp line — shown 5-5 as in the demo */
  whatsapp: { digits: '9292025379', groups: [5, 5] as const },
  email: 'marketing@sugarcareclinics.com',

  social: [
    { name: 'YouTube', url: 'https://www.youtube.com/@SugarCAREClinics' },
    { name: 'Instagram', url: 'https://www.instagram.com/sugarcare_clinics/' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/104773937/' },
    { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61589205602656' },
  ],

  /** Our Story: "60,000+ patients across Kerala" (demo v16). The only patient count allowed on the site (Phase 3 rule);
   *  the February 2026 numbers stay inside the dated news note. */
  patients: { text: '60,000+', verified: false },

  // ---- not given yet: stay empty, never "to add" on a page (the line is hidden) ----
  cin: '',
  gstin: '',
  registeredOffice: '',
  pharmacyLicence: '',
  /** grievance officer / data protection contact (demo: all "to add") */
  grievance: { name: '', email: '', phone: '' },
  /** investor / partner contact: an email link only (Phase 3). Empty → Our Story links to /contact.html */
  investorEmail: '',
  /** cookie policy (only while the `tracking` switch is ON): the analytics tool's name. Not chosen yet (5 Dec 2026)
   *  → empty → the line is hidden; a live build with tracking ON fails while it is empty */
  analyticsTool: '',
  /** terms of use: "Courts at <city>, Kerala have jurisdiction" — line hidden while empty */
  courtsCity: '',
  /** refund terms (demo: "to add") — each line hidden while its value is empty */
  refunds: { appointmentNoticeHours: '', medicineReturnDays: '', refundWorkingDays: '' },
  /** medicine delivery (demo: "to add") — each line hidden while empty */
  delivery: { areas: '', time: '', charges: '' },
  /** company facts Jithin answered "REMOVE FROM SITE" (docs/confirm): keys such as 'cin', 'refunds.refundWorkingDays'. The line stays hidden; a live build no longer waits for it. */
  removed: [] as readonly string[],
} as const;

/** "Call line: 8 am – 8 pm, all 7 days" — the booking line's own hours (not a clinic's). Empty when not known. */
export const callLine = site.callHours.text ? `Call line: ${site.callHours.text}` : '';
/** "Call us to book. Call line: 8 am – 8 pm, all 7 days"; without hours just "Call us to book". */
export const callUsToBook = callLine ? `Call us to book. ${callLine}` : 'Call us to book';

/** Prefilled WhatsApp messages, worded as in the demo. */
export const waText = {
  bookVisitAt: (town: string) => `Hi, I want to book a visit at SugarCARE ${town}.`,
  bookOnline: 'Hi, I want to book an online consultation.',
  bookWithDoctor: (name: string) => `Hi, I want to book a visit with ${name} at SugarCARE.`,
  bookWithDietitian: (name: string) => `Hi, I want to book a diet consultation with ${name} at SugarCARE.`,
} as const;
