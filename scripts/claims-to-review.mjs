#!/usr/bin/env node
// Writes docs/claims-to-review.md: every health claim the site shows, with the exact sentence and the pages it
// is on, for Dr. Rakesh to approve. The sentences are copied from the demo (src/data/copy.ts, src/data/faq.ts,
// src/content) — they are NOT rewritten here. Pages are found by searching the built HTML, so run after a build:
//   npm run build && node scripts/claims-to-review.mjs
// tests/pages.spec.ts fails if a listed sentence is no longer on any page (the list must not go stale).
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** { text: exact words as shown, why: what Dr. Rakesh should check } */
export const CLAIMS = [
  // what we treat (demo #home-treat)
  { text: 'High sugar, BP, cholesterol and extra weight feed each other and, over time, strain the heart and kidneys.', why: 'cause-and-effect statement' },
  { text: 'Doctors call this cardio-kidney-metabolic (CKM) health.', why: 'medical term and definition' },
  { text: 'So one team checks and treats them together — and catches problems early, when they are easiest to manage.', why: 'outcome claim (early detection, easier to manage)' },
  { text: 'From early warning signs to long-standing diabetes.', why: 'scope of care' },
  { text: 'Checked at every visit and treated with your sugar plan.', why: 'process promise (BP at every visit)' },
  { text: 'Lipid tests and treatment to protect your heart.', why: 'benefit claim (protects the heart)' },
  { text: 'Doctor-led weight care, not a diet chart.', why: 'comparison with diet charts' },
  { text: 'Often found with diabetes and extra weight; watched with simple tests.', why: 'clinical statement (fatty liver)' },
  { text: 'Urine and blood tests that catch kidney changes early.', why: 'detection claim' },
  { text: 'Tested and treated alongside your other conditions.', why: 'scope of care (thyroid)' },
  { text: 'Hormone, sugar and weight care for women with PCOS.', why: 'scope of care (PCOS)' },
  { text: 'If you need a specialist, your doctor refers you and keeps your plan in one place.', why: 'process promise (referrals)' },
  // tests, treatment and medicines (demo #home-tests)
  { text: 'HbA1c, sugar, cholesterol, thyroid, kidney and liver tests — so we know exactly what we are treating.', why: 'test list and purpose' },
  { text: 'Regular checks of kidneys, feet, nerves, eyes and heart, and problems treated in your plan.', why: 'complication screening promise' },
  { text: 'Your prescribed medicines from our licensed pharmacy, delivered before they run out.', why: 'pharmacy licence (fact to confirm) and delivery promise' },
  // care that continues (demo #home-care)
  { text: 'Repeat tests and complication checks. Your doctor adjusts the plan.', why: 'care schedule (every 3 months)' },
  // Metabolic Health Check
  { text: 'One check shows how your sugar, heart, liver, kidneys, nerves and leg blood flow are doing — explained by a doctor. Then you decide what is next.', why: 'what the check can show' },
  { text: 'Sugar, heart, liver, kidneys, nerves and leg blood flow — checked together and explained by a doctor.', why: 'what the check can show' },
  { text: 'Cholesterol and triglycerides — your heart risk', why: 'test explanation (lipids)' },
  { text: 'Liver health, including signs of fatty liver', why: 'test explanation (LFT)' },
  { text: 'How well your kidneys filter', why: 'test explanation (creatinine)' },
  { text: 'Early signs of kidney damage (urine test)', why: 'test explanation (UACR)' },
  { text: 'Blood flow in your legs — a painless BP check at ankle and arm', why: 'test explanation (ABI)' },
  { text: 'Feeling in your feet, to catch nerve damage early', why: 'test explanation (nerve check)' },
  { text: 'Come fasting for 8–10 hours — water is fine', why: 'preparation instruction' },
  // weight care (demo #home-weight)
  { text: 'Weight is a medical condition, not a lack of willpower.', why: 'medical statement' },
  { text: 'If medicines could help, your doctor decides and watches how you do.', why: 'medicines for weight (no medicine is named)' },
  { text: 'What we aim for: more energy, better sleep, steadier sugar and BP, easier joints.', why: 'outcome claim (worded as an aim)' },
  { text: 'Individual results may vary. Medicines are prescribed only after a doctor’s assessment.', why: 'disclaimer wording' },
  // questions (demo FAQ)
  { text: 'We use modern, evidence-based medicine only.', why: 'treatment approach' },
  { text: 'some can affect sugar, the liver or kidneys, or mix badly with medicines. Never stop prescribed medicines without asking your doctor.', why: 'safety advice on herbal products' },
  { text: 'Finding out early makes it easier to manage.', why: 'outcome claim (early diagnosis)' },
  { text: 'We check your kidneys, feet, nerves, eyes and heart regularly and treat problems early.', why: 'complication care promise' },
  { text: 'Evidence-based modern medicine, with diet and exercise changes and a care team that follows up.', why: 'treatment approach' },
  { text: 'It is especially useful if you have high sugar, BP, cholesterol or extra weight, or diabetes in the family.', why: 'who benefits from the check' },
  { text: 'Medicines are used only if your doctor decides they suit you.', why: 'medicines for weight' },
  // home hero (demo)
  { text: 'Diabetes rarely comes alone.', why: 'clinical statement (hero)' },
  { text: 'Your doctor checks sugar, heart, kidneys and weight together, and your care team stays with you month after month', why: 'care promise (hero)' },
  { text: 'Evidence-based modern medicine', why: 'trust line under the hero' },
  // programmes (src/content/programmes)
  { text: 'Remission and Early Management Programme', why: 'programme NAME uses "remission" — the house rules ban reversal wording; Jithin / Dr. Rakesh to decide' },
  { text: 'Most chosen', why: 'tag on the Diabetes Control card — needs numbers behind it, or remove' },
];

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

/** claim text → list of page paths ("/clinics.html") in distDir that show it */
export function claimPages(distDir) {
  const pages = htmlFiles(distDir).filter((f) => f !== '404.html').map((f) => [`/${f === 'index.html' ? '' : f}`, strip(readFileSync(path.join(distDir, f), 'utf8'))]);
  return new Map(CLAIMS.map((c) => [c.text, pages.filter(([, text]) => text.includes(c.text)).map(([p]) => p)]));
}

const shortList = (list) => {
  const clinicPages = list.filter((p) => !/^\/(|clinics|doctors|dietitians|programmes|pricing|metabolic-check|what-we-treat|weight-care)(\.html)?$/.test(p));
  const named = list.filter((p) => !clinicPages.includes(p));
  return [...named, ...(clinicPages.length > 2 ? [`every clinic page (${clinicPages.length})`] : clinicPages)].join(', ');
};

export function claimsMarkdown(distDir) {
  const where = claimPages(distDir);
  return [
    '# Claims to review (Dr. Rakesh)',
    '',
    'Generated by `scripts/claims-to-review.mjs` from the built site — do not edit by hand. Each row is a health',
    'claim copied word for word from demo v16. Nothing here was rewritten by the build; please mark each row',
    '**OK**, **change to: …** or **remove**, and the words are then changed in `src/data/copy.ts`, `src/data/faq.ts`',
    'or `src/content/` (one place each).',
    '',
    '| # | Exact sentence | Pages | What to check |',
    '|---|---|---|---|',
    ...CLAIMS.map((c, i) => `| ${i + 1} | ${c.text.replace(/\|/g, '\\|')} | ${shortList(where.get(c.text)) || '— (not on a page yet)'} | ${c.why} |`),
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
  writeFileSync(path.join(root, 'docs/claims-to-review.md'), claimsMarkdown(dist));
  console.log('wrote docs/claims-to-review.md');
}
