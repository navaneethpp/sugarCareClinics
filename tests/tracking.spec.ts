import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { PAGE_TYPES } from '../src/lib/track-events';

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

test.describe('tap hooks (every build)', () => {
  once();
  test('every Call and WhatsApp link carries data-track, data-clinic and data-page-type', () => {
    const bad: string[] = [];
    let n = 0;
    for (const f of files()) {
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

  test('clinic cards and clinic pages name their clinic; health-topic pages say only "health-topic"', () => {
    const clinic = html('calicut.html');
    expect(clinic).toMatch(/href="tel:[^"]*"[^>]*data-clinic="calicut"/);
    expect(clinic).toMatch(/href="https:\/\/wa\.me\/[^"]*"[^>]*data-clinic="calicut"/);
    expect(clinic).toMatch(/data-page-type="clinic"/);
    expect(html('weight-care.html')).not.toMatch(/data-page-type="(?!health-topic")/);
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
    await tapFirst(page, 'main a[data-track="call"]');
    await tapFirst(page, 'main a[data-track="whatsapp"]');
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
    for (const b of await banner(page).locator('button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44);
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
    expect(await events(page)).toEqual([{ event: 'call_tap', clinic: 'site', pageType: 'health-topic' }]);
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
