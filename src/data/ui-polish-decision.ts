// UI-POLISH (10 Dec 2026): Jithin's decision on the `uiPolish` switch (OFF). It breaks brand rules of CLAUDE.md and the brand skill: an
// AI-made person with a face (CLAUDE.md "Images: no AI faces"; brand skill "No AI-generated faces, ever"), WhatsApp green #008069 and beige
// #EFEAE2 on the chat cards (not brand tokens), a reversed (white) logo file, and a deeper hover shadow on cards ("no heavy shadows").
// While the switch is ON a live build lists this row until it carries an approval record (src/lib/go-live.ts). Jithin judges it on a
// Vercel preview (PREVIEW_UI_POLISH=1). If he approves, CLAUDE.md needs the exception lines too (docs/reports/UI_POLISH_REPORT.md).
// To record it: add `approval: { approved_by, date, basis, review_status }` (src/lib/claim-approval.ts).
import { hasApproval, type ClaimApproval } from '../lib/claim-approval.ts';

interface Decision { id: string; owner: 'Jithin'; en: string; why: string; note: string; approval?: ClaimApproval }
const RAW: Decision = {
  id: 'decision-ui-polish',
  owner: 'Jithin',
  en: 'UI polish: AI-made person on the body map, WhatsApp-look chat cards, card hover shadow, white footer logo',
  why: 'CLAUDE.md says "Images: no AI faces" and the brand allows no heavy shadows and only brand colours; the uiPolish switch shows an AI-made man on the home body map (chosen by Navaneeth), WhatsApp green and beige on the chat cards, a deeper shadow when a card is hovered and a white version of the logo in the footer. Keep it?',
  note: 'Body map: AI-generated photo, background cut out on the laptop. Chat cards: header #008069, chat area #EFEAE2 with our own dot pattern, sent bubbles #D9FDD3, ticks #53BDEB. Hover: translateY(-3px) + 0 2px 4px / 0 16px 32px -12px ink shadow. Footer logo: fills of "Sugar" changed to white, orange kept. Clinic photos: a shared licence-free placeholder until real photos (a live build fails while any clinic uses it). Details: docs/reports/UI_POLISH_REPORT.md.',
};
export const UI_POLISH_DECISION = { ...RAW, approved: hasApproval(RAW.approval) };
