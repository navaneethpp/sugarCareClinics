import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { cookiePolicy } from '../src/data/legal';
import { PAGE_TYPES, isHealthTopic } from '../src/lib/track-events';
import { cookieBanner as cookieWords } from '../src/data/copy';

// Phase 4, task 4.2: consent banner, tap hooks, tracker.
// Normal build (dist/, switch OFF): hooks on every Call/WhatsApp link; no banner, no Cookie settings, no tracker.
// Test build (TEST_TRACKING=1 → dist-tracking/, `npm run test:tracking`): the banner and the tracker, with a TEST
// adapter registered by this file only (no adapter ships).
const ON = process.env.TEST_TRACKING === '1';
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1', 'normal or tracking build only');
const DIST = path.join(process.cwd(), ON ? 'dist-tracking' : 'dist');
const files = (dir = DIST): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
const html = (f: string) => readFileSync(path.join(DIST, f), 'utf8');
const urlOf = (f: string) => (f === 'index.html' ? '/' : `/${f}`);
const once = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads files — once is enough'));

test.describe('tap hooks (tracking ON build only; the normal build has none)', () => {
  once();
  test('normal build: no data-track, data-clinic or data-page-type anywhere (nothing about measuring is in the HTML)', () => {
    test.skip(ON, 'normal build only');
    let n = 0;
    for (const f of files()) {
      const h = html(f);
      n += (h.match(/href="(tel:|https:\/\/wa\.me\/)/g) ?? []).length;
      expect(h, f).not.toMatch(/data-track|data-page-type|<a\b[^>]*data-clinic/);
    }
    expect(n).toBeGreaterThan(300);
  });

  test('every Call and WhatsApp link carries data-track, data-clinic and data-page-type', () => {
    test.skip(!ON, 'run with npm run test:tracking');
    const bad: string[] = [];
    let n = 0;
    for (const f of files().filter((x) => x !== '404.html')) { // the 404 page makes no events (tested below)
      for (const m of html(f).matchAll(/<a\b[^>]*href="(tel:[^"]*|https:\/\/wa\.me\/[^"]*)"[^>]*>/g)) {
        n++;
        const tag = m[0];
        const kind = m[1].startsWith('tel:') ? 'call' : 'whatsapp';
        const track = /data-track="([^"]*)"/.exec(tag)?.[1];
        const clinic = /data-clinic="([^"]*)"/.exec(tag)?.[1];
        const type = /data-page-type="([^"]*)"/.exec(tag)?.[1];
        if (track !== kind || !clinic || !/^[a-z0-9-]+$/.test(clinic) || !type || !(PAGE_TYPES as readonly string[]).includes(type)) {
          bad.push(`${f}: ${tag.slice(0, 120)}`);
        }
      }
    }
    expect(n).toBeGreaterThan(300);
    expect(bad).toEqual([]);
  });

  test('clinic cards and clinic pages name their clinic; health-topic pages say only "health-info"', () => {
    test.skip(!ON, 'run with npm run test:tracking');
    const clinic = html('calicut.html');
    expect(clinic).toMatch(/href="tel:[^"]*"[^>]*data-clinic="calicut"/);
    expect(clinic).toMatch(/href="https:\/\/wa\.me\/[^"]*"[^>]*data-clinic="calicut"/);
    expect(clinic).toMatch(/data-page-type="clinic"/);
    expect(html('weight-care.html')).not.toMatch(/data-page-type="(?!health-info")/);
  });
});

// ---------- helpers ----------
type Ev = Record<string, string>;
/** a TEST adapter (tests only — no adapter ships) and a stop on tel:/wa.me navigation so a tap can be counted */
const withTestAdapter = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { __events: Ev[]; scAdapters: ((e: Ev) => void)[] };
  w.__events = [];
  w.scAdapters = [(e) => w.__events.push(e)];
  addEventListener('click', (e) => { if ((e.target as Element).closest?.('a[href^="tel:"], a[href^="https://wa.me/"]')) e.preventDefault(); }, true);
});
const events = (page: Page) => page.evaluate(() => (window as unknown as { __events: Ev[] }).__events);
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('sc-consent'));
const tapFirst = async (page: Page, sel: string) => page.locator(sel).filter({ visible: true }).first().click();
const offHosts = (page: Page, base: string) => {
  const out: string[] = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!['http:', 'https:'].includes(u.protocol)) return; if (u.origin !== new URL(base).origin) out.push(r.url()); });
  return out;
};

test.describe('tracking OFF (normal build)', () => {
  test.skip(ON, 'normal build only');
  test('no banner, no Cookie settings, no tracker code in any page or script', () => {
    const assets = readdirSync(path.join(DIST, '_astro')).filter((f) => f.endsWith('.js'));
    for (const f of files()) {
      const h = html(f);
      expect(h, f).not.toMatch(/cookie-banner|data-cookie-open|data-consent|Cookie settings|sc-consent|scAdapters/);
    }
    for (const a of assets) expect(readFileSync(path.join(DIST, '_astro', a), 'utf8'), a).not.toMatch(/sc-consent|scAdapters/);
  });
  test('taps with an adapter present: the tracker never runs, nothing is stored', async ({ page, baseURL }) => {
    const away = offHosts(page, baseURL!);
    await withTestAdapter(page);
    await page.goto('/calicut.html');
    await tapFirst(page, 'main a[href^="tel:"]');
    await tapFirst(page, 'main a[href^="https://wa.me/"]');
    expect(await events(page)).toEqual([]);
    expect(await stored(page)).toBeNull();
    expect(away).toEqual([]);
  });
});

test.describe('tracking ON (TEST_TRACKING=1 build)', () => {
  test.skip(!ON, 'run with npm run test:tracking');
  const banner = (page: Page) => page.locator('#cookie-banner');

  test('banner: labelled region, demo heading, policy link, no focus taken, Esc is not Accept', async ({ page }) => {
    await page.goto('/');
    await expect(banner(page)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Cookie choice' })).toBeVisible();
    await expect(banner(page).locator('.cookie-h')).toHaveText('We use cookies');
    await expect(banner(page).locator('a[href="/cookies.html"]')).toHaveText('Cookie policy');
    await expect(banner(page).locator('input')).toHaveCount(0); // no pre-ticked boxes (no boxes at all)
    await expect(banner(page)).not.toContainText(/by using this site/i);
    expect(await page.evaluate(() => document.getElementById('cookie-banner')!.contains(document.activeElement))).toBe(false);
    await page.keyboard.press('Escape');
    await expect(banner(page)).toBeVisible();
    expect(await stored(page)).toBeNull();
  });

  test('open banner: axe 0 serious/critical, every text 14px or more, buttons 44px tall', async ({ page }) => {
    await page.goto('/calicut.html');
    await expect(banner(page)).toBeVisible();
    const r = await new AxeBuilder({ page }).include('#cookie-banner').analyze();
    expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
    const sizes = await banner(page).locator('p, a, button').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
    for (const b of await banner(page).locator('button, a').all()) expect((await b.boundingBox())!.height, await b.innerText()).toBeGreaterThanOrEqual(44);
  });

  for (const vp of [{ width: 360, height: 780 }, { width: 390, height: 844 }, { width: 1440, height: 900 }, { width: 844, height: 390 }]) {
    test(`${vp.width}×${vp.height}: Accept and Reject the same size and weight; the banner covers no fixed button`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile-390', 'sizes set here');
      await page.setViewportSize(vp);
      await page.goto('/calicut.html');
      const [acc, rej] = [banner(page).getByRole('button', { name: 'Accept' }), banner(page).getByRole('button', { name: 'Reject' })];
      await expect(acc).toBeVisible();
      await expect(rej).toBeVisible();
      const look = (l: typeof acc) => l.evaluate((e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), weight: c.fontWeight, size: c.fontSize, cls: e.className, bg: c.backgroundColor }; });
      const [a, r] = [await look(acc), await look(rej)];
      expect({ ...a }).toEqual({ ...r });
      expect(a.h).toBeGreaterThanOrEqual(44);
      // both inside the screen
      for (const b of [await acc.boundingBox(), await rej.boundingBox()]) {
        expect(b!.x).toBeGreaterThanOrEqual(0); expect(b!.x + b!.width).toBeLessThanOrEqual(vp.width);
        expect(b!.y + b!.height).toBeLessThanOrEqual(vp.height);
      }
      const ab = (await acc.boundingBox())!, rb = (await rej.boundingBox())!;
      if (vp.width <= 600) expect(rb.y).toBeGreaterThan(ab.y); else expect(Math.abs(rb.y - ab.y)).toBeLessThan(1); // stacked on phones
      // never over the action bar, the floating WhatsApp button, or the header
      const over = await page.evaluate(() => {
        const b = document.getElementById('cookie-banner')!.getBoundingClientRect();
        return [...document.querySelectorAll<HTMLElement>('.action-bar a, .wa-float, header.site-header')].filter((e) => e.checkVisibility()).flatMap((e) => {
          const r = e.getBoundingClientRect();
          return r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom ? [e.className] : [];
        });
      });
      expect(over).toEqual([]);
    });
  }

  // Phase 4 FIX-1, task 2: a phone held sideways. The banner is a compact row (words left, link + buttons right), never over the
  // home h1, the floating WhatsApp button or the Call / WhatsApp bar.
  // Phase 5 A6: 568×320 joins (≤ 40% = 128px); 844×390 and 667×375 may not get taller than they are now (110px / 118px, FIX-1 measured).
  for (const vp of [{ width: 844, height: 390, maxH: 110, h1Free: true }, { width: 667, height: 375, maxH: 118, h1Free: true }, { width: 568, height: 320, maxH: 128, h1Free: false }]) {
    test(`${vp.width}×${vp.height} (phone on its side): banner ≤ 40% of the screen, home h1's first line visible, nothing fixed covered, Accept = Reject, targets 44px, text 14px, Esc is not Accept`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile-390', 'sizes set here');
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(banner(page)).toBeVisible();
      const m = await page.evaluate(() => {
        const R = (e: Element) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, w: r.width }; };
        const b = document.getElementById('cookie-banner')!;
        const box = R(b);
        const h1 = document.querySelector('main h1')!;
        const rg = document.createRange(); rg.selectNodeContents(h1);
        const line1 = rg.getClientRects()[0];
        const header = document.querySelector('header.site-header')!;
        const hits = (r: { top: number; bottom: number; left: number; right: number }) => r.left < box.right && box.left < r.right && r.top < box.bottom && box.top < r.bottom;
        const covered = [...document.querySelectorAll<HTMLElement>('.action-bar, .action-bar a, .wa-float, a[href^="tel:"], a[href^="https://wa.me/"]')].filter((e) => e.checkVisibility() && !b.contains(e)).filter((e) => {
          const r = e.getBoundingClientRect();
          return r.bottom > 0 && r.top < innerHeight && hits(r) && (getComputedStyle(e).position === 'fixed' || e.closest('.action-bar, .wa-float'));
        }).map((e) => e.className || e.tagName);
        const order = [...b.querySelectorAll('p, a, button')].map((e) => (e.textContent ?? '').trim());
        const look = (e: Element) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), weight: c.fontWeight, size: c.fontSize }; };
        const acc = b.querySelector('[data-consent="accepted"]')!, rej = b.querySelector('[data-consent="rejected"]')!, link = b.querySelector('a')!;
        const heading = b.querySelector('.cookie-h')!, text = b.querySelector('.cookie-text')!;
        const targets = [...b.querySelectorAll('a, button')].map((e) => ({ name: e.textContent!.trim(), h: R(e).h, w: R(e).w }));
        const sizes = [...b.querySelectorAll('p, a, button')].map((e) => parseFloat(getComputedStyle(e).fontSize));
        return {
          box, vh: innerHeight, h1line: { top: line1.top, bottom: line1.bottom, left: line1.left, right: line1.right }, headerBottom: R(header).bottom,
          h1Hit: hits(line1), covered, order, targets, sizes, acc: look(acc), rej: look(rej),
          accR: R(acc), rejR: R(rej), linkR: R(link), headingR: R(heading), textR: R(text),
        };
      });
      const label = `${vp.width}×${vp.height}: banner ${Math.round(m.box.h)}px = ${Math.round((100 * m.box.h) / m.vh)}%`;
      console.log(`${label}; h1 line ${Math.round(m.h1line.top)}–${Math.round(m.h1line.bottom)}, banner top ${Math.round(m.box.top)}`);
      expect(m.box.h, label).toBeLessThanOrEqual(vp.maxH);
      expect(m.box.h / m.vh, label).toBeLessThanOrEqual(0.4);
      expect(m.h1line.top, 'h1 first line under the header').toBeGreaterThanOrEqual(m.headerBottom);
      expect(m.h1line.bottom, 'h1 first line inside the screen').toBeLessThanOrEqual(m.vh);
      // at 568×320 the header (64px) + the Call / WhatsApp bar (73px) leave 183px: the banner (≤ 128px) cannot also keep the h1 clear.
      // The brief for that size is height, Accept = Reject, both visible without scrolling, 44px targets, 14px text — all below.
      if (vp.h1Free) expect(m.h1Hit, 'h1 first line under the banner').toBe(false);
      expect(m.covered, 'banner over a fixed button or the Call / WhatsApp bar').toEqual([]);
      // same words, same reading order for screen readers: heading, text, policy link, Accept, Reject
      expect(m.order).toEqual([cookieWords.title, cookieWords.text, cookieWords.policy, cookieWords.accept, cookieWords.reject]);
      // Accept = Reject, side by side
      expect(m.acc).toEqual(m.rej);
      expect(Math.abs(m.accR.top - m.rejR.top)).toBeLessThan(1);
      expect(m.accR.right).toBeLessThanOrEqual(m.rejR.left + 1);
      // the visual order follows the reading order: words, then the link, then the buttons
      expect(m.headingR.bottom).toBeLessThanOrEqual(m.textR.top + 1);
      expect(m.linkR.left).toBeGreaterThanOrEqual(m.textR.right - 1);
      for (const t of m.targets) { expect(t.h, t.name).toBeGreaterThanOrEqual(44); expect(t.w, t.name).toBeGreaterThanOrEqual(44); }
      for (const z of m.sizes) expect(z).toBeGreaterThanOrEqual(14);
      // inside the screen
      expect(m.box.left).toBeGreaterThanOrEqual(0); expect(m.box.right).toBeLessThanOrEqual(vp.width); expect(m.box.bottom).toBeLessThanOrEqual(vp.height);
      // Esc is not Accept
      await page.keyboard.press('Escape');
      await expect(banner(page)).toBeVisible();
      expect(await stored(page)).toBeNull();
    });
  }

  test('Accept: saved (choice, date, policy version); banner gone after reload; page_view with allowed fields only', async ({ page }) => {
    await withTestAdapter(page);
    await page.goto('/calicut.html');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    await expect(banner(page)).toBeHidden();
    const rec = JSON.parse((await stored(page))!);
    expect(Object.keys(rec).sort()).toEqual(['choice', 'date', 'version']);
    expect(rec.choice).toBe('accepted');
    expect(rec.version).toBe(await banner(page).getAttribute('data-version'));
    expect(Math.abs(Date.parse(rec.date) - Date.now())).toBeLessThan(60_000);
    expect(await events(page)).toEqual([{ event: 'page_view', path: '/calicut.html', clinic: 'site', pageType: 'clinic' }]);
    await page.reload();
    await expect(banner(page)).toBeHidden();
    expect(await events(page)).toEqual([{ event: 'page_view', path: '/calicut.html', clinic: 'site', pageType: 'clinic' }]);
  });

  test('after Accept: taps send only allowed events and fields; health-topic pages send no page view and no path', async ({ page, baseURL }) => {
    const away = offHosts(page, baseURL!);
    await withTestAdapter(page);
    await page.goto('/calicut.html');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    await tapFirst(page, 'main a.cp-call');
    await tapFirst(page, 'main a.cp-wa');
    const ev = await events(page);
    expect(ev.map((e) => e.event)).toEqual(['page_view', 'call_tap', 'whatsapp_tap']);
    expect(ev[1]).toEqual({ event: 'call_tap', path: '/calicut.html', clinic: 'calicut', pageType: 'clinic' });
    await page.goto('/weight-care.html?utm_source=x');
    await tapFirst(page, 'main a[data-track="call"]');
    expect(await events(page)).toEqual([{ event: 'call_tap', clinic: 'site', pageType: 'health-info' }]);
    for (const url of ['/', '/blog/gulf-parents.html']) {
      await page.goto(url);
      for (const e of await events(page)) {
        expect(['page_view', 'call_tap', 'whatsapp_tap']).toContain(e.event);
        for (const k of Object.keys(e)) expect(['event', 'path', 'clinic', 'pageType']).toContain(k);
      }
    }
    expect((await events(page)).filter((e) => e.event === 'page_view')).toEqual([]); // the blog post: none
    expect(away).toEqual([]);
  });

  test('every health-topic page (what we treat, weight care, programmes, Metabolic Health Check, every blog post, GLP-1 if built): no event carries any page type but "health-info", none a path, no page view', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'reads files — once is enough');
    const pages = files().map(urlOf).filter((u) => isHealthTopic(u));
    for (const u of ['/what-we-treat.html', '/weight-care.html', '/programmes.html', '/metabolic-check.html']) expect(pages, 'built').toContain(u);
    expect(pages.some((u) => u.startsWith('/blog/'))).toBe(true);
    await withTestAdapter(page);
    await page.addInitScript(([v]) => localStorage.setItem('sc-consent', JSON.stringify({ choice: 'accepted', date: new Date().toISOString(), version: v })), [cookiePolicy.version]);
    for (const u of pages) {
      await page.goto(u);
      for (const sel of ['a[data-track="call"]', 'a[data-track="whatsapp"]']) {
        const link = page.locator(`main ${sel}:visible`).first();
        if (await link.count()) await tapFirst(page, `main ${sel}:visible`);
      }
      const ev = await events(page);
      expect(ev.length, u).toBeGreaterThan(0); // a tap was sent
      for (const e of ev) {
        expect(e.pageType, u).toBe('health-info');
        expect(e.event, u).not.toBe('page_view');
        expect(Object.keys(e).sort(), u).toEqual(['clinic', 'event', 'pageType']);
        expect(e.clinic, u).toBe('site');
      }
    }
  });

  test('Cookie settings (keyboard) reopens the banner; Reject stops events at once', async ({ page, baseURL }) => {
    const away = offHosts(page, baseURL!);
    await withTestAdapter(page);
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    const settings = page.locator('.site-footer button[data-cookie-open]');
    await expect(settings).toHaveText('Cookie settings');
    await settings.focus();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toBeVisible();
    await banner(page).getByRole('button', { name: 'Reject' }).click();
    const before = (await events(page)).length;
    await tapFirst(page, 'main a[data-track="call"]');
    expect((await events(page)).length).toBe(before);
    expect(JSON.parse((await stored(page))!).choice).toBe('rejected');
    await page.reload();
    await expect(banner(page)).toBeHidden();
    expect(await events(page)).toEqual([]);
    expect(away).toEqual([]);
  });

  test('phase 4 walk 3 (taps only): Home → Reject → footer Cookie settings → Accept → a clinic page → tap Call → the adapter gets call_tap {path, clinic, page type} and nothing more', async ({ page }) => {
    await withTestAdapter(page);
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Reject' }).click();
    expect(await events(page)).toEqual([]);
    await page.locator('.site-footer button[data-cookie-open]').click();
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    expect(JSON.parse((await stored(page))!).choice).toBe('accepted');
    // a clinic page by taps: Clinics (header or phone menu) → the clinic's name
    const nav = page.locator('.main-nav a', { hasText: 'Clinics' });
    if (await nav.isVisible()) await nav.click();
    else { await page.locator('.menu-btn').click(); await page.locator('.menu-nav a', { hasText: 'Clinics' }).click(); }
    await page.locator('#clinic-calicut .cc-name a').click();
    await expect(page).toHaveURL(/\/calicut\.html$/);
    await expect(banner(page)).toBeHidden(); // the choice was made: not asked again
    await tapFirst(page, 'main a.cp-call');
    expect(await events(page)).toEqual([
      { event: 'page_view', path: '/calicut.html', clinic: 'site', pageType: 'clinic' },
      { event: 'call_tap', path: '/calicut.html', clinic: 'calicut', pageType: 'clinic' },
    ]);
  });

  test('no third-party request on load, on any page: before a choice, after Accept, after Reject (the banner and the tracker add none)', async ({ page, baseURL }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'one size is enough: the same files load');
    test.setTimeout(180_000);
    const away = offHosts(page, baseURL!);
    await withTestAdapter(page);
    for (const f of files()) {
      if (f === '404.html') continue;
      await page.goto(urlOf(f));
      await page.waitForLoadState('networkidle');
    }
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    for (const f of files()) { if (f === '404.html') continue; await page.goto(urlOf(f)); await page.waitForLoadState('networkidle'); }
    await page.locator('.site-footer button[data-cookie-open]').click();
    await banner(page).getByRole('button', { name: 'Reject' }).click();
    for (const f of files()) { if (f === '404.html') continue; await page.goto(urlOf(f)); await page.waitForLoadState('networkidle'); }
    expect(away).toEqual([]);
  });

  test('404 page: no banner, no tap hooks, no events — its address is whatever the visitor typed', async ({ page }) => {
    expect(html('404.html')).not.toMatch(/cookie-banner|data-track|data-cookie-open/);
    await withTestAdapter(page);
    await page.goto('/diabetes-foot-ulcer-treatment');
    await expect(page.locator('h1')).toBeVisible();
    await expect(banner(page)).toHaveCount(0);
    expect(await events(page)).toEqual([]);
    expect(await stored(page)).toBeNull();
  });

  test('keyboard focus: "Cookie settings" moves focus into the banner; a choice returns it to the button; an automatic banner never takes focus, and a choice puts focus on the page', async ({ page }) => {
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Reject' }).click();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');
    const settings = page.locator('.site-footer button[data-cookie-open]');
    await settings.focus();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toBeVisible();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('cookie-banner');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/cookies.html');
    await banner(page).getByRole('button', { name: 'Accept' }).focus();
    await page.keyboard.press('Enter');
    await expect(banner(page)).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.matches('button[data-cookie-open]'))).toBe(true);
  });

  test('an adapter cannot change what the next adapter receives (each gets its own frozen copy)', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __seen: unknown[]; scAdapters: ((e: Record<string, string>) => void)[] };
      w.__seen = [];
      w.scAdapters = [(e) => { try { e.condition = 'diabetes'; } catch { /* frozen */ } }, (e) => w.__seen.push({ ...e })];
    });
    await page.goto('/');
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    expect(await page.evaluate(() => (window as unknown as { __seen: unknown[] }).__seen)).toEqual([{ event: 'page_view', path: '/', clinic: 'site', pageType: 'home' }]);
  });

  test('the tracker and every page of this build say nothing of the GLP-1 page while its own switch is OFF', () => {
    const assets = readdirSync(path.join(DIST, '_astro')).filter((f) => /\.(js|css)$/.test(f));
    for (const a of assets) expect(readFileSync(path.join(DIST, '_astro', a), 'utf8'), a).not.toMatch(/glp-?1/i);
    for (const f of files()) expect(html(f), f).not.toMatch(/glp-?1/i);
  });

  test('asked again after 6 months or a new policy version; Reject first = no events', async ({ page }) => {
    await withTestAdapter(page);
    await page.goto('/');
    const version = (await banner(page).getAttribute('data-version'))!;
    const old = new Date(); old.setUTCMonth(old.getUTCMonth() - 7);
    await page.evaluate(([v, d]) => localStorage.setItem('sc-consent', JSON.stringify({ choice: 'accepted', date: d, version: v })), [version, old.toISOString()]);
    await page.reload();
    await expect(banner(page)).toBeVisible();
    await page.evaluate(() => localStorage.setItem('sc-consent', JSON.stringify({ choice: 'accepted', date: new Date().toISOString(), version: 'an-older-version' })));
    await page.reload();
    await expect(banner(page)).toBeVisible();
    expect(await events(page)).toEqual([]);
    await banner(page).getByRole('button', { name: 'Reject' }).click();
    await tapFirst(page, 'main a[data-track="whatsapp"]');
    expect(await events(page)).toEqual([]);
  });

  test('storage blocked: no stored choice, the banner shows, nothing crashes; Accept counts for this page only', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await withTestAdapter(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await page.goto('/');
    await expect(banner(page)).toBeVisible();
    await banner(page).getByRole('button', { name: 'Accept' }).click();
    await expect(banner(page)).toBeHidden();
    expect((await events(page)).map((e) => e.event)).toEqual(['page_view']);
    await page.reload();
    await expect(banner(page)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// Phase 4, task 4.3: /cookies.html and the privacy policy's "This website" follow the switch. Runs in both builds:
// `npx playwright test` (OFF, dist/) and `npm run test:tracking` (ON, dist-tracking/).
test.describe('cookie policy and privacy text by switch', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'text only — once is enough'));
  const YT = 'When a page shows a video, it loads from youtube-nocookie.com only after you tap play. After that tap, YouTube may store its own data in your browser.';
  const MEASURE = /What we measure|It measures|we measure|Cookie settings|Accept|6 months|count them/; // ON-only words

  test('/cookies.html: one h1, amber DRAFT, Last updated from data, OFF or ON text, YouTube only after a tap, no tool line while the tool is empty', async ({ page }) => {
    await page.goto('/cookies.html');
    const main = page.locator('main');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Cookie policy');
    await expect(main.locator('.notice.legal-draft .notice-label')).toHaveText('Draft');
    await expect(main).toContainText('Last updated 5 December 2026');
    await expect(main).toContainText(YT);
    await expect(main.locator('form, input')).toHaveCount(0);
    const text = await main.innerText();
    expect(text).not.toMatch(/We use .+ to count them/); // analytics tool: empty → hidden (docs/data-to-confirm.md)
    expect(text).not.toMatch(/\bads?\b|advertis(?!ing cookies)|Meta|Google|pixel/i);
    if (ON) {
      for (const s of ['Your cookie choice (Accept or Reject) and the date you made it, in your browser, for 6 months.', 'Visits to some pages of this website.', 'Taps on the Call and WhatsApp buttons.', 'We never send health details.', 'Use Cookie settings at the bottom of any page']) await expect(main).toContainText(s);
      await expect(main).not.toContainText('does not measure your visits');
    } else {
      await expect(main).toContainText('This website uses no tracking or advertising cookies, and it does not measure your visits.');
      expect(text).not.toMatch(MEASURE);
    }
  });

  test('privacy "This website": OFF = no cookies or tracking + YouTube line; ON = only after Accept (no link to the cookie policy while it has no live version)', async ({ page }) => {
    await page.goto('/privacy.html');
    const h2 = page.locator('main h2', { hasText: 'This website' });
    await expect(h2).toHaveCount(1);
    // the section = everything between this h2 and the next
    const section = await h2.evaluate((el) => {
      const out: string[] = []; const links: string[] = [];
      for (let n = el.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) {
        out.push((n as HTMLElement).innerText);
        n.querySelectorAll('a').forEach((a) => links.push(a.getAttribute('href')!));
      }
      return { text: out.join('\n'), links };
    });
    expect(section.text).toContain(YT);
    if (ON) {
      expect(section.text).toContain('only after you choose Accept in the cookie banner, and it never sends health details.');
      // the cookie policy has no live version (8 Dec 2026): it is built in this preview build, but no page links to it
      expect(section.links).toEqual([]);
      expect(section.text).not.toContain('uses no cookies or tracking');
    } else {
      expect(section.text).toContain('This website has no forms, and it uses no cookies or tracking.');
      expect(section.text).not.toMatch(MEASURE);
    }
  });

  test('claims list: every cookie / privacy / banner sentence of this build is on a page; the other state\'s sentences are not', async () => {
    const { claimPages, CLAIMS } = await import('../scripts/claims-to-review.mjs');
    const where: Map<string, string[]> = claimPages(DIST, ON ? 'on' : 'off');
    expect([...where].filter(([, l]) => l.length === 0).map(([t]) => t)).toEqual([]);
    const other = (CLAIMS as { text: string; when?: string }[]).filter((c) => c.when === (ON ? 'off' : 'on')).map((c) => c.text);
    expect(other.length).toBeGreaterThan(0);
    const all = files().map((f) => html(f).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).join('\n');
    for (const t of other) expect(all, t).not.toContain(t);
  });

  test('data to confirm: "Analytics tool — Jithin" while the tool is empty', () => {
    const md = readFileSync(path.join(process.cwd(), 'docs/data-to-confirm.md'), 'utf8');
    expect(md).toMatch(/\| Analytics tool \(cookie policy; shown only when the tracking switch is ON\) \| — \| empty \| Jithin \|/);
  });
});
