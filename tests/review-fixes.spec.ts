import { test, expect, type Page } from '@playwright/test';

// Phase 4, task 4.1: fixes from Jithin's Phase 3 design review (5 Dec 2026). One test (or more) per review item.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');
const phoneOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'phone sizes are set in the test'));
const desktopOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'desktop only'));
const px = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) =>
  els.filter((e) => (e as HTMLElement).checkVisibility()).map((e) => parseFloat(getComputedStyle(e).fontSize)));

test.describe('4.1.1 phone headings: h2 clearly smaller than h1', () => {
  phoneOnly();
  for (const url of ['/contact.html', '/privacy.html', '/blog/diabetes-bp-kidneys.html', '/our-story.html']) {
    test(`${url}: at 390 and 600, h1 34–36px, every section h2 26–28px`, async ({ page }) => {
      for (const width of [390, 600]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(url);
        const [h1] = await px(page, 'main h1');
        expect(h1, `${url} @${width} h1`).toBeGreaterThanOrEqual(34);
        expect(h1, `${url} @${width} h1`).toBeLessThanOrEqual(36);
        const h2 = await px(page, 'main h2');
        expect(h2.length).toBeGreaterThan(0);
        for (const s of h2) {
          expect(s, `${url} @${width} h2`).toBeGreaterThanOrEqual(26);
          expect(s, `${url} @${width} h2`).toBeLessThanOrEqual(28);
        }
      }
    });
  }
});
