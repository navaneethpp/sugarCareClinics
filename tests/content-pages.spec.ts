import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../src/data/site';

// Phase 3 checks on the normal build (dist/): trust, content and legal pages.
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
function builtHtml(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? builtHtml(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
}
const html = (file: string) => readFileSync(path.join(DIST, file), 'utf8');
const distOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only — once is enough'));

test.describe('links (task 3.0)', () => {
  distOnly();
  test('no page links to /online-consult.html (not a page, not a live address); the footer link opens /online-consultation.html', () => {
    const bad = builtHtml().filter((f) => /href="\/online-consult\.html/.test(html(f)));
    expect(bad).toEqual([]);
    expect(html('index.html')).toMatch(/<a href="\/online-consultation\.html"[^>]*>Online consultation<\/a>/);
  });
});

// ---------- 3.1 / 3.2: In the news, Our story, About ----------
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const news = readJsonDir('news').sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order);
const featured = news.filter((n) => n.featured);

const posts = readJsonDir('posts').sort((a, b) => a.order - b.order);
const TRUST = [
  { url: '/blog.html', h1: 'Articles from our care team', title: 'Blog | SugarCARE Clinics' },
  ...posts.map((p) => ({ url: `/blog/${p.slug}.html`, h1: p.title, title: `${p.title} | SugarCARE Clinics` })),
  { url: '/in-the-news.html', h1: 'In the news', title: 'In the news | SugarCARE Clinics' },
  { url: '/our-story.html', h1: 'Good diabetes care shouldn’t depend on which town you live in.', title: 'Our story | SugarCARE Clinics' },
  { url: '/about.html', h1: 'About us', title: 'About us | SugarCARE Clinics' },
];

for (const p of TRUST) {
  test.describe(p.url, () => {
    test.beforeEach(async ({ page }) => { await page.goto(p.url); });
    test('one h1, lang en, landmarks, noindex, ends with a way to book', async ({ page }) => {
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveText(p.h1);
      await expect(page).toHaveTitle(p.title);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page.locator('header')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      await expect(page.locator('footer')).toHaveCount(1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      const end = page.locator('main > section').last();
      await expect(end.locator('a[href="/clinics.html"]').first()).toBeVisible();
    });
    test('numbers: only 60,000+, the two phone numbers and dates; February 2026 figures only inside the dated note', async ({ page }) => {
      const text = (await page.locator('main').innerText()).replace(/\s+/g, ' ');
      const note = (await page.locator('main .news-note').allInnerTexts()).join(' ').replace(/\s+/g, ' ');
      let rest = text;
      for (const n of note ? [note] : []) rest = rest.split(n).join(' ');
      expect(rest).not.toMatch(/40,000|three clinics/i);
      const ALLOWED = [
        /60,000\+/g, /799 4884 799/g, /92920 25379/g,
        /\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}\b/g, /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}\b/g,
        /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/g,
        /tier-[23]/g, /₹2 crore/g, /HbA1c/g, new RegExp(site.callHours.text, 'g'),
      ];
      for (const re of ALLOWED) rest = rest.replace(re, ' ');
      expect(rest.match(/.{0,30}\d.{0,30}/g) ?? []).toEqual([]);
    });
  });
}

const checkCards = async (page: import('@playwright/test').Page, list: typeof news, level: 'h2' | 'h3') => {
  const cards = page.locator('main .news-card');
  await expect(cards).toHaveCount(list.length);
  await expect(cards.locator(level)).toHaveText(list.map((n) => n.outlet));
  for (let i = 0; i < list.length; i++) {
    const a = cards.nth(i).locator('a');
    await expect(a).toHaveCount(1);
    await expect(a).toHaveAttribute('href', list[i].url);
    expect(list[i].url).toMatch(/^https:\/\//);
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', /noopener/);
    await expect(a).toHaveAccessibleName(new RegExp(`^Read the article on ${list[i].outlet.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
    // the new-tab hint is for screen readers only (no visible "(opens in a new tab)")
    await expect(cards.nth(i).locator('.sr-only')).toHaveText(` on ${list[i].outlet} (opens in a new tab)`);
    expect((await cards.nth(i).locator('.sr-only').boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
  }
  await expect(page.locator('main .news-card img')).toHaveCount(0);
};

test('in the news: all 11 items newest first, accessible names, the amber dated note, journalists, Last updated', async ({ page }) => {
  expect(news).toHaveLength(11);
  await page.goto('/in-the-news.html');
  await checkCards(page, news, 'h2');
  const note = page.locator('main .news-note');
  await expect(note).toHaveCount(1);
  await expect(note).toHaveAttribute('role', 'note');
  await expect(note).toContainText('February 2026');
  await expect(note.locator('.notice-label')).toHaveText('Note'); // a word, not colour alone
  await expect(page.locator('main')).toContainText('Articles about SugarCARE Clinics and Preventify, newest first.');
  await expect(page.locator('main a[href="mailto:marketing@sugarcareclinics.com"]')).toHaveCount(1);
  await expect(page.locator('main .link-row a[href="tel:+917994884799"]')).toHaveText('Call 799 4884 799'); // + the Book a visit call button
  await expect(page.locator('main')).toContainText('Last updated 30 November 2026');
  await expect(page.locator('main a[href="/our-story.html"]')).toHaveCount(1);
  await expect(page.locator('main a[href="/about.html"]')).toHaveCount(1);
  await expect(page.locator('main img')).toHaveCount(0);
});

test('our story: demo sections in order, 6-item news strip, PedalStart only, no team without consent, investors → contact', async ({ page }) => {
  await page.goto('/our-story.html');
  const main = page.locator('main');
  await expect(main.locator('h2')).toHaveText(['Backed by', 'In the news', 'Investors and partners', 'Book a visit']);
  await expect(main.locator('h3').first()).toHaveText('Clinic-in-Clinic');
  await expect(main).toContainText('60,000+');
  await expect(main.locator('#team')).toHaveCount(0);
  await expect(main.locator('.preview-bar')).toHaveCount(0);
  await checkCards(page, featured, 'h3');
  expect(featured.map((n) => n.outlet)).toEqual(['Digital Health News', 'Entrepreneur India', 'Entrackr', 'BioSpectrum India', 'Indian Startup News', 'StartupTalky']);
  await expect(main.locator('.news-note')).toHaveCount(1);
  await expect(main.locator('a[href="/in-the-news.html"]')).toHaveText('See all news coverage');
  const pedal = main.locator('#backers a[href="https://www.pedalstart.com"]');
  await expect(pedal).toHaveAttribute('target', '_blank');
  await expect(pedal).toHaveAttribute('rel', /noopener/);
  await expect(pedal.locator('img')).toHaveAttribute('src', '/img/backers/pedalstart.png');
  await expect(pedal.locator('img')).toHaveAttribute('alt', 'PedalStart');
  await expect(main.locator('#backers')).toContainText('They do not endorse any treatment.');
  await expect(main).not.toContainText(/Viren|Supertails|Agrizy|Cautio|to add/);
  const inv = main.locator('section', { has: page.locator('h2', { hasText: 'Investors and partners' }) });
  await expect(inv.locator('a[href="/contact.html"]')).toHaveCount(1);
  await expect(main.locator('form')).toHaveCount(0);
  const li = main.locator('a[href="https://www.linkedin.com/company/104773937/"]');
  await expect(li).toHaveAttribute('target', '_blank');
  await expect(li).toHaveAttribute('rel', /noopener/);
});

test('about: who we are, HomoRx, Preventify, backers, links; no name without consent; MedicalOrganization alternateName', async ({ page }) => {
  await page.goto('/about.html');
  const main = page.locator('main');
  await expect(main).toContainText('SugarCARE Clinics is run by HomoRx Healthtech Private Limited, Kerala.');
  await expect(main).toContainText('Some news coverage calls us Preventify, the company brand behind SugarCARE Clinics.');
  await expect(main).not.toContainText(/Rakesh|Nirmal|Viren/);
  for (const href of ['/our-story.html', '/our-story.html#backers', '/in-the-news.html', '/contact.html']) await expect(main.locator(`a[href="${href}"]`).first()).toBeVisible();
  await expect(main.locator('a[href="https://www.pedalstart.com"]')).toHaveAttribute('rel', /noopener/);
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  const org = ld.find((b) => b['@type'] === 'MedicalOrganization');
  expect(org?.alternateName).toEqual(['Preventify', 'SugarCARE Clinics by Preventify']);
  expect(org?.legalName).toBe('HomoRx Healthtech Private Limited');
});

// ---------- 3.3: blog ----------
test('blog list: both posts, care-team wording (nothing signed off yet), no images', async ({ page }) => {
  expect(posts.map((p) => p.slug)).toEqual(['diabetes-bp-kidneys', 'gulf-parents']);
  await page.goto('/blog.html');
  const main = page.locator('main');
  await expect(main).toContainText('Health articles in plain words from the SugarCARE care team.');
  await expect(main).not.toContainText(/reviewed by a doctor|doctors and dietitians/i);
  const cards = main.locator('.post-card');
  await expect(cards).toHaveCount(posts.length);
  await expect(cards.locator('h2')).toHaveText(posts.map((p) => p.title));
  for (let i = 0; i < posts.length; i++) await expect(cards.nth(i).locator('a')).toHaveAttribute('href', `/blog/${posts[i].slug}.html`);
  await expect(main.locator('img')).toHaveCount(0);
});

for (const p of posts) {
  test(`post ${p.slug}: author line, no reviewer, no date, disclaimer, clinics link, Article + BreadcrumbList JSON-LD`, async ({ page }) => {
    await page.goto(`/blog/${p.slug}.html`);
    const main = page.locator('main');
    await expect(main.locator('.byline')).toHaveText('Written by SugarCARE care team');
    await expect(main).not.toContainText(/reviewed by/i);
    await expect(main.locator('time')).toHaveCount(0);
    await expect(main).toContainText('General information, not a substitute for your doctor’s advice.');
    await expect(main.locator('a[href="/disclaimer.html"]')).toHaveText('Medical disclaimer');
    await expect(main.locator('a[href="/clinics.html"]').first()).toBeVisible();
    await expect(main.locator('a[href="/blog.html"]').first()).toBeVisible();
    await expect(main.locator('img')).toHaveCount(0);
    await expect(main).not.toContainText(/report check|check a report|upload/i);
    const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const art = ld.find((b) => b['@type'] === 'Article');
    expect(art.headline).toBe(p.title);
    expect(art.description).toBe(p.description);
    expect(art.author).toEqual({ '@type': 'Organization', name: 'SugarCARE care team' });
    expect('datePublished' in art).toBe(false);
    expect(art.url).toBe(`https://sugarcareclinics.com/blog/${p.slug}.html`);
    const crumbs = ld.find((b) => b['@type'] === 'BreadcrumbList');
    expect(crumbs.itemListElement.map((i: { name: string }) => i.name)).toEqual(['Home', 'Blog', p.title]);
  });
}
