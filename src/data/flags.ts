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
  /** CARD-DEPTH (9 Dec 2026, a design experiment for Jithin's review): a soft top tint (brand purple 6 %, top 25 % of the card) and a
   *  soft two-layer shadow on the cards listed in docs/reports/CARD_DEPTH_REPORT.md. CLAUDE.md bans gradients and heavy shadows, so OFF =
   *  every built file is byte-for-byte the base build's (tests/expected/dist-deead17.sha256). Preview builds only: PREVIEW_CARD_DEPTH=1
   *  (src/lib/switches.ts); a live build, a Vercel production build and any Vercel build that is not a Preview refuse it. */
  cardDepth: false,
  /** CARD-DEPTH follow-up 1 (9 Dec 2026, a design experiment for Jithin's review): a slowly drifting background of soft brand purple
   *  (20 %) and orange (25 %) fields behind every page, light bands see-through, the IN cards solid white with the soft shadow, and the
   *  fine print that sits on that background in the secondary grey. CLAUDE.md bans gradients and orange backgrounds, so OFF = every built
   *  file is byte-for-byte the base build's. Preview builds only: PREVIEW_PAGE_GRADIENT=1 (src/lib/switches.ts); a live build, a Vercel
   *  production build and any Vercel build that is not a Preview refuse it. Independent of homeInteractive and cardDepth. */
  pageGradient: false,
  /** UI-POLISH (10 Dec 2026, for Jithin's review): nine visual edits — the floating WhatsApp button always visible, the body map as a
   *  photo of a person (AI-made, chosen by Navaneeth), WhatsApp-look chat cards, a lift + deeper shadow on card hover, a clinic photo on
   *  each clinic card, the plate photo cut out, a stronger hero call block, growing underlines on arrow links and a white footer logo.
   *  CLAUDE.md bans AI faces, and the brand keeps to purple / orange without hover shadows, so OFF = every built file is byte-for-byte the
   *  base build's (tests/expected/dist-1f202de.sha256). Preview builds only: PREVIEW_UI_POLISH=1 (src/lib/switches.ts); a live build, a
   *  Vercel production build and any Vercel build that is not a Preview refuse it. The body map and the plate change only while
   *  homeInteractive is ON too. */
  uiPolish: false,
} as const;

export type Flag = keyof typeof flags;
