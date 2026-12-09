// Draft-claims switch (FIX-2, Task 1). The claims in src/data/gated-claims.ts are hidden until they carry an approval record (approved is derived from it).
// 8 Dec 2026: all six rows now carry Jithin's go-live record, so they show on every build; take a record away and the claim is hidden again.
// SHOW_DRAFT_CLAIMS=1 is the review build only (dist-draft/): it shows every gated claim so Dr. Rakesh and the lawyer can read it
// in place. It can never be combined with PUBLIC_SITE_LIVE=true (the build fails and lists the unapproved claims).
//
// Pure functions: the claim rows and the switch are passed in, so tests can use made-up claims.
import { gatedClaims, claimGroups, ASK_DOCTOR, type GatedClaim, type GatedKey, type ClaimGroup } from '../data/gated-claims.ts';

type Env = Record<string, string | undefined>;

/** only the exact string "1" turns it on (same strictness as PUBLIC_SITE_LIVE) */
export const draftRequested = (env: Env = process.env): boolean => env.SHOW_DRAFT_CLAIMS === '1';

/** is this claim shown? approved, or the review build */
export const claimOn = (c: Pick<GatedClaim, 'approved'>, draft: boolean = draftRequested()): boolean => c.approved || draft;

/** the words to show for a claim: its text when on, else its fallback ('' = show nothing) */
export const claimWords = (c: Pick<GatedClaim, 'approved' | 'text' | 'fallback'>, draft: boolean = draftRequested()): string =>
  claimOn(c, draft) ? c.text : c.fallback;

/** a group of claims (one list, one heading) is shown only when EVERY claim in it is on */
export const groupOn = (keys: readonly GatedKey[], claims: Record<string, GatedClaim> = gatedClaims, draft: boolean = draftRequested()): boolean =>
  keys.length > 0 && keys.every((k) => claimOn(claims[k], draft));

/** PUBLIC_SITE_LIVE=true together with SHOW_DRAFT_CLAIMS=1: the problems to print (empty = no conflict) */
export function liveWithDraftProblems(live: boolean, draft: boolean, claims: Record<string, GatedClaim> = gatedClaims): string[] {
  if (!(live && draft)) return [];
  const open = Object.entries(claims).filter(([, c]) => !c.approved);
  return [
    'PUBLIC_SITE_LIVE=true cannot be combined with SHOW_DRAFT_CLAIMS=1 — a live site never shows draft claims',
    ...(open.length
      ? open.map(([k, c]) => `draft claim not approved: ${k} — "${c.text}"${c.who ? ` (sign-off: ${c.who})` : ''}`)
      : ['(every gated claim is already approved: drop SHOW_DRAFT_CLAIMS)']),
  ];
}

// ---- used by the pages ----
/** the live switch, read the same way as src/lib/site-live.ts (import.meta.env is absent when plain Node runs the tests) */
const siteLive = (): boolean => (import.meta as { env?: Record<string, string | undefined> }).env?.PUBLIC_SITE_LIVE === 'true';

/** is the review build on? Throws (so no page is made) if the site is live at the same time */
export function draftOn(): boolean {
  const draft = draftRequested();
  const problems = liveWithDraftProblems(siteLive(), draft);
  if (problems.length) throw new Error(`draft claims on a live build:\n  ${problems.join('\n  ')}`);
  return draft;
}

/** words of a claim of this site, for a page (key from src/data/gated-claims.ts) */
export const words = (key: GatedKey): string => claimWords(gatedClaims[key], draftOn());
export const shown = (key: GatedKey): boolean => claimOn(gatedClaims[key], draftOn());
export const groupShown = (group: ClaimGroup): boolean => groupOn(claimGroups[group], gatedClaims, draftOn());

/** the home amber warning: the claim (or its fallback) and then "Ask your doctor first." */
export const evidenceWarning = (draft: boolean = draftOn(), claims: Record<'cureWarning', GatedClaim> = gatedClaims): string => `${claimWords(claims.cureWarning, draft)} ${ASK_DOCTOR}`;

/** the patient count for the hero and Our Story: site.patients.text only while its claim is on; '' = hide */
export const patientCount = (count: string, key: 'heroPatients' | 'ourStoryPatients', draft: boolean = draftOn(), claims: Record<'heroPatients' | 'ourStoryPatients', GatedClaim> = gatedClaims): string =>
  claimOn(claims[key], draft) ? count : '';
