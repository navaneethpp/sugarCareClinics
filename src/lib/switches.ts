// Which feature switches are ON in THIS build: src/data/flags.ts (all OFF), or — for a TEST build only — the list in
// TEST_SWITCHES (e.g. TEST_SWITCHES=malayalam,glp1; built into dist-switches/, refused by the go-live guard).
// Measuring has its own test switch (TEST_TRACKING, src/lib/tracking.ts).
import path from 'node:path';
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
  // allow-list, not "not production": on Vercel (VERCEL=1) only a Preview deployment may turn it on (review finding 2)
  else if (preview && env.VERCEL === '1' && env.VERCEL_ENV !== 'preview') problems.push(`PREVIEW_HOME_INTERACTIVE=1 works on Vercel only for a Preview deployment (VERCEL_ENV=preview; got "${env.VERCEL_ENV ?? ''}")`);
  return { on: flag || preview, preview, problems };
}
/** the output folder of a build with PREVIEW_HOME_INTERACTIVE=1: on the laptop dist-home-interactive/ (never dist/, the real site folder);
 *  on a Vercel Preview deployment the normal folder (Vercel serves what the build writes). SC_OUT_DIR (tests) wins, but never "dist". */
export function homeInteractiveOutDir(env: Record<string, string | undefined>, fallback: string): { dir: string; problems: string[] } {
  if (env.PREVIEW_HOME_INTERACTIVE !== '1') return { dir: env.SC_OUT_DIR || fallback, problems: [] };
  const vercelPreview = env.VERCEL === '1' && env.VERCEL_ENV === 'preview';
  const dir = env.SC_OUT_DIR || (vercelPreview ? fallback : './dist-home-interactive');
  const base = dir.replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop();
  return { dir, problems: !vercelPreview && base === 'dist' ? [`PREVIEW_HOME_INTERACTIVE=1 builds the preview home page — never into dist (the real site folder); got "${dir}"`] : [] };
}

const hi = homeInteractiveSwitch(process.env);
if (hi.problems.length) throw new Error(`homeInteractive switch: ${hi.problems.join('; ')}`);
export const homeInteractiveOn: boolean = hi.on;

// CARD-DEPTH (9 Dec 2026): the `cardDepth` switch, OFF in src/data/flags.ts. PREVIEW_CARD_DEPTH=1 turns it ON for a PREVIEW build only —
// same guards as PREVIEW_HOME_INTERACTIVE: refused on a Vercel production build, on any Vercel build that is not a Preview, and (go-live
// guard, src/lib/go-live.ts) on a live build.
export function cardDepthSwitch(env: Record<string, string | undefined>, flag: boolean = flags.cardDepth): { on: boolean; preview: boolean; problems: string[] } {
  const v = env.PREVIEW_CARD_DEPTH ?? '';
  const problems: string[] = [];
  if (v !== '' && v !== '0' && v !== '1') problems.push(`PREVIEW_CARD_DEPTH must be "1" or empty (got "${v}")`);
  const preview = v === '1';
  if (preview && env.VERCEL_ENV === 'production') problems.push('PREVIEW_CARD_DEPTH=1 on a Vercel production build — it is for preview builds only (set it for the Preview environment only)');
  else if (preview && env.VERCEL === '1' && env.VERCEL_ENV !== 'preview') problems.push(`PREVIEW_CARD_DEPTH=1 works on Vercel only for a Preview deployment (VERCEL_ENV=preview; got "${env.VERCEL_ENV ?? ''}")`);
  return { on: flag || preview, preview, problems };
}
/** the output folder of a build with PREVIEW_CARD_DEPTH=1: on the laptop dist-card-depth/ (never dist/, the real site folder) — or the
 *  folder another preview switch already chose (e.g. dist-home-interactive/); on a Vercel Preview deployment the normal folder.
 *  `fallback` = the folder the build would use without this switch (SC_OUT_DIR, from the tests, is already in it). */
export function cardDepthOutDir(env: Record<string, string | undefined>, fallback: string): { dir: string; problems: string[] } {
  if (env.PREVIEW_CARD_DEPTH !== '1') return { dir: fallback, problems: [] };
  const vercelPreview = env.VERCEL === '1' && env.VERCEL_ENV === 'preview';
  // the folder's real name (review: "./dist/." or "x/../dist" is dist too)
  const baseOf = (d: string) => path.basename(path.resolve(d));
  const dir = vercelPreview || env.SC_OUT_DIR || baseOf(fallback) !== 'dist' ? fallback : './dist-card-depth';
  return { dir, problems: !vercelPreview && baseOf(dir) === 'dist' ? [`PREVIEW_CARD_DEPTH=1 builds the card-depth preview — never into dist (the real site folder); got "${dir}"`] : [] };
}

const cd = cardDepthSwitch(process.env);
if (cd.problems.length) throw new Error(`cardDepth switch: ${cd.problems.join('; ')}`);
export const cardDepthOn: boolean = cd.on;

// CARD-DEPTH follow-up 1 (9 Dec 2026): PREVIEW_PAGE_GRADIENT=1 turns the pageGradient switch ON (moving brand-colour page background,
// solid white cards) for a PREVIEW build only — the same guards as PREVIEW_CARD_DEPTH. Independent of the other two switches.
export function pageGradientSwitch(env: Record<string, string | undefined>, flag: boolean = flags.pageGradient): { on: boolean; preview: boolean; problems: string[] } {
  const v = env.PREVIEW_PAGE_GRADIENT ?? '';
  const problems: string[] = [];
  if (v !== '' && v !== '0' && v !== '1') problems.push(`PREVIEW_PAGE_GRADIENT must be "1" or empty (got "${v}")`);
  const preview = v === '1';
  if (preview && env.VERCEL_ENV === 'production') problems.push('PREVIEW_PAGE_GRADIENT=1 on a Vercel production build — it is for preview builds only (set it for the Preview environment only)');
  else if (preview && env.VERCEL === '1' && env.VERCEL_ENV !== 'preview') problems.push(`PREVIEW_PAGE_GRADIENT=1 works on Vercel only for a Preview deployment (VERCEL_ENV=preview; got "${env.VERCEL_ENV ?? ''}")`);
  return { on: flag || preview, preview, problems };
}
/** the output folder of a build with PREVIEW_PAGE_GRADIENT=1: on the laptop dist-page-gradient/ (never dist/) — or the folder another
 *  preview switch already chose; on a Vercel Preview deployment the normal folder. `fallback` = the folder without this switch. */
export function pageGradientOutDir(env: Record<string, string | undefined>, fallback: string): { dir: string; problems: string[] } {
  if (env.PREVIEW_PAGE_GRADIENT !== '1') return { dir: fallback, problems: [] };
  const vercelPreview = env.VERCEL === '1' && env.VERCEL_ENV === 'preview';
  const baseOf = (d: string) => path.basename(path.resolve(d));
  const dir = vercelPreview || env.SC_OUT_DIR || baseOf(fallback) !== 'dist' ? fallback : './dist-page-gradient';
  return { dir, problems: !vercelPreview && baseOf(dir) === 'dist' ? [`PREVIEW_PAGE_GRADIENT=1 builds the page-gradient preview — never into dist (the real site folder); got "${dir}"`] : [] };
}

const pg = pageGradientSwitch(process.env);
if (pg.problems.length) throw new Error(`pageGradient switch: ${pg.problems.join('; ')}`);
export const pageGradientOn: boolean = pg.on;

// UI-POLISH (10 Dec 2026): PREVIEW_UI_POLISH=1 turns the uiPolish switch ON (nine visual edits: floating WhatsApp always visible, body-map
// photo, WhatsApp-look chat cards, card hover, clinic photos, plate cut-out, hero call block, arrow links, white footer logo) for a PREVIEW
// build only — the same guards as PREVIEW_PAGE_GRADIENT. Independent of the other switches (the body map and the plate change only while
// homeInteractive is ON too).
export function uiPolishSwitch(env: Record<string, string | undefined>, flag: boolean = flags.uiPolish): { on: boolean; preview: boolean; problems: string[] } {
  const v = env.PREVIEW_UI_POLISH ?? '';
  const problems: string[] = [];
  if (v !== '' && v !== '0' && v !== '1') problems.push(`PREVIEW_UI_POLISH must be "1" or empty (got "${v}")`);
  const preview = v === '1';
  if (preview && env.VERCEL_ENV === 'production') problems.push('PREVIEW_UI_POLISH=1 on a Vercel production build — it is for preview builds only (set it for the Preview environment only)');
  else if (preview && env.VERCEL === '1' && env.VERCEL_ENV !== 'preview') problems.push(`PREVIEW_UI_POLISH=1 works on Vercel only for a Preview deployment (VERCEL_ENV=preview; got "${env.VERCEL_ENV ?? ''}")`);
  return { on: flag || preview, preview, problems };
}
/** the output folder of a build with PREVIEW_UI_POLISH=1: on the laptop dist-ui-polish/ (never dist/) — or the folder another preview
 *  switch already chose; on a Vercel Preview deployment the normal folder. `fallback` = the folder without this switch. */
export function uiPolishOutDir(env: Record<string, string | undefined>, fallback: string): { dir: string; problems: string[] } {
  if (env.PREVIEW_UI_POLISH !== '1') return { dir: fallback, problems: [] };
  const vercelPreview = env.VERCEL === '1' && env.VERCEL_ENV === 'preview';
  const baseOf = (d: string) => path.basename(path.resolve(d));
  const dir = vercelPreview || env.SC_OUT_DIR || baseOf(fallback) !== 'dist' ? fallback : './dist-ui-polish';
  return { dir, problems: !vercelPreview && baseOf(dir) === 'dist' ? [`PREVIEW_UI_POLISH=1 builds the ui-polish preview — never into dist (the real site folder); got "${dir}"`] : [] };
}

const up = uiPolishSwitch(process.env);
if (up.problems.length) throw new Error(`uiPolish switch: ${up.problems.join('; ')}`);
export const uiPolishOn: boolean = up.on;
