// CARD-DEPTH (9 Dec 2026): Jithin's decision on the `cardDepth` switch (OFF). CLAUDE.md ("Brand": "No gradients, no heavy shadows.")
// bans what the switch adds, so while it is ON a live build lists this row until it carries an approval record (src/lib/go-live.ts).
// Jithin judges it on a Vercel preview (PREVIEW_CARD_DEPTH=1). If he approves, CLAUDE.md needs the exception line too (report).
// To record it: add `approval: { approved_by, date, basis, review_status }` (src/lib/claim-approval.ts).
import { hasApproval, type ClaimApproval } from '../lib/claim-approval.ts';

interface Decision { id: string; owner: 'Jithin'; en: string; why: string; note: string; approval?: ClaimApproval }
const RAW: Decision = {
  id: 'decision-card-depth',
  owner: 'Jithin',
  en: 'Soft top tint and soft shadow on cards',
  why: 'CLAUDE.md says "No gradients, no heavy shadows." The cardDepth switch adds a soft purple tint at the top of each card and a soft two-layer shadow. Keep it?',
  note: 'Tint: brand purple #4A2FA0 at 6 % → transparent at 25 % of the card height. Shadow: 0 1px 2px ink 6 % + 0 10px 24px -10px ink 16 %. None in print. Cards: docs/reports/CARD_DEPTH_REPORT.md.',
};
export const CARD_DEPTH_DECISION = { ...RAW, approved: hasApproval(RAW.approval) };
