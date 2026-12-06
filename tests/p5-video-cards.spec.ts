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


// ---------- A5: one frame on a small video card ----------
test.describe('A5: a small video card has one frame, not two', () => {
  test('the card has one 1px border; no outline, shadow or frame drawn inside the poster', async ({ page }) => {
    await stub(page);
    await page.goto('/');
    const card = page.locator('.short .yt-box').first();
    await card.scrollIntoViewIfNeeded();
    const r = await card.evaluate(async (box) => {
      const s = (el: Element) => getComputedStyle(el);
      const img = box.querySelector('img')!;
      // sample the poster image itself: walk a row across it at 15% height (clear of the title and the play button) and count colour changes
      await img.decode();
      const c = document.createElement('canvas'); c.width = 720; c.height = 1280;
      const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 720, 1280);
      const row = g.getImageData(0, Math.round(1280 * 0.15), 720, 1).data;
      const colours = new Set<string>();
      for (let x = 0; x < 720; x++) colours.add(`${row[x * 4]},${row[x * 4 + 1]},${row[x * 4 + 2]},${row[x * 4 + 3]}`);
      const edge = (el: Element) => ({ border: parseFloat(s(el).borderTopWidth) + parseFloat(s(el).borderLeftWidth), outline: s(el).outlineStyle !== 'none' && parseFloat(s(el).outlineWidth) > 0, shadow: s(el).boxShadow !== 'none' });
      return { box: edge(box), button: edge(box.querySelector('button')!), img: edge(img), colours: colours.size };
    });
    // border = top + left widths: the card's one frame is 1px on each side
    expect(r.box, 'card edge: one 1px border').toEqual({ border: 2, outline: false, shadow: false });
    expect(r.button, 'button edge').toEqual({ border: 0, outline: false, shadow: false });
    expect(r.img, 'poster edge').toEqual({ border: 0, outline: false, shadow: false });
    expect(r.colours, 'colours along a row of the poster (one flat fill = one)').toBe(1);
  });
});
