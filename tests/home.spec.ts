import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';
import { site } from '../src/data/site';
import { DRAFT } from './helpers/draft';

// Home (Task 2.5): the demo's home sections in the demo's order, using only what exists. Still left out: report-check.
// The hero photo is the demo banner since FIX-2 follow-up 6 — a TEMPORARY exception Jithin gave in chat (8 Dec 2026 19:16) to the
// "no AI faces / banner.jpg not allowed" rule, until a real consented clinic photo replaces it (after-live list). Since then: videos (Phase 4, task 4.4), the news strip and the blog strip (Phase 3, after the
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

test('hero: one h1, demo words, lead price = cheapest programme, Book a visit → clinics', async ({ page }) => {
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('Diabetes, BP and weight, cared for together.');
  await expect(page.locator('.hero .lead')).toHaveText(`Diabetes rarely comes alone. Your doctor checks sugar, heart, kidneys and weight together, and your care team stays with you month after month — in your own town, from ${inr(cheapest)} a month.`);
  await expect(page.locator('.hero a.btn-primary')).toHaveAttribute('href', '/clinics.html');
  await expect(page.locator('.hero a.btn-primary')).toHaveText('Book a visit');
  // demo row 19, Jithin 6 Dec 2026: the patient count is a draft claim — shown only in the SHOW_DRAFT_CLAIMS=1 build
  await expect(page.locator('.hero .trust li').first()).toHaveText(DRAFT ? `${site.patients.text} patients in Kerala` : 'Doctor-led');
});

// FIX-2 follow-up 6 (Task 18): the demo's hero image, self-hosted, as the demo lays it out. Breaks it catches: no image or no alt; a
// claim or a name in the alt; an image from another host (CSP); no width/height (layout shift); lazy or low priority (it is the hero);
// no AVIF/WebP; too heavy; at 1440 not beside the text on the right in a rounded card; at 390 not below the text and buttons, full width.
// Jithin, 8 Dec 2026 (follow-up 6b): neutral words — the picture may be AI-generated, so it does not say "SugarCARE" or "patient"
const HERO_ALT = 'A health worker going through a health plan with an older man and his daughter';
test('hero image: the demo picture, plain alt, self-hosted AVIF + WebP + JPEG, sized, eager and high priority, ≤ 200 KB', async ({ page }) => {
  const pic = page.locator('.hero picture');
  await expect(pic).toHaveCount(1);
  const img = pic.locator('img');
  await expect(img).toHaveAttribute('alt', HERO_ALT);
  expect(await img.getAttribute('alt'), 'plain: no names, numbers or claims').not.toMatch(/\b(Dr|Dt)\.|\d|best|cure|revers|guarantee|remission|SugarCARE|patient/i);
  await expect(img).toHaveAttribute('width', /^\d+$/);
  await expect(img).toHaveAttribute('height', /^\d+$/);
  await expect(img).toHaveAttribute('loading', 'eager');
  await expect(img).toHaveAttribute('fetchpriority', 'high');
  // sizes follow the cover crop (the frame shows ~half the picture's width), per layout: desktop rule from 900px, phone below
  await expect(img).toHaveAttribute('sizes', /\(min-width: 900px\)/);
  expect(await img.getAttribute('sizes')).not.toMatch(/^\s*100vw\s*$/);
  const types = await pic.locator('source').evaluateAll((s) => s.map((e) => e.getAttribute('type')));
  expect(types).toEqual(['image/avif', 'image/webp']);
  const urls = await pic.evaluate((p) => [...p.querySelectorAll('source, img')].flatMap((e) => [e.getAttribute('src'), ...(e.getAttribute('srcset') ?? '').split(',').map((x) => x.trim().split(/\s+/)[0])]).filter(Boolean));
  for (const u of urls) expect(u, 'self-hosted under /_astro/').toMatch(/^\/_astro\/[\w.-]+\.(avif|webp|jpe?g)$/);
  await expect.poll(() => img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
  const chosen = await img.evaluate((e: HTMLImageElement) => e.currentSrc);
  const bytes = (await (await page.request.get(chosen)).body()).length;
  expect(bytes, `${chosen}: ${bytes} bytes`).toBeLessThanOrEqual(200 * 1024);
});

test('hero image layout as the demo: 1440 text left, image right in a rounded card; 390 image below text and buttons, full width', async ({ page }, info) => {
  const frame = page.locator('.hero .hero-img');
  await expect(frame).toHaveCount(1);
  const box = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  const f = await box('.hero .hero-img');
  const h1 = await box('.hero h1');
  const trust = await box('.hero .trust');
  const cs = await frame.evaluate((e) => { const s = getComputedStyle(e); return { radius: s.borderTopLeftRadius, border: s.borderTopWidth, shadow: s.boxShadow, bg: s.backgroundColor }; });
  const card = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--r-xl').trim());
  expect(cs.radius, 'same radius as the cards (--r-xl)').toBe(card);
  expect(cs.border).toBe('1px');
  expect(cs.shadow, 'depth from the border token, no shadow').toBe('none');
  const vw = page.viewportSize()!.width;
  if (info.project.name === 'desktop-1440') {
    expect(f.x, 'image to the right of the text').toBeGreaterThan(h1.x + h1.width - 1);
    expect(f.y, 'side by side: the image starts above the end of the trust row').toBeLessThan(trust.y + trust.height);
    expect(f.width).toBeGreaterThan(400);
  } else {
    expect(f.y, 'image below the trust row (after text and buttons)').toBeGreaterThanOrEqual(trust.y + trust.height);
    const wrap = await box('.hero .lead');
    expect(Math.round(f.width), 'full width of the text column').toBeGreaterThanOrEqual(Math.round(wrap.width) - 1);
    expect(f.x + f.width).toBeLessThanOrEqual(vw);
  }
  // no layout shift: the frame has its size before the picture loads
  const ar = await frame.evaluate((e) => getComputedStyle(e).aspectRatio);
  expect(ar).not.toBe('auto');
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
