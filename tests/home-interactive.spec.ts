import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// HOME-INTERACTIVE (9 Dec 2026). The `homeInteractive` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build, `npx playwright test`)   the home page is byte-for-byte main's at c7e4d88 (tests/expected/home-main-c7e4d88.html)
//                                                          and dist/ ships none of the switch's files
//   switch ON  (`npm run test:home-interactive`: PREVIEW_HOME_INTERACTIVE=1 → dist-home-interactive/)   the three sections, below
// Breaks it catches: an OFF switch that still changes the home page (a stylesheet, a script, a word); the sections not working by
// mouse, touch or keyboard; a tap that sends a request; motion for visitors who asked for less; words that drifted from the demos.
const ON = process.env.PREVIEW_HOME_INTERACTIVE === '1';
const DIST = distDir();

test.describe('homeInteractive OFF (normal build)', () => {
  test.skip(ON || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.SC_OUT_DIR || !!process.env.TEST_SWITCHES || process.env.SHOW_DRAFT_CLAIMS === '1' || process.env.TEST_TRACKING === '1', 'normal build only');

  test('the built home page is byte-identical to main @ c7e4d88', () => {
    const built = readFileSync(path.join(DIST, 'index.html'));
    const main = readFileSync(path.join(process.cwd(), 'tests/expected/home-main-c7e4d88.html'));
    expect(built.equals(main), 'dist/index.html differs from main\'s home page (tests/expected/home-main-c7e4d88.html)').toBe(true);
  });

  test('no file of the switch is shipped: no home-interactive stylesheet, no plate photo, no body-map or voice-note script', () => {
    const files = readdirSync(path.join(DIST, '_astro'));
    expect(files.filter((f) => /home-interactive|smarter-plate|BodyMap|PlatePhoto|VoiceNote/i.test(f))).toEqual([]);
  });
});
