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
  // Phase 3 built the company, blog and legal pages; Phase 4 (task 4.3) built /cookies.html — nothing is pending
  expect(PENDING.size).toBe(0);
  expect(live.sort()).toEqual([
    '/', '/about.html', '/accessibility.html', '/ai-use.html', '/blog.html', '/clinics.html', '/contact.html', '/cookies.html',
    '/dietitians.html', '/disclaimer.html', '/doctors.html', '/grievance.html', '/in-the-news.html', '/metabolic-check.html',
    '/online-consultation.html', '/our-story.html', '/pricing.html', '/privacy.html', '/programmes.html', '/refunds.html',
    '/shipping.html', '/sitemap.html', '/terms.html', '/weight-care.html', '/what-we-treat.html',
  ]);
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

// ---------- Phase 3 walks (trust, content, legal) ----------
/** answer other websites locally: a new-tab link is checked by the page it opens, and nothing leaves the laptop */
async function stubSites(page: Page, hosts: string[]) {
  for (const h of hosts) await page.context().route(`https://${h}/**`, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: `<title>${h} stub</title>` }));
}

test('phase 3 walk 1: Home → See all news coverage → In the news → Read the article on Entrackr (new tab)', async ({ page }) => {
  await stubSites(page, ['entrackr.com']);
  await page.goto('/');
  await page.locator('main a[href="/in-the-news.html"]').click();
  await expect(page).toHaveURL(/\/in-the-news\.html$/);
  await expect(page.locator('h1')).toHaveText('In the news');
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.getByRole('link', { name: /^Read the article on Entrackr/ }).click()]);
  await expect(tab).toHaveURL(/^https:\/\/entrackr\.com\//);
  await expect(page).toHaveURL(/\/in-the-news\.html$/); // the site stays open in its own tab
});

test('phase 3 walk 2: Home → Our story (footer) → PedalStart (new tab) → Contact us (investors) → Call', async ({ page }) => {
  await stubSites(page, ['www.pedalstart.com']);
  await page.goto('/');
  await page.locator('footer a[href="/our-story.html"]').click();
  await expect(page).toHaveURL(/\/our-story\.html$/);
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.locator('#backers a[href="https://www.pedalstart.com"]').click()]);
  await expect(tab).toHaveURL(/^https:\/\/www\.pedalstart\.com\//);
  await page.locator('main section', { has: page.locator('h2', { hasText: 'Investors and partners' }) }).getByRole('link', { name: 'Contact us' }).click();
  await expect(page).toHaveURL(/\/contact\.html$/);
  await expect(page.locator('main .link-row a[href="tel:+917994884799"]')).toBeVisible();
});

test('phase 3 walk 3: Home → blog card → post → More articles → Blog → Book a visit → clinics', async ({ page }) => {
  await page.goto('/');
  await page.locator('main .post-card a').first().click();
  await expect(page).toHaveURL(/\/blog\/diabetes-bp-kidneys\.html$/);
  await expect(page.locator('.byline')).toHaveText('Written by SugarCARE care team');
  await page.locator('main a[href="/blog.html"]', { hasText: 'More articles' }).click();
  await expect(page).toHaveURL(/\/blog\.html$/);
  await page.locator('.book-end a[href="/clinics.html"]').click();
  await expect(page).toHaveURL(/\/clinics\.html$/);
});

test('phase 3 walk 4: Home → Privacy policy (footer) → Grievance officer → WhatsApp (contact strip); Sitemap → Terms', async ({ page }) => {
  await stubWhatsApp(page);
  await page.goto('/');
  await page.locator('footer a[href="/privacy.html"]').click();
  await expect(page).toHaveURL(/\/privacy\.html$/);
  await expect(page.locator('.legal-draft')).toBeVisible();
  await page.locator('main a[href="/grievance.html"]').click();
  await expect(page).toHaveURL(/\/grievance\.html$/);
  await expect(page.locator('main h2', { hasText: 'How to raise a complaint' })).toBeVisible();
  await page.locator('footer a[href="/sitemap.html"]').click();
  await expect(page).toHaveURL(/\/sitemap\.html$/);
  await page.locator('main .sitemap-list a[href="/terms.html"]').click();
  await expect(page).toHaveURL(/\/terms\.html$/);
  await page.locator('.contact-strip a[href^="https://wa.me/919292025379"]').click();
  await expect(page).toHaveURL(/^https:\/\/wa\.me\/919292025379/);
});

// ---------- Phase 4 walks (videos, cookie policy, phone menu) ----------
test('phase 4 walk 1: Home → tap play → a youtube-nocookie.com iframe is requested (stubbed) — and nothing from YouTube before the tap', async ({ page, baseURL }) => {
  const asked: string[] = [];
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>embed stub</title>' }));
  page.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== new URL(baseURL!).origin) asked.push(r.url()); });
  await page.goto('/');
  await page.locator('#home-videos').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(asked, 'before the tap').toEqual([]);
  await page.locator('#home-videos button.yt').first().click();
  await expect(page.locator('#home-videos iframe')).toHaveCount(1);
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(asked.every((u) => u.startsWith('https://www.youtube-nocookie.com/embed/'))).toBe(true);
});

test('phase 4 walk 2: Home → footer Cookie policy → back → footer Privacy → the cookie policy link on that page', async ({ page }) => {
  await page.goto('/');
  await page.locator('footer a[href="/cookies.html"]').click();
  await expect(page).toHaveURL(/\/cookies\.html$/);
  await expect(page.locator('h1')).toHaveText('Cookie policy');
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.locator('footer a[href="/privacy.html"]').click();
  await expect(page).toHaveURL(/\/privacy\.html$/);
  await page.locator('main a[href="/cookies.html"]').first().click();
  await expect(page).toHaveURL(/\/cookies\.html$/);
  await expect(page.locator('h1')).toHaveText('Cookie policy');
});

test('phase 4 walk 4: Home → phone menu → Our story (secondary list) → Backed by → a backer’s own site (new tab)', async ({ page }) => {
  await stubSites(page, ['www.pedalstart.com']);
  await page.goto('/');
  const menu = page.locator('.menu-btn');
  if (await menu.isVisible()) {
    await menu.click();
    await page.locator('.menu-more a', { hasText: 'Our story' }).click(); // the lighter secondary list under the four main items
  } else {
    await page.locator('footer a[href="/our-story.html"]').click(); // desktop: no phone menu; the footer has it
  }
  await expect(page).toHaveURL(/\/our-story\.html$/);
  await expect(page.locator('#backers h2')).toBeVisible();
  const [tab] = await Promise.all([page.waitForEvent('popup'), page.locator('#backers a[href="https://www.pedalstart.com"]').click()]);
  await expect(tab).toHaveURL(/^https:\/\/www\.pedalstart\.com\//);
});
