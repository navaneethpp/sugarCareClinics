// HOME-INTERACTIVE (9 Dec 2026): the decisions for the three home sections behind the `homeInteractive` switch (OFF) — Jithin's four,
// and (follow-up 1) Dr. Rakesh's on the Weight → Cholesterol link.
// None is recorded yet. While the switch is ON, a live build lists every decision without an approval record (src/lib/go-live.ts),
// exactly like the draft claim rows; while it is OFF they count for nothing (the sections are not built). The after-live list
// (docs/confirm/claims-to-review-after-live.csv, scripts/claims-after-live.mjs) shows them in its DRAFT part.
// To record one: add `approval: { approved_by, date, basis, review_status }` (src/lib/claim-approval.ts) to that row.
import { hasApproval, type ClaimApproval } from '../lib/claim-approval.ts';
import { homeInteractive as c } from './copy.ts';

interface Decision { id: string; owner: 'Jithin' | 'Dr. Rakesh'; en: string; why: string; note: string; approval?: ClaimApproval }
const list = (xs: readonly string[]) => xs.map((x) => `"${x}"`).join(', ');
const RAW: Decision[] = [
  {
    id: 'image-plate-photo',
    owner: 'Jithin',
    en: 'Plate photo is AI-made (food only)',
    why: 'The home plate photo (Keep eating Kerala food) is AI-made: food only, no person. OK to use it on the site?',
    note: 'File src/assets/home/smarter-plate.webp (from the demo smarter.webp). The house rule bans AI faces; AI food photos are allowed by the brand guide.',
  },
  {
    id: 'decision-hi-shadow',
    owner: 'Jithin',
    en: 'Soft shadow under the lifted plate part and the lifted body-map dot',
    why: 'The brand rules say no heavy shadows. The 3D lift (move + soft shadow, only while a part is active) is the exception Jithin gave for these demos. Keep it?',
    note: 'Shadow: drop-shadow(0 18px 18px 35% ink) + (0 4px 5px 20% ink) on the plate part; (0 10px 10px 35% ink) on the dot. Visitors who ask for less motion get no lift.',
  },
  {
    id: 'decision-hi-malayalam-on-en',
    owner: 'Jithin',
    en: 'A Malayalam chat card on the English home page',
    why: 'The brand guide says not to mix Malayalam and English in one view (a language toggle instead). This card shows a Malayalam chat on the English page, as the demo does. OK?',
    note: 'The words are marked lang="ml" and use Noto Sans Malayalam (self-hosted). The malayalam switch (EN / മല toggle) stays OFF.',
  },
  {
    id: 'decision-hi-labels',
    owner: 'Jithin',
    en: 'Labels, alt text and screen-reader words of the three sections',
    why: 'Words that are not sentences on the page: the plate alt text (as briefed), button and dot names, and what a screen reader hears on the voice notes (written for the site: the demo has none), and the phone-mock names. OK as written?',
    note: `Plate alt: "${c.plate.alt}". Portion buttons: ${list(Object.values(c.plate.portions).map((p) => p.name))}. Box labels: ${list(c.plate.labels)}. `
      + `Body map group: "${c.body.label}"; dots: ${list(Object.values(c.body.dots).map((d) => d.name))}. `
      + `Voice notes (pictures, no button, no sound — UI-FIXES-1 B1): read out "${c.chats.voiceNote(24)}", "${c.chats.voiceNote(18)}". `
      + `Each phone mock is named "Example conversation: <caption>".`,
  },
  {
    // follow-up 1 (Jithin, 9 Dec 2026): the link was added so the drawing matches the Weight line, which stays as it is
    id: 'decision-hi-wt-chol-link',
    owner: 'Dr. Rakesh',
    en: 'Dr. Rakesh: confirm Weight -> Cholesterol link',
    why: 'The body map now draws a Weight → Cholesterol link (not in the demo), so the picture matches the Weight line "Extra weight, mostly around the waist, pushes up sugar, BP and cholesterol." Is the link right?',
    note: 'Tapping Weight draws its links to Heart, Kidneys, Sugar, BP and Cholesterol. The line itself is unchanged (its own row above). Added by Jithin on 9 Dec 2026.',
  },
];
export const HOME_INTERACTIVE_DECISIONS = RAW.map((d) => ({ ...d, approved: hasApproval(d.approval) }));
