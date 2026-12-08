import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { parseLegalSource, tokens } from '../src/lib/legal-source';

// FIX-2 follow-up 3, Task 12 (Jithin's pick A, 8 Dec 2026): /privacy.html and /terms.html show the CURRENT LIVE text of the old site, word for word.
// The built page is compared with docs/legal-source/<page>.txt (the paste), not with our own data file.
// Left out of the source on purpose (menu / footer lines of the old site): listed at the top of each source file.
const PAGES = [
  { slug: 'privacy', title: 'Privacy Policy', effective: 'Effective date: May 1, 2026', note: false },
  { slug: 'terms', title: 'Terms & Conditions', effective: 'Effective date: May 2, 2026', note: true },
];
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal build only');

for (const p of PAGES) {
  test.describe(`/${p.slug}.html`, () => {
    test('every heading, paragraph, list item and the note: the same words in the same order as the source file', async ({ page }) => {
      await page.goto(`/${p.slug}.html`);
      const src = tokens(parseLegalSource(readFileSync(`docs/legal-source/${p.slug}.txt`, 'utf8'))).slice(1); // without the title
      const got = await page.evaluate(() => [...document.querySelectorAll('main .legal > h2, main .legal > p, main .legal > ul > li, main .legal > .legal-note > p')]
        .filter((e) => !e.closest('nav'))
        .map((e) => (e.tagName === 'H2' ? 'h2: ' : e.tagName === 'LI' ? 'li: ' : e.closest('.legal-note') ? 'note: ' : 'p: ') + (e.textContent ?? '').replace(/\s+/g, ' ').trim()));
      expect(got).toEqual(src);
    });
    test('one h1 = the live title; the effective date is the live one; no DRAFT notice, no "Last updated"; ' + (p.note ? 'the "Note for legal review" box is there' : 'no note box'), async ({ page }) => {
      await page.goto(`/${p.slug}.html`);
      await expect(page.locator('h1')).toHaveText(p.title);
      await expect(page.locator('main')).toContainText(p.effective);
      await expect(page.locator('.legal-draft')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText(/Last updated|For lawyer review|DRAFT/);
      await expect(page.locator('main .legal-note')).toHaveCount(p.note ? 1 : 0);
      if (p.note) await expect(page.locator('main .legal-note')).toContainText('Note for legal review: These Terms have been drafted as a starting framework');
      await expect(page.locator('head meta[name="robots"]')).toHaveAttribute('content', /noindex/); // still noindex until the site goes live
    });
    test('headings run in order (h1, then h2 only), text is 14px or more, axe finds nothing', async ({ page }) => {
      await page.goto(`/${p.slug}.html`);
      const levels = await page.locator('main h1, main h2, main h3').evaluateAll((hs) => hs.map((h) => h.tagName));
      expect(levels[0]).toBe('H1');
      expect(levels.filter((l) => l === 'H3')).toHaveLength(0);
      const small = await page.locator('main .legal p, main .legal li').evaluateAll((els) => els.filter((e) => parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => e.textContent?.slice(0, 40)));
      expect(small).toEqual([]);
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(res.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  });
}
test('the two pages are not mixed: Privacy has no Terms-only words and Terms no Privacy-only words', async ({ page }) => {
  await page.goto('/privacy.html');
  await expect(page.locator('main')).not.toContainText('Limitation of Liability');
  await page.goto('/terms.html');
  await expect(page.locator('main')).not.toContainText('Data Retention');
});

test('the compliance scan leaves out exactly the pages that are recorded as live text (docs/legal-source)', async () => {
  const { LEGAL_LIVE_FILES } = await import('../scripts/compliance-scan.mjs');
  expect([...LEGAL_LIVE_FILES].sort()).toEqual(PAGES.map((p) => `${p.slug}.html`).sort());
});
