import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { tooSmall } from './helpers/checks';

// Phase 1 layout, menu, size, privacy, switch and placeholder checks.
// Runs against the normal build (no gallery) served by `astro preview` on 4322.

const DIST = path.join(process.cwd(), 'dist');

/** Every built HTML page as a URL path ("/" for index.html, 404.html via an unknown address). */
function builtPages(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.html')) {
        const rel = path.relative(DIST, full).split(path.sep).join('/');
        out.push(rel === 'index.html' ? '/' : rel === '404.html' ? '/no-such-page.html' : `/${rel}`);
      }
    }
  };
  walk(DIST);
  return out.sort();
}

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle');
}

test.describe('layout', () => {
  test('every page: lang="en", one h1, header/nav/main/footer landmarks, light only', async ({ page }) => {
    for (const url of builtPages()) {
      await open(page, url);
      await expect(page.locator('html'), url).toHaveAttribute('lang', 'en');
      await expect(page.locator('html'), url).not.toHaveAttribute('data-theme', /.*/);
      await expect(page.locator('meta[name="color-scheme"]'), url).toHaveAttribute('content', 'light');
      await expect(page.locator('h1'), url).toHaveCount(1);
      await expect(page.locator('body > header, header.site-header').first(), url).toBeVisible();
      await expect(page.locator('footer.site-footer'), url).toBeVisible();
      await expect(page.locator('main#main'), url).toHaveCount(1);
      // the main nav exists (shown in the header at 1440, inside the menu panel at 390)
      expect(await page.locator('nav[aria-label="Main"]').count(), url).toBeGreaterThan(0);
    }
  });

  test('skip link is the first tab stop and moves focus to main', async ({ page }) => {
    await open(page, '/');
    await page.keyboard.press('Tab');
    const skip = page.locator('a.skip-link');
    await expect(skip).toBeFocused();
    await expect(skip).toHaveText('Skip to content');
    const box = await skip.boundingBox();
    expect(box && box.height >= 44 && box.width >= 44, 'focused skip link is at least 44×44').toBe(true);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    const focusedId = await page.evaluate(() => document.activeElement?.id);
    expect(focusedId).toBe('main');
  });

  test('header: logo links home, Call and Book a visit go to the right numbers', async ({ page }) => {
    await open(page, '/');
    const logo = page.locator('header .hd a.logo-link');
    await expect(logo).toHaveAttribute('href', '/');
    await expect(logo.locator('img')).toHaveAttribute('alt', 'SugarCARE Clinics');
    const h = await logo.locator('img').evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThanOrEqual(44);
    await expect(page.locator('header a.hcall')).toHaveAttribute('href', 'tel:+917994884799');
    const book = page.locator('a.btn-book').first();
    await expect(book).toHaveAttribute('href', '/clinics.html');
  });

  test('floating WhatsApp does not cover the last footer links (desktop; phones: tests/action-bar.spec.ts)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'phones have the action bar instead');
    await open(page, '/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const wa = await page.locator('a.wa-float').boundingBox();
    expect(wa).not.toBeNull();
    const overlaps = await page.locator('footer a').evaluateAll((links, waBox) => {
      const b = waBox as { x: number; y: number; width: number; height: number };
      return links
        .map((a) => ({ text: (a as HTMLElement).innerText || a.getAttribute('aria-label') || '', r: a.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.right > b.x && r.left < b.x + b.width && r.bottom > b.y && r.top < b.y + b.height)
        .map(({ text }) => text);
    }, wa);
    expect(overlaps).toEqual([]);
  });
});

test.describe('menu (phone)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'menu button is for phones'));

  test('opens and closes by tap, Escape and the close button; focus goes in and back; page does not scroll', async ({ page }) => {
    await open(page, '/');
    const btn = page.locator('button.menu-btn');
    const panel = page.locator('#menu-panel');
    const box = await btn.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await expect(btn).toHaveAttribute('aria-expanded', 'false');

    // tap
    await btn.tap();
    await expect(panel).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    await expect(panel.locator('nav[aria-label="Main"] a', { hasText: 'Clinics' })).toBeVisible();

    // Escape closes, focus returns to the menu button
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(btn).toBeFocused();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');

    // Enter opens, close button closes
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeVisible();
    await panel.locator('button.menu-close').click();
    await expect(panel).toBeHidden();
    await expect(btn).toBeFocused();

    // Space opens, browser Back closes and stays on the page
    await btn.focus();
    await page.keyboard.press('Space');
    await expect(panel).toBeVisible();
    await page.goBack();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test('following a menu link leaves no extra history entry: one Back returns to the page', async ({ page }) => {
    await open(page, '/');
    const before = await page.evaluate(() => history.length);
    await page.locator('button.menu-btn').tap();
    await page.locator('#menu-panel nav a', { hasText: 'Clinics' }).tap();
    await page.waitForURL(/clinics\.html$/);
    expect(await page.evaluate(() => history.length)).toBe(before + 1);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => history.state?.scMenu ?? null)).toBeNull();
    await expect(page.locator('#menu-panel')).toBeHidden();
  });

  test('after a menu link that does not leave the page (e.g. a link handed to an app), the menu still closes cleanly', async ({ page }) => {
    // The link target answers 204 inside the test: the page stays, as when Android hands a link to an app.
    await page.route('**/clinics.html', (r) => r.fulfill({ status: 204, body: '' }));
    await open(page, '/');
    await page.locator('button.menu-btn').tap();
    await page.locator('#menu-panel a.menu-book').tap();
    await page.waitForTimeout(800);
    await expect(page).toHaveURL(/\/$/);
    const len = await page.evaluate(() => history.length);
    for (let i = 0; i < 2; i++) {
      await page.locator('button.menu-btn').tap();
      await expect(page.locator('#menu-panel')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#menu-panel')).toBeHidden();
    }
    await expect.poll(() => page.evaluate(() => history.state?.scMenu ?? null)).toBeNull();
    // the menu re-uses one forward history entry; opening and closing never stacks more
    expect(await page.evaluate(() => history.length)).toBe(len);
  });

  test('reopening the menu right after closing it keeps it open (no late Back closes it)', async ({ page }) => {
    await open(page, '/');
    const btn = page.locator('button.menu-btn');
    for (let i = 0; i < 3; i++) {
      await btn.tap();
      await page.keyboard.press('Escape');
      await btn.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(400);
      await expect(page.locator('#menu-panel')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#menu-panel')).toBeHidden();
    }
    await page.locator('button.menu-btn').tap();
    await page.goBack();
    await expect(page.locator('#menu-panel')).toBeHidden();
    await expect(page).toHaveURL(/\/$/);
  });

  test('a tap on empty space inside the menu does not close it', async ({ page }) => {
    await open(page, '/');
    await page.locator('button.menu-btn').tap();
    await page.touchscreen.tap(200, 780);
    await expect(page.locator('#menu-panel')).toBeVisible();
  });

  test('Book a visit goes to the clinics page first (Phase 2: pick a clinic, then its WhatsApp names the town)', async ({ page }) => {
    await open(page, '/');
    await page.locator('button.menu-btn').tap();
    const book = page.locator('#menu-panel a.menu-book');
    await expect(book).toBeVisible();
    await expect(book).toHaveAttribute('href', '/clinics.html');
    await expect(book).toHaveAccessibleName('Book a visit');
  });

  test('no grey/blue tap highlight on the menu buttons; keyboard focus still shows the 2px purple ring', async ({ page }) => {
    await open(page, '/');
    const btn = page.locator('button.menu-btn');
    expect(await btn.evaluate((el) => getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color'))).toBe('rgba(0, 0, 0, 0)');
    await btn.tap();
    const close = page.locator('#menu-panel button.menu-close');
    expect(await close.evaluate((el) => getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color'))).toBe('rgba(0, 0, 0, 0)');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(close).toBeFocused();
    const ring = await close.evaluate((el) => { const s = getComputedStyle(el); return `${s.outlineStyle} ${s.outlineWidth}`; });
    expect(ring).toBe('solid 2px');
  });
});

test.describe('sizes', () => {
  test('every link/button is at least 44×44 and text is at least 14px', async ({ page }) => {
    for (const url of builtPages()) {
      await open(page, url);
      expect(await tooSmall(page), url).toEqual([]);
    }
  });

  test('same with the phone menu open', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'menu is for phones');
    await open(page, '/');
    await page.locator('button.menu-btn').tap();
    await expect(page.locator('#menu-panel')).toBeVisible();
    expect(await tooSmall(page)).toEqual([]);
  });
});

test.describe('privacy', () => {
  test('no request leaves the preview origin', async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    page.on('request', (r) => {
      const u = r.url();
      if (!u.startsWith(origin) && !u.startsWith('data:')) foreign.push(u);
    });
    for (const url of builtPages()) await open(page, url);
    if (test.info().project.name === 'mobile-390') {
      await open(page, '/');
      await page.locator('button.menu-btn').tap();
    }
    expect(foreign).toEqual([]);
  });
});

test.describe('switches and placeholders (built HTML)', () => {
  test('flags OFF: no report-check link, no language toggle, no GLP-1 link, no cookie settings link in any page', () => {
    for (const url of builtPages()) {
      const file = url === '/' ? 'index.html' : url === '/no-such-page.html' ? '404.html' : url.slice(1);
      const html = readFileSync(path.join(DIST, file), 'utf8');
      expect(html, file).not.toMatch(/Check your report/i);
      expect(html, file).not.toMatch(/report-check/i);
      // the language toggle ("മലയാളം")
      expect(html, file).not.toMatch(/മലയാളം|data-lang|class="lang"|hreflang="ml"/);
      // Malayalam switch OFF (follow-up 4 Dec): no Malayalam letter (U+0D00–U+0D7F) anywhere in an English page —
      // not in an address, not in JSON-LD, not in a hidden draft
      expect(html.match(/.{0,30}[\u0D00-\u0D7F]+.{0,30}/)?.[0] ?? null, file).toBeNull();
      expect(html, file).not.toMatch(/lang="ml"/);
      expect(html, file).not.toMatch(/GLP-1 care|glp1-care/i);
      // the Privacy page is the live site's text word for word and says "Cookie settings" in a sentence (8 Dec 2026): the check is on links and controls, so the text of <main> on that one page is left out
      expect(file === 'privacy.html' ? html.replace(/<main[\s\S]*<\/main>/, '') : html, file).not.toMatch(/Cookie settings|cookies\.html#settings/i);
    }
  });

  test('no placeholder text is visible on any built page', async ({ page }) => {
    const bad = /\bto add\b|lorem|\bTODO\b|Sample Clinic|Sample Town|Dr\. Sample/i;
    for (const url of builtPages()) {
      await open(page, url);
      const text = await page.locator('body').innerText();
      expect(text.match(bad)?.[0] ?? null, url).toBeNull();
    }
  });

  test('the gallery and design-source are never in the normal build', () => {
    expect(existsSync(path.join(DIST, 'components.html'))).toBe(false);
    const sitemap = readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8');
    expect(sitemap).not.toMatch(/components/);
    const all: string[] = [];
    const walk = (d: string) => readdirSync(d, { withFileTypes: true }).forEach((e) =>
      e.isDirectory() ? walk(path.join(d, e.name)) : all.push(e.name));
    walk(DIST);
    for (const forbidden of ['banner.jpg', 'appam-kadala-egg.jpg', 'fish-curry-veg.jpg', 'tokens-light.css', 'README.md'])
      expect(all, forbidden).not.toContain(forbidden);
  });
});

test('sticky header: solid white background (never grey over the dark footer), no see-through blur', async ({ page }) => {
  await page.goto('/clinics.html');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  const h = await page.locator('header.site-header').evaluate((el) => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, blur: cs.backdropFilter, pos: cs.position };
  });
  expect(h).toEqual({ bg: 'rgb(255, 255, 255)', blur: 'none', pos: 'sticky' });
});
