import { test, expect, type Page } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// ICON-TILES (Navaneeth, 12 Dec 2026), behind the `uiPolish` switch (src/styles/ui-polish.css, OFF build unchanged).
// Every small icon tile (.tile-ic: Tiles.astro tiles + WeightBlock points) gets SugarCARE purple #4A2FA0 at 20 % opacity
// (rgb(74 47 160 / 0.20), #DBD5EC on the white card; follow-up 1, 12 Dec 2026: was 10 %); icon stays #4A2FA0 (--brand-fg),
// radius / size / padding / border unchanged. Light mode only (CLAUDE.md): icon vs tile ≥ 4.5:1 (measured about 6.7:1).
// Every other --lav use (the blk-lav bands, the metabolic-check box, …) stays at the 4 % brand tint.
// Runs in every ON build of `npm run test:ui-polish`: uiPolish, + homeInteractive, + all four switches (pageGradient + cardDepth:
// the cards stay solid white, so the tile result must not change).
// Breaks it catches: a wrong opacity or colour on the tile, a white / other-colour icon, a changed radius or size (layout shift),
// a missed tile page, a tint that leaks into the 4 % bands, a lost focus ring on the Weight link tile.
const ON = process.env.PREVIEW_UI_POLISH === '1';
const PG = process.env.PREVIEW_PAGE_GRADIENT === '1';
const CD = process.env.PREVIEW_CARD_DEPTH === '1';
const DIST = distDir();

const PURPLE = [74, 47, 160];
const TINT = 0.2;
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgba = (s: string) => { const n = (s.match(/[\d.]+/g) ?? []).map(Number); return { c: n.slice(0, 3), a: n.length > 3 ? n[3] : 1 }; };
const over = (fg: { c: number[]; a: number }, bg: number[]) => fg.c.map((v, i) => v * fg.a + bg[i] * (1 - fg.a));

/** the 12 pages with icon tiles and their count (Step 0: 62 tiles) — read from every page of the build, sub-folders included
 *  (blog/, doctors/, dietitians/, ml/), so a new tile page cannot be missed. No build yet (e.g. `playwright test --list`): empty. */
const TILE_PAGES = (existsSync(DIST) ? readdirSync(DIST, { recursive: true }).map(String) : []).filter((f) => f.endsWith('.html'))
  .map((f) => ({ url: '/' + f.split(path.sep).join('/').replace(/(^|\/)index\.html$/, '$1'), n: (readFileSync(path.join(DIST, f), 'utf8').match(/class="tile-ic"/g) ?? []).length }))
  .filter((p) => p.n > 0);

/** turn the ui-polish stylesheet off / on in the page: OFF gives the uiPolish-OFF values in the same page */
const polish = (page: Page, on: boolean) => page.evaluate((v) => {
  const l = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="ui-polish"]');
  if (!l) throw new Error('no ui-polish stylesheet');
  l.disabled = !v;
}, on);

type Tile = { title: string; bg: string; color: string; stroke: string; sw: string; radius: string; w: number; h: number; pad: string; border: string; svg: number; cardBg: string; cardW: number; cardH: number };
const tiles = (page: Page) => page.$$eval('.tile-ic', (els) => els.map((e) => {
  const cs = getComputedStyle(e); const sv = e.querySelector('svg')!; const ss = getComputedStyle(sv);
  const card = e.closest('.tile, .pts > li')!; const r = e.getBoundingClientRect(); const cr = card.getBoundingClientRect();
  return { title: (card.querySelector('.tile-h, .pts-h')?.textContent ?? '').trim(), bg: cs.backgroundColor, color: cs.color, stroke: ss.stroke, sw: ss.strokeWidth,
    radius: cs.borderRadius, w: r.width, h: r.height, pad: cs.padding, border: cs.border, svg: sv.getBoundingClientRect().width,
    cardBg: getComputedStyle(card).backgroundColor, cardW: cr.width, cardH: cr.height };
}));

test.describe('icon tiles (uiPolish ON)', () => {
  test.skip(!ON, 'PREVIEW_UI_POLISH=1 build only (npm run test:ui-polish)');

  test('the tile pages are the 12 of Step 0 with 62 tiles (a new tile page or a lost one fails here)', () => {
    expect(TILE_PAGES.map((p) => `${p.url} ${p.n}`).sort()).toEqual([
      '/ 19', '/areekode.html 3', '/calicut.html 3', '/chemmad.html 3', '/edappal.html 3', '/kondotty.html 3', '/online-consultation.html 3',
      '/padinjarangadi.html 3', '/punnayurkulam.html 3', '/tirur.html 3', '/weight-care.html 5', '/what-we-treat.html 11']);
  });

  for (const { url, n } of TILE_PAGES) {
    test(`${url}: each of the ${n} tiles is #4A2FA0 at 20 % on its white card, icon #4A2FA0, radius / size unchanged, contrast ≥ 4.5:1`, async ({ page }, info) => {
      await page.goto(url);
      await polish(page, false);
      const off = await tiles(page);
      await polish(page, true);
      const on = await tiles(page);
      expect(on).toHaveLength(n);
      for (const [i, t] of on.entries()) {
        const o = off[i];
        const card = rgba(t.cardBg);
        expect(card, `${t.title}: card not solid white`).toEqual({ c: [255, 255, 255], a: 1 });
        const bg = rgba(t.bg);
        expect(bg.c, `${t.title}: tile colour`).toEqual(PURPLE);
        expect(bg.a, `${t.title}: tile opacity`).toBeCloseTo(TINT, 3);
        expect(rgba(t.stroke).c, `${t.title}: icon stroke`).toEqual(PURPLE);
        expect(rgba(t.color).c, `${t.title}: icon colour`).toEqual(PURPLE);
        // unchanged against uiPolish OFF: radius, stroke width, tile and icon size, padding, border, card size (no layout shift)
        expect({ radius: t.radius, sw: t.sw, w: t.w, h: t.h, svg: t.svg, pad: t.pad, border: t.border, cardW: t.cardW, cardH: t.cardH },
          `${t.title}: changed against uiPolish OFF`).toEqual({ radius: o.radius, sw: o.sw, w: o.w, h: o.h, svg: o.svg, pad: o.pad, border: o.border, cardW: o.cardW, cardH: o.cardH });
        expect(t.radius).toBe('12px');
        expect(t.w).toBe(44);
        const comp = over(bg, card.c).map(Math.round);
        expect(comp, `${t.title}: composited tile ≈ #DBD5EC`).toEqual([219, 213, 236]);
        const r = ratio(rgba(t.stroke).c, comp);
        console.log(`[icon-tile] ${info.project.name} ${url} "${t.title}": icon #4A2FA0 on rgb(${comp.join(',')}) ${r.toFixed(2)}:1 (OFF tile ${off[i].bg}: ${ratio(PURPLE, over(rgba(o.bg), card.c)).toFixed(2)}:1)`);
        expect(r, `${t.title}: icon vs tile contrast`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test('every other --lav use stays at the 4 % tint: the blk-lav band and the metabolic-check box on the home page equal their uiPolish-OFF values', async ({ page }) => {
    await page.goto('/');
    const read = () => page.evaluate(() => ({
      lav: getComputedStyle(document.documentElement).getPropertyValue('--lav').trim(),
      band: getComputedStyle(document.querySelector('section.blk-lav')!).backgroundColor,
      box: getComputedStyle(document.querySelector('.pkg-buy')!).backgroundColor,
    }));
    await polish(page, false);
    const off = await read();
    await polish(page, true);
    const on = await read();
    expect(on).toEqual(off);
    // pageGradient makes the bands see-through and the box (an IN card) solid white, cardDepth the box too (their own rules);
    // without them both are the 4 % brand tint
    if (!PG) expect(on.band).toBe('rgba(74, 47, 160, 0.04)');
    if (!PG && !CD) expect(on.box).toBe('rgba(74, 47, 160, 0.04)');
  });

  test('keyboard: the Weight link tile keeps its 2 px purple focus ring on the tile', async ({ page }) => {
    await page.goto('/what-we-treat.html');
    const link = page.locator('a.tile-link').first();
    await link.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    const ring = await link.evaluate((e) => { const cs = getComputedStyle(e); return { fv: e.matches(':focus-visible'), style: cs.outlineStyle, w: cs.outlineWidth, c: cs.outlineColor }; });
    expect(ring).toEqual({ fv: true, style: 'solid', w: '2px', c: 'rgb(74, 47, 160)' });
  });
});
