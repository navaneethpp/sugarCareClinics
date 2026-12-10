import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { tooSmall, seriousAxe } from './helpers/checks';

// HOME-INTERACTIVE (9 Dec 2026). The `homeInteractive` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build, `npx playwright test`)   the home page is byte-for-byte main + website/online-book's at fc40452 (tests/expected/home-main-fc40452.html)
//                                                          and dist/ ships none of the switch's files
//   switch ON  (`npm run test:home-interactive`: PREVIEW_HOME_INTERACTIVE=1 → dist-home-interactive/)   the three sections, below
// Breaks it catches: an OFF switch that still changes the home page (a stylesheet, a script, a word); the sections not working by
// mouse, touch or keyboard; a tap that sends a request; motion for visitors who asked for less; words that drifted from the demos.
const ON = process.env.PREVIEW_HOME_INTERACTIVE === '1';
const DIST = distDir();

test.describe('homeInteractive OFF (normal build)', () => {
  test.skip(ON || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.SC_OUT_DIR || !!process.env.TEST_SWITCHES || process.env.SHOW_DRAFT_CLAIMS === '1' || process.env.TEST_TRACKING === '1', 'normal build only');

  test('the built home page is byte-identical to main + website/online-book @ fc40452', () => {
    const built = readFileSync(path.join(DIST, 'index.html'));
    const main = readFileSync(path.join(process.cwd(), 'tests/expected/home-main-fc40452.html'));
    expect(built.equals(main), 'dist/index.html differs from main\'s home page (tests/expected/home-main-fc40452.html)').toBe(true);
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
/** UI-FIXES-1 B2 (Navaneeth, 10 Dec 2026): the plate's resting state — the vegetables lifted and their box open, nothing pressed,
 *  nothing read out. The box is never empty once the section has been in view. */
async function expectRest(page: Page) {
  await expectBox(page, PORTIONS[1].box);
  await expect(page.locator(`${PLATE} .hi-plate-tip`)).toHaveAttribute('data-k', 'veg');
  await expect(page.locator(`${PLATE} .hi-plate-tip`)).toHaveAttribute('aria-live', 'off');
  await expect(page.locator(`${PLATE} .hi-plate-lift.is-on`)).toHaveCount(1);
  await expect(page.locator(`${PLATE} .hi-plate-lift-veg`)).toHaveClass(/is-on/);
  for (const b of await page.locator(`${PLATE} .hi-plate-btn`).all()) await expect(b).toHaveAttribute('aria-pressed', 'false');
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

  test('in view: the photo through the image pipeline, the live heading and words, the hint instead of the legend, the vegetables box at rest', async ({ page }) => {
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
    await expectRest(page);
    await expect(s.getByRole('button')).toHaveText(['Rice', 'Vegetables', 'Fish curry'], { useInnerText: false });
  });

  for (const p of PORTIONS) {
    test(`tap ${p.name}: that part lifts with a soft shadow, the rest dims, the nutrition box shows; tap again goes back to the vegetables`, async ({ page }) => {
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
      await expectRest(page);
    });
  }

  test('a tap outside the plate goes back to the vegetables (the box is never empty)', async ({ page }) => {
    await open(page, PLATE);
    const pt = await platePoint(page, PORTIONS[0].at);
    await page.mouse.click(pt.x, pt.y);
    await expectBox(page, PORTIONS[0].box);
    await page.locator(`${PLATE} h2`).click();
    await expectRest(page);
  });

  test('hover (mouse): the box follows the pointer and goes back to the vegetables when it leaves the plate', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on a phone');
    await open(page, PLATE);
    for (const p of PORTIONS) {
      const pt = await platePoint(page, p.at);
      await page.mouse.move(pt.x, pt.y);
      await expectBox(page, p.box);
    }
    await page.mouse.move(5, 5);
    await expectRest(page);
  });

  test('keyboard: Tab reaches the three portions, Enter opens, Space and Escape go back to the vegetables; focus is visible', async ({ page }) => {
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
    // let go: nothing pressed; the focus is still on Rice, so Rice shows as a preview (the keyboard's hover), not read out
    await expectBox(page, PORTIONS[0].box);
    await expect(rice).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).toHaveAttribute('aria-live', 'off');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Vegetables' })).toBeFocused();
    await page.keyboard.press('Space');
    await expectBox(page, PORTIONS[1].box);
    await page.keyboard.press('Escape');
    await expectRest(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Fish curry' })).toBeFocused();
    await expectBox(page, PORTIONS[2].box);  // focus previews Fish curry
    await page.keyboard.press('Tab');        // focus leaves the portions → back to the vegetables
    await expectRest(page);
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

// UI-FIXES-1 B2 (Navaneeth, 10 Dec 2026): the vegetables are "already on" once the section is ≥40% in view. Breaks it catches: an empty
// box at rest; an opening before the section is seen, or one that moves the focus, scrolls or is read out; a fade with reduced motion;
// any layout shift or self-scroll while the section comes into view; the box off screen at 390 while the plate is on screen.
test.describe('homeInteractive ON — UI-FIXES-1 B2, the plate rests on the vegetables', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  /** scroll the page in small wheel steps until #home-plate is ≥ the given share in view; returns nothing */
  async function wheelTo(page: Page, share: number) {
    for (let i = 0; i < 400; i++) {
      const r = await page.locator(PLATE).evaluate((el) => { const b = el.getBoundingClientRect(); return Math.max(0, Math.min(b.bottom, innerHeight) - Math.max(b.top, 0)) / b.height; });
      if (r >= share) return;
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(16);
    }
    throw new Error('the plate section never came into view');
  }

  test('nothing open before the section is seen; at ≥40% in view the vegetables open with a 0.2 s fade — no focus move, no scroll, not read out', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const tip = page.locator(`${PLATE} .hi-plate-tip`);
    await expect(tip).not.toHaveClass(/is-on/);
    await expect(page.locator(`${PLATE} .hi-plate-lift.is-on`)).toHaveCount(0);
    await page.mouse.move(2, 2);
    await wheelTo(page, 0.2);
    await page.waitForTimeout(400);
    await expect(tip, 'opened before 40% of the section was in view').not.toHaveClass(/is-on/);
    await wheelTo(page, 0.45);
    const y = await page.evaluate(() => scrollY);
    await expectRest(page);
    expect(await tip.evaluate((el) => { const c = getComputedStyle(el); return [c.transitionProperty.includes('opacity'), c.transitionDuration.split(',')[0].trim()]; })).toEqual([true, '0.2s']);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => [document.activeElement === document.body, scrollY]), 'focus moved or the page scrolled by itself').toEqual([true, y]);
  });

  test('reduced motion: the vegetables are just shown — no fade on the box, the lifted part or the dim', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, PLATE);
    await expectRest(page);
    for (const sel of ['.hi-plate-tip', '.hi-plate-lift-veg', '.hi-plate-dim']) {
      // base.css's reduced-motion rule leaves 0.01 ms (1e-05s): no visible fade
      const d = await page.locator(`${PLATE} ${sel}`).evaluate((el) => getComputedStyle(el).transitionDuration.split(',').map((x) => parseFloat(x)));
      expect(Math.max(...d), `${sel}: ${d}`).toBeLessThanOrEqual(0.00001);
    }
  });

  test('hover rice → rice; the mouse leaves the plate → the vegetables; a tap on rice holds it until a tap outside', async ({ page, isMobile }) => {
    await open(page, PLATE);
    await expectRest(page);
    const rice = await platePoint(page, PORTIONS[0].at);
    if (!isMobile) {
      await page.mouse.move(rice.x, rice.y);
      await expectBox(page, PORTIONS[0].box);
      await page.mouse.move(2, 2);
      await expectRest(page);
    }
    await page.mouse.click(rice.x, rice.y);
    await expectBox(page, PORTIONS[0].box);
    await expect(page.getByRole('button', { name: 'Rice' })).toHaveAttribute('aria-pressed', 'true');
    await page.locator(`${PLATE} h2`).click();
    await expectRest(page);
  });

  for (const vw of [390, 1440]) {
    test(`layout shift ${vw}: CLS 0 while scrolling into the plate section, and the page never scrolls by itself`, async ({ page }) => {
      test.skip((vw === 390) !== ((page.viewportSize()?.width ?? 0) < 769), 'one width per project');
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => {
        (window as any).__shifts = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__shifts.push({ v: e.value, in: e.sources?.map((s: any) => s.node?.closest?.('#home-plate') ? 'plate' : (s.node?.nodeName ?? '?')) }); }).observe({ type: 'layout-shift', buffered: false });
      });
      await page.mouse.move(2, 2);
      await wheelTo(page, 0.6);
      const y = await page.evaluate(() => scrollY);
      await expectRest(page);
      await page.waitForTimeout(800);
      expect(await page.evaluate(() => scrollY), 'the page scrolled by itself after the box opened').toBe(y);
      const shifts = await page.evaluate(() => (window as any).__shifts as { v: number; in: string[] }[]);
      const cls = shifts.reduce((a, s) => a + s.v, 0);
      console.log(`UI-FIXES-1 | B2 CLS at ${vw} while scrolling into #home-plate: ${cls.toFixed(4)} (${shifts.length} shifts) ${JSON.stringify(shifts)}`);
      expect(cls).toBe(0);
    });
  }

  test('390: when the box opens it is on screen together with the plate (screenshot for the report)', async ({ page }, info) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 769, 'phone only');
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.mouse.move(2, 2);
    await wheelTo(page, 0.42);
    await expectRest(page);
    await page.waitForTimeout(300);
    const t = (await page.locator(`${PLATE} .hi-plate-tip`).boundingBox())!;
    const p = (await page.locator(`${PLATE} .hi-plate`).boundingBox())!;
    const vh = page.viewportSize()!.height;
    expect(t.y, 'box top on screen').toBeGreaterThanOrEqual(0);
    expect(t.y + t.height, 'box bottom on screen').toBeLessThanOrEqual(vh);
    expect(t.y >= p.y && t.y + t.height <= p.y + p.height, 'box over the plate').toBe(true);
    await page.screenshot({ path: info.outputPath('b2-390-rest.png') });
  });

  // Review fix (10 Dec 2026): on a phone held sideways the section is taller than 2.5 screens, so "40% of the section" can never be in
  // view. The rule also counts the section filling 40% of the screen. Break it catches: the vegetables never show on a short screen.
  test('phone held sideways (844 x 390): the vegetables still show once the section fills the screen', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const tall = await page.locator(PLATE).evaluate((el) => el.getBoundingClientRect().height / innerHeight);
    console.log(`UI-FIXES-1 | B2 sideways phone: the section is ${tall.toFixed(2)} screens tall`);
    await page.mouse.move(2, 2);
    for (let i = 0; i < 400; i++) {
      const top = await page.locator(PLATE).evaluate((el) => el.getBoundingClientRect().top);
      if (top <= 0) break;
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(16);
    }
    await expectRest(page);
  });

  // Review fix (10 Dec 2026): the box is silent at rest (aria-live off). A press makes it polite and must change the words in a LATER
  // frame: many screen readers skip words that change in the same moment the region turns live. Break it catches: the first press
  // after the resting vegetables not read out.
  test('a press after the resting vegetables: the box turns polite first, its words change in a later frame', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.mouse.move(2, 2);
    await wheelTo(page, 0.45);
    await expectRest(page);
    await page.evaluate(() => {
      const tip = document.querySelector('#home-plate .hi-plate-tip')!;
      const w = window as unknown as { __f: number; __log: string[] };
      w.__f = 0; w.__log = [];
      const tick = () => { w.__f++; requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      new MutationObserver((ms) => { for (const m of ms) w.__log.push(`${w.__f}:${m.type === 'attributes' ? `live=${tip.getAttribute('aria-live')}` : 'words'}`); })
        .observe(tip, { attributes: true, attributeFilter: ['aria-live'], childList: true });
    });
    await page.locator(`${PLATE} .hi-plate-btn-rice`).focus();
    await page.keyboard.press('Enter');
    await expect(page.locator(`${PLATE} .hi-plate-tip b`)).toHaveText('Red rice (about 1 cup)');
    await expect(page.locator(`${PLATE} .hi-plate-tip`)).toHaveAttribute('aria-live', 'polite');
    // (focus alone already shows rice, silently — the keyboard preview; the press must refill the box once it is polite)
    const after = async () => { const log = await page.evaluate(() => (window as unknown as { __log: string[] }).__log); const i = log.findIndex((l) => l.endsWith('live=polite')); return { log, i, words: i < 0 ? undefined : log.slice(i + 1).find((l) => l.endsWith('words')) }; };
    await expect.poll(async () => (await after()).words, 'the press refills the box after it turned polite').toBeTruthy();
    const { log, i, words } = await after();
    expect(Number(words!.split(':')[0]), `words changed in the same frame the box turned polite: ${JSON.stringify(log)}`).toBeGreaterThan(Number(log[i].split(':')[0]));
    await expect(page.locator(`${PLATE} .hi-plate-tip b`)).toHaveText('Red rice (about 1 cup)');
  });
});

// Task B — the body map (body-map.html, 9 Dec 2026). Lines are Dr. Rakesh's to sign off; links exactly as the demo.
const BODY = '#home-treat';
const DOTS = [
  { k: 'sugar', name: 'Sugar', line: 'High sugar slowly harms the small blood vessels of the heart and kidneys.', links: ['sugar>heart', 'sugar>kid'], lit: ['heart', 'kid'] },
  { k: 'bp', name: 'BP', line: 'High BP makes the heart work harder and strains the kidneys.', links: ['bp>heart', 'bp>kid'], lit: ['heart', 'kid'] },
  { k: 'chol', name: 'Cholesterol', line: 'Cholesterol builds up inside the blood vessels of the heart.', links: ['chol>heart'], lit: ['heart'] },
  { k: 'wt', name: 'Weight', line: 'Extra weight, mostly around the waist, pushes up sugar, BP and cholesterol.', links: ['wt>heart', 'wt>kid', 'wt>sugar', 'wt>bp', 'wt>chol'], lit: ['heart', 'kid', 'sugar', 'bp', 'chol'] },
  { k: 'heart', name: 'Heart', line: 'Sugar, BP, cholesterol and weight all add load on the heart.', links: ['sugar>heart', 'bp>heart', 'chol>heart', 'wt>heart'], lit: ['sugar', 'bp', 'chol', 'wt'] },
  { k: 'kid', name: 'Kidneys', line: 'Sugar and BP are the two biggest strains on the kidneys.', links: ['sugar>kid', 'bp>kid', 'wt>kid'], lit: ['sugar', 'bp', 'wt'] },
] as const;
// follow-up 1 (Jithin, 9 Dec 2026): Weight → Cholesterol added, so the drawing matches the Weight line ("…sugar, BP and cholesterol").
// Dr. Rakesh confirms the link (after-live row decision-hi-wt-chol-link).
const ALL_LINKS = ['sugar>heart', 'sugar>kid', 'bp>heart', 'bp>kid', 'chol>heart', 'wt>heart', 'wt>kid', 'wt>sugar', 'wt>bp', 'wt>chol'];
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

  test('idle: live heading and words, the hint, the figure (no face) with heart, kidneys, cuff and waist, six dots, ten links, no box', async ({ page }) => {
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

// Task C — two WhatsApp cards from whatsapp.html (9 Dec 2026). Malayalam: the native reader signs off; voice notes: Nidhin / Anjana confirm
// they are answered. UI-FIXES-1 B1 (Navaneeth, 10 Dec 2026: no audio on the site): the voice notes are PICTURES — play icon, waveform and
// time stay, nothing reacts; a screen reader hears "Voice note, 24 seconds" once. Every phone mock is a figure named "Example conversation: …".
const CHATS = '#home-how';
const ML = ['നമസ്കാരം! ഇന്ന് രാവിലെ ഷുഗർ എത്ര ആയിരുന്നു?', '132. ഇന്നലെ ഒരു കല്യാണത്തിന് പോയിരുന്നു.', 'കുഴപ്പമില്ല. ഇന്ന് ചോറ് കുറച്ച്, പച്ചക്കറി കൂടുതൽ കഴിക്കൂ. നാളെ വീണ്ടും നോക്കാം.'];
const vn = (page: Page, s: 24 | 18) => page.locator(`${CHATS} .hi-vn[data-s="${s}"]`);
const dur = (page: Page, s: 24 | 18) => page.locator(`${CHATS} .hi-vn[data-s="${s}"] .hi-vn-dur`);

test.describe('homeInteractive ON — Task C, WhatsApp cards', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  test('five cards in the agreed order with the demo captions, no "New" chip; the three live cards unchanged', async ({ page }) => {
    await open(page, CHATS);
    const s = page.locator(CHATS);
    // UI-FIXES-1 B1: each caption starts with the screen-reader words "Example conversation: "
    await expect(s.locator('figure.chat figcaption')).toHaveText(['Share your readings', 'Chat in Malayalam', 'Send a voice note', 'Send your reports', 'Medicines at your door'].map((c) => `Example conversation: ${c}`));
    await expect(s.locator('.new')).toHaveCount(0);
    await expect(s.locator('figure.chat').nth(0).locator('.msg')).toHaveText(['SugarCARE: Good morning! What was your fasting sugar today?7:30', 'Patient: 1287:42', 'SugarCARE: Thank you, noted. Your doctor will see it before Thursday’s visit.7:43']);
    await expect(s.locator('figure.chat').nth(4).locator('.chat-btns span')).toHaveText(['Yes, deliver', 'I’ll collect at the clinic']);
    await expect(s.locator('figure.chat').nth(3).locator('.msg-doc')).toHaveText('HbA1c_report.pdf');
    await expect(s.locator('.chats-note')).toHaveText('Example chats with made-up names.');
  });

  test('the Malayalam card: the demo words, lang="ml", Noto Sans Malayalam (self-hosted, loaded), line-height 1.7', async ({ page }) => {
    await open(page, CHATS);
    const card = page.locator(`${CHATS} figure.chat`).nth(1);
    await expect(card.locator('.chat-who')).toHaveText('Anjali · your coordinator');
    const ml = card.locator('[lang="ml"]');
    await expect(ml).toHaveText(ML);
    await expect(card.locator('time')).toHaveText(['7:30', '7:45', '7:48']);
    await expect(card.locator('.msg-me')).toHaveCount(1);
    for (const m of await ml.all()) {
      const st = await m.evaluate((el) => { const c = getComputedStyle(el); return { family: c.fontFamily, lh: parseFloat(c.lineHeight) / parseFloat(c.fontSize), size: parseFloat(c.fontSize) }; });
      expect(st.family).toMatch(/^"?Noto Sans Malayalam/);
      expect(st.lh).toBeCloseTo(1.7, 2);
      expect(st.size).toBeGreaterThanOrEqual(14);
    }
    expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Noto Sans Malayalam' && f.status === 'loaded'); })).toBe(true);
  });

  test('the voice-note card: two voice notes (24 s, 18 s) drawn as pictures — play icon, waveform, time; the demo words and times', async ({ page }) => {
    await open(page, CHATS);
    const card = page.locator(`${CHATS} figure.chat`).nth(2);
    await expect(card.locator('.msg')).toHaveCount(4);
    for (const s of [24, 18] as const) {
      await expect(vn(page, s).locator('.hi-vn-play')).toBeVisible();
      await expect(vn(page, s).locator('.hi-vn-wave rect')).toHaveCount(24);
      await expect(dur(page, s)).toHaveText(`0:${s}`);
      await expect(dur(page, s)).toHaveAttribute('aria-hidden', 'true');
      // read ONCE: the only text a screen reader gets from the bubble is "Voice note, N seconds"
      expect(await vn(page, s).evaluate((el) => {
        const out: string[] = [];
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) if (n.textContent!.trim() && !n.parentElement!.closest('[aria-hidden="true"]')) out.push(n.textContent!.trim());
        return out;
      })).toEqual([`Voice note, ${s} seconds`]);
    }
    await expect(card.locator('.msg').nth(1)).toContainText('Thanks, I heard your message. Your dietitian will call you at 7 pm today.');
    await expect(card.locator('.msg').nth(3)).toContainText('Okay, thank you');
    await expect(card.locator('time')).toHaveText(['6:10', '6:14', '6:15', '6:16']);
    await expect(card.locator('.msg').nth(0)).toHaveClass(/msg-me/);
    await expect(card.locator('.msg').nth(3)).toHaveClass(/msg-me/);
    await expect(page.locator('audio, video')).toHaveCount(0);
    await expect(page.locator(`${CHATS} :is(.hi-vn-pause, .hi-vn-status, [aria-live])`)).toHaveCount(0);
    expect(readdirSync(path.join(DIST, '_astro')).filter((f) => /VoiceNote/i.test(f)), 'no voice-note script is shipped').toEqual([]);
  });

  test('every phone mock is a figure named "Example conversation: <caption>"; nothing inside it is a control or in the tab order', async ({ page }) => {
    await open(page, CHATS);
    const figs = page.locator(`${CHATS} figure.chat`);
    const caps = ['Share your readings', 'Chat in Malayalam', 'Send a voice note', 'Send your reports', 'Medicines at your door'];
    for (let i = 0; i < caps.length; i++) {
      await expect(figs.nth(i)).toHaveAccessibleName(`Example conversation: ${caps[i]}`);
      await expect(figs.nth(i).locator('figcaption .sr-only')).toHaveText('Example conversation: ');
    }
    await expect(page.locator(`${CHATS} figure.chat`).locator('a, button, input, select, textarea, [tabindex], [contenteditable], [role="button"], [onclick]')).toHaveCount(0);
    // Tab from the scroll row goes straight past the five mocks to the ‹ › buttons
    await page.locator(`${CHATS} .chats`).focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('figure.chat'))).toBe(false);
  });

  test('a tap, click or hover on every former control (voice play icon, waveform, avatar) changes nothing: no class, no text, no request; cursor default', async ({ page, isMobile }) => {
    await open(page, CHATS);
    const reqs = requests(page);
    const row = page.locator(`${CHATS} .chats`);
    const before = await row.evaluate((el) => el.outerHTML);
    const parts = page.locator(`${CHATS} .hi-vn-btn, ${CHATS} .hi-vn-wave, ${CHATS} .hi-vn-av, ${CHATS} .hi-vn-dur`);
    expect(await parts.count()).toBeGreaterThanOrEqual(6);
    for (const el of await parts.all()) {
      await el.scrollIntoViewIfNeeded();
      const b = (await el.boundingBox())!;
      const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
      expect(await page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x, y]), 'cursor over a voice-note part').toBe('default');
      if (!isMobile) await page.mouse.move(x, y);
      await page.mouse.click(x, y);
      await page.waitForTimeout(300);
      expect(await row.evaluate((e) => e.outerHTML), 'the row changed after a tap').toBe(before);
    }
    expect(reqs).toEqual([]);
  });
});

// All three sections: nothing sent, nothing saved, reduced motion, axe, sizes
test.describe('homeInteractive ON — every section: no request, nothing saved, reduced motion, accessibility', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  async function useAll(page: Page, isMobile: boolean) {
    for (const p of PORTIONS) {
      const pt = await platePoint(page, p.at);
      if (!isMobile) await page.mouse.move(pt.x, pt.y);
      await page.mouse.click(pt.x, pt.y);
      await page.mouse.click(pt.x, pt.y);
    }
    for (const d of DOTS) { if (!isMobile) await dot(page, d.k).hover(); await dot(page, d.k).click(); await dot(page, d.k).click(); }
    await page.getByRole('button', { name: 'Rice' }).focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    await dot(page, 'kid').focus(); await page.keyboard.press('Space'); await page.keyboard.press('Escape');
  }

  test('a tap, hover or key on any of the three sections sends 0 network requests and saves nothing (no storage, no cookie)', async ({ page, isMobile }) => {
    await page.goto('/');
    for (const s of [BODY, PLATE, CHATS]) await page.locator(s).scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => [...document.querySelectorAll('#home-plate img')].every((i) => (i as HTMLImageElement).complete));
    const reqs = requests(page);
    await page.locator(PLATE).scrollIntoViewIfNeeded();
    await useAll(page, isMobile);
    expect(reqs, 'requests made by an interaction').toEqual([]);
    expect(await page.evaluate(() => ({ local: localStorage.length, session: sessionStorage.length, cookie: document.cookie }))).toEqual({ local: 0, session: 0, cookie: '' });
  });

  test('the plate photo the browser picks is at most 160 KB, and the lifted parts reuse it (one image request)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the 160 KB budget is for 1440');
    const got: { url: string; bytes: number }[] = [];
    page.on('response', async (r) => { if (/smarter-plate/.test(r.url())) got.push({ url: r.url(), bytes: (await r.body()).length }); });
    await open(page, PLATE);
    await page.waitForTimeout(300);
    expect(got.length, JSON.stringify(got)).toBe(1);
    expect(got[0].bytes).toBeLessThanOrEqual(160 * 1024);
    console.log(`HOME-INTERACTIVE | plate photo at 1440: ${got[0].url.split('/').pop()} ${(got[0].bytes / 1024).toFixed(1)} KB`);
  });

  test('reduced motion: no lift and no line drawing — the states still change', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, PLATE);
    const pt = await platePoint(page, PORTIONS[0].at);
    await page.mouse.click(pt.x, pt.y);
    await expectBox(page, PORTIONS[0].box);
    await expect(page.locator(`${PLATE} .hi-plate-lift[data-k="rice"]`)).toHaveClass(/is-on/);
    expect(await lifted(page, `${PLATE} .hi-plate-lift[data-k="rice"]`)).toBe('none');
    await page.locator(BODY).scrollIntoViewIfNeeded();
    await dot(page, 'heart').click();
    await expectDot(page, DOTS[4]);
    expect(await lifted(page, `${BODY} .hi-dot[data-k="heart"] .hi-dot-face`)).toBe('none');
    expect(await page.locator(`${BODY} .hi-ln.is-on`).first().evaluate((el) => getComputedStyle(el).strokeDasharray)).toBe('none');
  });

  test('axe: 0 serious or critical issues — idle, with a plate part, with a dot, and after a tap on a voice note', async ({ page }) => {
    await open(page, PLATE);
    expect(await seriousAxe(page)).toEqual([]);
    const pt = await platePoint(page, PORTIONS[1].at);
    await page.mouse.click(pt.x, pt.y);
    await expectBox(page, PORTIONS[1].box);
    expect(await seriousAxe(page)).toEqual([]);
    await dot(page, 'wt').click();
    await expectDot(page, DOTS[3]);
    expect(await seriousAxe(page)).toEqual([]);
    // UI-FIXES-1 B1: the voice note is a picture; a tap on it lands on the page, which closes the dot
    const v = (await vn(page, 24).boundingBox())!;
    await page.mouse.click(v.x + v.width / 2, v.y + v.height / 2);
    // that tap also closes the dot; since BODYMAP-FLAKE follow-up 1 its line stays in the box for the 0.2 s fade, and axe would measure the
    // half-faded text (2.3:1 mid-fade). Check the settled page: wait until the box is hidden and emptied.
    await expect(page.locator(`${BODY} .hi-body-box`)).toBeHidden();
    await expect(page.locator(`${BODY} .hi-body-box`)).toBeEmpty();
    expect(await seriousAxe(page)).toEqual([]);
  });

  test('sizes: every tap target 44 px or more, every text 14 px or more — idle and active', async ({ page }) => {
    await open(page, PLATE);
    expect(await tooSmall(page)).toEqual([]);
    const pt = await platePoint(page, PORTIONS[2].at);
    await page.mouse.click(pt.x, pt.y);
    await expectBox(page, PORTIONS[2].box);
    expect(await tooSmall(page)).toEqual([]);
    await dot(page, 'chol').click();
    await expectDot(page, DOTS[2]);
    expect(await tooSmall(page)).toEqual([]);
  });

  test('no inline style anywhere in the page (the CSP allows none) and the stylesheet is linked once, in <head>', () => {
    const html = readFileSync(path.join(DIST, 'index.html'), 'utf8');
    expect(html.match(/\sstyle="/g) ?? []).toEqual([]);
    expect(html.match(/<style\b/g) ?? []).toEqual([]);
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head.match(/<link rel="stylesheet" href="\/_astro\/home-interactive\.[\w-]+\.css"/g)?.length).toBe(1);
  });
});

// Review fixes (9 Dec 2026). #1: the box a key opens must not cover the focused button (WCAG 2.4.11). #3: no dot's ring or label
// may sit over another dot (taps go to the wrong dot) — at 390, 1024 (two-column range) and 1440. #8: a mouse sweep over the plate
// is not read out; a press is. #11: no shadow on a body-map dot unless it is the lifted one.
test.describe('homeInteractive ON — review fixes', () => {
  test.skip(!ON, 'switch ON build only (npm run test:home-interactive)');

  test('keyboard on the plate: the box never covers the focused portion button', async ({ page }) => {
    await open(page, PLATE);
    for (const p of PORTIONS) {
      const btn = page.getByRole('button', { name: p.name, exact: true });
      await btn.focus();
      await page.keyboard.press('Enter');
      await expectBox(page, p.box);
      await page.waitForTimeout(300);
      const b = (await btn.boundingBox())!;
      const t = (await page.locator(`${PLATE} .hi-plate-tip`).boundingBox())!;
      const overlap = b.x < t.x + t.width && t.x < b.x + b.width && b.y < t.y + t.height && t.y < b.y + b.height;
      expect(overlap, `${p.name}: button ${JSON.stringify(b)} box ${JSON.stringify(t)}`).toBe(false);
      expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y) === document.activeElement, [b.x + b.width / 2, b.y + b.height / 2])).toBe(true);
      await page.keyboard.press('Escape');
      // UI-FIXES-1 B2: let go with the focus still on this button — its part shows as a preview, and that box must not cover it either
      await expectBox(page, p.box);
      await expect(btn).toHaveAttribute('aria-pressed', 'false');
      await page.waitForTimeout(300);
      const r = (await page.locator(`${PLATE} .hi-plate-tip`).boundingBox())!;
      const over = b.x < r.x + r.width && r.x < b.x + b.width && b.y < r.y + r.height && r.y < b.y + b.height;
      expect(over, `${p.name} after Escape: button ${JSON.stringify(b)} box ${JSON.stringify(r)}`).toBe(false);
    }
    await page.locator(`${PLATE} h2`).click();  // focus leaves the plate → the vegetables at rest
    await expectRest(page);
  });

  test('the plate box is read out on a press, not on a mouse sweep', async ({ page, isMobile }) => {
    test.skip(isMobile, 'hover needs a mouse');
    await open(page, PLATE);
    const tip = page.locator(`${PLATE} .hi-plate-tip`);
    const pt = await platePoint(page, PORTIONS[1].at);
    await page.mouse.move(pt.x, pt.y);
    await expectBox(page, PORTIONS[1].box);
    await expect(tip).toHaveAttribute('aria-live', 'off');
    await page.mouse.click(pt.x, pt.y);
    await expect(tip).toHaveAttribute('aria-live', 'polite');
  });

  for (const w of [1024, 1440, 390]) {
    test(`body map at ${w}: each dot's ring and label are on top — no other dot covers them`, async ({ page, isMobile }) => {
      test.skip(isMobile !== (w === 390), w === 390 ? 'phone size: mobile project' : 'desktop widths: desktop project');
      if (!isMobile) await page.setViewportSize({ width: w, height: 900 });
      await open(page, BODY);
      await page.locator(`${BODY} .hi-dot[data-k="chol"]`).scrollIntoViewIfNeeded();
      await page.evaluate(() => document.querySelector('#home-treat .hi-body-fig')!.scrollIntoView({ block: 'center' }));
      const bad: string[] = [];
      for (const d of DOTS) {
        for (const part of ['.hi-dot-ring', '.hi-dot-label']) {
          const r = (await dot(page, d.k).locator(part).boundingBox())!;
          const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
          const pts = part === '.hi-dot-ring' ? [[cx, cy], [cx - 10, cy], [cx + 10, cy], [cx, cy - 10], [cx, cy + 10], [cx - 8, cy - 8], [cx + 8, cy - 8], [cx - 8, cy + 8], [cx + 8, cy + 8]] : [[cx, cy], [r.x + 4, cy], [r.x + r.width - 4, cy]];
          for (const [x, y] of pts) {
            const k = await page.evaluate(([x, y]) => (document.elementFromPoint(x, y)?.closest('.hi-dot') as HTMLElement | null)?.dataset.k ?? 'none', [x, y]);
            if (k !== d.k) bad.push(`${d.k}${part} at ${Math.round(x)},${Math.round(y)} → ${k}`);
          }
        }
      }
      expect(bad).toEqual([]);
    });
  }

  test('body map: no shadow on any dot while idle, and only on the lifted dot after a tap', async ({ page }) => {
    await open(page, BODY);
    const filters = () => page.locator(`${BODY} .hi-dot-face`).evaluateAll((els) => els.map((e) => getComputedStyle(e).filter));
    expect(await filters()).toEqual(DOTS.map(() => 'none'));
    await dot(page, 'heart').click();
    await page.waitForTimeout(400);
    const f = await filters();
    DOTS.forEach((d, i) => (d.k === 'heart' ? expect(f[i]).toMatch(/drop-shadow/) : expect(f[i], d.k).toBe('none')));
  });

  // BODYMAP-FLAKE (10 Dec 2026, docs/reports/BODYMAP_FLAKE_NOTE.md): the box under the figure grew when it got its line (92 → 102 px for
  // Sugar) and shrank back when emptied. The browser's scroll anchoring then moved the page to keep the content below in place, so the
  // dot slid out from under a still mouse → pointerleave closed the box → the page moved back → pointerenter opened it again, every
  // frame. Tests that read the box mid-loop failed (and a tap in the loop can miss its dot). The box must keep one height.
  test('body map box: one height — closed and with each dot\'s line (opening never moves the page)', async ({ page }) => {
    await open(page, BODY);
    const box = page.locator(`${BODY} .hi-body-box`);
    const h = () => box.evaluate((b) => b.getBoundingClientRect().height);
    const closed = await h();
    const heights: Record<string, number> = {};
    for (const d of DOTS) {
      await dot(page, d.k).click();
      await expect(box).toHaveClass(/is-on/);
      heights[d.k] = await h();
      await dot(page, d.k).click();
      await expect(box).not.toHaveClass(/is-on/);
    }
    for (const d of DOTS) expect(heights[d.k], `${d.k}: closed ${closed} px, open ${heights[d.k]} px`).toBeCloseTo(closed, 0);
  });

  test('body map at 1440: a still mouse on Sugar near the top of the screen opens the box once — no open/close flicker', async ({ page, isMobile }) => {
    test.skip(isMobile, 'no hover on a phone');
    await open(page, BODY);
    const sugar = dot(page, 'sugar');
    // dot 200 px from the top: before the fix the box flickered whenever the dot was in the top ~330 px (scroll anchor below the box)
    await sugar.evaluate((d) => { const r = d.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - 200); });
    await page.evaluate(() => { const w = window as any; w.__flips = 0; new MutationObserver(() => w.__flips++).observe(document.querySelector('#home-treat .hi-body-box')!, { attributes: true, attributeFilter: ['class'] }); });
    const y0 = await page.evaluate(() => scrollY);
    const b = (await sugar.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => (window as any).__flips), 'times the box opened or closed under a still mouse').toBe(1);
    await expect(page.locator(`${BODY} .hi-body-box`)).toHaveClass(/is-on/);
    expect(await page.evaluate(() => scrollY), 'the page did not move').toBe(y0);
  });

  // BODYMAP-FLAKE follow-up 1 (Navaneeth, 10 Dec 2026), decision 1: on close the box keeps its line until the 0.2 s fade has finished, then is
  // emptied. Break: emptying at once (the old way) shows a visible, empty box for the whole fade.
  const closeFrames = (page: Page, k: string) => page.evaluate((k) => new Promise<{ vis: string; op: number; text: string; t: number }[]>((done) => {
    const box = document.querySelector<HTMLElement>('#home-treat .hi-body-box')!;
    const read = () => { const c = getComputedStyle(box); return { vis: c.visibility, op: Number(c.opacity), text: box.textContent!.trim(), t: Math.round(performance.now()) }; };
    const frames = [read()];
    document.querySelector<HTMLButtonElement>(`#home-treat .hi-dot[data-k="${k}"]`)!.click();
    frames.push(read());
    const t0 = performance.now();
    const tick = () => { frames.push(read()); if (performance.now() - t0 < 600) requestAnimationFrame(tick); else done(frames); };
    requestAnimationFrame(tick);
  }), k);

  test('body map close: the line stays in the box for the whole fade, then the box is emptied — never visible and empty', async ({ page }) => {
    await open(page, BODY);
    for (const d of DOTS) {
      await dot(page, d.k).click();
      await expectDot(page, d);
      await page.waitForTimeout(300);
      const f = await closeFrames(page, d.k);
      const bad = f.map((x, i) => ({ ...x, i })).filter((x) => x.vis === 'visible' && x.text === '');
      expect(bad, `${d.k}: frames where the box was visible and empty`).toEqual([]);
      expect(f.filter((x) => x.vis === 'visible' && x.op > 0 && x.op < 1).length, `${d.k}: the fade still runs (frames mid-fade)`).toBeGreaterThanOrEqual(3);
      expect(f.slice(2).every((x) => x.vis !== 'visible' || x.text.startsWith(d.name)), `${d.k}: during the fade the box shows this dot's line`).toBe(true);
      const last = f.at(-1)!;
      expect([last.vis, last.op, last.text], `${d.k}: after the fade the box is hidden and empty`).toEqual(['hidden', 0, '']);
      const hidAt = f.find((x) => x.vis === 'hidden')!.t, emptyAt = f.find((x) => x.text === '')!.t;
      expect(emptyAt - hidAt, `${d.k}: emptied as the fade ends (ms after it is hidden)`).toBeLessThan(250); // the 500 ms fallback timer would be ≥ 300 ms
    }
  });

  test('body map close then a new dot during the fade: the new line stays (the old fade does not empty it)', async ({ page }) => {
    await open(page, BODY);
    await dot(page, 'sugar').click();
    await expectDot(page, DOTS[0]);
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const q = (k: string) => document.querySelector<HTMLButtonElement>(`#home-treat .hi-dot[data-k="${k}"]`)!;
      q('sugar').click();
      return new Promise((r) => setTimeout(() => { q('bp').click(); r(null); }, 80));
    });
    await page.waitForTimeout(700);
    await expectDot(page, DOTS[1]);
  });

  test('body map close: a stray visibility transitionend during the fade (the opening fade\'s, queued) does not empty the visible box', async ({ page }) => {
    await open(page, BODY);
    await dot(page, 'sugar').click();
    await expectDot(page, DOTS[0]);
    await page.waitForTimeout(300);
    const f = await page.evaluate(() => new Promise<{ vis: string; text: string }[]>((done) => {
      const box = document.querySelector<HTMLElement>('#home-treat .hi-body-box')!;
      const read = () => { const c = getComputedStyle(box); return { vis: c.visibility, text: box.textContent!.trim() }; };
      document.querySelector<HTMLButtonElement>('#home-treat .hi-dot[data-k="sugar"]')!.click();
      box.dispatchEvent(new TransitionEvent('transitionend', { propertyName: 'visibility' }));
      const frames = [read()];
      const t0 = performance.now();
      const tick = () => { frames.push(read()); if (performance.now() - t0 < 600) requestAnimationFrame(tick); else done(frames); };
      requestAnimationFrame(tick);
    }));
    expect(f.filter((x) => x.vis === 'visible' && x.text === '').length, 'frames visible and empty').toBe(0);
    expect(f.at(-1)).toEqual({ vis: 'hidden', text: '' });
  });

  test('body map close with reduced motion: no fade — hidden and empty at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, BODY);
    for (const d of DOTS) {
      await dot(page, d.k).click();
      await expectDot(page, d);
      const f = await closeFrames(page, d.k);
      expect([f[1].vis, f[1].op, f[1].text], `${d.k}: straight after the tap`).toEqual(['hidden', 0, '']);
      expect(f.slice(1).filter((x) => x.vis === 'visible' || x.op > 0 || x.text !== ''), `${d.k}: no frame of a fade`).toEqual([]);
    }
  });

  // decision 3: the hidden copies of the six lines (they only give the box its height). Breaks: aria-hidden dropped (visibility: hidden alone
  // already keeps them from screen readers; aria-hidden is the second guard, checked as an attribute); a link or tabindex in them; hidden with
  // opacity instead of visibility (find-in-page finds the invisible text; with aria-hidden also gone, the screen-reader tree lists every line twice).
  test('body map hidden copies: aria-hidden, hidden by visibility (not opacity), nothing focusable, Tab never lands in them', async ({ page }) => {
    await open(page, BODY);
    const copies = page.locator(`${BODY} .hi-body-size`);
    await expect(copies).toHaveCount(DOTS.length);
    const info = await copies.evaluateAll((els) => els.map((e) => {
      const c = getComputedStyle(e);
      (e as HTMLElement).focus();
      return { aria: e.getAttribute('aria-hidden'), vis: c.visibility, op: c.opacity, tab: (e as HTMLElement).tabIndex, inside: e.querySelectorAll('a, button, input, select, textarea, [tabindex], [contenteditable]').length, focused: e.contains(document.activeElement), text: e.textContent };
    }));
    info.forEach((x, i) => expect(x, DOTS[i].k).toEqual({ aria: 'true', vis: 'hidden', op: '1', tab: -1, inside: 0, focused: false, text: DOTS[i].name + DOTS[i].line }));
    await dot(page, 'sugar').focus();
    const landed: string[] = [];
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      landed.push(await page.evaluate(() => (document.activeElement?.closest('.hi-body-size') ? 'COPY' : document.activeElement?.className ?? 'none').toString()));
    }
    expect(landed.filter((x) => x === 'COPY'), landed.join(' | ')).toEqual([]);
  });

  test('body map hidden copies: find-in-page finds no line while the box is closed, and only the box\'s line when open', async ({ page }) => {
    await open(page, BODY);
    const find = (s: string) => page.evaluate((s) => {
      getSelection()!.removeAllRanges();
      const hits: string[] = [];
      for (let i = 0; i < 3; i++) {
        if (!(window as any).find(s, true, false, true)) break;
        const n = getSelection()!.anchorNode as Node;
        hits.push((n.parentElement?.closest('.hi-body-box') ? 'box' : n.parentElement?.closest('.hi-body-size') ? 'COPY' : 'other'));
      }
      return hits;
    }, s);
    for (const d of DOTS) expect(await find(d.line), `${d.k} closed`).toEqual([]);
    for (const d of DOTS) {
      await dot(page, d.k).click();
      await expectDot(page, d);
      expect(await find(d.line), `${d.k} open: every match is the box`).toEqual(['box', 'box', 'box']);
      for (const o of DOTS.filter((o) => o.k !== d.k)) expect(await find(o.line), `${o.k} while ${d.k} is open`).toEqual([]);
      await dot(page, d.k).click();
      await page.waitForTimeout(400);
    }
  });

  test('body map: the screen-reader tree lists no line while closed, and each line exactly once when its dot is open', async ({ page }) => {
    await open(page, BODY);
    const tree = () => page.locator(BODY).ariaSnapshot();
    const count = (t: string, s: string) => t.split(s).length - 1;
    const closed = await tree();
    for (const d of DOTS) expect(count(closed, d.line), `${d.k} closed`).toBe(0);
    for (const d of DOTS) {
      await dot(page, d.k).click();
      await expectDot(page, d);
      const t = await tree();
      expect(count(t, d.line), `${d.k} open`).toBe(1);
      for (const o of DOTS.filter((o) => o.k !== d.k)) expect(count(t, o.line), `${o.k} while ${d.k} is open`).toBe(0);
      await dot(page, d.k).click();
      await page.waitForTimeout(400);
    }
  });
});
