// The GLP-1 care page (demo v16 #glp1-care) — Phase 4, task 4.6. Behind the `glp1` switch (OFF). English only, a DRAFT, noindex
// even when ON, left out of every event. Demo v16 facts, UNVERIFIED: every clinical line is for Dr. Rakesh, the whole page for the lawyer.
//
// Changed from the demo (all listed in docs/reports/PHASE_4_REPORT.md):
//  - no "Check if you may qualify" form, no consent tick, no 3-step checker: the call-back is Call + WhatsApp buttons
//  - never "eligible"; "qualify" stays, with the line "A specialist decides who qualifies after tests"
//  - no medicine or brand name; no kg / % promise; no before / after; no "best"; the word "insulin" and "Many people do [lose weight]" are gone
//  - the Malayalam note ("this page is English only for now") is dropped: the page is English only and says nothing in Malayalam
//  - the Metabolic Health Check price comes from src/content/packages, not from this file

export const glp1 = {
  /** the lawyer has read the whole page (go-live guard: glp1 ON needs both true) */
  lawyerReviewed: false,
  /** Dr. Rakesh has signed off every clinical line (go-live guard) */
  signedOff: false,
  path: '/glp1-care.html',
  title: 'GLP-1 care, supervised for a full year',
  description: 'A year of supervised care for adults considering a GLP-1 medicine: doctor visits, pharmacist calls and dietitian sessions. A specialist decides who qualifies after tests.',
  draftLabel: 'Draft',
  draftText: 'Draft — not yet reviewed by our lawyer or Dr. Rakesh',
  lead: 'GLP-1 medicines can help some adults whose weight is affecting their health, including people with type 2 diabetes. They work well with close care: the dose goes up slowly, side effects are handled early, and food and muscle are looked after. A specialist decides who qualifies after tests, and our care team stays with you for 12 months.',
  leadFine: 'Not everyone qualifies. Individual results may vary.',
  callBack: { call: 'Call 799 4884 799', whatsapp: 'WhatsApp us', waText: 'Hi, I would like to talk to your team about the GLP-1 care programme.' },

  year: {
    title: 'Not one prescription. A year of care.',
    lead: 'The first months on a GLP-1 medicine are when people need the most help. That is when we are with you most.',
    stats: [
      { n: '7', label: 'doctor visits in the year' },
      { n: '12', label: 'weekly pharmacist calls in the first 3 months' },
      { n: '13', label: 'dietitian sessions, built around Kerala food' },
      { n: 'Monthly', label: 'a check-in between visits, plus a WhatsApp helpline' },
    ],
  },

  how: {
    title: 'How it works',
    steps: [
      { title: 'Metabolic Health Check', price: 'package' as const, text: 'Doctor consultation included. The doctor also checks whether you may qualify.', list: ['HbA1c, lipids, LFT, creatinine, UACR', 'ABI and nerve check at the clinic', 'Come fasting for 8–10 hours'] },
      { title: 'Detailed tests and scans', price: 3499, text: 'Only for people who may qualify. Ends with the decision to start or not.', list: ['Abdomen ultrasound, eye photo read by an eye specialist, ECG', 'Lipase, calcium, blood count, fasting glucose, electrolytes, urine test', 'Liver or heart scan only if needed', 'Grip strength, chair-stand test, 6-minute walk', 'Safety checklist, and reviews with the doctor, nurse, dietitian and exercise coach'] },
      { title: 'GLP-1 care programme', price: 19999, text: 'For one year. Paid once. Medicine billed separately.', list: ['Prescribed by an internal medicine specialist or endocrinologist on our team', 'Visits at your nearest SugarCARE clinic, some by video', 'Medicine from our pharmacy, home delivered in cold packing if you need'] },
    ],
    warn: 'Before any medicine, your specialist may ask you to try diet and exercise with our team first. If that is already working for you, a medicine may not be needed.',
  },
  pricesAsOn: '2026-11-30',

  table: {
    title: 'Your year, visit by visit',
    rows: [
      { when: 'Start', what: 'First dose given at the clinic, with someone watching. Doctor, pharmacist, nurse, dietitian and exercise coach.' },
      { when: 'Weeks 1–12', what: 'A pharmacist call every week, while the dose goes up step by step.' },
      { when: 'Weeks 4 and 8', what: 'Doctor visits: how you are feeling, side effects, whether to raise the dose.' },
      { when: 'Months 3, 6, 9', what: 'Reviews with tests: HbA1c, kidney, liver, blood count, lipids, urine albumin. At month 6 the doctor checks the medicine is helping and safe before it continues.' },
      { when: 'Months in between', what: 'A check-in from your coordinator, dietitian and pharmacist.' },
      { when: 'Month 12', what: 'Full review, with the eye photo and ECG repeated, and a plan for what comes next.' },
      { when: 'Any time', what: 'The WhatsApp helpline for questions between visits.' },
    ],
    includedTitle: 'Included in the programme',
    included: ['7 doctor visits and every review test listed above', '23 pharmacist contacts, including 12 weekly calls', '13 dietitian sessions and 7 exercise reviews, with strength checks', 'Monthly check-ins and the WhatsApp helpline', 'Safety checks all year'],
    gstLine: 'No GST on care.',
    notTitle: 'Not included',
    notText: 'The medicine itself (billed by our pharmacy; we tell you the monthly cost before you start), hospital care if a side effect needs it, and travel.',
  },

  safety: {
    title: 'Who should not take a GLP-1 medicine',
    lead: 'Your doctor checks all of these before you start. Tell us if any apply to you or your family.',
    list: ['Ever had pancreatitis', 'Medullary thyroid cancer (MTC) or MEN2, in you or your family', 'Pregnant, breastfeeding, or planning a pregnancy', 'Serious diabetic eye disease (severe NPDR or PDR)', 'Severe acid reflux, a slow stomach (gastroparesis), inflammatory bowel disease, or past weight-loss surgery'],
  },

  faqs: [
    { q: 'What is a GLP-1 medicine?', a: 'A prescription medicine that acts like a natural gut hormone. It helps the body manage sugar after meals, slows the stomach and reduces hunger. It comes as a weekly injection or a daily tablet. In India it can only be prescribed by an endocrinologist or internal medicine specialist, and for some uses a cardiologist.' },
    { q: 'Is this injection for everyone?', a: 'No. Not everyone qualifies, and some people should not take it at all (see the list above). A specialist decides after your tests, and may ask you to start with diet and exercise first. If a GLP-1 medicine is not right for you, we say so.' },
    { q: 'Who can join?', a: 'We follow the uses these medicines are approved for in India: adults with type 2 diabetes, adults with a BMI of 30 or more, and adults with a BMI of 27 or more who also have a weight-related condition such as high BP, type 2 diabetes or high cholesterol. A specialist decides after Steps 1 and 2, and may ask you to start with diet and exercise.' },
    { q: 'Why so many tests before starting?', a: 'To check your kidneys, liver, pancreas, eyes, heart and muscle strength before the first dose. For example, sugar that falls quickly can affect the eyes, so we photograph them first.' },
    { q: 'Is the medicine included in the programme price?', a: 'No. The programme price covers your care. The medicine is billed separately by our pharmacy, and we tell you the monthly cost before you start.' },
    { q: 'Can I get only the prescription, without the programme?', a: 'No. Our specialists prescribe GLP-1 medicines only inside the programme, because the dose goes up step by step and side effects need watching.' },
    { q: 'What side effects can happen?', a: 'The most common are nausea, feeling full, constipation or loose motions, mostly in the early weeks. We raise the dose slowly, and the weekly pharmacist calls help with these. If you get severe belly pain that spreads to your back, or vomiting that will not stop, get medical help at once and call us.' },
    { q: 'Do I stop my other diabetes medicines?', a: 'Never on your own. Your doctor reviews all your medicines, and some may be reduced.' },
    { q: 'Will I lose weight?', a: 'It varies from person to person, and we cannot promise a result. The programme looks at more than weight: sugar control, keeping your muscle, and your heart, kidneys and liver. Individual results may vary.' },
    { q: 'What happens after 12 months?', a: 'Stopping often brings sugar and weight back. At month 12 your doctor plans the next step with you.' },
    { q: 'Can the medicine be delivered home?', a: 'Yes. Our pharmacy delivers to enrolled patients with a specialist’s prescription, packed cold.' },
    { q: 'What if I don’t qualify?', a: 'There are other proven ways to treat sugar, BP and weight, and many people do better with them. Our regular diabetes and weight care covers medicines your doctor chooses, a Kerala meal plan, exercise and regular checks.' },
  ],
  foot: 'General information, not medical advice. Medicines are prescribed only after a specialist’s assessment.',

  /** the prices on this page (demo v16, unverified) for docs/data-to-confirm.md */
  prices: { detailedTests: 3499, programme: 19999 },
} as const;

/** What Dr. Rakesh (clinical) and the lawyer (whole page) must read — one row per claim; `text` must be on the page (tested). */
export const glp1Claims = [
  { area: 'conditions', who: 'Dr. Rakesh', text: glp1.faqs[2].a },
  { area: 'conditions', who: 'Dr. Rakesh', text: glp1.lead },
  { area: 'conditions', who: 'Dr. Rakesh', text: glp1.how.warn },
  { area: 'safety list', who: 'Dr. Rakesh', text: glp1.safety.list[1] },
  { area: 'safety list', who: 'Dr. Rakesh', text: glp1.safety.list[4] },
  { area: 'side effects', who: 'Dr. Rakesh', text: glp1.faqs[6].a },
  { area: 'tests', who: 'Dr. Rakesh', text: glp1.faqs[3].a },
  { area: 'tests', who: 'Dr. Rakesh', text: glp1.how.steps[1].list[0] },
  { area: 'year table', who: 'Dr. Rakesh', text: glp1.table.rows[3].what },
  { area: 'year table', who: 'Dr. Rakesh', text: glp1.table.rows[0].what },
  { area: 'FAQs', who: 'Dr. Rakesh', text: glp1.faqs[1].a },
  { area: 'FAQs', who: 'Dr. Rakesh', text: glp1.faqs[8].a },
  { area: 'FAQs', who: 'Dr. Rakesh', text: glp1.faqs[9].a },
] as const;
