// Draft claims that are HIDDEN on the real build until someone signs them off (FIX-2, Task 1).
//
// A row here is shown only when `approved` is true — or in a build made with SHOW_DRAFT_CLAIMS=1 (the review build:
// dist-draft/, never live). Without it the page uses the row's `fallback` wording; a row without a fallback is simply
// left out (the page closes up: no gap, no separator). To turn a claim on for good: set `approved: true` on its row here.
// That is the one place. (scripts/claims-to-review.mjs lists these rows too, so the go-live guard and Dr. Rakesh's
// review list read the same `approved`.)
//
// Never type a claim's words in a page: pages read them from here (src/lib/draft-claims.ts).

export interface GatedClaim {
  /** the words, exactly as shown when the claim is on */
  text: string;
  /** shown instead while the claim is off (from docs/claims-to-review.md). Empty = nothing is shown. */
  fallback: string;
  /** why it needs a review (docs/claims-to-review.md) */
  why: string;
  who?: string;
  /** set true ONLY when the named person has signed it off */
  approved: boolean;
}

/** a sentence the page adds after the claim, whichever wording is shown */
export const ASK_DOCTOR = 'Ask your doctor first.';

export const gatedClaims = {
  /** home hero trust row: "60,000+ patients in Kerala". The number is src/data/site.ts patients.text. No fallback: the item is left out. */
  heroPatients: {
    text: '60,000+ patients in Kerala',
    fallback: '',
    why: 'patient count in the home hero trust row (demo row 19, Jithin 6 Dec 2026). UNSUBSTANTIATED: needs a record on file before go-live (src/data/site.ts patients, verified: false). Hidden until approved: the item is left out',
    who: 'Nirmal',
    approved: false,
  },
  /** Our Story, 4th card: the same number. No fallback: the card is left out (the other three stay). */
  ourStoryPatients: {
    text: 'patients across Kerala trust SugarCARE with their care.',
    fallback: '',
    why: 'patient count 60,000+ (src/data/site.ts patients; needs a record on file). Hidden until approved: the card is left out',
    who: 'Nirmal',
    approved: false,
  },
  /** home, "Modern medicine, backed by evidence": the amber warning. The page adds ASK_DOCTOR after either wording. */
  cureWarning: {
    text: 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own.',
    fallback: 'Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own.',
    why: 'the demo\'s amber warning, word for word. It contains the banned word "cure" (it warns AGAINST cure claims); allowed only as this one exact sentence on the home page (Jithin, 6 Dec 2026) and only in the draft build until signed off. Sign-off by Dr. Rakesh AND the lawyer before go-live. Until then the page shows the fallback wording from docs/claims-to-review.md',
    who: 'Dr. Rakesh + Lawyer',
    approved: false,
  },
  /** HbA1c post, "How it is usually read": three readings. Shown only when all three are on; no fallback: the heading and the list are left out. */
  hba1cLow: {
    text: 'Below 5.7% — usual range',
    fallback: '',
    why: 'HbA1c reading (demo row 115, Jithin 6 Dec 2026): a clinical threshold with a % figure; allowed as these exact lines in the HbA1c post only, and only in the draft build until signed off. Sign-off by Dr. Rakesh',
    approved: false,
  },
  hba1cMid: {
    text: '5.7% to 6.4% — higher than usual (prediabetes range)',
    fallback: '',
    why: 'HbA1c reading (demo row 115, Jithin 6 Dec 2026): a clinical threshold with a % figure; allowed as these exact lines in the HbA1c post only, and only in the draft build until signed off. Sign-off by Dr. Rakesh',
    approved: false,
  },
  hba1cHigh: {
    text: '6.5% or above — in the diabetes range',
    fallback: '',
    why: 'HbA1c reading (demo row 115, Jithin 6 Dec 2026): a clinical threshold with a % figure; allowed as these exact lines in the HbA1c post only, and only in the draft build until signed off. Sign-off by Dr. Rakesh',
    approved: false,
  },
} satisfies Record<string, GatedClaim>;

export type GatedKey = keyof typeof gatedClaims;
export const gatedKeys = Object.keys(gatedClaims) as GatedKey[];

/** blocks of a post that belong to a claim: the post JSON says `"claim": "hba1c-readings"` on them */
export const claimGroups = {
  'hba1c-readings': ['hba1cLow', 'hba1cMid', 'hba1cHigh'],
} as const satisfies Record<string, readonly GatedKey[]>;
export type ClaimGroup = keyof typeof claimGroups;
