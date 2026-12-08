// Phase 5 B5 — the findings of the compliance scan (scripts/compliance-scan.mjs) on every built page, with the rule each one
// touches and a suggested safe wording. NOTHING HERE CHANGES A PAGE: the wording on the site is as it was; this is the list the
// people named in `who` read and decide on. docs/claims-to-review.md prints it (npm run claims); tests/compliance.spec.ts fails when
//   - the scan finds a sentence with a listed word or a number / outcome claim that no row below covers (a new, unreviewed claim), or
//   - a row no longer matches anything in the build it belongs to (a stale row).
// Rules, from the sugarcare-marketing-compliance skill:
//   R1  no cure / reversal / remission / "diabetes-free" claim for a scheduled disease (Drugs & Magic Remedies Act 1954, Meta hard stop)
//   R2  no "complete" or guaranteed control; outcome words need the disclaimer "Individual results may vary"
//   R3  every outcome or testimonial carries the disclaimer; a real patient shown needs written consent (DPDP Act)
//   R4  every number needs a record on file; no invented figures; dated when it can change
//   R5  no disparaging other doctors or clinics (ASCI + NMC)
//   R6  titles such as "specialist" must match a registered qualification (NMC); a doctor must not tout superiority
//   R7  a simulated example (chat, reading) must not read as a real patient
//   R8  prescription-only medicines may not be advertised to the public (GLP-1 page: HARD STOP until the lawyer has read it)
// `build`: 'both' = in the normal build and the every-switch-ON build; 'all' = only with a switch ON (test build).
// `match`: a RegExp for the scanned sentence (a sentence matches the FIRST row it fits). `manual: true` = a row found by reading the
// page, not by the scan: `match` is then tested against the page text.

/** `draft: true` = a draft claim that is HIDDEN on the public build (src/data/gated-claims.ts): the scan finds it only in the SHOW_DRAFT_CLAIMS=1 review build.
 * @type {{ id: string, draft?: boolean, kind: 'word'|'number'|'manual', build: 'both'|'all', match: RegExp, text: string, pages: string, rule: string, safe: string, who: string, level: 'high'|'medium'|'low' }[]} */
export const FINDINGS = [
  // ---- listed words
  { id: 'remission-name', kind: 'word', build: 'both', level: 'high', match: /Remission and Early Management Programme/, text: 'Remission and Early Management Programme (also "Diabetes Remission and Early Management Programme — ₹700 a month")',
    pages: '/, /programmes.html, /pricing.html', rule: 'R1: "remission" as the NAME of a programme is an outcome promise for a scheduled disease; the skill allows it only as a conditional line ("remission possible for eligible patients"), never a headline or a name. R3: /programmes.html and /pricing.html carry no "Individual results may vary" line.',
    safe: 'Early Management Programme — or — Diabetes Care and Early Management Programme. If remission is to be mentioned: "Some eligible people reach remission with close medical care. Individual results may vary."', who: 'Lawyer + Dr. Rakesh (name: Jithin)' },
  { id: 'cure-warning', draft: true, kind: 'word', build: 'both', level: 'high', match: /^Be careful of any product that promises to cure diabetes or lets you stop medicines on your own\.$/, text: 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own. (Ask your doctor first.)',
    pages: '/ (Modern medicine, backed by evidence — the amber warning)', rule: 'R1: contains the banned word "cure". It warns AGAINST cure claims and is the demo wording; Jithin allowed this one exact sentence on 6 Dec 2026 (tests/helpers/allow-list.ts: exact string, home page only). The word still fails everywhere else.',
    safe: 'Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first.', who: 'Dr. Rakesh + Lawyer' },
  { id: 'specialist-generic', kind: 'word', build: 'both', level: 'low', match: /^If you need a specialist, /, text: 'If you need a specialist, your doctor refers you and keeps your plan in one place. (home + what-we-treat also read "we refer you")',
    pages: '/, /what-we-treat.html', rule: 'R6: "specialist" is a qualification title; here it only means "another doctor", no superiority is claimed.',
    safe: 'If you need another doctor, such as a kidney or eye doctor, your doctor refers you and keeps your plan in one place.', who: 'Dr. Rakesh' },
  { id: 'specialist-glp1', kind: 'word', build: 'all', level: 'high', match: /specialist|endocrinologist/i, text: 'GLP-1 page, 11 sentences with "specialist" / "endocrinologist" (for example "Our specialists prescribe GLP-1 medicines only inside the programme")',
    pages: '/glp1-care.html (glp1 switch ON only)', rule: 'R6 + R8: the page advertises a prescription-only medicine class and names doctor titles nobody has confirmed; HARD STOP until the lawyer and Dr. Rakesh have read the page.',
    safe: 'A doctor decides after your tests. (Name no title until each doctor\'s registered qualification is confirmed.)', who: 'Lawyer + Dr. Rakesh' },
  // ---- numbers and outcome claims
  { id: 'hba1c-readings', draft: true, kind: 'number', build: 'both', level: 'medium', match: /^(?:Below 5\.7% — usual range|5\.7% to 6\.4% — higher than usual \(prediabetes range\)|6\.5% or above — in the diabetes range)\.$/, text: 'Below 5.7% — usual range. / 5.7% to 6.4% — higher than usual (prediabetes range). / 6.5% or above — in the diabetes range.',
    pages: '/blog/hba1c.html', rule: 'R4: three clinical thresholds (HbA1c %). The demo has them; Jithin allowed exactly these three lines on 6 Dec 2026 (tests/helpers/allow-list.ts: exact strings, this post only; the "no % figures" rule still fails everywhere else). No outcome is promised.',
    safe: 'Keep once Dr. Rakesh confirms the three ranges are the ones SugarCARE uses. Or: "Your doctor will explain what your number means for you."', who: 'Dr. Rakesh' },
  { id: 'recommended-period', kind: 'number', build: 'both', level: 'medium', match: /^Recommended for (?:1 year|6 months)\.$/, text: 'Recommended for 1 year. / Recommended for 6 months.',
    pages: '/, /programmes.html', rule: 'R4: a recommended duration is a clinical statement that needs a record or Dr. Rakesh\'s sign-off.',
    safe: 'Keep, once confirmed. Or: "Your doctor tells you how long your plan should run."', who: 'Dr. Rakesh' },
  { id: 'fasting', kind: 'number', build: 'both', level: 'low', match: /^Come fasting for 8–10 hours/, text: 'Come fasting for 8–10 hours (— water is fine)',
    pages: 'every clinic page (9), /metabolic-check.html, /programmes.html, /', rule: 'R4: a clinical instruction with numbers. Already row 25 of the table above; listed here because the scan finds it.',
    safe: 'Keep, once confirmed. Consider adding: "Ask us first if you take diabetes medicines."', who: 'Dr. Rakesh' },
  { id: 'every-3-months', kind: 'number', build: 'both', level: 'low', match: /^(?:Every 3 months\.|HbA1c Your average sugar over the last 3 months\.)$/, text: 'Every 3 months. / HbA1c — your average sugar over the last 3 months.',
    pages: 'every clinic page (9), /, /programmes.html, /metabolic-check.html', rule: 'R4: a care schedule and a test explanation with a number; no outcome is claimed.',
    safe: 'Keep, once confirmed.', who: 'Dr. Rakesh' },
  { id: 'doctor-count', kind: 'number', build: 'both', level: 'medium', match: /^\d doctors see patients here/, text: '2 doctors / 3 doctors see patients here at the consultation hours above.',
    pages: '/calicut.html, /kondotty.html (2), /padinjarangadi.html (3)', rule: 'R4: a count from src/content/clinics that no one has confirmed with a record. The doctors are not named (no consent).',
    safe: 'Keep once the count is confirmed. Or: "Our doctors see patients here at the consultation hours above."', who: 'Nirmal' },
  { id: 'chat-example', kind: 'number', build: 'both', level: 'medium', match: /^Your medicines run out in 5 days\.$/, text: 'Your medicines run out in 5 days. (the WhatsApp week on the home page: "Patient: 128", "Got my test results", "Booked for tomorrow, 7–8 am")',
    pages: '/', rule: 'R7: a staged chat with a patient and a reading (128) is not labelled as an example, so it can read as a real patient. R3: no real patient may be shown without written consent.',
    safe: 'Add the line "An example conversation — not a real patient." under "Swipe to see a week with SugarCARE".', who: 'Jithin' },
  { id: 'chat-name', kind: 'manual', build: 'both', level: 'medium', match: /Anjali · your coordinator/, text: 'SC Anjali · your coordinator (name on the chat card)',
    pages: '/', rule: 'R3 / DPDP: a first name and a role look like a real employee; a person named on the site needs consent (the same rule as a doctor\'s photo or name).',
    safe: 'SugarCARE · your coordinator', who: 'Nirmal' },
  { id: 'painless', kind: 'number', build: 'both', level: 'low', match: /painless/, text: 'Blood flow in your legs — a painless BP check at ankle and arm',
    pages: 'every clinic page (9), /metabolic-check.html, /programmes.html, /', rule: 'R4: a comfort promise ("painless") about a test; also row 23 of the table above.',
    safe: 'Blood flow in your legs — a BP check at ankle and arm.', who: 'Dr. Rakesh' },
  { id: 'trusted-hospitals', kind: 'number', build: 'both', level: 'medium', match: /trusted (?:local )?hospitals/, text: 'Our clinics run inside trusted local hospitals … / doctor-led diabetes care inside trusted hospitals in Kerala\'s smaller towns',
    pages: '/ (home), /our-story.html', rule: 'R4 + R5: "trusted" is a credibility claim about other hospitals that nobody has substantiated (and ranks them above others).',
    safe: 'Our clinics run inside local hospitals, so we reach new towns without new buildings.', who: 'Jithin + Nirmal' },
  { id: 'glp1-outcomes', kind: 'number', build: 'all', level: 'high', match: /reduces hunger|may be reduced|proven ways/, text: 'GLP-1 page: "It helps the body manage sugar after meals, slows the stomach and reduces hunger." / "some [of your medicines] may be reduced" / "There are other proven ways to treat sugar, BP and weight."',
    pages: '/glp1-care.html (glp1 switch ON only)', rule: 'R1 + R2 + R8: outcome statements about a prescription-only medicine class; "medicines reduced" is a headline claim the skill puts at CAUTION; "proven" compares with other care.',
    safe: 'Remove the outcome lines until the lawyer and Dr. Rakesh have read the page; say only what the medicine is approved for.', who: 'Lawyer + Dr. Rakesh' },
  { id: 'cookie-6-months', kind: 'number', build: 'all', level: 'low', match: /^(?:After 6 months, or when this policy changes|Your cookie choice \(Accept or Reject\) and the date you made it)/, text: 'Your cookie choice … for 6 months. After 6 months, or when this policy changes, we ask again.',
    pages: '/cookies.html (tracking switch ON only)', rule: 'R4: a legal period (matches the banner code: 6 months). No health claim.', safe: 'Keep.', who: 'Lawyer' },
  { id: 'glp1-numbers', kind: 'number', build: 'all', level: 'high', match: /^(?:12 weekly pharmacist calls|13 dietitian sessions|7 doctor visits|What happens after 12 months\?)/, text: 'GLP-1 page, 6 sentences: 7 doctor visits, 13 dietitian sessions, 7 exercise reviews, 12 weekly pharmacist calls, 12 months',
    pages: '/glp1-care.html (glp1 switch ON only)', rule: 'R4 + R8: a fixed list of visits and calls is a service promise (Consumer Protection Act) that no one has checked against the real programme; the whole page is HARD STOP.',
    safe: 'Say "regular doctor visits, pharmacist calls and dietitian sessions" until the numbers are confirmed.', who: 'Dr. Rakesh + Nirmal + Lawyer' },
  { id: 'grievance-time', kind: 'number', build: 'both', level: 'medium', match: /^We acknowledge complaints within 24 hours/, text: 'We acknowledge complaints within 24 hours and aim to resolve them within 15 days.',
    pages: '/grievance.html', rule: 'R4: a promise with numbers; it must be a time the team can keep (Consumer Protection Act).',
    safe: 'Keep if the team confirms it can meet 24 hours and 15 days. Otherwise: "We acknowledge every complaint and tell you when to expect an answer."', who: 'Lawyer + Jithin' },
  { id: 'press-numbers', kind: 'number', build: 'both', level: 'medium', match: /^February 2026 numbers \(three clinics, 40,000 patients\)/, text: 'February 2026 numbers (three clinics, 40,000 patients) were correct then.',
    pages: '/in-the-news.html, /our-story.html', rule: 'R4: a patient count quoted from the press; no record on file. The sentence is dated, which is right.',
    safe: 'Keep only with the record behind "40,000 patients". Or: "February 2026 numbers were correct then."', who: 'Nirmal' },
  { id: 'patients-60000', draft: true, kind: 'number', build: 'both', level: 'high', match: /^60,000\+\.$/, text: '60,000+ (patients across Kerala)',
    pages: '/our-story.html', rule: 'R4: the one patient count allowed on the site (Phase 3 rule); `verified: false` in src/data/site.ts. A rounded "+" count with no date.',
    safe: '"60,000+ patients cared for (as of <month year>)" once Nirmal has the record; until then leave it out.', who: 'Nirmal' },
  { id: 'patients-60000-hero', draft: true, kind: 'number', build: 'both', level: 'high', match: /^60,000\+ patients in Kerala\.$/, text: '60,000+ patients in Kerala',
    pages: '/', rule: 'R4: the patient count in the home hero (demo row 19, Jithin 6 Dec 2026). The number is src/data/site.ts patients.text, `verified: false`: no record on file. A rounded "+" count with no date.',
    safe: '"60,000+ patients cared for (as of <month year>)" once Nirmal has the record; until then leave the item out (empty patients.text hides it).', who: 'Nirmal' },
  { id: 'tier-towns', kind: 'number', build: 'both', level: 'medium', match: /^In tier-2 and tier-3 towns, care is usually a single visit/, text: 'In tier-2 and tier-3 towns, care is usually a single visit, then silence until something goes wrong.',
    pages: '/our-story.html', rule: 'R5: a general statement about other doctors and clinics ("usually … silence") that is not substantiated. R4: "usually" is a claim about a share of cases.',
    safe: 'In tier-2 and tier-3 towns, follow-up care can be hard to find.', who: 'Jithin + Lawyer' },
  // ---- Malayalam
  { id: 'ml-3-months', kind: 'number', build: 'all', level: 'low', match: /^ഓരോ 3 മാസവും\.$/, text: 'ഓരോ 3 മാസവും (every 3 months)', pages: '/ml.html (malayalam switch ON only)', rule: 'R4: the same schedule as the English page.', safe: 'Keep.', who: 'Dr. Rakesh + native reader' },
  { id: 'ml-fasting', kind: 'number', build: 'all', level: 'low', match: /^8–10 മണിക്കൂർ ഭക്ഷണം കഴിക്കാതെ/, text: '8–10 മണിക്കൂർ ഭക്ഷണം കഴിക്കാതെ — വെള്ളം കുടിക്കാം (fasting 8–10 hours, water is fine)', pages: '/ml/metabolic-check.html (malayalam switch ON only)', rule: 'R4: the same instruction as the English page.', safe: 'Keep.', who: 'Dr. Rakesh + native reader' },
  // ---- found by reading, not by the scan
  { id: 'no-disclaimer-programmes', kind: 'manual', build: 'both', level: 'medium', match: /Remission and Early Management Programme/, text: 'Outcome wording without "Individual results may vary" on /programmes.html and /pricing.html (the line is on / and /weight-care.html only)',
    pages: '/programmes.html, /pricing.html', rule: 'R3: every outcome claim carries the disclaimer on the same page.', safe: 'Add under the programme card: "Individual results may vary."', who: 'Lawyer + Jithin' },
];

/** where each switched-OFF page is covered: the scan of the every-switch-ON build lists the GLP-1 page and the Malayalam pages; the
 *  terms searched are in scripts/compliance-scan.mjs (TERMS). With every switch OFF the scan finds only the `build: 'both'` rows. */
export const coveredBy = (sentence, build) => FINDINGS.find((f) => f.kind !== 'manual' && (build === 'all' || f.build === 'both') && f.match.test(sentence)) ?? null;
