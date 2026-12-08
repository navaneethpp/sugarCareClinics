// Claim approval records (FIX-2 follow-up 2, Task 9; Jithin, 8 Dec 2026).
//
// A claim is "approved" only when its row carries a COMPLETE approval record: who approved it, on what date, on what basis,
// and where its review stands. The rows themselves stay where they were (scripts/claims-to-review.mjs and, for the claims a
// page hides while unapproved, src/data/gated-claims.ts) — this file only defines what a record is and what makes one valid.
// The go-live guard reads `approved`, which is DERIVED from the record: delete the record and the live build fails, naming
// the claim's id. There is no second list of approved claims.
import { createHash } from 'node:crypto';

export const REVIEW_STATUSES = ['pending', 'kept', 'changed', 'removed'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface ClaimApproval {
  approved_by: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
  basis: string;
  review_status: ReviewStatus;
}

/** Jithin's go-live decision of 8 Dec 2026, 13:37: "Add the claims to the website. We will figure it out after live." */
export const GO_LIVE_APPROVAL: ClaimApproval = {
  approved_by: 'Jithin',
  date: '2026-12-08',
  basis: 'go-live decision – review after launch',
  review_status: 'pending',
};

/** true only for a complete record: every field filled, the date a real calendar date, the status one of the four */
export function hasApproval(a: Partial<ClaimApproval> | undefined | null): a is ClaimApproval {
  if (!a || typeof a !== 'object') return false;
  const filled = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0;
  if (!filled(a.approved_by) || !filled(a.basis) || !filled(a.date) || !filled(a.review_status)) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date) || Number.isNaN(Date.parse(a.date)) || new Date(a.date).toISOString().slice(0, 10) !== a.date) return false; // 2026-02-31 is not a date
  return (REVIEW_STATUSES as readonly string[]).includes(a.review_status);
}

/** a claim's id: its key when it has one (gated claims), else "c-" + the first 8 hex digits of the SHA-1 of its exact text.
 *  Stable for as long as the words are, so a row can be found again by id in the review list. */
export const claimId = (text: string, key?: string): string => key ?? `c-${createHash('sha1').update(text).digest('hex').slice(0, 8)}`;
