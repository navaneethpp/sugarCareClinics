import { test, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import path from 'node:path';

// Floating WhatsApp button (Jithin, 4 Dec 2026): it must never sit over a button or link where it rests — and
// (follow-up, 4 Dec) never over text: the last line of every page and any button stay fully visible.
// Desktop only (> 768 px): phones have the bottom action bar instead (tests/action-bar.spec.ts).
// Every built page at 1440 is scrolled from top to bottom in quarter-screen steps; at each stop, if the
// button is showing, no visible link / button / summary / field may be under it. It must also show at the end of
// every page (so "always hidden" cannot pass). Normal build: every page in dist/. People preview build
// (PREVIEW_ALL_PEOPLE=1): every doctor and dietitian profile in dist-preview/ (e.g. "Book at Padinjarangadi").
const PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';
test.skip(process.env.INCLUDE_GALLERY === '1', 'gallery build: not a site page');
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'desktop only: phones have the action bar'));

const DIST = path.join(process.cwd(), PREVIEW ? 'dist-preview' : 'dist');
function html(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? html(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
}
const PAGES = html(DIST)
  .filter((f) => !PREVIEW || /^(doctors|dietitians)\//.test(f))
  .map((f) => (f === 'index.html' ? '/' : `/${f}`))
  .sort();

/** scroll the whole page; list every link/button under the showing float, and whether it shows at the end */
async function sweep(page: Page): Promise<{ covered: string[]; shownAtEnd: boolean; stops: number }> {
  return page.evaluate(async () => {
    const fab = document.querySelector<HTMLElement>('a.wa-float')!;
    const frames = (n: number) => new Promise<void>((r) => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); f(); });
    const SEL = 'a[href], button, summary, [role="button"], input, select, textarea';
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const step = Math.max(40, Math.round(innerHeight / 4));
    const ys: number[] = [];
    for (let y = 0; y < max; y += step) ys.push(y);
    ys.push(max);
    const covered = new Set<string>();
    let shownAtEnd = false;
    for (const y of ys) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await frames(4);
      const cs = getComputedStyle(fab);
      const shown = cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0;
      if (y === max) shownAtEnd = shown;
      if (!shown) continue;
      const f = fab.getBoundingClientRect();
      const hit = (r: DOMRect) => r.width > 0 && r.height > 0 && r.right > f.left && r.left < f.right && r.bottom > f.top && r.top < f.bottom;
      // text (follow-up 4 Dec: "it must never cover text"): every visible line of text, measured as a Range
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const el = n.parentElement;
        if (!el || !n.textContent!.trim() || fab.contains(el) || el.closest('script, style, .sr-only, .skip-link')) continue;
        if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        if ([...rg.getClientRects()].some(hit)) covered.add(`text "${n.textContent!.trim().replace(/\s+/g, ' ').slice(0, 40)}" at scroll ${y}`);
      }
      for (const el of document.querySelectorAll<HTMLElement>(SEL)) {
        if (el === fab || fab.contains(el) || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        for (const r of el.getClientRects()) {
          if (r.width > 0 && r.height > 0 && r.right > f.left && r.left < f.right && r.bottom > f.top && r.top < f.bottom) {
            covered.add(`"${(el.innerText || el.getAttribute('aria-label') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40)}" at scroll ${y}`);
          }
        }
      }
    }
    return { covered: [...covered], shownAtEnd, stops: ys.length };
  });
}

test('the sweep covers the whole build (a stale or empty build cannot pass with few pages)', () => {
  expect(PAGES.length).toBeGreaterThanOrEqual(PREVIEW ? 20 : 19);
});

test('stepped aside, the button stays in the keyboard order and shows when it gets focus', async ({ page }) => {
  test.skip(PREVIEW, 'once is enough');
  // a narrow desktop window (the floating button is used above 768 px): the clinics list puts buttons under its spot
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/clinics.html');
  await page.waitForLoadState('networkidle');
  // scroll down the clinics list (all buttons) until a button is under the floating button's spot
  const away = await page.evaluate(async () => {
    const fab = document.querySelector('a.wa-float')!;
    const frames = (n: number) => new Promise<void>((r) => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); f(); });
    for (let y = 0; y < document.documentElement.scrollHeight; y += 40) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await frames(4);
      if (fab.classList.contains('wa-away')) return y;
    }
    return -1;
  });
  expect(away, 'some scroll position puts a button under the spot').toBeGreaterThanOrEqual(0);
  const fab = page.locator('a.wa-float');
  await expect(fab).toHaveCSS('opacity', '0');
  await expect(fab).toHaveCSS('pointer-events', 'none'); // a tap there reaches the card's own button
  await fab.focus();
  await expect(fab).toBeFocused();
  await expect(fab).toHaveCSS('opacity', '1');
  // a check while it has focus (e.g. the page scrolls) keeps it shown ...
  await page.evaluate(() => new Promise<void>((r) => { dispatchEvent(new Event('scroll')); requestAnimationFrame(() => requestAnimationFrame(() => r())); }));
  await expect(fab).not.toHaveClass(/wa-away/);
  // ... and when focus leaves, it steps aside again at once (not only on the next scroll)
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(fab).toHaveCSS('opacity', '0'); // steps aside again as soon as focus leaves
});

test('text whose parent has no box (display: contents) still moves the button; text only for screen readers does not', async ({ page }) => {
  test.skip(PREVIEW, 'once is enough');
  await page.goto('/404.html');
  const fab = page.locator('a.wa-float');
  const place = (html: string) => page.evaluate((h) => new Promise<boolean>((r) => {
    document.getElementById('zz-probe')?.remove();
    const f = document.querySelector('a.wa-float')!.getBoundingClientRect();
    const d = document.createElement('div');
    d.id = 'zz-probe';
    // only the probe and the button are seen: the page itself is hidden (visibility), so nothing else is "under"
    document.body.style.visibility = 'hidden';
    (document.querySelector('a.wa-float') as HTMLElement).style.visibility = 'visible';
    d.style.cssText = `position:fixed;left:${f.left}px;top:${f.top + 10}px;width:${f.width}px;z-index:1;visibility:visible`;
    d.innerHTML = h;
    document.body.append(d);
    dispatchEvent(new Event('scroll'));
    requestAnimationFrame(() => requestAnimationFrame(() => r(document.querySelector('a.wa-float')!.classList.contains('wa-away'))));
  }), html);
  expect(await place(''), 'nothing under the button to start with').toBe(false);
  expect(await place('<span style="display:contents">Made-up sample text under the button</span>'), 'display: contents text').toBe(true);
  expect(await place('<span class="sr-only">Made-up screen-reader text</span>'), '.sr-only text').toBe(false);
  await expect(fab).not.toHaveClass(/wa-away/);
});

// 1440 desktop and a phone held sideways (844 × 390: no bottom bar there, Jithin 4 Dec — the float stays)
for (const url of PAGES) {
  test(`${url}: the floating WhatsApp button never covers text, a button or a link (1440 and 844 × 390)`, async ({ page }) => {
    for (const [w, h] of [[1440, 900], [844, 390]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const r = await sweep(page);
      expect(r.covered, `${url} @${w}×${h} (${r.stops} stops)`).toEqual([]);
      expect(r.shownAtEnd, `${url} @${w}×${h}: the button shows at the end of the page`).toBe(true);
    }
  });
}
