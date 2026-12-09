// FIX-2: the draft-claims switch as the tests see it. `npm test` builds dist/ WITHOUT it (an unapproved draft claim is hidden: fallback
// wording, or the item is left out; an approved one shows); `npm run test:draft` builds dist-draft/ WITH SHOW_DRAFT_CLAIMS=1 (every draft claim shown).
// Words are typed here on purpose (not imported from src/): if the page copy drifts, the check fails.
import { gatedClaims } from '../../src/data/gated-claims';

// 8 Dec 2026 (Jithin's go-live decision): the six gated claims carry an approval record, so the normal build shows them too. DRAFT therefore means
// "the gated claims are SHOWN in this build": the review build, or every row approved (only the flags are read from src/; the words stay typed here).
// Take a record away (a row without one is hidden again) and the normal-build expectations follow it.
export const DRAFT = process.env.SHOW_DRAFT_CLAIMS === '1' || Object.values(gatedClaims).every((c) => c.approved);

/** the amber warning on the home page, in each build */
export const WARNING_DRAFT = 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own. Ask your doctor first.';
export const WARNING_DEFAULT = 'Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first.';
export const WARNING = DRAFT ? WARNING_DRAFT : WARNING_DEFAULT;
