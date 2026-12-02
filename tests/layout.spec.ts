import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

// Phase 1 layout, menu, size, privacy, switch and placeholder checks.
// Runs against the normal build (no gallery) served by `astro preview` on 4322.

const DIST = path.join(process.cwd(), 'dist');
const SMALL_TEXT_CLASSES = ['eyebrow', 'chip-count', 'badge']; // the only places allowed below 14px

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
    await expect(book).toHaveAttribute('href', /^https:\/\/wa\.me\/919292025379\?text=/);
  });

  test('floating WhatsApp does not cover the last footer links', async ({ page }) => {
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
});

test.describe('sizes', () => {
  async function tooSmall(page: Page) {
    return page.evaluate((smallClasses) => {
      const visible = (el: Element) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' &&
          (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false;
      };
      const taps = [...document.querySelectorAll('a[href], button, summary, [role="button"], input, select, textarea')]
        .filter(visible)
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(({ el, r }) => `tap ${Math.round(r.width)}×${Math.round(r.height)}: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}"> ${((el as HTMLElement).innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40)}`);
      const allowed = (el: Element | null): boolean => {
        for (let e = el; e; e = e.parentElement) if (smallClasses.some((c) => e!.classList?.contains(c))) return true;
        return false;
      };
      const text: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !n.textContent?.trim() || !visible(el) || allowed(el)) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        if (size < 14) text.push(`text ${size}px: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}"> ${n.textContent.trim().slice(0, 40)}`);
      }
      return [...taps, ...[...new Set(text)]];
    }, SMALL_TEXT_CLASSES);
  }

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
  test('flags OFF: no report-check link, no language toggle, no GLP-1 link in any page', () => {
    for (const url of builtPages()) {
      const file = url === '/' ? 'index.html' : url === '/no-such-page.html' ? '404.html' : url.slice(1);
      const html = readFileSync(path.join(DIST, file), 'utf8');
      expect(html, file).not.toMatch(/Check your report/i);
      expect(html, file).not.toMatch(/report-check/i);
      expect(html, file).not.toMatch(/മല|data-lang|class="lang"/);
      expect(html, file).not.toMatch(/GLP-1 care|glp1-care/i);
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
