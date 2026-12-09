// Feature switches. All OFF until Jithin turns them on.
// OFF means the thing is not in the HTML at all (not hidden with CSS).
export const flags = {
  /** EN / മല language toggle in the header + Malayalam pages */
  malayalam: false,
  /** GLP-1 care page and its footer link */
  glp1: false,
  /** "Check your report" page and its header/footer links */
  reportCheck: false,
  /** measuring (Phase 4): the consent banner, the footer "Cookie settings" button, the tracker and the ON texts of the
   *  cookie policy and privacy notice. OFF = none of it is in the HTML. No tool is chosen yet (Jithin decides after all
   *  builds), so even ON nothing is sent until an adapter is added. Test builds: TEST_TRACKING=1 (dist-tracking/).
   *  (Replaces the old `cookieSettings` switch, which only showed the footer link.) */
  tracking: false,
  /** HOME-INTERACTIVE (9 Dec 2026, for Jithin's review): the home page's plate PHOTO with tappable portions, the body map
   *  (instead of the 3-circle picture) and two more WhatsApp cards (Malayalam, voice note). OFF = the home page is byte-for-byte
   *  main's. All their words are DRAFT rows (scripts/claims-to-review.mjs, when 'homeInteractive'). Preview builds only:
   *  PREVIEW_HOME_INTERACTIVE=1 (src/lib/switches.ts); a live build or a Vercel production build refuses that variable. */
  homeInteractive: false,
} as const;

export type Flag = keyof typeof flags;
