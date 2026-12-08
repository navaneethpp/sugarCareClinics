import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';
import { site } from '../src/data/site';
import { DRAFT } from './helpers/draft';

// Home (Task 2.5): the demo's home sections in the demo's order, using only what exists. Still left out: the hero photo
// (AI faces) and report-check. Since then: videos (Phase 4, task 4.4), the news strip and the blog strip (Phase 3, after the
// programmes, before Questions), and evidence, Kerala plate, care team (consent only) and why-we-started (demo parity, 6 Dec 2026).
// Draft claims (FIX-2): the hero patient count and the amber warning show only in the SHOW_DRAFT_CLAIMS=1 build (tests/draft-claims.spec.ts).
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const ROOT = process.cwd();
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const clinics = readJsonDir('clinics');
const programmes = readJsonDir('programmes');
const check = readJsonDir('packages').find((p) => p.slug === 'metabolic-health-check');
const inr = (n: number) => `₹${new Intl.NumberFormat('en-IN').format(n)}`;
const cheapest = Math.min(...programmes.map((p) => p.pricePerMonth.rupees));

test.beforeEach(async ({ page }) => { await page.goto('/'); });

test('hero: one h1, demo words, lead price = cheapest programme, Book a visit → clinics, no photo', async ({ page }) => {
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Diabetes, BP and weight, cared for together.');
  await expect(page.locator('.hero .lead')).toHaveText(`Diabetes rarely comes alone. Your doctor checks sugar, heart, kidneys and weight together, and your care team stays with you month after month — in your own town, from ${inr(cheapest)} a month.`);
  await expect(page.locator('.hero a.btn-primary')).toHaveAttribute('href', '/clinics.html');
  await expect(page.locator('.hero a.btn-primary')).toHaveText('Book a visit');
  await expect(page.locator('.hero img')).toHaveCount(0);
  // demo row 19, Jithin 6 Dec 2026: the patient count is a draft claim — shown only in the SHOW_DRAFT_CLAIMS=1 build
  await expect(page.locator('.hero .trust li').first()).toHaveText(DRAFT ? `${site.patients.text} patients in Kerala` : 'Doctor-led');
});

test('sections in the demo order, nothing left out by mistake, nothing extra', async ({ page }) => {
  const h2 = (await page.locator('main h2').allTextContents()).map((t) => t.trim());
  expect(h2).toEqual([
    'Find your nearest clinic',
    'Diabetes is rarely just about sugar.',
    'Test first. Know where you stand.',
    'Not one visit. Care that continues.',
    'Modern medicine, backed by evidence.',
    'Your care team, in your WhatsApp.',
    'Tests, treatment and medicines — all in one place.',
    'Weight care led by your doctor, not a diet chart.',
    'Keep eating Kerala food. Just plate it smarter.',
    'Simple monthly programmes',
    'Why we started SugarCARE',
    'In the news',
    'From the SugarCARE care team',
    'Watch our doctors explain', // Phase 4 (task 4.4): click-to-play videos, after the blog strip as in the demo
    'Questions',
    'Book a visit',
  ]);
});

test('sections that are left out are not on the page', async ({ page }) => {
  const main = page.locator('main');
  for (const t of ['From our doctors and dietitians', 'Check your report', 'Got a sugar report', 'Backed by'])
    await expect(main, t).not.toContainText(t);
});

test('clinics: one card per clinic; check and programme prices from data', async ({ page }) => {
  await expect(page.locator('main .clinic-grid > li')).toHaveCount(clinics.length);
  await expect(page.locator('.pkg-price')).toHaveText(inr(check.price.rupees));
  await expect(page.locator('.plan')).toHaveCount(programmes.length);
  await expect(page.locator('main a[href="/programmes.html"]').first()).toBeVisible();
});

test('axe 0 serious/critical; text ≥14px; taps ≥44px', async ({ page }) => {
  expect(await seriousAxe(page)).toEqual([]);
  expect(await tooSmall(page)).toEqual([]);
});

test('call line says when it is answered: 8 am – 8 pm, all 7 days (Jithin, 3 Dec) — apart from clinic hours', async ({ page }) => {
  const note = 'Call us to book. Call line: 8 am – 8 pm, all 7 days';
  await expect(page.locator('.hero .callline small')).toHaveText(note);
  await expect(page.locator('.book-end .callline small')).toHaveText(note);
});
