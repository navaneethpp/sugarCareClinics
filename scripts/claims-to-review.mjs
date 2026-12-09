#!/usr/bin/env node
// Writes docs/claims-to-review.md: every health claim the site shows, with the exact sentence and the pages it
// is on, for Dr. Rakesh to approve. The sentences are copied from the demo (src/data/copy.ts, src/data/faq.ts,
// src/content) — they are NOT rewritten here. Pages are found by searching the built HTML, so run after a build:
//   npm run build && node scripts/claims-to-review.mjs
// tests/pages.spec.ts fails if a listed sentence is no longer on any page (the list must not go stale).
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { videos } from '../src/data/videos.ts';
import { glp1, glp1Claims } from '../src/data/glp1.ts';
import { FINDINGS } from './compliance-findings.mjs';
import { gatedClaims } from '../src/data/gated-claims.ts';
import { GO_LIVE_APPROVAL, claimId, hasApproval } from '../src/lib/claim-approval.ts';
import { homeInteractive as hi } from '../src/data/copy.ts';

/** HOME-INTERACTIVE draft rows (when 'homeInteractive'): every sentence the three sections add. Plate rows hold the WHOLE box as the page
 *  reads it (name, then Calories / Carbs / Protein). Button and dot names (Rice, Sugar, Heart …) are labels, not claims: not listed. */
const hiBox = (p) => `${p.box} ${hi.plate.labels[0]} ${p.kcal} ${hi.plate.labels[1]} ${p.carbs} ${hi.plate.labels[2]} ${p.protein}`;
export const HOME_INTERACTIVE_ROWS = [
  // Task A — plate photo (numbers: Anjana)
  ...Object.values(hi.plate.portions).map((p) => ({ text: hiBox(p), why: 'nutrition numbers for the portion in the photo (calories, carbs, protein) — demo plate.html, source of the numbers not on file', who: 'Anjana' })),
  { text: hi.plate.footnote, why: 'footnote under the nutrition numbers', who: 'Anjana' },
  { text: hi.plate.hint, why: 'hint line under the plate words (how to use the photo)', who: 'Jithin' },
  // Task B — body map (lines: Dr. Rakesh)
  ...Object.values(hi.body.dots).map((d) => ({ text: d.line, why: `body-map line for "${d.name}" — cause-and-effect statement (demo body-map.html)`, who: 'Dr. Rakesh' })),
  { text: hi.body.hint, why: 'hint line under the "Diabetes is rarely just about sugar" words (how to use the body map)', who: 'Jithin' },
  // Task C — two WhatsApp cards (Malayalam: the native reader; voice notes: Nidhin / Anjana confirm they are answered)
  ...hi.chats.ml.msgs.map((m) => ({ text: m.ml, ml: true, why: `Malayalam example chat (${m.me ? 'patient' : 'coordinator'}${/ചോറ്/.test(m.ml) ? ': less rice, more vegetables — diet advice' : ''}) — native reader to check it reads like Kerala speech`, who: 'Native reader' })),
  { text: hi.chats.ml.cap, why: 'caption: Malayalam chat on the English home page', who: 'Jithin' },
  ...hi.chats.voice.msgs.filter((m) => m.t).map((m) => ({ text: m.t, why: `voice-note example chat (${m.me ? 'patient' : 'coordinator'}) — confirm the team listens to voice notes and replies like this`, who: 'Nidhin / Anjana' })),
  { text: hi.chats.voice.cap, why: 'caption: service promise that patients can send voice notes on WhatsApp', who: 'Nidhin / Anjana' },
].map((r) => ({ ...r, when: 'homeInteractive' }));

/** the gated claims as claim rows (gated: true = on a page only while approved, or in the SHOW_DRAFT_CLAIMS=1 review build) */
const gatedRows = Object.entries(gatedClaims).map(([key, c]) => ({ text: c.text, why: c.why, ...(c.who ? { who: c.who } : {}), approval: c.approval, gated: true, key }));

/** { text: exact words as shown, why: what to check, approved: set true only when signed off (who: Dr. Rakesh for
 *  health claims, Jithin for business terms) — a live build FAILS while any row is not approved (go-live guard) } */
const RAW_CLAIMS = [
  // what we treat (demo #home-treat)
  { text: 'High sugar, BP, cholesterol and extra weight feed each other and, over time, strain the heart and kidneys.', why: 'cause-and-effect statement', approval: GO_LIVE_APPROVAL },
  { text: 'Doctors call this cardio-kidney-metabolic (CKM) health.', why: 'medical term and definition', approval: GO_LIVE_APPROVAL },
  { text: 'So one team checks and treats them together — and catches problems early, when they are easiest to manage.', why: 'outcome claim (early detection, easier to manage)', approval: GO_LIVE_APPROVAL },
  { text: 'From early warning signs to long-standing diabetes.', why: 'scope of care', approval: GO_LIVE_APPROVAL },
  { text: 'Checked at every visit and treated with your sugar plan.', why: 'process promise (BP at every visit)', approval: GO_LIVE_APPROVAL },
  { text: 'Lipid tests and treatment to protect your heart.', why: 'benefit claim (protects the heart)', approval: GO_LIVE_APPROVAL },
  { text: 'Doctor-led weight care, not a diet chart.', why: 'comparison with diet charts', approval: GO_LIVE_APPROVAL },
  { text: 'Often found with diabetes and extra weight; watched with simple tests.', why: 'clinical statement (fatty liver)', approval: GO_LIVE_APPROVAL },
  { text: 'Urine and blood tests that catch kidney changes early.', why: 'detection claim', approval: GO_LIVE_APPROVAL },
  { text: 'Tested and treated alongside your other conditions.', why: 'scope of care (thyroid)', approval: GO_LIVE_APPROVAL },
  { text: 'Hormone, sugar and weight care for women with PCOS.', why: 'scope of care (PCOS)', approval: GO_LIVE_APPROVAL },
  { text: 'If you need a specialist, your doctor refers you and keeps your plan in one place.', why: 'process promise (referrals)', approval: GO_LIVE_APPROVAL },
  // tests, treatment and medicines (demo #home-tests)
  { text: 'HbA1c, sugar, cholesterol, thyroid, kidney and liver tests — so we know exactly what we are treating.', why: 'test list and purpose', approval: GO_LIVE_APPROVAL },
  { text: 'Regular checks of kidneys, feet, nerves, eyes and heart, and problems treated in your plan.', why: 'complication screening promise', approval: GO_LIVE_APPROVAL },
  { text: 'Your prescribed medicines from our licensed pharmacy, delivered before they run out.', why: 'pharmacy licence (fact to confirm) and delivery promise', approval: GO_LIVE_APPROVAL },
  // care that continues (demo #home-care)
  { text: 'Repeat tests and complication checks. Your doctor adjusts the plan.', why: 'care schedule (every 3 months)', approval: GO_LIVE_APPROVAL },
  // Metabolic Health Check
  { text: 'One check shows how your sugar, heart, liver, kidneys, nerves and leg blood flow are doing — explained by a doctor. Then you decide what is next.', why: 'what the check can show', approval: GO_LIVE_APPROVAL },
  { text: 'Sugar, heart, liver, kidneys, nerves and leg blood flow — checked together and explained by a doctor.', why: 'what the check can show', approval: GO_LIVE_APPROVAL },
  { text: 'Cholesterol and triglycerides — your heart risk', why: 'test explanation (lipids)', approval: GO_LIVE_APPROVAL },
  { text: 'Liver health, including signs of fatty liver', why: 'test explanation (LFT)', approval: GO_LIVE_APPROVAL },
  { text: 'How well your kidneys filter', why: 'test explanation (creatinine)', approval: GO_LIVE_APPROVAL },
  { text: 'Early signs of kidney damage (urine test)', why: 'test explanation (UACR)', approval: GO_LIVE_APPROVAL },
  { text: 'Blood flow in your legs — a painless BP check at ankle and arm', why: 'test explanation (ABI)', approval: GO_LIVE_APPROVAL },
  { text: 'Feeling in your feet, to catch nerve damage early', why: 'test explanation (nerve check)', approval: GO_LIVE_APPROVAL },
  { text: 'Come fasting for 8–10 hours — water is fine', why: 'preparation instruction', approval: GO_LIVE_APPROVAL },
  // weight care (demo #home-weight)
  { text: 'Weight is a medical condition, not a lack of willpower.', why: 'medical statement', approval: GO_LIVE_APPROVAL },
  { text: 'If medicines could help, your doctor decides and watches how you do.', why: 'medicines for weight (no medicine is named)', approval: GO_LIVE_APPROVAL },
  { text: 'What we aim for: more energy, better sleep, steadier sugar and BP, easier joints.', why: 'outcome claim (worded as an aim)', approval: GO_LIVE_APPROVAL },
  { text: 'Individual results may vary. Medicines are prescribed only after a doctor’s assessment.', why: 'disclaimer wording', approval: GO_LIVE_APPROVAL },
  // questions (demo FAQ)
  { text: 'We use modern, evidence-based medicine only.', why: 'treatment approach', approval: GO_LIVE_APPROVAL },
  { text: 'some can affect sugar, the liver or kidneys, or mix badly with medicines. Never stop prescribed medicines without asking your doctor.', why: 'safety advice on herbal products', approval: GO_LIVE_APPROVAL },
  { text: 'Finding out early makes it easier to manage.', why: 'outcome claim (early diagnosis)', approval: GO_LIVE_APPROVAL },
  { text: 'We check your kidneys, feet, nerves, eyes and heart regularly and treat problems early.', why: 'complication care promise', approval: GO_LIVE_APPROVAL },
  { text: 'Evidence-based modern medicine, with diet and exercise changes and a care team that follows up.', why: 'treatment approach', approval: GO_LIVE_APPROVAL },
  { text: 'It is especially useful if you have high sugar, BP, cholesterol or extra weight, or diabetes in the family.', why: 'who benefits from the check', approval: GO_LIVE_APPROVAL },
  { text: 'Medicines are used only if your doctor decides they suit you.', why: 'medicines for weight', approval: GO_LIVE_APPROVAL },
  // home hero (demo)
  { text: 'Diabetes rarely comes alone.', why: 'clinical statement (hero)', approval: GO_LIVE_APPROVAL },
  { text: 'Your doctor checks sugar, heart, kidneys and weight together, and your care team stays with you month after month', why: 'care promise (hero)', approval: GO_LIVE_APPROVAL },
  { text: 'Evidence-based modern medicine', why: 'trust line under the hero', approval: GO_LIVE_APPROVAL },
  // programmes (src/content/programmes)
  { text: 'Remission and Early Management Programme', why: 'programme NAME uses "remission" — the house rules ban reversal wording; Jithin / Dr. Rakesh to decide', approval: GO_LIVE_APPROVAL },
  { text: 'Most chosen', why: 'tag on the Diabetes Control card — needs numbers behind it, or remove', approval: GO_LIVE_APPROVAL },
  // business terms (Jithin): promises about money, delivery and home visits
  { text: 'No contract. Cancel any month. Pay at the clinic.', why: 'business terms (contract, cancelling, where to pay)', who: 'Jithin', approval: GO_LIVE_APPROVAL },
  { text: 'include applicable taxes unless stated', why: 'tax statement on prices', who: 'Jithin', approval: GO_LIVE_APPROVAL },
  { text: 'collect them at the clinic or get them delivered home in Kerala', why: 'medicine delivery area', who: 'Jithin', approval: GO_LIVE_APPROVAL },
  { text: 'Pay on delivery.', why: 'payment on delivery (example chat)', who: 'Jithin', approval: GO_LIVE_APPROVAL },
  // Phase 3 — Our story, About, In the news (demo v16). Business statements: Nirmal.
  { text: 'Kerala’s diabetes rate is about twice India’s average.', why: 'health statistic (needs a source)', approval: GO_LIVE_APPROVAL },
  { text: 'In tier-2 and tier-3 towns, care is usually a single visit, then silence until something goes wrong.', why: 'statement about care in smaller towns', approval: GO_LIVE_APPROVAL },
  { text: 'Our clinics run inside trusted local hospitals, so we reach new towns without new buildings.', why: 'business model (Clinic-in-Clinic)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'A coordinator on WhatsApp keeps every patient on track week to week.', why: 'process promise (every patient, every week)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Our own care platform: records, prescriptions, labs, reminders and the WhatsApp care desk in one place.', why: 'DM Pro description', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'We provide doctor-led diabetes and metabolic care through clinics inside partner hospitals and clinics across Malabar, with a coordinator who stays in touch on WhatsApp between visits.', why: 'what we provide, where', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Our care team includes doctors, dietitians, coordinators, lab staff and a licensed pharmacy.', why: 'team and pharmacy licence (fact to confirm)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Our backers are investors and advisers. They do not endorse any treatment.', why: 'backers’ role (PedalStart OK to be named)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'February 2026 numbers (three clinics, 40,000 patients) were correct then.', why: 'past figures quoted in the dated news note', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  // Phase 3 — blog (demo v16 posts 1 and 4). One row per post (Dr. Rakesh signs off the whole post: signedOff) and one
  // row per health / outcome sentence.
  { text: 'Diabetes, BP and kidneys: why we check them together', why: 'whole post — sign off (set signedOff: true in src/content/posts/diabetes-bp-kidneys.json)', approval: GO_LIVE_APPROVAL },
  { text: 'Each one strains the heart, blood vessels and kidneys, and each one makes the others harder to control.', why: 'cause-and-effect statement', approval: GO_LIVE_APPROVAL },
  { text: 'Kidney changes from diabetes or BP often cause no symptoms at first. A urine test (urine albumin) and a blood test (creatinine, eGFR) can find them early.', why: 'detection claim', approval: GO_LIVE_APPROVAL },
  { text: 'Keeping BP and cholesterol in range protects the heart, alongside keeping sugar in range.', why: 'benefit claim (protects the heart)', approval: GO_LIVE_APPROVAL },
  { text: 'Some medicines help with more than one of these, so your doctor looks at the whole picture before choosing.', why: 'medicine statement (no names)', approval: GO_LIVE_APPROVAL },
  { text: 'Your SugarCARE doctor reviews sugar (HbA1c), BP, cholesterol, weight, and kidney and liver tests together, and repeats them on a schedule that fits you.', why: 'process promise', approval: GO_LIVE_APPROVAL },
  { text: 'Looking after a parent’s diabetes from the Gulf', why: 'whole post — sign off (set signedOff: true in src/content/posts/gulf-parents.json)', approval: GO_LIVE_APPROVAL },
  { text: 'with your parent’s OK, you can join an online consultation.', why: 'service promise (family joins online consultation)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'our pharmacy delivers in Kerala, so refills don’t depend on someone driving to town.', why: 'delivery promise (areas to confirm)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  // Phase 3 — legal and information pages (DRAFT; wording also goes to the lawyer). Health and AI: Dr. Rakesh;
  // business and data promises: Nirmal.
  { text: 'We use AI only to help our team work faster. It never decides your treatment.', why: 'AI use statement', approval: GO_LIVE_APPROVAL },
  { text: 'AI helps our doctors and care team. A doctor decides your treatment and signs every prescription.', why: 'AI rule: a doctor decides and signs', approval: GO_LIVE_APPROVAL },
  { text: 'WhatsApp: AI may sort and translate messages so the right person replies sooner.', why: 'where AI is used (is this live?)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Do not start, stop or change any medicine without speaking to your doctor.', why: 'medicine safety line', approval: GO_LIVE_APPROVAL },
  { text: 'Very low or very high sugar with symptoms, chest pain, breathlessness, confusion — call 108 or go to the nearest hospital now.', why: 'emergency signs and number', approval: GO_LIVE_APPROVAL },
  // Task 12 (Jithin's pick A, 8 Dec 2026): the two live legal pages are the old site's text, word for word. One row each (its first paragraph stands for the whole page).
  { key: 'legal-privacy', text: 'This Privacy Policy is issued by HomoRx Healthtech Pvt Ltd, the legal entity behind SugarCARE Clinics. By using our services — whether at a clinic, via WhatsApp, or through our website — you agree to the practices described here.', why: 'WHOLE PAGE: the Privacy Policy is the current live text of the old site, copied word for word (docs/legal-source/privacy.txt); the lawyer has not read it', who: 'Lawyer', approval: GO_LIVE_APPROVAL },
  { key: 'legal-terms', text: 'These Terms & Conditions constitute a legal agreement between you (the patient or their authorised representative) and HomoRx Healthtech Pvt Ltd, operating as SugarCARE Clinics. By enrolling in any SugarCARE programme, booking a consultation, or using our WhatsApp coordinator service, you agree to these terms.', why: 'WHOLE PAGE: the Terms & Conditions are the current live text of the old site, copied word for word (docs/legal-source/terms.txt), including its own "Note for legal review" box; the lawyer has not read it', who: 'Lawyer', approval: GO_LIVE_APPROVAL },
  { text: 'We acknowledge complaints within 24 hours and aim to resolve them within 15 days.', why: 'grievance timelines', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'The current month is not refunded once a visit or service has been used.', why: 'refund term', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Refundable if the sample has not been collected.', why: 'lab test refund term', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Medicines are delivered by our licensed pharmacy only against a valid prescription.', why: 'pharmacy licence and delivery (areas, time, charges empty)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Payment: online or on delivery.', why: 'delivery payment options', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  { text: 'Every page is checked with automated accessibility tests before it is published.', why: 'accessibility process (true for this build)', who: 'Nirmal', approval: GO_LIVE_APPROVAL },
  // Phase 4 — cookie policy, privacy "This website" and the consent banner (tasks 4.2–4.3). `when`: shown only with
  // the tracking switch OFF ('off', the normal build) or ON ('on', the TEST_TRACKING=1 build); none = both.
  { text: 'Cookies are small files a website saves in your browser.', why: 'cookie policy: definition', who: 'Nirmal + lawyer', approval: GO_LIVE_APPROVAL },
  { text: 'When a page shows a video, it loads from youtube-nocookie.com only after you tap play. After that tap, YouTube may store its own data in your browser.', why: 'cookie + privacy policy: YouTube only after a tap', who: 'Nirmal + lawyer', approval: GO_LIVE_APPROVAL },
  { text: 'This website uses no tracking or advertising cookies, and it does not measure your visits.', why: 'cookie policy: nothing measured (tracking switch OFF)', who: 'Nirmal + lawyer', when: 'off', approval: GO_LIVE_APPROVAL },
  { text: 'Your cookie choice (Accept or Reject) and the date you made it, in your browser, for 6 months. After 6 months, or when this policy changes, we ask again.', why: 'cookie policy: what is stored and for how long', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'Visits to some pages of this website.', why: 'cookie policy: what is measured', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'Taps on the Call and WhatsApp buttons.', why: 'cookie policy: what is measured', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'If you reject, nothing is measured.', why: 'cookie policy: Reject', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'Call and WhatsApp work the same whichever you choose.', why: 'cookie policy: Reject changes nothing for the visitor (B24 "Can I still WhatsApp you if I say no?")', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'We never send health details. Visits to pages about health topics and blog articles are not counted, and a tap on those pages is sent without the page address.', why: 'cookie policy: no health data (src/lib/track-events.ts)', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'Use Cookie settings at the bottom of any page to change your choice at any time.', why: 'cookie policy: how to change the choice', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  { text: 'With your OK we measure visits to some pages and taps on Call and WhatsApp, to learn what helps people. We never send health details.', why: 'consent banner text (tracking switch ON)', who: 'Nirmal + lawyer', when: 'on', approval: GO_LIVE_APPROVAL },
  // Phase 4 (task 4.4) — one row per video: our tests cannot hear it, so a person watches it WITH SOUND.
  ...videos.map((v) => ({ text: v.title, why: `Watch with sound (YouTube ${v.youtubeId}): no cure / reversal claim, no patient shown without consent`, who: 'Jithin / Dr. Rakesh', approval: GO_LIVE_APPROVAL })),
  // Phase 4 (task 4.6) — the GLP-1 care page (switch `glp1`, OFF; `when: 'glp1'` = shown only in the switch test build
  // TEST_SWITCHES=…glp1 → dist-switches/). Dr. Rakesh: the clinical lines; the lawyer: the whole page.
  ...glp1Claims.map((c) => ({ text: c.text, why: `GLP-1 page, ${c.area}: demo v16 wording, unverified`, who: c.who, when: 'glp1', approved: false })),
  { text: glp1.title, why: 'GLP-1 page: the WHOLE page — advertising a prescription-only medicine class, no promise, DRAFT label, nothing named', who: 'Lawyer', when: 'glp1', approved: false },
  // demo parity (6 Dec 2026): sections and articles added from demo v16, wording copied as it is
  { text: 'Every treatment we use has been tested in proper research and is prescribed by a registered doctor. We track your progress with lab tests, not promises.', why: 'evidence and prescriber claim (home, Modern medicine, backed by evidence)', approval: GO_LIVE_APPROVAL },
  // draft claims hidden until approved (src/data/gated-claims.ts is the ONE place for their words and their approved flag):
  // the hero patient count, the Our Story patient card, the amber "cure" warning, the three HbA1c readings (FIX-2, Task 1)
  ...gatedRows,
  { text: 'Medicines and advice follow national and international diabetes guidelines.', why: 'guideline-adherence claim', approval: GO_LIVE_APPROVAL },
  { text: 'Every prescription comes from a doctor registered with the medical council.', why: 'registration claim (fact to confirm)', approval: GO_LIVE_APPROVAL },
  { text: 'HbA1c, kidney and other tests show whether your plan is working.', why: 'test-based progress claim', approval: GO_LIVE_APPROVAL },
  { text: 'Your dietitian builds a plan around what you already cook — rice, thoran, curry — not a diet you can\'t keep.', why: 'process promise (home, Kerala plate)', approval: GO_LIVE_APPROVAL },
  { text: 'Half the plate: vegetables and thoran', why: 'diet advice (plate proportions)', approval: GO_LIVE_APPROVAL },
  { text: 'A quarter: red rice or chapati', why: 'diet advice (plate proportions)', approval: GO_LIVE_APPROVAL },
  { text: 'A quarter: fish, egg, dal or chicken', why: 'diet advice (plate proportions)', approval: GO_LIVE_APPROVAL },
  { text: 'General guide. Your dietitian adjusts it for you.', why: 'advice caveat', approval: GO_LIVE_APPROVAL },
  { text: 'Kerala\'s diabetes rate is about twice India\'s average, and in smaller towns care is often one visit and then nothing. We run clinics inside trusted local hospitals so steady care is close to home.', why: 'statistic (about twice India\'s average — source?) and "trusted" hospitals', approval: GO_LIVE_APPROVAL },
  { text: 'Matta (red) rice keeps more of its outer layer than white rice, so it has a little more fibre. But it is still rice, and the amount on your plate matters more than the colour.', why: 'nutrition statement (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'Keep rice to about a quarter of the plate — roughly one cup cooked at a meal.', why: 'diet advice (portion size, matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'Prefer rice at one main meal rather than three times a day.', why: 'diet advice (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'HbA1c shows your average blood sugar over the last two to three months. Unlike a fasting test, one sweet or one skipped meal does not change it much — which is why doctors use it to see the bigger picture.', why: 'medical explanation (HbA1c article)', approval: GO_LIVE_APPROVAL },
  { text: 'If you already have diabetes, your doctor will set a target that fits you; it is not the same for everyone.', why: 'medical statement (HbA1c article)', approval: GO_LIVE_APPROVAL },
  { text: 'Fill half the plate with thoran, avial or other vegetables first.', why: 'diet advice (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'Add a protein: fish, egg, dal, chicken or curd.', why: 'diet advice (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'Your dietitian will adjust this to your readings, your medicines and how active you are.', why: 'process promise (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'Is matta rice okay if you have diabetes?', why: 'medical question as a title (matta rice article)', approval: GO_LIVE_APPROVAL },
  { text: 'The 3-month sugar test, explained in plain words.', why: 'card text (HbA1c article)', approval: GO_LIVE_APPROVAL },
  // HOME-INTERACTIVE (9 Dec 2026) — DRAFT rows: on the home page ONLY while the `homeInteractive` switch is ON (preview builds,
  // PREVIEW_HOME_INTERACTIVE=1 → dist-home-interactive/). No approval record: a live build with the switch ON fails until each is signed off.
  // Words: src/data/copy.ts (homeInteractive), copied from the demos. `who` = the owner named in the task (after-live list, DRAFT section).
  ...HOME_INTERACTIVE_ROWS,
];

/** Every row, with its id and `approved`. `approved` is DERIVED from the approval record (src/lib/claim-approval.ts): no record, or a half-filled one,
 *  is not approved. The go-live guard reads this list; a live build fails for any shown row that is not approved, naming its id.
 *  Jithin's go-live decision (8 Dec 2026): every row except GLP-1 carries GO_LIVE_APPROVAL (review after launch). GLP-1 rows have no record. */
export const CLAIMS = RAW_CLAIMS.map((c) => ({ ...c, id: claimId(c.text, c.key), approved: hasApproval(c.approval) }));

const strip = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');

function htmlFiles(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? htmlFiles(full, base) : e.name.endsWith('.html') ? [path.relative(base, full).split(path.sep).join('/')] : [];
  });
}

/** claim text → list of page paths ("/clinics.html") in distDir that show it. `build`: 'homeInteractive' = the PREVIEW_HOME_INTERACTIVE=1 build
 *  (only the HOME-INTERACTIVE draft rows); 'off' = the normal build
 *  (claims with when 'on' are left out), 'on' = the TEST_TRACKING=1 build (only claims with when 'on'), 'draft' = the
 *  SHOW_DRAFT_CLAIMS=1 build (only the gated claims that are not approved yet: the normal build hides them). */
export function claimPages(distDir, build = 'off') {
  const pages = htmlFiles(distDir).filter((f) => f !== '404.html').map((f) => [`/${f === 'index.html' ? '' : f}`, strip(readFileSync(path.join(distDir, f), 'utf8'))]);
  // a gated claim that is not approved is on a page only in the SHOW_DRAFT_CLAIMS=1 review build ('draft'); an approved one is a normal row
  const hidden = (c) => c.gated && !c.approved;
  const list = CLAIMS.filter((c) => (build === 'draft' ? hidden(c) : !hidden(c) && (build === 'on' ? c.when === 'on' : build === 'glp1' ? c.when === 'glp1' : build === 'homeInteractive' ? c.when === 'homeInteractive' : c.when !== 'on' && c.when !== 'glp1' && c.when !== 'homeInteractive')));
  return new Map(list.map((c) => [c.text, pages.filter(([, text]) => text.includes(c.text)).map(([p]) => p)]));
}

export const shortList = (list) => {
  const clinicPages = list.filter((p) => !/^\/(|clinics|doctors|dietitians|programmes|pricing|metabolic-check|what-we-treat|weight-care)(\.html)?$/.test(p));
  const named = list.filter((p) => !clinicPages.includes(p));
  return [...named, ...(clinicPages.length > 2 ? [`every clinic page (${clinicPages.length})`] : clinicPages)].join(', ');
};

export function claimsMarkdown(distDir, trackingDir, switchesDir, draftDir) {
  const where = claimPages(distDir);
  const whereDraft = draftDir && existsSync(path.join(draftDir, 'index.html')) ? claimPages(draftDir, 'draft') : new Map();
  const whereGlp1 = switchesDir && existsSync(path.join(switchesDir, 'glp1-care.html')) ? claimPages(switchesDir, 'glp1') : new Map();
  const whereOn = trackingDir && existsSync(trackingDir) ? claimPages(trackingDir, 'on') : new Map();
  const pagesOf = (c) => c.gated && !c.approved
    ? (whereDraft.has(c.text) ? `${shortList(whereDraft.get(c.text)) || '— (not on a page yet)'} (hidden until approved; review build SHOW_DRAFT_CLAIMS=1 only)` : '— (hidden until approved: run `npm run test:draft` to list pages)')
    : c.when === 'glp1'
    ? (whereGlp1.has(c.text) ? `${shortList(whereGlp1.get(c.text)) || '— (not on a page yet)'} (glp1 switch ON only)` : '— (glp1 switch ON only: run `npm run test:switches` first to list pages)')
    : c.when === 'homeInteractive'
    ? '/ (homeInteractive switch ON only — preview builds; DRAFT, not signed off)'
    : c.when === 'on'
    ? (whereOn.has(c.text) ? `${shortList(whereOn.get(c.text)) || '— (not on a page yet)'} (tracking switch ON only)` : '— (tracking switch ON only: run `npm run test:tracking` first to list pages)')
    : `${shortList(where.get(c.text)) || '— (not on a page yet)'}${c.when === 'off' ? ' (tracking switch OFF only)' : ''}`;
  return [
    '# Claims to review (Dr. Rakesh: health claims · Jithin / Nirmal: business terms)',
    '',
    'Generated by `scripts/claims-to-review.mjs` from the built site — do not edit by hand. Each row is a health',
    'claim copied word for word from demo v16. Nothing here was rewritten by the build.',
    '**Go-live decision (Jithin, 8 Dec 2026): "Add the claims to the website. We will figure it out after live."** Every row except the GLP-1 rows carries an',
    'approval record (`approval` in `scripts/claims-to-review.mjs`, or in `src/data/gated-claims.ts`) and is shown as written; the list the owners read after launch is',
    '`docs/confirm/claims-to-review-after-live.csv`. A row WITHOUT a complete record is not approved: a live build fails and names its id. The older instructions below stay for new rows: please mark each row',
    '**OK**, **change to: …** or **remove**, and the words are then changed in `src/data/copy.ts`, `src/data/faq.ts`',
    'or `src/content/` (one place each). When a row is signed off, give it an `approval` record (src/lib/claim-approval.ts) in',
    '`scripts/claims-to-review.mjs` (the gated rows: in `src/data/gated-claims.ts`) — a live build (`PUBLIC_SITE_LIVE=true`) fails while any shown row has no approval record.',
    'A gated row without a record (none today) is NOT on the public build: it shows its fallback wording, or the item is left out. Only the review build (`SHOW_DRAFT_CLAIMS=1`, `dist-draft/`) shows it.',
    '',
    '| # | id | Exact sentence | Pages | What to check | Who | Approval record | Approved |',
    '|---|---|---|---|---|---|---|---|',
    ...CLAIMS.map((c, i) => `| ${i + 1} | ${c.id} | ${c.text.replace(/\|/g, '\\|')} | ${pagesOf(c)} | ${c.why} | ${c.who ?? 'Dr. Rakesh'} | ${c.approval ? `${c.approval.approved_by}, ${c.approval.date}, ${c.approval.basis} (review ${c.approval.review_status})` : '—'} | ${c.approved ? 'yes' : 'no'} |`),
    '',
    '## Compliance scan (Phase 5, B5)',
    '',
    'Found by `scripts/compliance-scan.mjs` on every built page, including the pages that are switched OFF (the GLP-1 page and the',
    'Malayalam pages, built in a test build only). It searched the visible text, alt text, titles, descriptions and file names for:',
    'cure, reverse / reversal, remission, diabetes-free, free from diabetes, guarantee, best, specialist, no.1, 100%, റിവേഴ്സൽ, മുക്തി,',
    'പൂർണ്ണമായി, മാറ്റിയെടുക്കാം — and for every number or outcome claim. **Nothing on the site was changed**: these rows are for the people in',
    '"Who" to decide. Result: none of cure, reverse, reversal, diabetes-free, free from diabetes, guarantee, best, no.1, 100% or the four',
    'Malayalam words appears anywhere (a test fails if one ever does); "remission" and "specialist" appear and are listed below.',
    'Rules: R1 no cure / reversal / remission claim · R2 no guaranteed or complete control · R3 outcome needs the disclaimer, a real person needs consent ·',
    'R4 every number needs a record · R5 no disparaging others · R6 titles must match a registered qualification · R7 an example must not read as a real patient ·',
    'R8 no advertising of a prescription-only medicine (GLP-1 page: HARD STOP). `tests/compliance.spec.ts` fails on a claim not listed here.',
    '',
    '| # | Level | Page(s) | Exact text | Rule broken | Suggested safe text | Who |',
    '|---|---|---|---|---|---|---|',
    ...FINDINGS.map((f, i) => `| C${i + 1} | ${f.level} | ${f.pages}${f.draft ? ' (draft build only — hidden on the public build)' : ''} | ${f.text.replace(/\|/g, '\\|')} | ${f.rule.replace(/\|/g, '\\|')} | ${f.safe.replace(/\|/g, '\\|')} | ${f.who} |`),
    '',
    'Doctor and dietitian profiles (built only with `PREVIEW_ALL_PEOPLE=1`, not published) also carry the demo’s',
    '"Conditions cared for" and "Helps with" paragraphs — see `people` in `src/data/copy.ts`.',
    '',
  ].join('\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dist = path.join(root, process.argv[2] || 'dist');
  if (!existsSync(dist)) throw new Error(`no ${dist} — run npm run build first`);
  writeFileSync(path.join(root, 'docs/claims-to-review.md'), claimsMarkdown(dist, path.join(root, 'dist-tracking'), path.join(root, 'dist-switches'), path.join(root, 'dist-draft')));
  console.log('wrote docs/claims-to-review.md');
}
