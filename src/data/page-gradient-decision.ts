// CARD-DEPTH follow-up 1 (9 Dec 2026): Jithin's decision on the `pageGradient` switch (OFF). CLAUDE.md ("Brand") bans what the switch
// adds — "No gradients", orange "never a button, background or warning" — and the brand skill keeps brand colour at ~10 % of a surface
// (20 % ceiling). While the switch is ON a live build lists this row until it carries an approval record (src/lib/go-live.ts).
// Jithin judges it on a Vercel preview (PREVIEW_PAGE_GRADIENT=1). If he approves, CLAUDE.md needs the exception lines too (report).
// To record it: add `approval: { approved_by, date, basis, review_status }` (src/lib/claim-approval.ts).
import { hasApproval, type ClaimApproval } from '../lib/claim-approval.ts';

interface Decision { id: string; owner: 'Jithin'; en: string; why: string; note: string; approval?: ClaimApproval }
const RAW: Decision = {
  id: 'decision-page-gradient',
  owner: 'Jithin',
  en: 'Moving brand-colour page background, solid white cards',
  why: 'CLAUDE.md says "No gradients" and orange is "never a button, background or warning"; the brand keeps brand colour near 10 % of a surface. The pageGradient switch puts soft purple and orange fields behind every page, drifting slowly. Keep it?',
  note: 'Purple #4A2FA0 field up to 20 %, orange #E86A1A field up to 25 %, never overlapping; drift 50 s loop, none with reduced motion, none in print. Light bands see-through, IN cards solid white + soft shadow, fine print on the page in the secondary grey. Details: docs/reports/CARD_DEPTH_REPORT.md (Follow-up 1).',
};
export const PAGE_GRADIENT_DECISION = { ...RAW, approved: hasApproval(RAW.approval) };
