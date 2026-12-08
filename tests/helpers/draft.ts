// FIX-2: the draft-claims switch as the tests see it. `npm test` builds dist/ WITHOUT it (the draft claims are hidden: fallback
// wording, or the item is left out); `npm run test:draft` builds dist-draft/ WITH SHOW_DRAFT_CLAIMS=1 (every draft claim shown).
// Words are typed here on purpose (not imported from src/): if the page copy drifts, the check fails.
export const DRAFT = process.env.SHOW_DRAFT_CLAIMS === '1';

/** the amber warning on the home page, in each build */
export const WARNING_DRAFT = 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own. Ask your doctor first.';
export const WARNING_DEFAULT = 'Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first.';
export const WARNING = DRAFT ? WARNING_DRAFT : WARNING_DEFAULT;
