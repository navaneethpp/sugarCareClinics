import { test, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import path from 'node:path';

// Phone action bar (Jithin, 4 Dec 2026, "mobile responsiveness is bad"): on phones (≤ 768 px) a fixed bottom bar with
// two equal buttons — "Call 799 4884 799" (purple) and "WhatsApp" (green) — replaces the floating WhatsApp button.
// The page ends with room for the bar, so after scrolling to the end nothing interactive is under it.
// Desktop (> 768 px) keeps the floating button. Normal build: every page in dist/. People preview build: every profile.
const PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';
test.skip(process.env.INCLUDE_GALLERY === '1', 'gallery build: not a site page');

const DIST = path.join(process.cwd(), PREVIEW ? 'dist-preview' : 'dist');
function html(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? html(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
}
const PAGES = html(DIST)
  .filter((f) => !PREVIEW || /^(doctors|dietitians)\//.test(f))
  .map((f) => (f === 'index.html' ? '/' : `/${f}`))
  .sort();
const PHONES = [360, 390];

/** scroll to the very end; list every visible link / button / field under the bar */
async function underBarAtEnd(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const bar = document.querySelector<HTMLElement>('.action-bar')!;
    const b = bar.getBoundingClientRect();
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('a[href], button, summary, [role="button"], input, select, textarea')) {
      if (bar.contains(el) || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      for (const r of el.getClientRects()) {
        if (r.width > 0 && r.height > 0 && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right) {
          out.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40));
        }
      }
    }
    return out;
  });
}

test.describe('phones', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'phone widths are set per test in the phone project'));

  test('the sweep covers the whole build', () => {
    expect(PAGES.length).toBeGreaterThanOrEqual(PREVIEW ? 20 : 19);
  });

  for (const url of PAGES) {
    test(`${url}: bar shows, floating button does not, and nothing interactive is under the bar at the end (360, 390)`, async ({ page }) => {
      for (const width of PHONES) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        await expect(page.locator('.action-bar'), `${url} @${width}`).toBeVisible();
        await expect(page.locator('a.wa-float'), `${url} @${width}`).toBeHidden();
        expect(await underBarAtEnd(page), `${url} @${width}`).toEqual([]);
      }
    });
  }

  test('bar: two equal buttons, 56 px tall, right links, safe area, keyboard order', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    for (const width of [320, ...PHONES]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/clinics.html');
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready); // measure in the real font, not the fallback
      const call = page.locator('.action-bar a.ab-call');
      const wa = page.locator('.action-bar a.ab-wa');
      await expect(call).toHaveAttribute('href', 'tel:+917994884799');
      await expect(call).toHaveText('Call 799 4884 799');
      await expect(wa).toHaveAttribute('href', 'https://wa.me/919292025379');
      await expect(wa).toHaveText('WhatsApp');
      const c = (await call.boundingBox())!;
      const w = (await wa.boundingBox())!;
      expect(c.height, `@${width}`).toBeGreaterThanOrEqual(56);
      expect(w.height, `@${width}`).toBeGreaterThanOrEqual(56);
      expect(Math.abs(c.width - w.width), `equal widths @${width}`).toBeLessThanOrEqual(1);
      const bar = (await page.locator('.action-bar').boundingBox())!;
      expect(Math.abs(bar.y + bar.height - 800), `bar sits on the bottom edge @${width}`).toBeLessThanOrEqual(1);
      expect(Math.abs(c.y + c.height - 792), `buttons end 8 px above the edge @${width}`).toBeLessThanOrEqual(1);
      // --ab-h (the page's bottom room and scroll padding) is the bar's real height (Chromium's safe-area inset is 0)
      const abH = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ab-h')));
      expect(Math.abs(bar.height - abH), `--ab-h = bar height @${width}`).toBeLessThanOrEqual(0.5);
      // label never cut; one line from 360 up (at 320 "Call" may sit above the number, inside the same 56 px)
      for (const l of [call, wa]) {
        const r = await l.evaluate((el) => {
          // the label span is a flex item (one box), so count its lines by height
          const s = el.querySelector<HTMLElement>(':scope > span')!;
          return { fits: el.scrollWidth <= el.clientWidth && s.scrollWidth <= s.clientWidth, lines: Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight)) };
        });
        expect(r.fits, `label fits @${width}`).toBe(true);
        if (width >= 360) expect(r.lines, `one line @${width}`).toBe(1);
      }
      await expect(call).toHaveCSS('background-color', 'rgb(74, 47, 160)'); // --sc-purple
      await expect(wa).toHaveCSS('background-color', 'rgb(37, 211, 102)'); // WhatsApp green, as the float
    }
    // the iPhone home bar: the bar pads by the safe area, which needs viewport-fit=cover
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
    const css = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((r) => r.cssText).join('\n'));
    expect(css).toMatch(/\.action-bar[^{]*\{[^}]*safe-area-inset-bottom/);
    // keyboard: the bar is the last stop after the footer
    const lastFooterLink = page.locator('footer a').last();
    await lastFooterLink.focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.action-bar a.ab-call')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.action-bar a.ab-wa')).toBeFocused();
  });

  test('bar hides while the phone menu is open and comes back when it closes', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    await page.goto('/');
    const bar = page.locator('.action-bar');
    await expect(bar).toBeVisible();
    await page.locator('button.menu-btn').tap();
    await expect(page.locator('#menu-panel')).toBeVisible();
    await expect(bar).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.locator('#menu-panel')).toBeHidden();
    await expect(bar).toBeVisible();
  });
});

test('desktop (> 768 px): floating button, no bar', async ({ page }, info) => {
  test.skip(PREVIEW || info.project.name !== 'desktop-1440', 'desktop only');
  await page.goto('/');
  await expect(page.locator('.action-bar')).toBeHidden();
  await expect(page.locator('a.wa-float')).toBeVisible();
  await page.setViewportSize({ width: 769, height: 900 });
  await expect(page.locator('.action-bar')).toBeHidden();
  await page.setViewportSize({ width: 768, height: 900 });
  await expect(page.locator('.action-bar')).toBeVisible();
  await expect(page.locator('a.wa-float')).toBeHidden();
});
