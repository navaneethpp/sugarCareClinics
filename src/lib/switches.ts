// Which feature switches are ON in THIS build: src/data/flags.ts (all OFF), or — for a TEST build only — the list in
// TEST_SWITCHES (e.g. TEST_SWITCHES=malayalam,glp1; built into dist-switches/, refused by the go-live guard).
// Measuring has its own test switch (TEST_TRACKING, src/lib/tracking.ts).
import { flags } from '../data/flags.ts';

export const TEST_SWITCHES: string[] = (process.env.TEST_SWITCHES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
for (const s of TEST_SWITCHES) if (s !== 'malayalam' && s !== 'glp1') throw new Error(`TEST_SWITCHES: unknown switch "${s}" (malayalam, glp1)`);

export const malayalamOn: boolean = flags.malayalam || TEST_SWITCHES.includes('malayalam');
export const glp1On: boolean = flags.glp1 || TEST_SWITCHES.includes('glp1');

// HOME-INTERACTIVE (9 Dec 2026): the `homeInteractive` switch, OFF in src/data/flags.ts. PREVIEW_HOME_INTERACTIVE=1 turns it ON for a
// PREVIEW build only — on Vercel, set that variable for the Preview environment only. A Vercel production build (VERCEL_ENV=production)
// refuses it here, and a live build (PUBLIC_SITE_LIVE=true) refuses it in the go-live guard (src/lib/go-live.ts).
export function homeInteractiveSwitch(env: Record<string, string | undefined>, flag: boolean = flags.homeInteractive): { on: boolean; preview: boolean; problems: string[] } {
  const v = env.PREVIEW_HOME_INTERACTIVE ?? '';
  const problems: string[] = [];
  if (v !== '' && v !== '0' && v !== '1') problems.push(`PREVIEW_HOME_INTERACTIVE must be "1" or empty (got "${v}")`);
  const preview = v === '1';
  if (preview && env.VERCEL_ENV === 'production') problems.push('PREVIEW_HOME_INTERACTIVE=1 on a Vercel production build — it is for preview builds only (set it for the Preview environment only)');
  return { on: flag || preview, preview, problems };
}
const hi = homeInteractiveSwitch(process.env);
if (hi.problems.length) throw new Error(`homeInteractive switch: ${hi.problems.join('; ')}`);
export const homeInteractiveOn: boolean = hi.on;
