import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Tap-only walks at 390 and 1440. The first page is the ONLY typed URL; every later step is a tap.
// wa.me is answered locally (route) so no request leaves the laptop; tel: links are checked by their href
// (tapping one hands over to the phone's dialer).
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const PENDING = new Set(readFileSync(path.join(process.cwd(), 'tests/pending-links.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')));

async function stubWhatsApp(page: Page) {
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>wa stub</title>' }));
}
/** tap a main-nav link: header nav on desktop, the menu on a phone */
async function tapNav(page: Page, label: string) {
  const desktop = page.locator('.main-nav a', { hasText: label });
  if (await desktop.isVisible()) return desktop.click();
  await page.locator('.menu-btn').click();
  await page.locator('.menu-nav a', { hasText: label }).click();
}
async function tapBookAVisit(page: Page) {
  const header = page.locator('.btn-book');
  if (await header.isVisible()) return header.click();
  await page.locator('.menu-btn').click();
  await page.locator('.menu-book').click();
}

test('walk 1: Home → Book a visit → clinics → a clinic’s WhatsApp button opens 929… with the clinic named', async ({ page }) => {
  await stubWhatsApp(page);
  await page.goto('/');
  await tapBookAVisit(page);
  await expect(page).toHaveURL(/\/clinics\.html$/);
  await page.locator('#clinic-kondotty').getByRole('link', { name: 'WhatsApp — SugarCARE Kondotty', exact: true }).click();
  await expect(page).toHaveURL(/^https:\/\/wa\.me\/919292025379\?text=/);
  expect(decodeURIComponent(new URL(page.url()).search)).toBe('?text=Hi, I want to book a visit at SugarCARE Kondotty.');
});

test('walk 2: Home → Clinics (nav) → Calicut → Call is tel:+917994884799', async ({ page }) => {
  await page.goto('/');
  await tapNav(page, 'Clinics');
  await expect(page).toHaveURL(/\/clinics\.html$/);
  await page.locator('#clinic-calicut .cc-name a').click();
  await expect(page).toHaveURL(/\/calicut\.html$/);
  await expect(page.locator('h1')).toHaveText('SugarCARE Calicut');
  const call = page.locator('.cp-call');
  await expect(call).toBeVisible();
  await expect(call).toHaveAttribute('href', 'tel:+917994884799');
});

test('walk 3: Home → Programmes → Metabolic Health Check → Book', async ({ page }) => {
  await stubWhatsApp(page);
  await page.goto('/');
  await tapNav(page, 'Programmes');
  await expect(page).toHaveURL(/\/programmes\.html$/);
  await page.locator('main a[href="/metabolic-check.html"]').first().click();
  await expect(page).toHaveURL(/\/metabolic-check\.html$/);
  await page.locator('.pkg-book').click();
  await expect(page).toHaveURL(/^https:\/\/wa\.me\/919292025379\?text=/);
  expect(decodeURIComponent(new URL(page.url()).search)).toMatch(/^\?text=Hi, I want to book the Metabolic Health Check \(₹[\d,]+\)\.$/);
});

test('walk 4: every header and footer link that is not pending opens a real page', async ({ page }) => {
  await page.goto('/');
  const hrefs = [...new Set(await page.locator('.site-header a[href^="/"], footer a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!)))];
  const live = hrefs.filter((h) => !PENDING.has(h));
  expect(live.sort()).toEqual(['/', '/clinics.html', '/dietitians.html', '/doctors.html', '/metabolic-check.html', '/pricing.html', '/programmes.html', '/weight-care.html', '/what-we-treat.html']);
  for (const href of live) {
    const link = page.locator(`.site-header a[href="${href}"]:visible, footer a[href="${href}"]:visible`).first();
    await link.scrollIntoViewIfNeeded();
    const [res] = await Promise.all([page.waitForEvent('response', (r) => r.request().isNavigationRequest()), link.click()]);
    expect(res.status(), href).toBe(200);
    await expect(page.locator('h1'), href).toHaveCount(1);
    await page.locator('.site-header .logo-link').first().click(); // back home by tapping the logo
    await expect(page).toHaveURL(/\/$/);
  }
});
