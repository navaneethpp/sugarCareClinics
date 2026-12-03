import { test, expect } from '@playwright/test';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';
import { gradientFiles, orangeMisuse } from './helpers/brand';

// Component gallery — built only with INCLUDE_GALLERY=1 (into dist-gallery/), never in the normal build.
// Run: INCLUDE_GALLERY=1 npx playwright test tests/gallery.spec.ts
test.skip(process.env.INCLUDE_GALLERY !== '1', 'gallery is only built with INCLUDE_GALLERY=1');

const GALLERY_URL = '/components.html';

test.beforeEach(async ({ page }) => {
  await page.goto(GALLERY_URL);
  await page.waitForLoadState('networkidle');
});

test('gallery answers 200, is noindex, has one h1, no third-party requests', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(new URL(baseURL!).origin) && !r.url().startsWith('data:')) foreign.push(r.url()); });
  const res = await page.goto(GALLERY_URL);
  expect(res?.status()).toBe(200);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect(page.locator('h1')).toHaveCount(1);
  expect(foreign).toEqual([]);
});

test('buttons: primary, secondary, link, sizes 44 and 48', async ({ page }) => {
  const g = page.locator('#g-button');
  for (const cls of ['btn-primary', 'btn-secondary', 'btn-link']) await expect(g.locator(`.${cls}`).first()).toBeVisible();
  const h = async (sel: string) => (await g.locator(sel).first().boundingBox())!.height;
  expect(Math.round(await h('.btn:not(.btn-sm)'))).toBe(48);
  expect(Math.round(await h('.btn-sm'))).toBe(44);
});

test('section heading: eyebrow, h2 and the 44px orange short rule', async ({ page }) => {
  const g = page.locator('#g-heading');
  await expect(g.locator('.eyebrow')).toBeVisible();
  await expect(g.locator('h2')).toBeVisible();
  const rule = await g.locator('hr.sc-rule-short').evaluate((el) => {
    const s = getComputedStyle(el);
    // declared width from the stylesheet (Chromium snaps rendered borders to whole device pixels)
    const declared = [...document.styleSheets].flatMap((sh) => [...sh.cssRules])
      .map((r) => (r as CSSStyleRule).selectorText === '.sc-rule-short' ? (r as CSSStyleRule).style.getPropertyValue('border-top') : '')
      .find(Boolean);
    return { w: el.getBoundingClientRect().width, declared, colour: s.borderTopColor, style: s.borderTopStyle };
  });
  expect(rule).toEqual({ w: 44, declared: '2.5px solid var(--sc-orange)', colour: 'rgb(232, 106, 26)', style: 'solid' });
});

test('clinic card: today\'s hours, three actions, and "Closed today" when there are no hours', async ({ page }) => {
  const open = page.locator('#g-clinic [data-state="open"] .clinic-card');
  await expect(open.locator('.cc-today')).toHaveText('Open today 9 am – 1 pm, 3 pm – 6:30 pm');
  await expect(open.locator('a', { hasText: 'Call' })).toHaveAttribute('href', 'tel:+917994884799');
  await expect(open.locator('a', { hasText: 'Chat on WhatsApp' })).toHaveAttribute(
    'href', 'https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20a%20visit%20at%20SugarCARE%20Sample%20Town.');
  const dir = open.locator('a', { hasText: 'Get directions' });
  await expect(dir).toHaveAttribute('target', '_blank');
  await expect(dir).toHaveAttribute('rel', /noopener/);
  const closed = page.locator('#g-clinic [data-state="closed"] .clinic-card');
  await expect(closed.locator('.cc-today')).toHaveText('Closed today');
  const online = page.locator('#g-clinic [data-state="online"] .clinic-card');
  await expect(online.locator('a', { hasText: 'Get directions' })).toHaveCount(0);
  await expect(online.locator('a', { hasText: 'Chat on WhatsApp' })).toHaveAttribute('href', /online%20consultation/);
});

test('clinic card without a fixed day picks today in India time (browser script)', async ({ page }) => {
  const live = page.locator('#g-clinic [data-state="live"] .cc-today');
  await expect(live).toBeVisible();
  await expect(live).toHaveText(/^(Open today .+|Closed today)$/);
});

test('doctor card: initials when there is no photo; nothing when consent is false', async ({ page }) => {
  const card = page.locator('#g-doctor [data-state="initials"] .doctor-card');
  await expect(card.locator('.dc-initials')).toHaveText('SN');
  await expect(card.locator('img')).toHaveCount(0);
  await expect(card).toContainText('View profile');
  await expect(page.locator('#g-doctor [data-state="no-consent"] .doctor-card')).toHaveCount(0);
});

test('news card opens the article in a new tab with rel=noopener', async ({ page }) => {
  const n = page.locator('#g-news a.news-card').first();
  await expect(n).toHaveAttribute('target', '_blank');
  await expect(n).toHaveAttribute('rel', /noopener/);
  await expect(n).toContainText('Read the article');
  await expect(n.locator('.sr-only')).toContainText('new tab');
});

test('FAQ opens and closes with the keyboard', async ({ page }) => {
  const d = page.locator('#g-faq details').first();
  await d.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(d).toHaveAttribute('open', '');
  await page.keyboard.press('Space');
  await expect(d).not.toHaveAttribute('open', '');
});

test('chips carry a word or icon, not colour alone; notice is amber', async ({ page }) => {
  for (const chip of await page.locator('#g-chip .chip').all()) {
    expect((await chip.innerText()).trim().length).toBeGreaterThan(0);
  }
  const bg = await page.locator('#g-notice .notice').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(254, 243, 199)'); // --sc-warn-bg (amber)
});

test('breadcrumbs: nav landmark, last item is the current page', async ({ page }) => {
  const nav = page.locator('#g-breadcrumbs nav[aria-label="Breadcrumb"]');
  await expect(nav).toBeVisible();
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Sample page');
});

test('every link/button ≥44×44, text ≥14px; axe 0 serious/critical', async ({ page }) => {
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
  expect(await tooSmall(page)).toEqual([]);
  expect(await seriousAxe(page)).toEqual([]);
});

test('no sideways scroll', async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('gallery build CSS (all components): no gradients, orange only in rule and wordmark', () => {
  const dir = path.join(process.cwd(), 'dist-gallery');
  expect(gradientFiles(dir)).toEqual([]);
  expect(orangeMisuse(dir)).toEqual([]);
});
