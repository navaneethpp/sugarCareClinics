// FAQ items, worded as in the demo. Answers with a price take it from src/content (never typed here).
import { formatPrice } from '../lib/format';

export interface FaqItem { q: string; a: string }
export interface FaqPrices { check: number; checkSeparate?: number }

export function faqs(p: FaqPrices) {
  return {
    treatOnly: { q: 'Do you treat only diabetes?', a: 'No. We also treat high BP, cholesterol, weight, fatty liver, thyroid, PCOS and early kidney problems — conditions that often come with diabetes. One team looks after all of them.' },
    herbal: { q: 'Do you use herbal or traditional remedies?', a: 'No. We use modern, evidence-based medicine only. If you take herbal or traditional products, tell your doctor — some can affect sugar, the liver or kidneys, or mix badly with medicines. Never stop prescribed medicines without asking your doctor.' },
    herbalShort: { q: 'Do you use herbal or traditional remedies?', a: 'No. We use modern, evidence-based medicine only. If you take herbal or traditional products, tell your doctor.' },
    checkWhat: { q: 'What is in the Metabolic Health Check?', a: `HbA1c, lipids, liver tests (LFT), creatinine and urine albumin (UACR), plus an ABI leg blood-flow check, a nerve check of your feet and a doctor consultation — ${formatPrice(p.check)}. Come fasting for 8–10 hours.` },
    notSure: { q: 'I’m not sure if I have diabetes. Can you find out?', a: 'Yes. Your doctor orders the right tests — HbA1c, fasting sugar and others — and explains the results. Finding out early makes it easier to manage.' },
    complications: { q: 'Do you manage complications?', a: 'Yes. We check your kidneys, feet, nerves, eyes and heart regularly and treat problems early. If you need a specialist, we refer you and keep your plan in one place.' },
    homeSample: { q: 'Can my blood sample be collected at home?', a: 'Yes, in selected areas. Our team comes to your home, and your results come to you on WhatsApp.' },
    weightDiet: { q: 'Is the weight programme just a diet?', a: 'No. It starts with a doctor’s check and tests, then a food plan from your dietitian and regular follow-up. Medicines are used only if your doctor decides they suit you.' },
    cancel: { q: 'Can I cancel any month?', a: 'Yes. Billing is monthly with no contract.' },
    kind: { q: 'What kind of treatment is it?', a: 'Evidence-based modern medicine, with diet and exercise changes and a care team that follows up.' },
    parents: { q: 'Can I book for my parents?', a: 'Yes. Book for a family member, or choose an online consultation if you live away.' },
    medicines: { q: 'Do you deliver medicines?', a: 'Yes. Medicines your doctor prescribes come from our licensed pharmacy — collect them at the clinic or get them delivered home in Kerala.' },
    whoFor: { q: 'Who is this for?', a: 'Anyone who wants to know their metabolic health — whether or not you have diabetes. It is especially useful if you have high sugar, BP, cholesterol or extra weight, or diabetes in the family.' },
    ...(p.checkSeparate
      ? { whyPrice: { q: `Why ${formatPrice(p.check)} and not ${formatPrice(p.checkSeparate)}?`, a: `${formatPrice(p.checkSeparate)} is what these tests and the consultation cost when booked one by one at SugarCARE. As a package you pay ${formatPrice(p.check)}.` } }
      : {}),
  } satisfies Record<string, FaqItem>;
}
