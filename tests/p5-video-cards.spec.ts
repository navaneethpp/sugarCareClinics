import { test, expect, type Page } from '@playwright/test';
import { videoSets } from '../src/data/videos';

// Phase 5 Part A, small video cards (normal build): A1 play buttons line up, A5 one frame.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES, 'normal build only');

const stub = (page: Page) => page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));

// ---------- A1: play buttons sit at one fixed spot (the card centre) on every small card ----------
test.describe('A1: small video cards — the play button is at the card centre on every card, the title sits 12px above it', () => {
  const rows = [['/', videoSets.home.shorts.length], ['/metabolic-check.html', videoSets.metabolicCheck.length]] as const;
  for (const [url, count] of rows) {
    test(`${url}: play-button centre y is the same (±1px) on all ${count} cards, and is the card's centre; gap to the title is 12px; the title stays inside the card`, async ({ page }, info) => {
      await stub(page);
      await page.goto(url);
      const cards = page.locator('.short .yt-box');
      await expect(cards).toHaveCount(count);
      const m = await cards.evaluateAll((boxes) => boxes.map((box) => {
        const r = (el: Element) => el.getBoundingClientRect();
        const b = r(box), t = r(box.querySelector('.yt-title')!), p = r(box.querySelector('.yt-play')!);
        return { cardTop: b.top, cardH: b.height, playCentre: p.top + p.height / 2 - b.top, gap: p.top - t.bottom, titleTop: t.top - b.top, lines: Math.round(t.height / parseFloat(getComputedStyle(box.querySelector('.yt-title')!).lineHeight)) };
      }));
      const label = `${url} (${info.project.name})`;
      for (const [i, c] of m.entries()) {
        expect(Math.abs(c.playCentre - m[0].playCentre), `${label} card ${i}: play button centre vs card 0`).toBeLessThanOrEqual(1);
        expect(Math.abs(c.playCentre - c.cardH / 2), `${label} card ${i}: play button centre vs card centre`).toBeLessThanOrEqual(1);
        expect(Math.abs(c.gap - 12), `${label} card ${i}: gap title → play button`).toBeLessThanOrEqual(1);
        expect(c.titleTop, `${label} card ${i}: title (${c.lines} lines) stays inside the card`).toBeGreaterThanOrEqual(0);
      }
      expect(new Set(m.map((c) => Math.round(c.cardTop))).size, 'cards of one row share a top').toBe(1);
      // the test must meet titles of different length, or it proves nothing about alignment (the wide cards of the
      // Metabolic Health Check row at 1440 fit every title on one line, so only the other three rows must show a difference)
      if (!(url === '/metabolic-check.html' && info.project.name === 'desktop-1440')) expect(new Set(m.map((c) => c.lines)).size, `${label}: titles of different line counts`).toBeGreaterThan(1);
    });
  }
});

