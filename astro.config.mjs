// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';
import { loadDir, validateData } from './src/lib/schemas.ts';
import { site as siteFacts } from './src/data/site.ts';
import { writeToConfirm, videoRows, mlRows, glp1Rows, p5Rows, parityRows } from './scripts/to-confirm.mjs';
import { shownVideos } from './src/data/videos.ts';
import { mlPages } from './src/data/ml.ts';
import { glp1 } from './src/data/glp1.ts';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { goLiveProblems, goLiveWarnings, astroMode } from './src/lib/go-live.ts';
import { CLAIMS } from './scripts/claims-to-review.mjs';
import { legalPages } from './src/data/legal.ts';
import { flags } from './src/data/flags.ts';
import { pruneUnusedAssets } from './scripts/prune-unused-assets.mjs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { draftRequested, liveWithDraftProblems } from './src/lib/draft-claims.ts';
import { aliasSitemap } from './scripts/lib/sitemap-alias.mjs';
import { offLiveSlugs, pruneOffLivePages } from './src/lib/offlive.ts';
import { legalSourceProblems } from './src/lib/legal-source.ts';
import { legalLive } from './src/data/legal-live.ts';
import { homeInteractiveSwitch, homeInteractiveOutDir, cardDepthSwitch, cardDepthOutDir, pageGradientSwitch, pageGradientOutDir, uiPolishSwitch, uiPolishOutDir } from './src/lib/switches.ts';
import { UI_POLISH_DECISION } from './src/data/ui-polish-decision.ts';
import { clinicPhotos, clinicPhotoDir } from './src/lib/clinic-photos.ts';
import { CARD_DEPTH_DECISION } from './src/data/card-depth-decision.ts';
import { PAGE_GRADIENT_DECISION } from './src/data/page-gradient-decision.ts';
import { HOME_INTERACTIVE_DECISIONS } from './src/data/home-interactive-decisions.ts';

// Go-live switch PUBLIC_SITE_LIVE is read in src/lib/site-live.ts (default: not live).
// Printed on every build so nobody ships indexable pages by accident (e.g. from a stray .env file).
// same mode Vite uses: `astro dev` = development, build/preview = production, or a custom --mode (reads .env.<mode>)
const mode = astroMode(process.argv);
const env = loadEnv(mode, process.cwd(), 'PUBLIC_');
const live = (process.env.PUBLIC_SITE_LIVE ?? env.PUBLIC_SITE_LIVE) === 'true';
console.log(live
  ? '\n*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***\n'
  : '[site] PUBLIC_SITE_LIVE is off — every page noindex, robots.txt Disallow: /');

// Component gallery (src/pages/_components.astro → /components.html): built ONLY with
// INCLUDE_GALLERY=1, into dist-gallery/ so it can never end up in dist/. Always noindex.
const GALLERY = process.env.INCLUDE_GALLERY === '1';
const gallery = {
  name: 'sugarcare-gallery',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({ pattern: '/components', entrypoint: './src/pages/_components.astro' });
    },
  },
};
// Data check (schemas, slug = file name, unique and reserved slugs, references) on EVERY astro build/dev,
// whatever command starts it (also run on its own: node scripts/validate-data.ts).
const dataCheck = {
  name: 'sugarcare-data-check',
  hooks: {
    'astro:config:setup': ({ logger }) => {
      // draft claims: never on a live build, and never into the real site folder (checked before anything else is built)
      const draftProblems = liveWithDraftProblems(live, DRAFT);
      if (draftProblems.length) throw new Error(`draft-claims check FAILED:\n  ${draftProblems.join('\n  ')}`);
      if (DRAFT && path.basename(path.resolve(OUT_DIR)) === 'dist') throw new Error('draft-claims check FAILED:\n  SHOW_DRAFT_CLAIMS=1 shows draft claims and must never be built into dist (the real site folder): use the default dist-draft');
      const { errors, data } = validateData(loadDir('./src/content'));
      if (errors.length) throw new Error(`data check FAILED:\n  ${errors.join('\n  ')}`);
      logger.info(`data check passed: ${Object.entries(data).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
      // docs/data-to-confirm.md: every unverified / empty fact and who can confirm it (no dates: changes only with the data)
      writeToConfirm(process.cwd(), siteFacts, legalPages, [...videoRows(shownVideos()), ...mlRows(mlPages), ...glp1Rows(glp1), ...p5Rows(process.cwd()), ...parityRows()]);
      // go-live guard: a live build must not show an unchecked fact or leave a required field empty
      if (live) {
        // warning first (never fails the build): full names still unconfirmed (Jithin, 3 Dec 2026)
        const warnings = goLiveWarnings(data);
        if (warnings.length) logger.warn(`go-live WARNING — ${warnings.length} people's full names are not confirmed (see docs/data-to-confirm.md):\n  ${warnings.join('\n  ')}`);
        const problems = goLiveProblems(data, siteFacts, { previewAllPeople: PREVIEW, testTracking: TEST_TRACKING, testClinicPhotos: PHOTO_SRC.test, testSwitches: TEST_SWITCHES, tracking: flags.tracking, allowListPresent: existsSync('./src/lib/track-events.ts'), malayalam: { on: flags.malayalam || TEST_SWITCHES.includes('malayalam'), pages: mlPages }, glp1: { on: flags.glp1 || TEST_SWITCHES.includes('glp1'), lawyerReviewed: glp1.lawyerReviewed, signedOff: glp1.signedOff }, videos: shownVideos(), claims: CLAIMS, homeInteractive: { on: HOME_INTERACTIVE.on, preview: HOME_INTERACTIVE.preview, decisions: HOME_INTERACTIVE_DECISIONS }, cardDepth: { on: CARD_DEPTH.on, preview: CARD_DEPTH.preview, decision: CARD_DEPTH_DECISION }, pageGradient: { on: PAGE_GRADIENT.on, preview: PAGE_GRADIENT.preview, decision: PAGE_GRADIENT_DECISION }, uiPolish: { on: UI_POLISH.on, preview: UI_POLISH.preview, decision: UI_POLISH_DECISION, photos: Object.keys(CLINIC_PHOTOS).filter((k) => CLINIC_PHOTOS[k]) }, legal: legalPages.filter((l) => l.onLive), legalSource: legalSourceProblems(legalPages.filter((l) => l.onLive), legalLive) });
        if (problems.length) throw new Error(`go-live check FAILED — ${problems.length} problem(s) (see docs/data-to-confirm.md):\n  ${problems.join('\n  ')}`);
        logger.info('go-live check passed');
      }
    },
  },
};
// Files Astro wrote for a page / component this build does not use (switch OFF) are deleted, so an OFF switch ships none of its code.
const pruneAssets = {
  name: 'sugarcare-prune-unused-assets',
  hooks: {
    'astro:build:done': ({ dir, logger }) => {
      const removed = pruneUnusedAssets(fileURLToPath(dir));
      if (removed.length) logger.info(`removed ${removed.length} unused file(s) from _astro/: ${removed.join(', ')}`);
    },
  },
};
if (GALLERY) console.log('[site] INCLUDE_GALLERY=1 — building the component gallery into dist-gallery/');
// Local review of doctor/dietitian profiles WITHOUT consent: PREVIEW_ALL_PEOPLE=1 builds every profile, with a
// red "Preview — not published" bar and noindex, into dist-preview/ — never dist/. Read in src/lib/people.ts.
const PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';
if (PREVIEW) console.log('[site] PREVIEW_ALL_PEOPLE=1 — every profile, with a preview bar, into dist-preview/ (local review only)');
// Measuring test build: TEST_TRACKING=1 turns the `tracking` switch on for a test build ONLY, into dist-tracking/
// (consent banner, Cookie settings, tracker, ON texts). The go-live guard refuses it. Read in src/lib/tracking.ts.
const TEST_TRACKING = process.env.TEST_TRACKING === '1';
if (TEST_TRACKING) console.log('[site] TEST_TRACKING=1 — tracking switch ON for a test build, into dist-tracking/ (never live)');
// SC_OUT_DIR: tests build into a temp folder (go-live guard test) so they never touch dist/
// Switch test build: TEST_SWITCHES=malayalam,glp1 turns those switches on for a test build ONLY, into dist-switches/
const TEST_SWITCHES = (process.env.TEST_SWITCHES ?? '').split(',').map((s) => s.trim()).filter(Boolean);
if (TEST_SWITCHES.length) console.log(`[site] TEST_SWITCHES=${TEST_SWITCHES.join(',')} — switches ON for a test build, into dist-switches/ (never live)`);
// Draft-claims review build: SHOW_DRAFT_CLAIMS=1 shows the claims that are hidden until approved (src/data/gated-claims.ts), into
// dist-draft/ — never dist/, and never together with PUBLIC_SITE_LIVE=true (the build fails and lists the unapproved claims). Read in src/lib/draft-claims.ts.
const DRAFT = draftRequested();
if (DRAFT) console.log('[site] SHOW_DRAFT_CLAIMS=1 — draft claims are SHOWN, into dist-draft/ (review build, never live)');
// HOME-INTERACTIVE (9 Dec 2026): PREVIEW_HOME_INTERACTIVE=1 turns the homeInteractive switch ON for a PREVIEW build only (src/lib/switches.ts;
// refused on a Vercel production build and on a live build). On Vercel (VERCEL=1) it builds into dist/ as usual, so a Preview deployment
// serves it; on this laptop it builds into dist-home-interactive/, never dist/.
const HOME_INTERACTIVE = homeInteractiveSwitch(process.env);
if (HOME_INTERACTIVE.preview) console.log('[site] PREVIEW_HOME_INTERACTIVE=1 — homeInteractive switch ON (preview build only, never live)');
const HI_OUT = homeInteractiveOutDir(process.env, GALLERY ? './dist-gallery' : PREVIEW ? './dist-preview' : TEST_TRACKING ? './dist-tracking' : TEST_SWITCHES.length ? './dist-switches' : DRAFT ? './dist-draft' : './dist');
if (HI_OUT.problems.length) throw new Error(`homeInteractive switch: ${HI_OUT.problems.join('; ')}`);
// CARD-DEPTH (9 Dec 2026): PREVIEW_CARD_DEPTH=1 turns the cardDepth switch ON (soft top tint + soft shadow on cards) for a PREVIEW build only
// (src/lib/switches.ts; refused on a Vercel production / non-preview build and on a live build). On Vercel Preview it builds into dist/ as
// usual; on this laptop into dist-card-depth/ (or the folder another preview switch chose), never dist/.
const CARD_DEPTH = cardDepthSwitch(process.env);
if (CARD_DEPTH.preview) console.log('[site] PREVIEW_CARD_DEPTH=1 — cardDepth switch ON (preview build only, never live)');
const CD_OUT = cardDepthOutDir(process.env, HI_OUT.dir);
if (CD_OUT.problems.length) throw new Error(`cardDepth switch: ${CD_OUT.problems.join('; ')}`);
// CARD-DEPTH follow-up 1 (9 Dec 2026): PREVIEW_PAGE_GRADIENT=1 turns the pageGradient switch ON (moving brand-colour page background,
// solid white cards) for a PREVIEW build only, with the same guards; on this laptop into dist-page-gradient/ (or another preview folder).
const PAGE_GRADIENT = pageGradientSwitch(process.env);
if (PAGE_GRADIENT.preview) console.log('[site] PREVIEW_PAGE_GRADIENT=1 — pageGradient switch ON (preview build only, never live)');
const PG_OUT = pageGradientOutDir(process.env, CD_OUT.dir);
if (PG_OUT.problems.length) throw new Error(`pageGradient switch: ${PG_OUT.problems.join('; ')}`);
// UI-POLISH (10 Dec 2026): PREVIEW_UI_POLISH=1 turns the uiPolish switch ON (nine visual edits, src/data/flags.ts) for a PREVIEW build only,
// with the same guards; on this laptop into dist-ui-polish/ (or another preview folder), never dist/.
const UI_POLISH = uiPolishSwitch(process.env);
if (UI_POLISH.preview) console.log('[site] PREVIEW_UI_POLISH=1 — uiPolish switch ON (preview build only, never live)');
const UP_OUT = uiPolishOutDir(process.env, PG_OUT.dir);
if (UP_OUT.problems.length) throw new Error(`uiPolish switch: ${UP_OUT.problems.join('; ')}`);
const OUT_DIR = UP_OUT.dir;
// item 5: the clinics that have a real photo in public/images/clinics/<slug>.webp (the rest show the shared placeholder)
// (a copy of the placeholder is not a photo; SC_TEST_CLINIC_PHOTOS = a test folder instead of public/, refused by a live build)
const PHOTO_SRC = clinicPhotoDir(process.env, './public');
const CLINIC_PHOTOS = clinicPhotos(PHOTO_SRC.publicDir, readdirSync('./src/content/clinics').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)), readFileSync('./src/assets/clinics/placeholder.webp'));
// the card mark is printed while EITHER card switch is ON: cardDepth styles it (tint + shadow), pageGradient makes the card solid white
const CARD_MARK = CARD_DEPTH.on || PAGE_GRADIENT.on;

export default defineConfig({
  outDir: OUT_DIR,
  site: siteFacts.url,
  output: 'static',
  trailingSlash: 'never',
  build: {
    // name.html, matching the live addresses (e.g. /about.html)
    format: 'file',
    // Content-Security-Policy (vercel.json, Phase 5 A7) allows no inline <style> or <script>: every page loads its CSS and its
    // JavaScript as files from the site's own address
    inlineStylesheets: 'never',
  },
  // fail instead of silently moving to the next port if 4321/4322 is taken
  server: { port: 4321 },
  // assetsInlineLimit 0: no script, font or image is turned into an inline data: or <script> block (CSP: script-src 'self')
  // CARD-DEPTH: the mark of the IN cards (src/styles/card-depth.css), as compile-time constants — `{...__CARD_DEPTH__}` on a card. OFF = {} (adds
  // nothing). Constants, not a shared helper module: a new module imported by the cards changes the order Astro links their stylesheets,
  // so the OFF pages would no longer be byte-for-byte the base build's.
  vite: { server: { strictPort: true }, preview: { strictPort: true }, build: { assetsInlineLimit: 0 }, define: {
    __CARD_DEPTH__: JSON.stringify(CARD_MARK ? { 'data-card-depth': '' } : {}),
    __CARD_DEPTH_HEADED__: JSON.stringify(CARD_MARK ? { 'data-card-depth': 'headed' } : {}),
    __CARD_DEPTH_SHADOW_ONLY__: JSON.stringify(CARD_MARK ? { 'data-card-depth': 'shadow-only' } : {}),
    // UI-POLISH: the switch for the shared components (constants, not an import — same reason as above); the real clinic photos (ON only)
    __UI_POLISH__: JSON.stringify(UI_POLISH.on),
    __UI_POLISH_PHOTOS__: JSON.stringify(UI_POLISH.on ? CLINIC_PHOTOS : {}),
  } },
  integrations: [
    dataCheck,
    pruneAssets,
    ...(GALLERY ? [gallery] : []),
    sitemap({
      // never list the error page in the sitemap
      // and never a profile in the preview build (people without consent)
      filter: (page) => !/\/404(\.html)?$/.test(page) && !/\/glp1-care(\.html)?$/.test(page) && !/\/components(\.html)?$/.test(page) && !offLiveSlugs().some((s) => new RegExp(`/${s}(\\.html)?$`).test(page)) && !(PREVIEW && /\/(doctors|dietitians)\//.test(page)),
      // build.format 'file' serves pages as name.html (the live addresses); list them that way
      serialize: (item) => {
        const u = new URL(item.url);
        if (!u.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += '.html';
        return { ...item, url: u.href };
      },
    }),
    // Pages with no live version (Task 9b) exist in preview builds only: a live build deletes them. (Never listed in a sitemap: the filter above.)
    {
      name: 'sugarcare-offlive-prune',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          if (!live) return;
          const gone = pruneOffLivePages(fileURLToPath(dir));
          if (gone.length) logger.info(`live build: left out the pages that have no live version: ${gone.join(', ')}`);
        },
      },
    },
    // UI-POLISH: the files in public/ that only the switch uses (the white footer logo, real clinic photos) are left out of a build with the
    // switch OFF, so an OFF build ships none of them (tests/expected/dist-1f202de.sha256)
    {
      name: 'sugarcare-ui-polish-prune',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const out = fileURLToPath(dir);
          if (UI_POLISH.on) {
            // a test build's photo folder (SC_TEST_CLINIC_PHOTOS): the photos it found are copied in where the cards point
            if (PHOTO_SRC.test) for (const [slug, src] of Object.entries(CLINIC_PHOTOS)) if (src) cpSync(path.join(PHOTO_SRC.publicDir, src), path.join(out, src));
            return;
          }
          for (const f of ['images/sugarcare-logo-reversed.svg', 'images/clinics']) rmSync(path.join(out, f), { recursive: true, force: true });
          const img = path.join(out, 'images');
          if (existsSync(img) && readdirSync(img).length === 0) rmSync(img, { recursive: true });
        },
      },
    },
    // /sitemap.xml (Jithin, 8 Dec 2026): the same index Astro writes as sitemap-index.xml, under the address search engines look for.
    // Listed AFTER the sitemap integration so its files exist when this runs.
    {
      name: 'sugarcare-sitemap-alias',
      hooks: {
        'astro:build:done': ({ dir, logger }) => {
          if (aliasSitemap(fileURLToPath(dir))) logger.info('sitemap.xml written (copy of sitemap-index.xml)');
        },
      },
    },
  ],
});
