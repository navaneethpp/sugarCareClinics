import { test, expect } from '@playwright/test';

// Demo parity (demo v16 vs the built site): what the demo shows and the site now shows too. One block per page or home section,
// written before the page was changed (docs/demo-parity.md has the row for each). Content parts only — layout and tap sizes are
// covered by layout.spec.ts and the axe checks in home.spec.ts. Wording is copied from design-source/demo-v16/index.html.

test.describe('home › Modern medicine, backed by evidence (demo #home-evidence)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('heading, lead and the 3 tiles, in the demo order and words', async ({ page }) => {
    const sec = page.locator('#home-evidence');
    await expect(sec.locator('h2')).toHaveText('Modern medicine, backed by evidence.');
    await expect(sec.locator('p.muted.big').first()).toHaveText('Every treatment we use has been tested in proper research and is prescribed by a registered doctor. We track your progress with lab tests, not promises.');
    await expect(sec.locator('.tile h3')).toHaveText(['Tested in research', 'Registered doctors', 'Measured, not guessed']);
    await expect(sec.locator('.tile p')).toHaveText([
      'Medicines and advice follow national and international diabetes guidelines.',
      'Every prescription comes from a doctor registered with the medical council.',
      'HbA1c, kidney and other tests show whether your plan is working.',
    ]);
  });

  test('it sits between "Not one visit" and the WhatsApp chats', async ({ page }) => {
    const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((e) => e.id));
    expect(ids.indexOf('home-care')).toBeLessThan(ids.indexOf('home-evidence'));
    expect(ids.indexOf('home-evidence')).toBeLessThan(ids.indexOf('home-how'));
  });

  test('the demo\'s amber warning is NOT built: its sentence contains a banned word (docs/demo-parity.md, needs decision)', async ({ page }) => {
    await expect(page.locator('#home-evidence [role="note"]')).toHaveCount(0);
  });
});

test.describe('home › What we treat: the 3-circle diagram (demo #home-treat .ckm)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('one labelled picture: Heart, Kidneys, Sugar & weight and "One plan" in the middle', async ({ page }) => {
    const svg = page.locator('#home-treat svg[role="img"]');
    await expect(svg).toHaveCount(1);
    await expect(svg).toHaveAttribute('aria-label', 'Three overlapping circles: heart, kidneys, and sugar and weight, joined by one care plan in the middle');
    await expect(svg.locator('circle')).toHaveCount(3);
    await expect(svg.locator('text')).toHaveText(['Heart', 'Kidneys', 'Sugar & weight', 'One plan']);
  });

  test('it sits next to the heading and text, above the 8 tiles; no inline style (the site\'s CSP)', async ({ page }) => {
    const sec = page.locator('#home-treat');
    await expect(sec.locator('.ckm h2')).toHaveText('Diabetes is rarely just about sugar.');
    await expect(sec.locator('.ckm svg')).toHaveCount(1);
    await expect(sec.locator('.tile')).toHaveCount(8);
    expect(await sec.locator('svg [style], svg[style]').count()).toBe(0);
  });

  test('fits a phone: no sideways scroll', async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
