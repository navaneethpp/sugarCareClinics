import { test, expect, type Page } from '@playwright/test';

// FIX-2 Task 5: the small fixes from the FIX-1 review. Normal build; layout measured in the browser.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal or draft build only');

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'each test sets its own viewport: run once'); });

const rects = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY, w: r.width, h: r.height }; }));

// ---- home › "Modern medicine, backed by evidence": 3 cards, demo v16 (.tiles = auto-fit, so 3 tiles sit in one row) ----
test.describe('home › evidence cards fill the row (no empty slot)', () => {
  for (const width of [1440, 1024, 900, 768, 390]) {
    test(`at ${width}: no card is alone with an empty slot beside it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const cards = await rects(page, '#home-evidence .tiles > li');
      expect(cards).toHaveLength(3);
      const grid = (await rects(page, '#home-evidence .tiles'))[0];
      const rows = new Map<number, typeof cards>();
      for (const c of cards) { const k = Math.round(c.t); rows.set(k, [...(rows.get(k) ?? []), c]); }
      // every row of cards reaches both edges of the grid: nothing is left empty on a row
      for (const row of rows.values()) {
        const left = Math.min(...row.map((c) => c.l)), right = Math.max(...row.map((c) => c.r));
        expect(Math.abs(left - grid.l), `row left edge @${width}`).toBeLessThan(2);
        expect(Math.abs(right - grid.r), `row right edge @${width}: an empty slot`).toBeLessThan(2);
      }
      if (width >= 900) expect(rows.size, `3 across @${width}`).toBe(1);
      if (width < 600) expect(rows.size, `stacked @${width}`).toBe(3);
    });
  }

  test('the other tile grids on the site keep their columns (what we treat has 7 tiles: not changed)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    const tops = new Set((await rects(page, '#home-tests .tiles > li')).map((c) => Math.round(c.t)));
    expect(tops.size, 'the 4 "Tests, treatment" tiles stay 4 across').toBe(1);
  });
});

// ---- HbA1c post › the video card ----
test.describe('blog › video card is the width of the text, 16:9', () => {
  for (const [width, height] of [[390, 844], [1440, 900]] as const) {
    test(`at ${width}: the card has the text column's width and a 16:9 frame`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/blog/hba1c.html');
      const box = (await rects(page, '.post-video .yt-box'))[0];
      const col = (await rects(page, '.post-body'))[0];
      expect(Math.abs(box.w - col.w), 'same width as the text column').toBeLessThan(2);
      expect(Math.abs(box.w / box.h - 16 / 9), '16:9').toBeLessThan(0.02);
      // no tall empty purple area: the frame is never taller than the text column is wide
      expect(box.h).toBeLessThan(col.w);
      await expect(page.locator('.post-video button.yt')).toHaveAccessibleName(/^Play video: /);
    });
  }

  test('every video block on every post uses the same frame (one rule for all posts)', async ({ page }) => {
    for (const slug of ['hba1c', 'matta-rice', 'diabetes-bp-kidneys', 'gulf-parents']) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/blog/${slug}.html`);
      const boxes = await rects(page, '.post-body .yt-box');
      const col = (await rects(page, '.post-body'))[0];
      for (const b of boxes) {
        expect(Math.abs(b.w - col.w), `${slug} width`).toBeLessThan(2);
        expect(Math.abs(b.w / b.h - 16 / 9), `${slug} 16:9`).toBeLessThan(0.02);
      }
    }
  });
});

// ---- phone bottom bar: never covers content ----
test.describe('phone bottom bar never covers content (390)', () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 390, height: 844 }); });
  const pages = ['/', '/blog/hba1c.html', '/clinics.html', '/programmes.html', '/our-story.html', '/privacy.html'];

  for (const p of pages) {
    test(`${p}: scrolled to the end, the last content sits fully above the bar`, async ({ page }) => {
      await page.goto(p);
      const bar = (await rects(page, '.action-bar'))[0];
      expect(bar.h).toBeGreaterThan(50);
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const last = await page.evaluate(() => {
        // the lowest visible thing in the footer (text, link or rule)
        const els = [...document.querySelectorAll<HTMLElement>('.site-footer *')].filter((e) => e.getBoundingClientRect().height > 0 && !e.closest('.action-bar'));
        return Math.max(...els.map((e) => e.getBoundingClientRect().bottom));
      });
      const barTop = await page.evaluate(() => document.querySelector('.action-bar')!.getBoundingClientRect().top);
      expect(last, 'last footer content bottom vs bar top').toBeLessThanOrEqual(barTop + 0.5);
      // the document is long enough: padding at the end is at least the bar's height
      const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.site-footer')!).paddingBottom));
      expect(pad).toBeGreaterThanOrEqual(bar.h);
    });
  }

  test('a video play button and the last link can be scrolled fully above the bar (scroll-padding keeps them clear)', async ({ page }) => {
    await page.goto('/');
    const barTop = async () => page.evaluate(() => document.querySelector('.action-bar')!.getBoundingClientRect().top);
    for (const sel of ['button.yt >> nth=0', 'button.yt >> nth=-1', '.site-footer a >> nth=-1']) {
      const el = page.locator(sel);
      await el.evaluate((e) => e.scrollIntoView({ block: 'end' }));
      const b = await el.boundingBox();
      expect(b!.y + b!.height, `${sel} bottom vs bar`).toBeLessThanOrEqual((await barTop()) + 0.5);
    }
  });

  test('the HbA1c video play button, scrolled into view, is tappable (not under the bar)', async ({ page }) => {
    await page.goto('/blog/hba1c.html');
    const btn = page.locator('.post-video button.yt');
    await btn.scrollIntoViewIfNeeded();
    await btn.evaluate((e) => e.scrollIntoView({ block: 'end' }));
    const b = await btn.boundingBox();
    const barTop = await page.evaluate(() => document.querySelector('.action-bar')!.getBoundingClientRect().top);
    expect(b!.y + b!.height).toBeLessThanOrEqual(barTop + 0.5);
    // the centre of the button is what a thumb hits: it must be the button, not the bar
    const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button.yt') !== null, { x: b!.x + b!.width / 2, y: b!.y + b!.height / 2 });
    expect(hit).toBe(true);
  });
});
