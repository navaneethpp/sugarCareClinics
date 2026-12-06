import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { tooSmall, seriousAxe } from './helpers/checks';
import { mlPages, mlAddress } from '../src/data/ml';

// Phase 4, task 4.5: Malayalam pages. Switch OFF (normal build): nothing of it exists. Switch ON (test build,
// TEST_SWITCHES=malayalam,glp1 → dist-switches/, `npm run test:switches`): /ml/ pages for the pages the demo has
// Malayalam for; the text is the demo's only; never Malayalam and English in one visible state.
const ON = (process.env.TEST_SWITCHES ?? '').includes('malayalam');
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || process.env.TEST_TRACKING === '1', 'normal or switch build only');
const DIST = distDir(false);
const files = (dir = DIST): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const MALAYALAM = /[ഀ-ൿ]/;
const ML_URLS = mlPages.map((p) => mlAddress(p.slug));

test.describe('malayalam OFF (normal build)', () => {
  test.skip(ON, 'normal build only');
  test('no /ml/ page, no toggle, no hreflang, no Malayalam letter in any built file', () => {
    expect(existsSync(path.join(DIST, 'ml'))).toBe(false);
    for (const f of files()) {
      if (!/\.(html|js|css|txt|xml|json|svg)$/.test(f)) continue;
      const text = readFileSync(f, 'utf8');
      const rel = path.relative(DIST, f);
      expect(MALAYALAM.test(text), `${rel} has Malayalam letters`).toBe(false);
      if (f.endsWith('.html')) expect(text, rel).not.toMatch(/hreflang|class="lang"|data-lang|lang="ml"|\/ml(\/|\.html)/);
      if (f.endsWith('sitemap-0.xml')) expect(text).not.toContain('/ml');
    }
  });
});

test.describe('malayalam ON (test build)', () => {
  test.skip(!ON, 'run with npm run test:switches');

  test('data: every Malayalam string is the demo\'s, every page is "not signed off", each pair is a real English page', () => {
    expect(mlPages.map((p) => p.slug)).toEqual(['index', 'metabolic-check', 'our-story']);
    const demo = readFileSync(path.join(process.cwd(), 'design-source/demo-v16/index.html'), 'utf8');
    const flat = (o: unknown): { en: string; ml: string }[] => (o && typeof o === 'object' ? ('ml' in (o as object) && 'en' in (o as object) ? [o as { en: string; ml: string }] : Object.values(o as object).flatMap(flat)) : []);
    for (const p of mlPages) {
      expect(p.nativeReaderSignedOff, p.slug).toBe(false);
      const pairs = flat(p);
      expect(pairs.length, p.slug).toBeGreaterThan(3);
      for (const t of pairs) expect(demo.includes(`<span class="m">${t.ml}</span>`), `${p.slug}: "${t.en}" is not in the demo with this Malayalam`).toBe(true);
      expect(existsSync(path.join(DIST, p.enPath === '/' ? 'index.html' : p.enPath.slice(1))), p.enPath).toBe(true);
    }
  });

  for (const [i, url] of ML_URLS.entries()) {
    test.describe(url, () => {
      test('lang="ml", one h1, landmarks, noindex, canonical, hreflang en + ml, no consent banner and no tap hooks', async ({ page }) => {
        await page.goto(url);
        await expect(page.locator('html')).toHaveAttribute('lang', 'ml');
        await expect(page.locator('h1')).toHaveCount(1);
        for (const sel of ['header', 'main', 'footer', 'nav']) expect(await page.locator(sel).count(), sel).toBeGreaterThan(0);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
        const p = mlPages[i];
        const ml = `https://sugarcareclinics.com${url}`;
        const en = `https://sugarcareclinics.com${p.enPath}`;
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', ml);
        await expect(page.locator('link[rel="alternate"][hreflang="ml"]')).toHaveAttribute('href', ml);
        await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', en);
        const h = await page.content();
        expect(h).not.toMatch(/cookie-banner|data-track=|scAdapters|<form/);
        await expect(page.locator('h1')).toHaveText(p.h1.ml);
      });

      test('only Malayalam is visible: no English word apart from names, medical short forms and the "EN" switch', async ({ page }) => {
        await page.goto(url);
        const text = await page.evaluate(() => {
          const out: string[] = [];
          const mails = new Set<Element>();
          const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = w.nextNode(); n; n = w.nextNode()) {
            const el = n.parentElement!;
            if (!n.textContent?.trim() || el.closest('script, style, .sr-only, .skip-link') || !el.checkVisibility()) continue;
            // an email is written in pieces (a <wbr> before "@" and each "." — FIX-1) but read as one address: take the link's text once
            const mail = el.closest('a[href^="mailto:"]');
            if (mail) { if (!mails.has(mail)) { mails.add(mail); out.push(mail.textContent ?? ''); } continue; }
            out.push(n.textContent);
          }
          return out.join(' ');
        });
        const ALLOWED = /\b(SugarCARE|WhatsApp|HbA1c|BP|CKM|PCOS|LFT|UACR|ABI|EN|HomoRx Healthtech Private Limited)\b/g;
        const left = text.replace(/[\w.-]+@[\w.-]+\.[a-z]+/g, ' ').replace(ALLOWED, ' ').match(/[A-Za-z]{2,}/g) ?? [];
        expect(left, `English words on ${url}`).toEqual([]);
      });

      test('the demo\'s Malayalam size and spacing: phone 26 / 22 / 19 px, lines 1.7, Noto Sans Malayalam; numbers stay Plus Jakarta Sans', async ({ page }, info) => {
        test.skip(info.project.name !== 'mobile-390', 'phone size');
        await page.goto(url);
        const px = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
        expect(await px('main h1')).toBe(26);
        if (await page.locator('main h2').count()) expect(await px('main h2')).toBe(22);
        if (await page.locator('main h3').count()) expect(await px('main h3')).toBe(19);
        const p = page.locator('main p').first();
        const [lh, fs, fam] = await p.evaluate((e) => { const s = getComputedStyle(e); return [parseFloat(s.lineHeight), parseFloat(s.fontSize), s.fontFamily]; });
        expect(lh / fs).toBeGreaterThanOrEqual(1.69);
        expect(fam).toMatch(/^"?Noto Sans Malayalam/);
        const num = page.locator('.action-bar .num, .strip-call .num').first();
        expect(await num.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"?Plus Jakarta Sans/);
        // the wordmark stays Latin: the logo image, not text
        await expect(page.locator('header img.logo').first()).toHaveAttribute('src', '/sugarcare-logo.svg');
      });

      test('axe 0 serious/critical, text 14px+, taps 44px+, no sideways scroll at 320 / 360 / 390 / 1440 / 844×390', async ({ page }) => {
        for (const [w, h] of [[320, 640], [360, 780], [390, 844], [1440, 900], [844, 390]]) {
          await page.setViewportSize({ width: w, height: h });
          await page.goto(url);
          await page.waitForLoadState('networkidle');
          expect(await page.evaluate(() => document.documentElement.scrollWidth), `${w}`).toBeLessThanOrEqual(w);
          if (w === 390 || w === 1440) { expect(await seriousAxe(page), `axe ${w}`).toEqual([]); expect(await tooSmall(page), `size ${w}`).toEqual([]); }
        }
      });
    });
  }

  test('toggle: EN | മലയാളം pairs every page with its other language; a page without a pair leads to the Malayalam home', async ({ page }, info) => {
    const open = async () => { if (info.project.name === 'mobile-390') await page.locator('.menu-btn').click(); };
    for (const p of mlPages) {
      const en = p.enPath;
      const ml = mlAddress(p.slug);
      await page.goto(en);
      await open();
      const toggle = page.locator(info.project.name === 'mobile-390' ? '#menu-panel nav.lang' : 'header .hd-actions nav.lang');
      await expect(toggle.getByRole('link', { name: 'മലയാളം' })).toHaveAttribute('href', ml);
      await expect(toggle.getByRole('link', { name: 'EN' })).toHaveAttribute('aria-current', 'true');
      await page.goto(ml);
      const t2 = page.locator('header nav.lang:visible, #menu-panel nav.lang:visible').first();
      if (info.project.name === 'mobile-390') await page.locator('.menu-btn').click();
      await expect(page.locator('nav.lang:visible').getByRole('link', { name: 'EN' })).toHaveAttribute('href', en);
      await expect(page.locator('nav.lang:visible').getByRole('link', { name: 'മലയാളം' })).toHaveAttribute('aria-current', 'true');
      void t2;
    }
    await page.goto('/pricing.html');
    await open();
    await expect(page.locator('nav.lang:visible').getByRole('link', { name: 'മലയാളം' })).toHaveAttribute('href', '/ml.html');
    expect(await page.locator('link[rel="alternate"][hreflang]').count()).toBe(0); // no pair: no hreflang
  });

  test('walk 5 (taps only): Home → മലയാളം → a page in Malayalam → EN → the same page in English', async ({ page }, info) => {
    await page.goto('/');
    const phone = info.project.name === 'mobile-390';
    if (phone) await page.locator('.menu-btn').click();
    await page.locator('nav.lang:visible').getByRole('link', { name: 'മലയാളം' }).click();
    await expect(page).toHaveURL(/\/ml(\.html)?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ml');
    await page.locator('main a[href="/ml/metabolic-check.html"]').first().click();
    await expect(page).toHaveURL(/\/ml\/metabolic-check\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ml');
    if (phone) await page.locator('.menu-btn').click();
    await page.locator('nav.lang:visible').getByRole('link', { name: 'EN' }).click();
    await expect(page).toHaveURL(/\/metabolic-check\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText('Metabolic Health Check');
  });

  test('sitemap lists the /ml/ pages; every /ml/ page is linked from somewhere (its English pair)', async ({ request }) => {
    const xml = await (await request.get('/sitemap-0.xml')).text();
    for (const u of ML_URLS) expect(xml, u).toContain(`https://sugarcareclinics.com${u}`);
  });

  test('no third-party request on any /ml/ page', async ({ page, baseURL }) => {
    const away: string[] = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== new URL(baseURL!).origin) away.push(r.url()); });
    for (const u of ML_URLS) { await page.goto(u); await page.waitForLoadState('networkidle'); }
    expect(away).toEqual([]);
  });
});
void (undefined as unknown as Page);
