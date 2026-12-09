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

// ————— switch ON (PREVIEW_HOME_INTERACTIVE=1 → dist-home-interactive/) —————

/** every request the page makes from now on */
function requests(page: Page) {
  const list: string[] = [];
  page.on('request', (r) => list.push(r.url()));
  return list;
}
/** load the home page, scroll a section into view and wait until its pictures and the page are quiet */
async function open(page: Page, section: string) {
  await page.goto('/');
  await page.locator(section).scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  await page.waitForFunction((s) => [...document.querySelectorAll(`${s} img`)].every((i) => (i as HTMLImageElement).complete), section);
}
const lifted = (page: Page, sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).transform);

// Task A — the plate photo. Words and numbers from plate.html (demo, 9 Dec 2026); owner of the numbers: Anjana.
const PLATE = '#home-plate';
const PORTIONS = [
  { k: 'rice', name: 'Rice', at: [278, 335], box: ['Red rice (about 1 cup)', '170 kcal', '36 g', '4 g'] },
  { k: 'veg', name: 'Vegetables', at: [780, 500], box: ['Thoran and avial (about 1½ cups)', '150 kcal', '15 g', '5 g'] },
  { k: 'fish', name: 'Fish curry', at: [278, 668], box: ['Fish curry (1 piece)', '180 kcal', '6 g', '20 g'] },
] as const;
/** a point inside a portion: plate.html coordinates (0–1000 over the photo) to page pixels */
async function platePoint(page: Page, at: readonly [number, number]) {
  const b = (await page.locator(`${PLATE} .hi-plate`).boundingBox())!;
  return { x: b.x + (at[0] / 1000) * b.width, y: b.y + (at[1] / 1000) * b.height };
}
async function expectBox(page: Page, box: readonly string[]) {
  const tip = page.locator(`${PLATE} .hi-plate-tip`);
  await expect(tip).toBeVisible();
  await expect(tip.locator('b')).toHaveText(box[0]);
  await expect(tip.locator('dt')).toHaveText(['Calories', 'Carbs', 'Protein']);
  await expect(tip.locator('dd')).toHaveText([box[1], box[2], box[3]]);
  await expect(tip.locator('small')).toHaveText('Approx. for the portion shown');
}

test.describe('homeInteractive ON — Task A, the plate photo', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  test('idle: the photo through the image pipeline, the live heading and words, the hint instead of the legend, no box', async ({ page }) => {
    await open(page, PLATE);
    const s = page.locator(PLATE);
    await expect(s.locator('h2')).toHaveText('Keep eating Kerala food. Just plate it smarter.');
    await expect(s.locator('p.big')).toHaveText('Your dietitian builds a plan around what you already cook — rice, thoran, curry — not a diet you can\'t keep.');
    await expect(s.locator('.legend')).toHaveCount(0);
    await expect(s.locator('.plate-svg')).toHaveCount(0);
    await expect(s.locator('.hi-hint')).toHaveText('Hover over or tap a part of the plate.');
    await expect(s.locator('.fine')).toHaveText('General guide. Your dietitian adjusts it for you.');
    const img = s.locator('.hi-plate-base img');
    await expect(img).toHaveAttribute('alt', 'A Kerala lunch on a steel plate: half vegetables, a quarter red rice and a quarter fish curry');
    await expect(img).toHaveAttribute('loading', 'lazy');
    await expect(img).toHaveAttribute('width', /\d+/);
    await expect(img).toHaveAttribute('height', /\d+/);
    expect(await img.getAttribute('src')).toMatch(/\.jpe?g$/);
    await expect(s.locator('.hi-plate-base source[type="image/webp"]')).toHaveCount(1);
    expect(await img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    // the lifted copies are decoration: hidden from screen readers, no alt words of their own
    for (const c of await s.locator('.hi-plate-lift img').all()) await expect(c).toHaveAttribute('alt', '');
    await expect(s.locator('.hi-plate-tip')).not.toBeVisible();
    await expect(s.locator('.hi-plate-tip')).toHaveAttribute('aria-live', 'polite');
    await expect(s.getByRole('button')).toHaveText(['Rice', 'Vegetables', 'Fish curry'], { useInnerText: false });
  });

  for (const p of PORTIONS) {
    test(`tap ${p.name}: that part lifts with a soft shadow, the rest dims, the nutrition box shows; tap again closes`, async ({ page }) => {
      await open(page, PLATE);
      const pt = await platePoint(page, p.at);
      await page.mouse.click(pt.x, pt.y);
      await expectBox(page, p.box);
      const lift = page.locator(`${PLATE} .hi-plate-lift[data-k="${p.k}"]`);
      await expect(lift).toHaveClass(/is-on/);
      await expect.poll(() => lifted(page, `${PLATE} .hi-plate-lift[data-k="${p.k}"]`)).not.toBe('none');
      expect(await lift.evaluate((el) => getComputedStyle(el).filter)).toMatch(/drop-shadow/);
      await expect(page.locator(`${PLATE} .hi-plate-dim`)).toHaveClass(/is-on/);
      await expect(page.locator(`${PLATE} .hi-plate-lift.is-on`)).toHaveCount(1);
      await expect(page.getByRole('button', { name: p.name })).toHaveAttribute('aria-pressed', 'true');
      // the shadow is there only while the part is lifted
      for (const other of await page.locator(`${PLATE} .hi-plate-lift:not(.is-on)`).all()) expect(await other.evaluate((el) => getComputedStyle(el).filter)).toBe('none');
      await page.mouse.click(pt.x, pt.y);
      await expect(page.locator(`${PLATE} .hi-plate-tip`)).not.toBeVisible();
      await expect(page.locator(`${PLATE} .hi-plate-lift.is-on`)).toHaveCount(0);
      await expect(page.getByRole('button', { name: p.name })).toHaveAttribute('aria-pressed', 'false');
    });
  }

  test('a tap outside the plate closes the box', async ({ page }) => {
    await open(page, PLATE);
    const pt = await platePoint(page, PORTIONS[1].at);
    await page.mouse.click(pt.x, pt.y);
    await expectBox(page, PORTIONS[1].box);
    await page.locator(`${PLATE} h2`).click();
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).not.toBeVisible();
  });

  test('hover (mouse): the box follows the pointer and closes when it leaves', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on a phone');
    await open(page, PLATE);
    for (const p of PORTIONS) {
      const pt = await platePoint(page, p.at);
      await page.mouse.move(pt.x, pt.y);
      await expectBox(page, p.box);
    }
    await page.mouse.move(5, 5);
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).not.toBeVisible();
  });

  test('keyboard: Tab reaches the three portions, Enter opens, Space closes, Escape closes; focus is visible', async ({ page }) => {
    await open(page, PLATE);
    const rice = page.getByRole('button', { name: 'Rice' });
    await rice.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(rice).toBeFocused();
    expect(await rice.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expectBox(page, PORTIONS[0].box);
    await page.keyboard.press('Space');
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).not.toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Vegetables' })).toBeFocused();
    await page.keyboard.press('Space');
    await expectBox(page, PORTIONS[1].box);
    await page.keyboard.press('Escape');
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).not.toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Fish curry' })).toBeFocused();
  });
});

test.describe('homeInteractive ON — the draft words', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads the built files: one size is enough'));

  test('every HOME-INTERACTIVE draft row (scripts/claims-to-review.mjs) is on the home page word for word, and on no other page', async () => {
    const { claimPages, HOME_INTERACTIVE_ROWS } = await import('../scripts/claims-to-review.mjs');
    const where: Map<string, string[]> = claimPages(DIST, 'homeInteractive');
    expect(where.size).toBe(HOME_INTERACTIVE_ROWS.length);
    expect([...where].filter(([, pages]) => pages.join() !== '/').map(([t, pages]) => `${t} → ${pages.join(', ') || 'nowhere'}`)).toEqual([]);
  });
});

// Task B — the body map (body-map.html, 9 Dec 2026). Lines are Dr. Rakesh's to sign off; links exactly as the demo.
const BODY = '#home-treat';
const DOTS = [
  { k: 'sugar', name: 'Sugar', line: 'High sugar slowly harms the small blood vessels of the heart and kidneys.', links: ['sugar>heart', 'sugar>kid'], lit: ['heart', 'kid'] },
  { k: 'bp', name: 'BP', line: 'High BP makes the heart work harder and strains the kidneys.', links: ['bp>heart', 'bp>kid'], lit: ['heart', 'kid'] },
  { k: 'chol', name: 'Cholesterol', line: 'Cholesterol builds up inside the blood vessels of the heart.', links: ['chol>heart'], lit: ['heart'] },
  { k: 'wt', name: 'Weight', line: 'Extra weight, mostly around the waist, pushes up sugar, BP and cholesterol.', links: ['wt>heart', 'wt>kid', 'wt>sugar', 'wt>bp'], lit: ['heart', 'kid', 'sugar', 'bp'] },
  { k: 'heart', name: 'Heart', line: 'Sugar, BP, cholesterol and weight all add load on the heart.', links: ['sugar>heart', 'bp>heart', 'chol>heart', 'wt>heart'], lit: ['sugar', 'bp', 'chol', 'wt'] },
  { k: 'kid', name: 'Kidneys', line: 'Sugar and BP are the two biggest strains on the kidneys.', links: ['sugar>kid', 'bp>kid', 'wt>kid'], lit: ['sugar', 'bp', 'wt'] },
] as const;
const ALL_LINKS = ['sugar>heart', 'sugar>kid', 'bp>heart', 'bp>kid', 'chol>heart', 'wt>heart', 'wt>kid', 'wt>sugar', 'wt>bp'];
const dot = (page: Page, k: string) => page.locator(`${BODY} .hi-dot[data-k="${k}"]`);
async function expectDot(page: Page, d: (typeof DOTS)[number]) {
  const box = page.locator(`${BODY} .hi-body-box`);
  await expect(box).toBeVisible();
  await expect(box.locator('b')).toHaveText(d.name);
  await expect(box.locator('span')).toHaveText(d.line);
  await expect(page.locator(`${BODY} .hi-ln.is-on`)).toHaveCount(d.links.length);
  const on = await page.locator(`${BODY} .hi-ln.is-on`).evaluateAll((ls) => ls.map((l) => `${l.getAttribute('data-from')}>${l.getAttribute('data-to')}`));
  expect(on.sort()).toEqual([...d.links].sort());
  await expect(dot(page, d.k)).toHaveClass(/is-up/);
  for (const o of DOTS.filter((x) => x.k !== d.k)) await expect(dot(page, o.k)).toHaveClass((d.lit as readonly string[]).includes(o.k) ? /is-lit/ : /is-dim/);
}

test.describe('homeInteractive ON — Task B, the body map', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  test('idle: live heading and words, the hint, the figure (no face) with heart, kidneys, cuff and waist, six dots, nine links, no box', async ({ page }) => {
    await open(page, BODY);
    const s = page.locator(BODY);
    await expect(s.locator('h2')).toHaveText('Diabetes is rarely just about sugar.');
    await expect(s.locator('.ckm p.big')).toHaveText('High sugar, BP, cholesterol and extra weight feed each other and, over time, strain the heart and kidneys. Doctors call this cardio-kidney-metabolic (CKM) health. So one team checks and treats them together — and catches problems early, when they are easiest to manage.');
    await expect(s.locator('.hi-hint')).toHaveText('Tap a dot on the body to see how it\'s linked.');
    await expect(s.locator('.ckm-svg')).toHaveCount(0);
    await expect(s.locator('[data-hi-body]')).toHaveAttribute('role', 'group');
    await expect(s.locator('[data-hi-body]')).toHaveAttribute('aria-label', 'Body map');
    await expect(s.locator('.hi-body-fig svg .hi-organ')).toHaveCount(3);
    await expect(s.locator('.hi-body-fig svg .hi-cuff')).toHaveCount(1);
    await expect(s.locator('.hi-body-fig svg .hi-waist')).toHaveCount(1);
    await expect(s.locator('.hi-body-fig svg circle.hi-b3')).toHaveCount(3); // head + two hands: no face drawn
    await expect(s.locator('.hi-dot')).toHaveText(['Sugar', 'BP', 'Cholesterol', 'Weight', 'Heart', 'Kidneys']);
    for (const b of await s.locator('.hi-dot').all()) { await expect(b).toHaveAttribute('aria-pressed', 'false'); expect(await b.evaluate((e) => e.tagName)).toBe('BUTTON'); }
    const links = await s.locator('.hi-ln').evaluateAll((ls) => ls.map((l) => `${l.getAttribute('data-from')}>${l.getAttribute('data-to')}`));
    expect(links.sort()).toEqual([...ALL_LINKS].sort());
    await expect(s.locator('.hi-ln.is-on')).toHaveCount(0);
    await expect(s.locator('.hi-body-box')).toHaveAttribute('aria-live', 'polite');
    await expect(s.locator('.hi-body-box')).not.toBeVisible();
    // no booking button added (the live section has none); tiles and the link stay
    await expect(s.getByRole('link', { name: /book/i })).toHaveCount(0);
    await expect(s.getByRole('button', { name: /book/i })).toHaveCount(0);
    await expect(s.getByRole('link', { name: 'See what we treat' })).toBeVisible();
  });

  for (const d of DOTS) {
    test(`tap ${d.name}: the dot lifts, its links draw, the linked dots stay bright, the rest dim, the box shows its line; tap again closes`, async ({ page }) => {
      await open(page, BODY);
      await dot(page, d.k).click();
      await expectDot(page, d);
      await expect(dot(page, d.k)).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => lifted(page, `${BODY} .hi-dot[data-k="${d.k}"] .hi-dot-face`)).not.toBe('none');
      expect(await dot(page, d.k).locator('.hi-dot-face').evaluate((el) => getComputedStyle(el).filter)).toMatch(/drop-shadow/);
      await expect.poll(() => page.locator(`${BODY} .hi-ln.is-on`).first().evaluate((el) => +getComputedStyle(el).opacity)).toBeGreaterThan(0.5);
      await dot(page, d.k).click();
      await expect(page.locator(`${BODY} .hi-body-box`)).not.toBeVisible();
      await expect(page.locator(`${BODY} .hi-ln.is-on`)).toHaveCount(0);
      await expect(page.locator(`${BODY} .hi-dot.is-up, ${BODY} .hi-dot.is-dim, ${BODY} .hi-dot.is-lit`)).toHaveCount(0);
    });
  }

  test('a tap outside the figure closes the box', async ({ page }) => {
    await open(page, BODY);
    await dot(page, 'wt').click();
    await expectDot(page, DOTS[3]);
    await page.locator(`${BODY} h2`).click();
    await expect(page.locator(`${BODY} .hi-body-box`)).not.toBeVisible();
  });

  test('hover (mouse) shows a dot\'s links and line; leaving hides them', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on a phone');
    await open(page, BODY);
    for (const d of DOTS) { await dot(page, d.k).hover(); await expectDot(page, d); }
    await page.mouse.move(5, 5);
    await expect(page.locator(`${BODY} .hi-body-box`)).not.toBeVisible();
  });

  test('keyboard: Tab goes Sugar → BP → Cholesterol → Weight → Heart → Kidneys, Enter / Space toggle, Escape closes; focus is visible', async ({ page }) => {
    await open(page, BODY);
    await dot(page, 'sugar').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    for (const [i, d] of DOTS.entries()) {
      if (i) await page.keyboard.press('Tab');
      await expect(dot(page, d.k)).toBeFocused();
      expect(await dot(page, d.k).evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    }
    await page.keyboard.press('Enter');
    await expectDot(page, DOTS[5]);
    await page.keyboard.press('Space');
    await expect(page.locator(`${BODY} .hi-body-box`)).not.toBeVisible();
    await page.keyboard.press('Space');
    await expectDot(page, DOTS[5]);
    await page.keyboard.press('Escape');
    await expect(page.locator(`${BODY} .hi-body-box`)).not.toBeVisible();
  });
});
