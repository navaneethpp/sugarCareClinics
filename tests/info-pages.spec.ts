import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';

// Task 2.4 pages: Programmes, Pricing, Metabolic Health Check, What we treat, Weight care.
// Prices are read from src/content (the same files the pages are built from) — a page that types its own
// price, or shows a different one, fails here.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const ROOT = process.cwd();
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const programmes = readJsonDir('programmes').sort((a, b) => a.pricePerMonth.rupees - b.pricePerMonth.rupees);
const check = readJsonDir('packages').find((p) => p.slug === 'metabolic-health-check');
const inr = (n: number) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;
const years = (m: number) => (m % 12 === 0 ? `${m / 12} year${m > 12 ? 's' : ''}` : `${m} months`);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

const PAGES = [
  { url: '/programmes.html', h1: 'Simple monthly programmes', title: 'Programmes | SugarCARE Clinics' },
  { url: '/pricing.html', h1: 'Pricing', title: 'Pricing | SugarCARE Clinics' },
  { url: '/metabolic-check.html', h1: 'Metabolic Health Check', title: 'Metabolic Health Check | SugarCARE Clinics' },
  { url: '/what-we-treat.html', h1: 'Diabetes is rarely just about sugar.', title: 'What we treat | SugarCARE Clinics' },
  { url: '/weight-care.html', h1: 'Weight care led by your doctor, not a diet chart.', title: 'Weight care | SugarCARE Clinics' },
];

for (const p of PAGES) {
  test.describe(p.url, () => {
    test.beforeEach(async ({ page }) => { await page.goto(p.url); });

    test('one h1, the page title, and it ends with a way to book', async ({ page }) => {
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(p.h1);
      await expect(page).toHaveTitle(p.title);
      const end = page.locator('main > section').last();
      await expect(end.locator('a[href="/clinics.html"], a[href^="tel:"], a[href^="https://wa.me/"]').first()).toBeVisible();
    });

    test('no GLP-1 link or wording (switch OFF)', async ({ page }) => {
      await expect(page.locator('main')).not.toContainText(/GLP/i);
      await expect(page.locator('a[href*="glp"]')).toHaveCount(0);
    });

    test('axe 0 serious/critical; text ≥14px; taps ≥44px', async ({ page }) => {
      expect(await seriousAxe(page)).toEqual([]);
      expect(await tooSmall(page)).toEqual([]);
    });
  });
}

test('programmes: one card per programme, cheapest first, price a month from data, pay at the clinic', async ({ page }) => {
  await page.goto('/programmes.html');
  const cards = page.locator('.plan');
  await expect(cards).toHaveCount(programmes.length);
  for (const [i, pr] of programmes.entries()) {
    await expect(cards.nth(i).locator('.plan-h')).toHaveText(pr.name);
    await expect(cards.nth(i).locator('.plan-price')).toHaveText(`${inr(pr.pricePerMonth.rupees)} / month`);
    if (pr.recommendedMonths) await expect(cards.nth(i)).toContainText(`Recommended for ${years(pr.recommendedMonths)}.`);
  }
  await expect(page.locator('main')).toContainText('No contract. Cancel any month. Pay at the clinic.');
  await expect(page.locator('main a[href="/metabolic-check.html"]').first()).toBeVisible();
  await expect(page.locator('main a[href="/pricing.html"]').first()).toBeVisible();
});

test('pricing: every programme with its full name, price and length; the check with both prices', async ({ page }) => {
  await page.goto('/pricing.html');
  const main = page.locator('main');
  await expect(main).toContainText('All prices are in Indian rupees and include applicable taxes unless stated. Programmes are billed monthly, with no contract.');
  for (const pr of programmes) {
    await expect(main).toContainText(`${pr.fullName} — ${inr(pr.pricePerMonth.rupees)} a month (recommended ${years(pr.recommendedMonths)})`);
  }
  await expect(main).toContainText(`${check.name} — ${inr(check.price.rupees)} (${inr(check.separatePrice.rupees)} if booked test by test)`);
  await expect(main).toContainText('Lab tests and medicines are charged separately at the prices shown at the clinic.');
  await expect(main).not.toContainText('Consultation fee'); // not known yet: left out, not shown blank
});

test('metabolic check: price, test-by-test price, WhatsApp text and "prices as on" all from data', async ({ page }) => {
  await page.goto('/metabolic-check.html');
  await expect(page.locator('.pkg-price')).toHaveText(inr(check.price.rupees));
  await expect(page.locator('.pkg-was')).toHaveText(`${inr(check.separatePrice.rupees)} if booked test by test`);
  const wa = await page.locator('.pkg-book').getAttribute('href');
  expect(decodeURIComponent(wa!)).toBe(`https://wa.me/919292025379?text=Hi, I want to book the Metabolic Health Check (${inr(check.price.rupees)}).`);
  await expect(page.locator('main')).toContainText(`Prices as on ${longDate(check.pricesAsOn)}.`);
  await expect(page.locator('main')).toContainText(`Why ${inr(check.price.rupees)} and not ${inr(check.separatePrice.rupees)}?`);
  await expect(page.locator('.steps > li')).toHaveCount(4);
});

test('what we treat: eight conditions; Weight links to weight care', async ({ page }) => {
  await page.goto('/what-we-treat.html');
  await expect(page.locator('.tiles').first().locator('> li')).toHaveCount(8);
  await expect(page.locator('main a[href="/weight-care.html"]').first()).toBeVisible();
});

test('weight care: book a weight check on WhatsApp, start with the metabolic check', async ({ page }) => {
  await page.goto('/weight-care.html');
  const wa = await page.locator('.wl a[href^="https://wa.me/"]').getAttribute('href');
  expect(decodeURIComponent(wa!)).toBe('https://wa.me/919292025379?text=Hi, I want to book a weight check at SugarCARE.');
  await expect(page.locator('.wl a[href="/metabolic-check.html"]')).toHaveCount(1);
  await expect(page.locator('main')).toContainText('Individual results may vary.');
});
