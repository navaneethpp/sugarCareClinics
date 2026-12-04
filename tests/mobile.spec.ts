import { test, expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import path from 'node:path';

// Phone check (Jithin, 4 Dec 2026, "mobile responsiveness is bad"): every built page at 360, 375, 390, 414 and 430 px
// portrait and 390 landscape (844 × 390). The issue list with fixes is docs/reports/PHASE_2_MOBILE.md.
// body has overflow-x: clip, so a too-wide element does not always make the page scroll sideways — it gets cut off
// instead. So "no sideways scroll" checks both: the page is not wider than the screen, AND no visible element sticks
// out past the screen edge (apart from rows that scroll sideways on purpose, e.g. the home WhatsApp chats).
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
const SIZES = [
  { name: '360', width: 360, height: 780 },
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '414', width: 414, height: 896 },
  { name: '430', width: 430, height: 932 },
  { name: '390 landscape', width: 844, height: 390 },
];

/** page wider than the screen, or any visible element sticking out past either edge */
async function sideways(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out: string[] = [];
    const wide = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W;
    if (wide > 0) out.push(`page is ${wide}px wider than the screen`);
    const inScroller = (el: Element) => {
      for (let e = el.parentElement; e; e = e.parentElement) {
        const o = getComputedStyle(e).overflowX;
        if (o === 'auto' || o === 'scroll') return true;
      }
      return false;
    };
    for (const el of document.querySelectorAll<HTMLElement>('header *, main *, footer *, .action-bar *')) {
      if (el.closest('.sr-only, .skip-link, dialog:not([open])')) continue;
      if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || inScroller(el)) continue;
      if (r.right > W + 1 || r.left < -1) {
        out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent ?? '').trim().slice(0, 30)}" spans ${Math.round(r.left)}…${Math.round(r.right)} of ${W}`);
        if (out.length > 8) break;
      }
    }
    return out;
  });
}

test.describe('phones', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'phone sizes are set per test in the phone project'));

  test('the sweep covers the whole build', () => {
    expect(PAGES.length).toBeGreaterThanOrEqual(PREVIEW ? 20 : 19);
  });

  for (const url of PAGES) {
    test(`${url}: no sideways scroll and nothing sticks out at 360, 375, 390, 414, 430 and 390 landscape (+ 320)`, async ({ page }) => {
      // 320: older small phones, or any phone with a large display size — not in Jithin's list, checked as well
      for (const s of [{ name: '320', width: 320, height: 640 }, ...SIZES]) {
        await page.setViewportSize({ width: s.width, height: s.height });
        await page.goto(url);
        await page.waitForLoadState('networkidle');
        expect(await sideways(page), `${url} @${s.name}`).toEqual([]);
      }
    });
  }

  test('no big empty gap between the header and the first content (phones and landscape)', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    for (const s of [SIZES[0], SIZES[4], SIZES[5]]) {
      await page.setViewportSize({ width: s.width, height: s.height });
      for (const url of PAGES) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        const gap = await page.evaluate(() => {
          const header = document.querySelector('header.site-header')!.getBoundingClientRect();
          const first = [...document.querySelectorAll<HTMLElement>('main nav, main hr, main h1, main p, main .eyebrow')]
            .find((e) => e.checkVisibility())!;
          return Math.round(first.getBoundingClientRect().top - header.bottom);
        });
        expect(gap, `${url} @${s.name}`).toBeLessThanOrEqual(40);
      }
    }
  });

  test('page title (H1) is phone-sized and fits the screen at 360–430 and in landscape', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    for (const s of SIZES) {
      const max = s.width > 600 ? 44 : 36; // landscape 844 × 390: page-title size (42px), not hero size (56px)
      await page.setViewportSize({ width: s.width, height: s.height });
      for (const url of PAGES) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        const h1 = await page.locator('main h1').first().evaluate((el) => ({
          size: parseFloat(getComputedStyle(el).fontSize),
          // the text itself (a Range), not the block box, ends inside the content edge
          fits: el.scrollWidth <= el.clientWidth && (() => {
            const r = document.createRange(); r.selectNodeContents(el);
            return Math.max(...[...r.getClientRects()].map((x) => x.right)) <= el.getBoundingClientRect().right + 1;
          })(),
        }));
        expect(h1.size, `${url} @${s.name}`).toBeLessThanOrEqual(max);
        expect(h1.fits, `${url} @${s.name}`).toBe(true);
      }
    }
  });

  test('clinic card buttons: equal widths side by side, full width when alone on a line, labels never cut', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    // + 540: at 500–640 px the card is wide enough for Call + WhatsApp side by side (the two-column case)
    for (const s of [...SIZES, { name: '540', width: 540, height: 720 }]) {
      await page.setViewportSize({ width: s.width, height: s.height });
      for (const url of ['/', '/clinics.html']) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          for (const row of document.querySelectorAll<HTMLElement>('.cc-acts')) {
            const rowBox = row.getBoundingClientRect();
            const btns = [...row.querySelectorAll<HTMLElement>(':scope > a, :scope > button')];
            const lines = new Map<number, DOMRect[]>();
            for (const b of btns) {
              if (b.scrollWidth > b.clientWidth) out.push(`label cut: ${b.textContent?.trim()}`);
              const r = b.getBoundingClientRect();
              lines.set(Math.round(r.top), [...(lines.get(Math.round(r.top)) ?? []), r]);
            }
            for (const rs of lines.values()) {
              const ws = rs.map((r) => Math.round(r.width));
              if (rs.length === 1 && Math.abs(ws[0] - rowBox.width) > 1) out.push(`alone but not full width: ${ws[0]} of ${Math.round(rowBox.width)}`);
              if (Math.max(...ws) - Math.min(...ws) > 1) out.push(`uneven: ${ws.join('/')}`);
            }
          }
          return [...new Set(out)];
        });
        expect(bad, `${url} @${s.name}`).toEqual([]);
      }
    }
  });

  test('footer legal links get the full width on phones (no needless wrapping)', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/clinics.html');
    const wrapped = await page.locator('.site-footer .fcol-legal li a').evaluateAll((as) =>
      as.filter((a) => { const r = document.createRange(); r.selectNodeContents(a); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })
        .map((a) => a.textContent?.trim()));
    expect(await page.locator('.site-footer .fcol-legal li a').count()).toBeGreaterThan(5);
    expect(wrapped).toEqual([]);
  });
});
