import { test, expect, type Page } from '@playwright/test';
import { distDir } from './helpers/dist';
import { readdirSync } from 'node:fs';
import path from 'node:path';

// Phone check (Jithin, 4 Dec 2026, "mobile responsiveness is bad"): every built page at 360, 375, 390, 414 and 430 px
// portrait and 390 landscape (844 × 390). The issue list with fixes is docs/reports/PHASE_2_MOBILE.md.
// body has overflow-x: clip, so a too-wide element does not always make the page scroll sideways — it gets cut off
// instead. So "no sideways scroll" checks both: the page is not wider than the screen, AND no visible element sticks
// out past the screen edge (apart from rows that scroll sideways on purpose, e.g. the home WhatsApp chats).
const PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';
test.skip(process.env.INCLUDE_GALLERY === '1', 'gallery build: not a site page');

const DIST = distDir(PREVIEW);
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
    test.setTimeout(120_000); // every page × several sizes in one test: ~25 s alone, over 30 s under a parallel run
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
    test.setTimeout(120_000); // every page × several sizes in one test: ~25 s alone, over 30 s under a parallel run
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

  // Phase 4 (task 4.0): on /contact.html at 320 the email (301px of text) stuck out of its 280px column. An email has no
  // spaces, so it can only wrap where we allow a break. FIX-1: not "anywhere" (that broke "…clinics.c" / "om") but at the
  // <wbr> before "@" and each "." (emailBreaks, src/lib/format.ts) with overflow-wrap normal; tests/fix1.spec.ts checks the
  // break points letter by letter. Every page shows an email (footer); Contact and In the news show one in main as well.
  test('email links wrap inside their column at 320, 360 and 390 (every page)', async ({ page }) => {
    test.setTimeout(120_000); // every page × several sizes in one test: ~25 s alone, over 30 s under a parallel run
    test.skip(PREVIEW, 'once is enough');
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 700 });
      for (const url of PAGES) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        const bad = await page.locator('a[href^="mailto:"]').evaluateAll((as) => as.flatMap((a) => {
          if (!(a as HTMLElement).checkVisibility()) return [];
          const W = document.documentElement.clientWidth;
          const box = a.parentElement!.getBoundingClientRect();
          const r = document.createRange(); r.selectNodeContents(a);
          const right = Math.max(...[...r.getClientRects()].map((x) => x.right));
          const wraps = getComputedStyle(a).overflowWrap === 'normal' && !!a.querySelector('wbr');
          return right > Math.min(W, box.right) + 1 || !wraps ? [`${a.textContent?.trim()} ends at ${Math.round(right)} (column ${Math.round(box.right)}, screen ${W}, overflow-wrap ${getComputedStyle(a).overflowWrap})`] : [];
        }));
        expect(bad, `${url} @${width}`).toEqual([]);
      }
    }
  });

  // clinic card buttons: one row at every width — tests/clinic-card.spec.ts (follow-up 4 Dec replaced the 2-line rule)

  test('footer legal links get the full width on phones (no needless wrapping)', async ({ page }) => {
    test.skip(PREVIEW, 'once is enough');
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/clinics.html');
    const wrapped = await page.locator('.site-footer .fcol-legal li a').evaluateAll((as) =>
      as.filter((a) => { const r = document.createRange(); r.selectNodeContents(a); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; })
        .map((a) => a.textContent?.trim()));
    expect(await page.locator('.site-footer .fcol-legal li a').count()).toBeGreaterThan(2) // Terms, Privacy, Sitemap: the 7 pages with no live version are not linked (8 Dec 2026);
    expect(wrapped).toEqual([]);
  });
});
