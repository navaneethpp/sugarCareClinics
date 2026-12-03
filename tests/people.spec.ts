import { test, expect } from '@playwright/test';
import { tooSmall, seriousAxe } from './helpers/checks';

// Doctors and dietitians pages in the NORMAL build: nobody has consent yet, so each page shows the
// "coming soon" line with the booking number and a link to the clinics — never an empty grid.
// (Profiles for review are built only with PREVIEW_ALL_PEOPLE=1 — tests/people-preview.spec.ts.)
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const PAGES = [
  { url: '/doctors.html', h1: 'Our doctors', empty: 'Our doctors’ profiles are coming soon. Call 799 4884 799 to book with a doctor near you.', other: '/dietitians.html' },
  { url: '/dietitians.html', h1: 'Our dietitians', empty: 'Our dietitians’ profiles are coming soon. Call 799 4884 799 to book a diet consultation.', other: '/doctors.html' },
];

for (const p of PAGES) {
  test.describe(p.url, () => {
    test.beforeEach(async ({ page }) => { await page.goto(p.url); });

    test('no consent yet: no cards, the coming-soon line, a call link and a link to the clinics', async ({ page }) => {
      await expect(page.locator('h1')).toHaveText(p.h1);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.doctor-card')).toHaveCount(0);
      await expect(page.locator('.people-grid')).toHaveCount(0);
      await expect(page.locator('.people-empty p').first()).toHaveText(p.empty);
      await expect(page.locator('.people-empty a[href="tel:+917994884799"]')).toHaveCount(1);
      await expect(page.locator('.people-empty a[href="/clinics.html"]')).toHaveCount(1);
      await expect(page.locator(`main a[href="${p.other}"]`).first()).toBeVisible();
    });

    test('ends with a way to book (Book / Call / WhatsApp)', async ({ page }) => {
      const end = page.locator('main > section').last();
      await expect(end.locator('a[href="/clinics.html"], a[href^="tel:"], a[href^="https://wa.me/"]').first()).toBeVisible();
    });

    test('axe 0 serious/critical; text ≥14px; taps ≥44px', async ({ page }) => {
      expect(await seriousAxe(page)).toEqual([]);
      expect(await tooSmall(page)).toEqual([]);
    });
  });
}
