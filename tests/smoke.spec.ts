import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SITE_LIVE = process.env.PUBLIC_SITE_LIVE === 'true';

/** Collect console errors, failed requests and 4xx/5xx sub-resources while a page loads. */
function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console error: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} (${r.failure()?.errorText})`));
  page.on('response', (r) => {
    if (r.status() >= 400 && r.request().resourceType() !== 'document') {
      problems.push(`HTTP ${r.status()}: ${r.url()}`);
    }
  });
  return problems;
}

async function seriousAxe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.impact}: ${v.id} — ${v.help} (${v.nodes.length} node(s): ${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
}

test.describe('home page', () => {
  test('answers 200 with no console errors and no failed requests', async ({ page }) => {
    const problems = watch(page);
    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toHaveText('Diabetes, BP and weight, cared for together.');
    expect(problems).toEqual([]);
  });

  test('has lang, light colour-scheme and viewport meta', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light');
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /width=device-width/);
    await expect(page).toHaveTitle(/SugarCARE/);
  });

  test('search-engine switch: hidden while PUBLIC_SITE_LIVE is off, indexable when on', async ({ page, request }) => {
    await page.goto('/');
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    const txt = await robots.text();
    if (SITE_LIVE) {
      await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
      expect(txt).not.toMatch(/^Disallow: \/\s*$/m);
      expect(txt).toMatch(/^Sitemap: https:\/\/sugarcareclinics\.com\/sitemap-index\.xml$/m);
    } else {
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      expect(txt).toMatch(/^Disallow: \/\s*$/m);
    }
  });

  test('has no sideways scroll', async ({ page }) => {
    await page.goto('/');
    // compare with the set viewport: on an emulated phone window.innerWidth grows to fit overflowing content
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test('axe: 0 serious or critical issues', async ({ page }) => {
    await page.goto('/');
    expect(await seriousAxe(page)).toEqual([]);
  });
});

test.describe('404 page', () => {
  test('an unknown path shows the 404 page', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist.html');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Page not found');
    if (SITE_LIVE) await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    else await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('axe: 0 serious or critical issues', async ({ page }) => {
    await page.goto('/this-page-does-not-exist.html');
    expect(await seriousAxe(page)).toEqual([]);
  });

  test('has no sideways scroll', async ({ page }) => {
    await page.goto('/this-page-does-not-exist.html');
    const overflow = (await page.evaluate(() => document.documentElement.scrollWidth)) - page.viewportSize()!.width;
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
