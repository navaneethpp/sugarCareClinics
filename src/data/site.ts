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
  /** when the call line is answered, as the demo shows it ("Call us to book — 9 am to 6:30 pm").
   *  UNVERIFIED (demo-v16, 30 Nov 2026): a live build fails until verified; empty text = not shown. */
  callHours: { text: '9 am to 6:30 pm', verified: false },
  /** WhatsApp line — shown 5-5 as in the demo */
  whatsapp: { digits: '9292025379', groups: [5, 5] as const },
  email: 'marketing@sugarcareclinics.com',

  social: [
    { name: 'YouTube', url: 'https://www.youtube.com/@SugarCAREClinics' },
    { name: 'Instagram', url: 'https://www.instagram.com/sugarcare_clinics/' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/104773937/' },
    { name: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61589205602656' },
  ],

  // ---- not given yet: stay empty, never "to add" on a page ----
  cin: '',
  gstin: '',
  registeredOffice: '',
  pharmacyLicence: '',
  grievanceOfficer: '',
} as const;

/** "Call us to book — 9 am to 6:30 pm" (demo hero); without hours just "Call us to book". */
export const callUsToBook = site.callHours.text ? `Call us to book — ${site.callHours.text}` : 'Call us to book';

/** Prefilled WhatsApp messages, worded as in the demo. */
export const waText = {
  bookVisitAt: (town: string) => `Hi, I want to book a visit at SugarCARE ${town}.`,
  bookOnline: 'Hi, I want to book an online consultation.',
  bookWithDoctor: (name: string) => `Hi, I want to book a visit with ${name} at SugarCARE.`,
  bookWithDietitian: (name: string) => `Hi, I want to book a diet consultation with ${name} at SugarCARE.`,
} as const;
