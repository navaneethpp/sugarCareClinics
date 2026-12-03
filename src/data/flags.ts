// Feature switches. All OFF until Jithin turns them on.
// OFF means the thing is not in the HTML at all (not hidden with CSS).
export const flags = {
  /** EN / മല language toggle in the header + Malayalam pages */
  malayalam: false,
  /** GLP-1 care page and its footer link */
  glp1: false,
  /** "Check your report" page and its header/footer links */
  reportCheck: false,
  /** footer "Cookie settings" link — hidden until the site sets cookies beyond the needed ones (Jithin, 2 Dec 2026) */
  cookieSettings: false,
} as const;

export type Flag = keyof typeof flags;
