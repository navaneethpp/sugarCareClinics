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

test.describe('4.1.2 dated news note: shorter, normal weight, amber, the word NOTE', () => {
  const NOTE = 'Each article shows us as we were on its date. February 2026 numbers (three clinics, 40,000 patients) were correct then.';
  for (const url of ['/', '/our-story.html', '/in-the-news.html']) {
    test(`${url}: one note, new words, weight 400, amber box labelled NOTE`, async ({ page }) => {
      await page.goto(url);
      const note = page.locator('main .news-note');
      await expect(note).toHaveCount(1);
      await expect(note).toHaveAttribute('role', 'note');
      await expect(note.locator('.notice-body')).toHaveText(NOTE);
      await expect(note.locator('.notice-label')).toHaveText('Note');
      expect(await note.locator('.notice-label').evaluate((e) => getComputedStyle(e).textTransform)).toBe('uppercase');
      expect(await note.locator('.notice-body').evaluate((e) => getComputedStyle(e).fontWeight)).toBe('400');
      // amber, never orange: the warn tokens
      const [bg, warn] = await note.evaluate((e) => [getComputedStyle(e).backgroundColor,
        (() => { const d = document.createElement('div'); d.style.background = 'var(--sc-warn-bg)'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; })()]);
      expect(bg).toBe(warn);
    });
  }
});

test('4.1.3 home news strip: 3 items on a phone (390), 6 on desktop (1440), always "See all news coverage"', async ({ page }, info) => {
  const phone = info.project.name === 'mobile-390';
  await page.goto('/');
  const sec = page.locator('main section', { has: page.locator('h2', { hasText: /^In the news$/ }) });
  const visible = await sec.locator('.news-card').evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).length);
  expect(visible).toBe(phone ? 3 : 6);
  await expect(sec.locator('a[href="/in-the-news.html"]')).toBeVisible();
  await expect(sec.locator('a[href="/in-the-news.html"]')).toHaveText('See all news coverage');
  // Our story keeps all 6 on a phone (the review named the home strip only)
  await page.goto('/our-story.html');
  const story = await page.locator('main .news-card').evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).length);
  expect(story).toBe(6);
});
