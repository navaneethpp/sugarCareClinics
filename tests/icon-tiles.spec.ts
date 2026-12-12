import { test, expect, type Page } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// ICON-TILES (Navaneeth, 12 Dec 2026), behind the `uiPolish` switch (src/styles/ui-polish.css, OFF build unchanged).
// Every small icon tile (.tile-ic: Tiles.astro tiles + WeightBlock points) matches the numbered step circles (Steps.astro:22):
// solid --sc-purple fill (#4A2FA0) with an --on-fill (white) icon (follow-up 2, 12 Dec 2026; was 10 %, then 20 % lavender with a
// purple icon). Radius / size / padding / border / stroke width unchanged. Light mode only (CLAUDE.md): white icon vs tile ≥ 4.5:1,
// tile vs its white card ≥ 3:1 (both about 9.5:1).
// Every other --lav use (the blk-lav bands, the metabolic-check box, …) stays at the 4 % brand tint.
// Runs in every ON build of `npm run test:ui-polish`: uiPolish, + homeInteractive, + all four switches (pageGradient + cardDepth:
// the cards stay solid white, so the tile result must not change).
// Breaks it catches: a see-through or other-colour tile, a purple / non-white icon, tiles that no longer match the step circles, a changed radius or size (layout shift),
// a missed tile page, a tint that leaks into the 4 % bands, a lost, clipped or covered focus ring on the Weight link tile.
const ON = process.env.PREVIEW_UI_POLISH === '1';
const PG = process.env.PREVIEW_PAGE_GRADIENT === '1';
const CD = process.env.PREVIEW_CARD_DEPTH === '1';
const DIST = distDir();

const PURPLE = [74, 47, 160];
const WHITE = [255, 255, 255];
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgba = (s: string) => { const n = (s.match(/[\d.]+/g) ?? []).map(Number); return { c: n.slice(0, 3), a: n.length > 3 ? n[3] : 1 }; };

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
    radius: cs.borderRadius, w: r.width, h: r.height, pad: cs.padding, border: `${cs.borderWidth} ${cs.borderStyle}` /* no colour: it is currentColor, and the border is 0 none */, svg: sv.getBoundingClientRect().width,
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
    test(`${url}: each of the ${n} tiles is solid #4A2FA0 with a white icon on its white card, radius / size unchanged, icon ≥ 4.5:1, tile ≥ 3:1`, async ({ page }, info) => {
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
        expect(bg, `${t.title}: tile fill (solid --sc-purple)`).toEqual({ c: PURPLE, a: 1 });
        expect(rgba(t.stroke), `${t.title}: icon stroke (--on-fill)`).toEqual({ c: WHITE, a: 1 });
        expect(rgba(t.color), `${t.title}: icon colour (--on-fill)`).toEqual({ c: WHITE, a: 1 });
        // unchanged against uiPolish OFF: radius, stroke width, tile and icon size, padding, border, card size (no layout shift)
        expect({ radius: t.radius, sw: t.sw, w: t.w, h: t.h, svg: t.svg, pad: t.pad, border: t.border, cardW: t.cardW, cardH: t.cardH },
          `${t.title}: changed against uiPolish OFF`).toEqual({ radius: o.radius, sw: o.sw, w: o.w, h: o.h, svg: o.svg, pad: o.pad, border: o.border, cardW: o.cardW, cardH: o.cardH });
        expect(t.radius).toBe('12px');
        expect(t.w).toBe(44);
        const icon = ratio(rgba(t.stroke).c, bg.c);
        const tile = ratio(bg.c, card.c);
        console.log(`[icon-tile] ${info.project.name} ${url} "${t.title}": icon rgb(${rgba(t.stroke).c.join(',')}) on tile rgb(${bg.c.join(',')}) ${icon.toFixed(2)}:1; tile on card rgb(${card.c.join(',')}) ${tile.toFixed(2)}:1 (OFF tile ${o.bg})`);
        expect(icon, `${t.title}: icon vs tile contrast`).toBeGreaterThanOrEqual(4.5);
        expect(tile, `${t.title}: tile vs card contrast`).toBeGreaterThanOrEqual(3);
      }
    });
  }

  test('home: the icon tiles use exactly the step circles\' colours (fill and mark), token for token', async ({ page }) => {
    await page.goto('/');
    const c = await page.evaluate(() => {
      const step = getComputedStyle(document.querySelector('ol.steps > li')!, '::before');
      const tile = getComputedStyle(document.querySelector('#home-treat .tile-ic')!);
      return { stepBg: step.backgroundColor, stepFg: step.color, tileBg: tile.backgroundColor, tileFg: tile.color };
    });
    expect(c.stepBg).toBe('rgb(74, 47, 160)');
    expect(c.stepFg).toBe('rgb(255, 255, 255)');
    expect({ bg: c.tileBg, fg: c.tileFg }).toEqual({ bg: c.stepBg, fg: c.stepFg });
  });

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

  test('keyboard: Tab from the top of the home page to the Weight tile — 2 px purple ring fully visible; the tile stays purple with a white icon when focused, hovered and pressed', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('#home-treat a.tile-link');
    for (let i = 0; i < 300 && !(await link.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    await page.waitForTimeout(250); // the 180 ms lift
    const ring = await link.evaluate((e) => {
      const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); const x = parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
      const box = { l: r.left - x, t: r.top - x, r: r.right + x, b: r.bottom + x };
      const clipped: string[] = [];
      for (let p = e.parentElement; p; p = p.parentElement) {
        const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible' && s.clipPath === 'none') continue;
        const q = p.getBoundingClientRect(); if (box.l < q.left || box.r > q.right || box.t < q.top || box.b > q.bottom) clipped.push(p.className);
      }
      const mx = (box.l + box.r) / 2, my = (box.t + box.b) / 2; // corners + edge midpoints (an overlay over the middle of an edge counts too)
      const pts = [[box.l + 1, box.t + 1], [box.r - 1, box.t + 1], [box.l + 1, box.b - 1], [box.r - 1, box.b - 1], [mx, box.t + 1], [mx, box.b - 1], [box.l + 1, my], [box.r - 1, my]];
      const covered = pts.filter(([px, py]) => document.elementFromPoint(px, py)?.closest('.wa-float, .action-bar, .site-header, .cookie')).length;
      return { fv: e.matches(':focus-visible'), style: cs.outlineStyle, w: cs.outlineWidth, c: cs.outlineColor,
        inView: box.l >= 0 && box.t >= 0 && box.r <= innerWidth && box.b <= innerHeight, clipped, covered };
    });
    expect(ring).toEqual({ fv: true, style: 'solid', w: '2px', c: 'rgb(74, 47, 160)', inView: true, clipped: [], covered: 0 });
    const ic = link.locator('.tile-ic');
    const look = () => ic.evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, fg: getComputedStyle(e.querySelector('svg')!).stroke }));
    const want = { bg: 'rgb(74, 47, 160)', fg: 'rgb(255, 255, 255)' };
    expect(await look(), 'focused').toEqual(want);
    if ((page.viewportSize()?.width ?? 0) >= 769) {
      await link.hover();
      expect(await look(), 'hovered').toEqual(want);
      await link.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault(), { once: true })); // stay on the page after the press
      await page.mouse.down();
      expect(await look(), 'pressed (:active)').toEqual(want);
      await page.mouse.up();
    }
  });
});
