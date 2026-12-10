// Page words copied from the demo (design-source/demo-v16/index.html), reused by home and the sub-pages.
// Prices are NEVER typed here: anything with a price is a function that takes it from src/content.
// Health claims on these lines are listed in docs/claims-to-review.md for Dr. Rakesh — don't rewrite them here.
import type { IconName } from '../components/Icon.astro';
import { formatPrice, formatMonths } from '../lib/format.ts';

export interface Tile { icon: IconName; title: string; text: string; fine?: string; href?: string }

/** demo #home-treat */
export const treat = {
  title: 'Diabetes is rarely just about sugar.',
  lead: 'High sugar, BP, cholesterol and extra weight feed each other and, over time, strain the heart and kidneys. Doctors call this cardio-kidney-metabolic (CKM) health. So one team checks and treats them together — and catches problems early, when they are easiest to manage.',
  tiles: [
    { icon: 'drop', title: 'Diabetes and prediabetes', text: 'From early warning signs to long-standing diabetes.' },
    { icon: 'heart-pulse', title: 'High BP', text: 'Checked at every visit and treated with your sugar plan.' },
    { icon: 'cholesterol', title: 'Cholesterol', text: 'Lipid tests and treatment to protect your heart.' },
    { icon: 'scale', title: 'Weight', text: 'Doctor-led weight care, not a diet chart.', href: '/weight-care.html' },
    { icon: 'liver', title: 'Fatty liver', text: 'Often found with diabetes and extra weight; watched with simple tests.' },
    { icon: 'kidney', title: 'Kidney health', text: 'Urine and blood tests that catch kidney changes early.' },
    { icon: 'thyroid', title: 'Thyroid', text: 'Tested and treated alongside your other conditions.' },
    { icon: 'pcos', title: 'PCOS', text: 'Hormone, sugar and weight care for women with PCOS.' },
  ] satisfies Tile[],
  fine: 'If you need a specialist, your doctor refers you and keeps your plan in one place.',
};

/** demo #home-evidence. The amber warning under the tiles is NOT here: its words (the demo's sentence, with the banned word "cure",
 *  and the fallback wording that the public build shows until Dr. Rakesh AND the lawyer sign it off) are one gated claim in
 *  src/data/gated-claims.ts (cureWarning); the page reads it through src/lib/draft-claims.ts. */
export const evidence = {
  title: 'Modern medicine, backed by evidence.',
  lead: 'Every treatment we use has been tested in proper research and is prescribed by a registered doctor. We track your progress with lab tests, not promises.',
  tiles: [
    { icon: 'book', title: 'Tested in research', text: 'Medicines and advice follow national and international diabetes guidelines.' },
    { icon: 'stethoscope', title: 'Registered doctors', text: 'Every prescription comes from a doctor registered with the medical council.' },
    { icon: 'chart', title: 'Measured, not guessed', text: 'HbA1c, kidney and other tests show whether your plan is working.' },
  ] satisfies Tile[],
};

/** demo #home-tests */
export const tests = {
  title: 'Tests, treatment and medicines — all in one place.',
  lead: 'No running between a lab, a pharmacy and different clinics. We find out what is going on, treat it, and watch for complications early.',
  tiles: [
    { icon: 'flask', title: 'Tests to find out', text: 'HbA1c, sugar, cholesterol, thyroid, kidney and liver tests — so we know exactly what we are treating.' },
    { icon: 'shield-check', title: 'Complications checked early', text: 'Regular checks of kidneys, feet, nerves, eyes and heart, and problems treated in your plan.' },
    { icon: 'truck', title: 'Medicines delivered home', text: 'Your prescribed medicines from our licensed pharmacy, delivered before they run out.' },
  ] satisfies Tile[],
};

/** demo #home-care */
export const care = {
  title: 'Not one visit. Care that continues.',
  lead: 'In many towns, care is one visit and a prescription. With SugarCARE, the same team stays with you between visits too.',
  steps: [
    { title: 'First visit', text: 'A full check by your doctor, tests to find out what is going on, and a plan made for you.' },
    { title: 'Your plan starts', text: 'Your dietitian builds a food plan around Kerala meals. Your coordinator checks in on WhatsApp.' },
    { title: 'Between visits', text: 'Readings and meal photos on WhatsApp, follow-up visits, and medicines delivered before they run out.' },
    { title: 'Every 3 months', text: 'Repeat tests and complication checks. Your doctor adjusts the plan.' },
  ],
};

/** demo #home-check and the Metabolic Health Check page */
export const check = {
  homeTitle: 'Test first. Know where you stand.',
  homeLead: 'One check shows how your sugar, heart, liver, kidneys, nerves and leg blood flow are doing — explained by a doctor. Then you decide what is next.',
  pageLead: (price: number) => `Sugar, heart, liver, kidneys, nerves and leg blood flow — checked together and explained by a doctor. ${formatPrice(price)}, doctor consultation included.`,
  groups: [
    {
      title: 'Blood and urine sample — at the clinic',
      tests: [
        ['HbA1c', 'Your average sugar over the last 3 months'],
        ['Lipids', 'Cholesterol and triglycerides — your heart risk'],
        ['LFT', 'Liver health, including signs of fatty liver'],
        ['Creatinine', 'How well your kidneys filter'],
        ['UACR', 'Early signs of kidney damage (urine test)'],
      ],
    },
    {
      title: 'At your clinic visit',
      tests: [
        ['ABI', 'Blood flow in your legs — a painless BP check at ankle and arm'],
        ['Nerve check', 'Feeling in your feet, to catch nerve damage early'],
        ['Doctor', 'Goes through every result with you and answers your questions'],
      ],
    },
  ],
  separate: (price: number) => `${formatPrice(price)} if booked test by test`,
  includes: ['Doctor consultation included', 'Come fasting for 8–10 hours — water is fine', 'No obligation to join a programme'],
  /** WhatsApp text, as in the demo */
  waText: (price: number) => `Hi, I want to book the Metabolic Health Check (${formatPrice(price)}).`,
  steps: [
    { title: 'Book on WhatsApp', text: 'Tap the button. Our team confirms a day and time with you.' },
    { title: 'Give your samples', text: 'Blood and urine, at the clinic. Come fasting for 8–10 hours — water is fine.' },
    { title: 'Clinic visit', text: 'ABI and nerve checks, then your doctor goes through every result with you.' },
    { title: 'You decide', text: 'Get a clear picture and a suggested next step. There is no obligation to join a programme.' },
  ],
};

/** demo #home-weight */
export const weight = {
  title: 'Weight care led by your doctor, not a diet chart.',
  lead: 'Weight is a medical condition, not a lack of willpower. Your SugarCARE doctor finds out why, builds a plan with your dietitian, and stays with you month after month.',
  waText: 'Hi, I want to book a weight check at SugarCARE.',
  points: [
    { icon: 'flask', title: 'Check first', text: 'A doctor’s assessment and tests — sugar, BP, thyroid, liver, kidneys.' },
    { icon: 'plate', title: 'A plan around your food', text: 'Kerala meals you already eat, not a crash diet.' },
    { icon: 'shield-check', title: 'With or without medicines', text: 'If medicines could help, your doctor decides and watches how you do.' },
    { icon: 'users', title: 'The same team every month', text: 'Reviews and WhatsApp check-ins, with your plan adjusted as you go.' },
    { icon: 'check', title: 'Health beyond the scale', text: 'What we aim for: more energy, better sleep, steadier sugar and BP, easier joints.' },
  ] satisfies Omit<Tile, 'href'>[],
  fine: 'Individual results may vary. Medicines are prescribed only after a doctor’s assessment.',
};

/** demo "Meet your care team" (home, after the programmes) */
export const team = {
  title: 'Meet your care team',
  doctors: 'Doctors',
  dietitians: 'Our dietitians',
  allDoctors: 'See all doctors',
  allDietitians: 'See all dietitians',
};

/** demo "Why we started SugarCARE" (home). The demo's patient quote beside it is not built (docs/demo-parity.md, needs decision). */
export const why = {
  title: 'Why we started SugarCARE',
  lead: "Kerala's diabetes rate is about twice India's average, and in smaller towns care is often one visit and then nothing. We run clinics inside trusted local hospitals so steady care is close to home.",
  button: 'Read our story',
};

/** demo plate section (after #home-weight) — legend dots use the colours of the picture */
export const plate = {
  title: 'Keep eating Kerala food. Just plate it smarter.',
  lead: 'Your dietitian builds a plan around what you already cook — rice, thoran, curry — not a diet you can\'t keep.',
  legend: [
    { dot: 'veg', text: 'Half the plate: vegetables and thoran' },
    { dot: 'rice', text: 'A quarter: red rice or chapati' },
    { dot: 'protein', text: 'A quarter: fish, egg, dal or chicken' },
  ],
  fine: 'General guide. Your dietitian adjusts it for you.',
};

/** HOME-INTERACTIVE — DRAFT (9 Dec 2026). Shown ONLY while the `homeInteractive` switch is ON (src/data/flags.ts, OFF; preview builds:
 *  PREVIEW_HOME_INTERACTIVE=1). Words copied word for word from the demos plate.html, body-map.html and whatsapp.html (~/Downloads/home-interactive,
 *  reference only, not committed). Every sentence is a DRAFT row in scripts/claims-to-review.mjs (when 'homeInteractive', no approval record),
 *  listed in docs/confirm/claims-to-review-after-live.csv with its owner. Owners: plate numbers Anjana; body-map lines Dr. Rakesh; Malayalam the
 *  native reader; voice notes Nidhin / Anjana; hints and labels Jithin. Never reword a line without its owner. */
export const homeInteractive = {
  draft: true,
  /** Task A — demo plate.html (smarter plate) */
  plate: {
    hint: 'Hover over or tap a part of the plate.',
    alt: 'A Kerala lunch on a steel plate: half vegetables, a quarter red rice and a quarter fish curry',
    labels: ['Calories', 'Carbs', 'Protein'],
    footnote: 'Approx. for the portion shown',
    portions: {
      rice: { name: 'Rice', box: 'Red rice (about 1 cup)', kcal: '170 kcal', carbs: '36 g', protein: '4 g' },
      veg: { name: 'Vegetables', box: 'Thoran and avial (about 1½ cups)', kcal: '150 kcal', carbs: '15 g', protein: '5 g' },
      fish: { name: 'Fish curry', box: 'Fish curry (1 piece)', kcal: '180 kcal', carbs: '6 g', protein: '20 g' },
    },
  },
  /** Task B — demo body-map.html (lines: Dr. Rakesh). `to`: the links each dot draws; Heart and Kidneys show every link that ends at them. */
  body: {
    hint: 'Tap a dot on the body to see how it\'s linked.',
    label: 'Body map',
    // UI-POLISH item 2 (uiPolish ON): the alt text of the body photo (AI-generated image; Navaneeth, 10 Dec 2026)
    photoAlt: 'Illustration of a man showing where diabetes affects the body',
    dots: {
      sugar: { name: 'Sugar', line: 'High sugar slowly harms the small blood vessels of the heart and kidneys.' },
      bp: { name: 'BP', line: 'High BP makes the heart work harder and strains the kidneys.' },
      chol: { name: 'Cholesterol', line: 'Cholesterol builds up inside the blood vessels of the heart.' },
      wt: { name: 'Weight', line: 'Extra weight, mostly around the waist, pushes up sugar, BP and cholesterol.' },
      heart: { name: 'Heart', line: 'Sugar, BP, cholesterol and weight all add load on the heart.' },
      kid: { name: 'Kidneys', line: 'Sugar and BP are the two biggest strains on the kidneys.' },
    },
  },
  /** Task C — demo whatsapp.html: two cards, at places 2 and 3 of the home chat row. Malayalam: the native reader; voice notes: Nidhin / Anjana
   *  confirm the team answers them. No "New" chip (Jithin to decide). The voice notes are SAMPLES: no sound, the button only moves the wave. */
  chats: {
    ml: { cap: 'Chat in Malayalam', who: 'Anjali · your coordinator', msgs: [
      { ml: 'നമസ്കാരം! ഇന്ന് രാവിലെ ഷുഗർ എത്ര ആയിരുന്നു?', time: '7:30' },
      { me: true, ml: '132. ഇന്നലെ ഒരു കല്യാണത്തിന് പോയിരുന്നു.', time: '7:45' },
      { ml: 'കുഴപ്പമില്ല. ഇന്ന് ചോറ് കുറച്ച്, പച്ചക്കറി കൂടുതൽ കഴിക്കൂ. നാളെ വീണ്ടും നോക്കാം.', time: '7:48' },
    ] },
    voice: { cap: 'Send a voice note', who: 'Anjali · your coordinator', msgs: [
      { me: true, voice: 24, time: '6:10' },
      { t: 'Thanks, I heard your message. Your dietitian will call you at 7 pm today.', time: '6:14' },
      { voice: 18, time: '6:15' },
      { me: true, t: 'Okay, thank you', time: '6:16' },
    ] },
    play: (s: number) => `Play sample voice note, ${s} seconds`,
    pause: 'Pause sample voice note',
    playing: 'Playing the sample voice note (no sound)',
    paused: 'Paused',
    ended: 'The sample voice note has ended',
  },
} as const;

/** demo #home-plans */
export const plans = {
  title: 'Simple monthly programmes',
  lead: 'No contract. Cancel any month. Pay at the clinic.',
  recommended: (months: number) => `Recommended for ${formatMonths(months)}.`,
  book: 'Book this programme',
  callNote: 'Not sure which programme? Call us',
};

/** demo #home-how — example chats with made-up names. Changed from the demo: no meal photo (licence not
 *  confirmed), no doctor names (no consent yet), and the Malayalam-reply chat left out (Malayalam switch OFF). */
export const chats = {
  title: 'Your care team, in your WhatsApp.',
  lead: 'Between visits, your coordinator and dietitian are one message away. Swipe to see a week with SugarCARE.',
  fine: 'Example chats with made-up names.',
  list: [
    { cap: 'Share your readings', who: 'Anjali · your coordinator', msgs: [
      { t: 'Good morning! What was your fasting sugar today?', time: '7:30' },
      { me: true, t: '128', time: '7:42' },
      { t: 'Thank you, noted. Your doctor will see it before Thursday’s visit.', time: '7:43' },
    ] },
    { cap: 'Send your reports', who: 'Anjali · your coordinator', msgs: [
      { me: true, doc: 'HbA1c_report.pdf', time: '5:02' },
      { me: true, t: 'Got my test results', time: '5:02' },
      { t: 'Thank you. Saved to your file. Your doctor will review it and we’ll message you by this evening.', time: '5:10' },
    ] },
    { cap: 'Medicines at your door', who: 'SugarCARE Pharmacy', msgs: [
      { t: 'Your medicines run out in 5 days. Shall we deliver them home?', time: '10:00' },
      { btns: ['Yes, deliver', 'I’ll collect at the clinic'] },
      { me: true, t: 'Yes, deliver', time: '10:04' },
      { t: 'Done. Arriving Friday. Pay on delivery.', time: '10:05' },
    ] },
  ] as { cap: string; who: string; msgs: { me?: boolean; t?: string; doc?: string; btns?: string[]; time?: string }[] }[],
};

/** demo hero */
export const hero = {
  /** first trust item: the number comes from src/data/site.ts (patients.text); empty there, or its claim not approved (src/data/gated-claims.ts), = the item is not shown */
  patientsIn: 'patients in Kerala',
  title: 'Diabetes, BP and weight, cared for together.',
  /** the hero picture's alt (Jithin, 8 Dec 2026, follow-up 6b): plain and neutral — no names, no claims, not "SugarCARE" or "patient" (the picture may be AI-generated) */
  photoAlt: 'A health worker going through a health plan with an older man and his daughter',
  lead: (fromPrice: number) => `Diabetes rarely comes alone. Your doctor checks sugar, heart, kidneys and weight together, and your care team stays with you month after month — in your own town, from ${formatPrice(fromPrice)} a month.`,
};

/** demo #home-clinics */
/** clinic page, Doctors row, when timings are known but no doctor has consent yet (names are never shown).
 *  Zero doctors listed (hours given for the clinic itself) → '' and the page says "call" instead. */
export const clinicDoctorsNoNames = (n: number) =>
  n < 1 ? '' : `${n === 1 ? 'One doctor sees' : `${n} doctors see`} patients here at the consultation hours above. Doctor profiles are coming soon.`;

export const clinicsIntro = {
  title: 'Find your nearest clinic',
  lead: 'A SugarCARE clinic is close to home. Call, WhatsApp or get directions — our team books the visit for you.',
};
/** lead line under the H1 of each clinic page (Jithin's follow-up, 4 Dec 2026) */
export const clinicLead = (town: string) => `Doctor-led diabetes, BP and weight care in ${town}. Call or WhatsApp — our team books the visit for you.`;

/** demo P['doctors'], P['dietitians'] and the profile template. The phone number is passed in (never typed here). */
export const people = {
  doctors: {
    title: 'Our doctors',
    lead: 'Every SugarCARE doctor, the clinics they see patients at, and how to book.',
    /** new words (Phase 2 prompt): shown while no doctor has consent */
    empty: (call: string) => `Our doctors’ profiles are coming soon. Call ${call} to book with a doctor near you.`,
    help: (call: string) => `Need help choosing? Call ${call}.`,
    other: { href: '/dietitians.html', label: 'Meet our dietitians' },
    sectionTitle: 'Conditions cared for',
    section: 'Diabetes and prediabetes, high BP, cholesterol, weight, fatty liver, kidney health, thyroid and PCOS — with tests, complication checks and medicines delivered home.',
    fine: 'Information on this page is factual and comes from our clinic records. We do not publish ratings or patient testimonials for doctors.',
  },
  dietitians: {
    title: 'Our dietitians',
    lead: 'Our dietitians build food plans around the Kerala meals you already eat, check your meal photos on WhatsApp, and work with your doctor on every visit.',
    /** new words: shown while no dietitian has consent */
    empty: (call: string) => `Our dietitians’ profiles are coming soon. Call ${call} to book a diet consultation.`,
    help: (call: string) => `Need help choosing? Call ${call}.`,
    other: { href: '/doctors.html', label: 'Meet our doctors' },
    sectionTitle: 'Helps with',
    section: 'Diet for diabetes and prediabetes, weight care, cholesterol, fatty liver, PCOS and kidney-friendly eating, always alongside your doctor’s plan.',
    fine: 'Information on this page is factual and comes from our clinic records. We do not publish ratings or testimonials.',
  },
  /** red bar on every profile built with PREVIEW_ALL_PEOPLE=1 for someone without consent */
  previewBar: 'Preview — not published (no consent yet)',
};

/** demo P['pricing']. The consultation fee line is left out (blank in the demo — on the to-confirm list).
 *  Changed from the demo: the Metabolic Health Check line is added, so every price on the site is on this page. */
export const pricing = {
  title: 'Pricing',
  intro: 'All prices are in Indian rupees and include applicable taxes unless stated. Programmes are billed monthly, with no contract.',
  programme: (fullName: string, price: number, months?: number) => `${fullName} — ${formatPrice(price)} a month${months ? ` (recommended ${formatMonths(months)})` : ''}`,
  package: (name: string, price: number, separate?: number) => `${name} — ${formatPrice(price)}${separate ? ` (${formatPrice(separate)} if booked test by test)` : ''}`,
  extras: 'Lab tests and medicines are charged separately at the prices shown at the clinic.',
};

/** demo #home "In the news" strip and P['in-the-news']. The February 2026 figures appear ONLY in `note`. */
export const news = {
  title: 'In the news',
  preventify: { before: 'Most coverage uses the name ', name: 'Preventify', after: ' — the company behind SugarCARE Clinics (HomoRx Healthtech Private Limited).' },
  pageLead: 'Articles about SugarCARE Clinics and Preventify, newest first.',
  noteLabel: 'Note',
  /** shorter, new words (Phase 3 design review, 5 Dec 2026) */
  note: 'Each article shows us as we were on its date. February 2026 numbers (three clinics, 40,000 patients) were correct then.',
  seeAll: 'See all news coverage',
  fine: 'Links go to the publishers’ websites. Summaries are ours. Are you a journalist?',
  writeTo: (email: string) => `Write to ${email}`,
  call: (phone: string) => `Call ${phone}`,
};

/** demo #our-story. Health and business lines are on docs/claims-to-review.md. */
export const story = {
  title: 'Good diabetes care shouldn’t depend on which town you live in.',
  lead: 'Kerala’s diabetes rate is about twice India’s average. In tier-2 and tier-3 towns, care is usually a single visit, then silence until something goes wrong. SugarCARE was built to stay with people — in their own town, with a doctor, a coordinator and a plan.',
  cards: [
    { title: 'Clinic-in-Clinic', text: 'Our clinics run inside trusted local hospitals, so we reach new towns without new buildings.' },
    { title: 'Care between visits', text: 'A coordinator on WhatsApp keeps every patient on track week to week.' },
    { title: 'DM Pro', text: 'Our own care platform: records, prescriptions, labs, reminders and the WhatsApp care desk in one place.' },
  ],
  /** the 4th card: the number comes from site.patients; the card is built only while its claim is approved (src/data/gated-claims.ts) */
  patients: 'patients across Kerala trust SugarCARE with their care.',
  linkedin: 'Follow our company on LinkedIn',
  /** new words: the demo has no team section (shown only with consent) */
  teamTitle: 'Our team',
  backersTitle: 'Backed by',
  /** demo line — only when a person backer is shown */
  backersLead: 'People and partners who believe small-town Kerala deserves better diabetes care.',
  /** new words (Phase 3 design review, 5 Dec): when only organisations are shown */
  backersLeadPartners: 'Partners who believe small-town Kerala deserves better diabetes care.',
  backersFine: 'Our backers are investors and advisers. They do not endorse any treatment.',
  investorsTitle: 'Investors and partners',
  /** new words: the demo has a form here (no forms on this site) */
  investorsLead: 'Would you like to invest in SugarCARE, or work with us as a partner? We would like to hear from you.',
  investorsEmail: (email: string) => `Write to ${email}`,
  investorsContact: 'Contact us',
};

/** demo P['about'], with headings added (new words). The CMO sentence shows only with consent. */
export const about = {
  title: 'About us',
  whoTitle: 'Who we are',
  who: 'SugarCARE Clinics is run by HomoRx Healthtech Private Limited, Kerala. We provide doctor-led diabetes and metabolic care through clinics inside partner hospitals and clinics across Malabar, with a coordinator who stays in touch on WhatsApp between visits.',
  team: 'Our care team includes doctors, dietitians, coordinators, lab staff and a licensed pharmacy.',
  ledBy: (name: string, title: string) => `Our clinical work is led by ${name}, ${title}.`,
  backersTitle: 'Backed by',
  backedBy: (names: string[]) => `Backed by ${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}.`,
  seeBackers: 'See our backers',
  preventifyTitle: 'Preventify',
  preventify: 'Some news coverage calls us Preventify, the company brand behind SugarCARE Clinics.',
  seeNews: 'See us in the news',
  readStory: 'Read our story',
  contact: 'Contact us',
};

/** consent banner (demo v16 .cookie): heading from the demo; the text names what is really measured (Phase 4 — no
 *  ads tool, no tool chosen: the demo's "show our ads" and "Choose" step are left out). Shown only with tracking ON. */
export const cookieBanner = {
  region: 'Cookie choice',
  title: 'We use cookies',
  text: 'With your OK we measure visits to some pages and taps on Call and WhatsApp, to learn what helps people. We never send health details.',
  policy: 'Cookie policy',
  accept: 'Accept',
  reject: 'Reject',
  /** footer button that opens the banner again */
  settings: 'Cookie settings',
};

// Videos (Phase 4, task 4.4) — the demo's words (demo #home-videos, #metabolic-check "Why these tests matter").
export const videoStrip = {
  title: 'Watch our doctors explain',
  lead: 'Short, plain-language videos in Malayalam from the SugarCARE care team.',
  rowLabel: 'Videos — use arrow keys to scroll',
  more: 'More videos on YouTube',
  fine: 'Videos play from YouTube only when you tap them.',
};
export const checkVideos = {
  title: 'Why these tests matter',
  rowLabel: 'Videos — use arrow keys to scroll',
};
