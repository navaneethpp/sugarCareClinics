import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../src/data/site';
import { stripAllowedPercent } from './helpers/allow-list';
import { distDir } from './helpers/dist';
import { DRAFT } from './helpers/draft';

// Phase 3 checks on the normal build (dist/): trust, content and legal pages.
const ROOT = process.cwd();
const DIST = distDir(); // dist/, or dist-draft/ in the SHOW_DRAFT_CLAIMS=1 review build (FIX-2)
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

/** digits in `scope` that are not 60,000+, the two phone numbers, dates, the call hours or the demo's news wording;
 *  "40,000" / "three clinics" only inside the dated news note */
async function numbersOutsideAllowList(scope: import('@playwright/test').Locator, url = ''): Promise<string[]> {
  const text = (await scope.innerText()).replace(/\s+/g, ' ');
  const note = (await scope.locator('.news-note').allInnerTexts()).join(' ').replace(/\s+/g, ' ');
  let rest = note ? text.split(note).join(' ') : text;
  // the three HbA1c readings (demo row 115, Jithin 6 Dec 2026): these exact lines, on blog/hba1c.html only
  rest = stripAllowedPercent(url.replace(/^\//, ''), rest);
  const out: string[] = [];
  if (/40,000|three clinics/i.test(rest)) out.push('February 2026 figure outside the dated note');
  const ALLOWED = [
    /60,000\+/g, /799 4884 799/g, /92920 25379/g,
    /\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}\b/g, /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}\b/g,
    /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/g,
    /tier-[23]/g, /₹2 crore/g, /HbA1c/g,
    /The 3-month sugar test/g, // the HbA1c article's demo description, the whole phrase (not the bare "3-month" anywhere)
    new RegExp(site.callHours.text, 'g'),
  ];
  for (const re of ALLOWED) rest = rest.replace(re, ' ');
  return [...out, ...(rest.match(/.{0,30}\d.{0,30}/g) ?? [])];
}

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
      expect(await numbersOutsideAllowList(page.locator('main'), p.url)).toEqual([]);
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
  // 'How we work' is a screen-reader heading (Phase 4, 4.1.13: no h1 → h3 jump)
  await expect(main.locator('h2')).toHaveText(['How we work', 'Backed by', 'In the news', 'Investors and partners', 'Book a visit']);
  await expect(main.locator('h2#how-h')).toHaveClass(/sr-only/);
  await expect(main.locator('h3').first()).toHaveText('Clinic-in-Clinic');
  // the patient count is a claim row: shown once it carries its approval record (8 Dec 2026) or in the SHOW_DRAFT_CLAIMS=1 build
  if (DRAFT) await expect(main).toContainText('60,000+');
  else await expect(main).not.toContainText('60,000');
  // every card has a heading with words (an empty fact hides its card, never leaves a blank heading)
  for (const t of await main.locator('.story-card h3').allTextContents()) expect(t.trim()).not.toBe('');
  await expect(main.locator('#team')).toHaveCount(0);
  // PedalStart card: the new-tab icon sits beside the domain (it once wrapped onto its own line)
  const dom = await main.locator('#backers .bk-domain').boundingBox();
  const ico = await main.locator('#backers .bk-link .ico').boundingBox();
  expect(Math.abs(dom!.y + dom!.height / 2 - (ico!.y + ico!.height / 2))).toBeLessThan(6);
  expect(ico!.x).toBeGreaterThan(dom!.x + dom!.width - 1);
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
test('blog list: all posts, care-team wording (nothing signed off yet), no images', async ({ page }) => {
  expect(posts.map((p) => p.slug)).toEqual(['diabetes-bp-kidneys', 'matta-rice', 'hba1c', 'gulf-parents']);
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
    // the disclaimer page has no live version (8 Dec 2026): the sentence stays, the link is gone
    await expect(main.locator('a[href="/disclaimer.html"]')).toHaveCount(0);
    await expect(main.locator('a[href="/clinics.html"]').first()).toBeVisible();
    await expect(main.locator('a[href="/blog.html"]').first()).toBeVisible();
    // no photo; the only picture is the poster of a click-to-play video (a post with a video block)
    await expect(main.locator('img')).toHaveCount(p.body.filter((b: Record<string, unknown>) => 'video' in b).length); // one poster per video block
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

// ---------- 3.4: legal pages, contact, sitemap ----------
const LEGAL: { slug: string; title: string; updated?: string }[] = [
  // privacy + terms: the live site's text word for word (8 Dec 2026) — checked in tests/legal-live.spec.ts, no DRAFT notice, no "Last updated" line
  { slug: 'cookies', title: 'Cookie policy', updated: '5 December 2026' },
  { slug: 'refunds', title: 'Cancellation and refunds' }, { slug: 'shipping', title: 'Shipping and delivery' },
  { slug: 'disclaimer', title: 'Medical disclaimer' }, { slug: 'ai-use', title: 'How we use AI' },
  { slug: 'grievance', title: 'Grievance officer' }, { slug: 'accessibility', title: 'Accessibility' },
];
/** text about features whose switch is OFF (report check, GLP-1, tracking pixel, Malayalam) */
const OFF_SWITCH = /GLP|report[- ]check|check (your|a) report|upload|pixel|Malayalam|[ഀ-ൿ]/i;
const PLACEHOLDER = /\$\{|to add|\bblank\b|\bTBD\b|_{3,}|\[[^\]]*\]|lorem|xxx/i;

const endsWithContactStrip = async (page: import('@playwright/test').Page) => {
  const end = page.locator('main > section').last();
  await expect(end).toHaveClass(/contact-strip/);
  await expect(end.locator('a[href="tel:+917994884799"]')).toBeVisible();
  await expect(end.locator('a[href^="https://wa.me/919292025379"]')).toBeVisible();
};

for (const l of LEGAL) {
  test(`legal /${l.slug}.html: one h1, h2 sections, amber DRAFT notice, Last updated, no placeholders, no OFF-switch text, contact strip`, async ({ page }) => {
    await page.goto(`/${l.slug}.html`);
    const main = page.locator('main');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(l.title);
    await expect(page).toHaveTitle(`${l.title} | SugarCARE Clinics`);
    expect(await main.locator('h2').count()).toBeGreaterThan(1);
    const draft = main.locator('.notice.legal-draft');
    await expect(draft).toHaveAttribute('role', 'note');
    await expect(draft.locator('.notice-label')).toHaveText('Draft');
    await expect(draft).toContainText('For lawyer review. This page may change.'); // the label says Draft; the text does not repeat it
    await expect(main).toContainText(`Last updated ${l.updated ?? '4 December 2026'}`);
    const text = await main.innerText();
    expect(text).not.toMatch(PLACEHOLDER);
    expect(text).not.toMatch(OFF_SWITCH);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(main.locator('form')).toHaveCount(0);
    await endsWithContactStrip(page);
  });
}

test('legal: lines with an empty company fact are hidden (courts, refund days, delivery terms, grievance officer, registered office)', async ({ page }) => {
  expect([site.courtsCity, site.refunds.appointmentNoticeHours, site.refunds.medicineReturnDays, site.refunds.refundWorkingDays,
    site.delivery.areas, site.delivery.time, site.delivery.charges, site.grievance.name, site.grievance.email, site.grievance.phone, site.registeredOffice]).toEqual(Array(11).fill(''));
  const pageText = async (u: string) => { await page.goto(u); return page.locator('main').innerText(); };
  // /terms.html is the live text word for word since 8 Dec 2026 (it names its own courts); the empty courtsCity fact no longer touches it
  const refunds = await pageText('/refunds.html');
  expect(refunds).not.toMatch(/hours before|within\s+days|working days/);
  expect(refunds).toContain('Lab tests');
  const ship = await pageText('/shipping.html');
  expect(ship).not.toMatch(/Areas:|Time:|Charges:|usually/);
  const griev = await pageText('/grievance.html');
  expect(griev).not.toMatch(/Name:|Email:|Phone:|Address:/);
  expect(griev).toContain('How to raise a complaint');
  expect(await pageText('/contact.html')).not.toMatch(/Registered office|Support hours/);
});

test('legal wording rules: AI page (a doctor decides), disclaimer (no patient stories), accessibility (never "fully accessible"), shipping (no medicine names)', async ({ page }) => {
  await page.goto('/ai-use.html');
  const ai = await page.locator('main').innerText();
  expect(ai).toContain('A doctor decides your treatment and signs every prescription.');
  expect(ai).not.toMatch(/\bAI (diagnos|prescrib|decid)/i);
  await page.goto('/disclaimer.html');
  expect(await page.locator('main').innerText()).not.toMatch(/patient stories|results may vary/i);
  await page.goto('/accessibility.html');
  const a11y = await page.locator('main').innerText();
  expect(a11y).not.toMatch(/fully accessible|100%/i);
  expect(a11y).toContain('What we check');
  expect(a11y).toMatch(/WhatsApp 92920 25379|92920 25379/);
});

test('contact: call with hours, WhatsApp, email (filled), clinics; no form, no DRAFT notice; contact strip', async ({ page }) => {
  await page.goto('/contact.html');
  const main = page.locator('main');
  await expect(page.locator('h1')).toHaveText('Contact us');
  await expect(main.locator('a[href="tel:+917994884799"]').first()).toBeVisible();
  await expect(main).toContainText(site.callHours.text);
  await expect(main.locator('a[href^="https://wa.me/919292025379"]').first()).toBeVisible();
  await expect(main.locator(`a[href="mailto:${site.email}"]`)).toHaveCount(1);
  await expect(main.locator('a[href="/clinics.html"]').first()).toBeVisible();
  await expect(main.locator('a[href="/grievance.html"]')).toHaveCount(0); // no live grievance page (8 Dec 2026)
  await expect(main).toContainText('HomoRx Healthtech Private Limited');
  await expect(main.locator('form, input, textarea')).toHaveCount(0);
  await expect(main.locator('.legal-draft')).toHaveCount(0);
  expect(await main.innerText()).not.toMatch(PLACEHOLDER);
  await endsWithContactStrip(page);
});

test('sitemap.html lists exactly the pages in sitemap.xml', async ({ page }) => {
  const xml = readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8');
  const fromXml = [...xml.matchAll(/<loc>https:\/\/sugarcareclinics\.com([^<]*)<\/loc>/g)].map((m) => m[1]).sort();
  await page.goto('/sitemap.html');
  await expect(page.locator('h1')).toHaveText('Sitemap');
  const fromHtml = (await page.locator('main .sitemap-list a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!))).sort();
  expect(fromHtml).toEqual(fromXml);
  expect(fromXml).toContain('/sitemap.html');
  await endsWithContactStrip(page);
});

// ---------- 3.5: home strips ----------
test('home: news strip (the 6 demo items, note, all-news link) then the blog strip (care-team heading, both posts)', async ({ page }) => {
  // all 6 cards are in the page; phones show the first 3 (Phase 4 review fix — tests/review-fixes.spec.ts 4.1.3),
  // so the names of all 6 are checked at desktop width
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const newsSec = page.locator('main section', { has: page.locator('h2', { hasText: /^In the news$/ }) });
  await checkCards(page, featured, 'h3');
  await expect(newsSec.locator('.news-note')).toHaveCount(1);
  await expect(newsSec.locator('a[href="/in-the-news.html"]')).toHaveText('See all news coverage');
  expect(await numbersOutsideAllowList(newsSec)).toEqual([]);
  const blogSec = page.locator('main section', { has: page.locator('h2', { hasText: 'From the SugarCARE care team' }) });
  await expect(blogSec.locator('.post-card')).toHaveCount(posts.length);
  await expect(blogSec.locator('.post-card h3')).toHaveText(posts.map((p) => p.title));
  await expect(blogSec.locator('a[href="/blog.html"]')).toHaveText('See all articles');
  await expect(blogSec.locator('img')).toHaveCount(0);
  expect(await numbersOutsideAllowList(blogSec)).toEqual([]);
});

test('url-map: /about.html is built; /our-team.html and /stories.html are parked (not built)', async () => {
  const { parseCsv } = await import('../scripts/lib/html-utils.mjs');
  const rows: Record<string, string>[] = parseCsv(readFileSync(path.join(ROOT, 'docs/url-map.csv'), 'utf8'));
  const row = (p: string) => rows.find((r) => r.path === p)!;
  expect(row('/about.html').proposed_action).toBe('keep');
  expect(readFileSync(path.join(DIST, 'about.html'), 'utf8')).toContain('<h1');
  for (const p of ['/our-team.html', '/stories.html']) {
    expect(row(p).proposed_action, p).toBe('parked');
    expect(builtHtml(), p).not.toContain(p.slice(1));
  }
});
