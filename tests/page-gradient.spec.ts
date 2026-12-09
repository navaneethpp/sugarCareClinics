import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { distDir } from './helpers/dist';
import { builtCss, cssRules, orangeMisuse } from './helpers/brand';
import { distManifest } from './helpers/golden';
import { IN, IN_SEL, PAGES } from './helpers/card-inventory';

// CARD-DEPTH follow-up 1 (9 Dec 2026). The `pageGradient` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build)   EVERY built file is byte-for-byte the base build's (tests/expected/dist-deead17.sha256 — the build at
//                                   64a2346 is the same, see the report); no trace of the switch
//   switch ON  (`npm run test:page-gradient`: PREVIEW_PAGE_GRADIENT=1 → dist-page-gradient/; and with all three preview switches →
//              dist-all-three/)    one fixed layer behind every page with a soft purple field (20 %) and a soft orange field (25 %) that
//                                   drift slowly and never overlap; the light bands see-through; the IN cards solid white with the soft
//                                   shadow and no tint; fine print that sits on the page in the secondary grey; nothing else changes
// Breaks it catches: an OFF switch that still changes a page or ships a file; the layer missing, doubled, in front of the content or
// catching taps; a field that is not brand purple 20 % / orange 25 %, has a hard edge, or overlaps the other at any point of the loop;
// movement that is too fast or slow, too far, animates anything but transform / opacity, or keeps running with reduced motion; the
// background (or a card shadow) in print; a card that is not solid white or keeps the tint; any text on the page background under 4.5:1
// (3:1 for 24 px+ bold) at the darkest point; any other element whose look changes (buttons, chips, header, footer, dark bands, photos…).
const ON = process.env.PREVIEW_PAGE_GRADIENT === '1';
const DIST = distDir();

const PURPLE = [74, 47, 160];
const ORANGE = [232, 106, 26];
const FAINT = 'rgb(110, 102, 140)';   // --sc-faint, fine print
const MUTED = 'rgb(92, 84, 120)';     // --sc-muted, the secondary grey (Navaneeth, 9 Dec: option 3)
const SHADOW = 'rgba(26, 14, 80, 0.06) 0px 1px 2px 0px, rgba(26, 14, 80, 0.16) 0px 10px 24px -10px';
/** the 18 pages of the contrast probe (report, Follow-up 1) */
const PROBE = ['/', '/clinics.html', '/programmes.html', '/blog.html', '/in-the-news.html', '/what-we-treat.html', '/metabolic-check.html', '/weight-care.html', '/our-story.html', '/chemmad.html', '/doctors.html', '/dietitians.html', '/blog/hba1c.html', '/contact.html', '/privacy.html', '/terms.html', '/about.html', '/404.html'];

// ————— colour maths (WCAG 2.1) —————
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (top: number[], a: number, base: number[]) => base.map((v, i) => v * (1 - a) + top[i] * a);

// ————— the layer, seen from the page —————
/** pause every animation of the layer at `f` (0–1) of its loop */
async function seek(page: Page, f: number) {
  await page.evaluate((f) => {
    for (const a of document.getAnimations()) { const d = Number(a.effect?.getTiming().duration); a.pause(); a.currentTime = d * f; }
  }, f);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
/** a screenshot of the layer alone (content hidden), optionally one field only → raw RGB pixels */
async function layerPixels(page: Page, only?: 'purple' | 'orange') {
  const hide = await page.addStyleTag({ content: `body > :not(.page-bg) { visibility: hidden !important; } ${only === 'purple' ? '.page-bg::after' : only === 'orange' ? '.page-bg::before' : '.x-none'} { visibility: hidden !important; }` });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const png = await page.screenshot();
  await hide.evaluate((n) => n.remove());
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const tinted = (d: Buffer, i: number) => 255 - Math.min(d[i], d[i + 1], d[i + 2]) >= 3;
const darkestPixel = (d: Buffer) => { let best = [255, 255, 255], bl = 1; for (let i = 0; i < d.length; i += 3) { const c = [d[i], d[i + 1], d[i + 2]]; const l = lum(c); if (l < bl) { bl = l; best = c; } } return best; };
/** the darkest point of each field over the whole loop (pixels), per viewport — measured once per worker */
const darkCache = new Map<number, { purple: number[]; orange: number[] }>();
async function darkest(page: Page) {
  const w = page.viewportSize()!.width;
  if (!darkCache.has(w)) {
    let purple = [255, 255, 255], orange = [255, 255, 255];
    for (const f of [0, 0.25, 0.5, 0.75]) {
      await seek(page, f);
      const p = darkestPixel((await layerPixels(page, 'purple')).data); if (lum(p) < lum(purple)) purple = p;
      const o = darkestPixel((await layerPixels(page, 'orange')).data); if (lum(o) < lum(orange)) orange = o;
    }
    darkCache.set(w, { purple, orange });
  }
  return darkCache.get(w)!;
}

test.describe('pageGradient OFF (normal build)', () => {
  test.skip(ON || process.env.PREVIEW_CARD_DEPTH === '1' || process.env.PREVIEW_HOME_INTERACTIVE === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.SC_OUT_DIR || !!process.env.TEST_SWITCHES || process.env.SHOW_DRAFT_CLAIMS === '1' || process.env.TEST_TRACKING === '1', 'normal build only');

  test('every built file is byte-identical to the base build (64a2346 = deead17: tests/expected/dist-deead17.sha256; the footer year aside)', () => {
    const want = readFileSync(path.join(process.cwd(), 'tests/expected/dist-deead17.sha256'), 'utf8').trim().split('\n');
    expect(distManifest(DIST), 'dist/ differs from the base build (how to regenerate: tests/expected/README.md)').toEqual(want);
  });

  test('no trace of the switch: no page-gradient file, no layer, no card mark in any page', () => {
    expect(readdirSync(path.join(DIST, '_astro')).filter((f) => /page-gradient/i.test(f))).toEqual([]);
    const pages = readdirSync(DIST).filter((f) => f.endsWith('.html'));
    expect(pages.filter((p) => /page-bg|page-gradient|data-card-depth/.test(readFileSync(path.join(DIST, p), 'utf8')))).toEqual([]);
  });
});

// ————— switch ON —————
test.describe('pageGradient ON (preview build)', () => {
  test.skip(!ON, 'PREVIEW_PAGE_GRADIENT=1 build only (npm run test:page-gradient)');

  const sheet = () => {
    const f = readdirSync(path.join(DIST, '_astro')).filter((x) => /^page-gradient\..*\.css$/.test(x));
    expect(f, 'exactly one page-gradient stylesheet').toHaveLength(1);
    return { file: f[0], css: readFileSync(path.join(DIST, '_astro', f[0]), 'utf8') };
  };

  test('every built page: the stylesheet once in <head>, the layer once (first in <body>, aria-hidden), no inline style (CSP)', () => {
    const { file } = sheet();
    for (const p of readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('.html'))) {
      const html = readFileSync(path.join(DIST, p), 'utf8');
      expect(html.split(`/_astro/${file}`).length - 1, `${p}: stylesheet linked once`).toBe(1);
      expect(html.slice(0, html.indexOf('</head>')).includes(`/_astro/${file}`), `${p}: in <head>`).toBe(true);
      expect(html.split('class="page-bg"').length - 1, `${p}: one layer`).toBe(1);
      expect(html, `${p}: the layer is the first thing in <body>, hidden from screen readers`).toMatch(/<body[^>]*>\s*<div class="page-bg" aria-hidden="true"><\/div>/);
      expect(/\sstyle="/.test(html), `${p}: inline style`).toBe(false);
    }
  });

  test('built CSS: orange only in the rule, the wordmark and the orange field of the layer; the field never on text, a button or a border', () => {
    const { file, css } = sheet();
    expect(orangeMisuse(DIST).filter((m) => !m.startsWith(`_astro/${file}:`)), 'orange outside page-gradient.css').toEqual([]);
    const own = orangeMisuse(DIST).filter((m) => m.startsWith(`_astro/${file}:`)).map((m) => m.slice(m.indexOf(':') + 2));
    expect(own.length, 'the orange field').toBeGreaterThan(0);
    for (const m of own) expect(m, 'orange only as the background of the orange field (.page-bg::after)').toMatch(/^\.page-bg:+after \{ (background-image|background):\s*radial-gradient\(/);
    expect(css).not.toMatch(/:hover|transition/);
  });

  test('the layer: fixed, full viewport, behind the content (z-index < 0), taps go through it; purple field 20 %, orange field 25 %, soft edges, purple the larger', async ({ page }) => {
    for (const url of ['/', '/programmes.html', '/blog/hba1c.html']) {
      await page.goto(url);
      const r = await page.evaluate(() => {
        const el = document.querySelector('.page-bg')!; const cs = getComputedStyle(el); const rr = el.getBoundingClientRect();
        const f = (p: string) => { const s = getComputedStyle(el, p); return { bg: s.backgroundImage, w: parseFloat(s.width), h: parseFloat(s.height) }; };
        // a tap in the middle of the screen never lands on the layer
        const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        return { n: document.querySelectorAll('.page-bg').length, position: cs.position, z: Number(cs.zIndex), pe: cs.pointerEvents, rect: [rr.left, rr.top, rr.width, rr.height], vw: document.documentElement.clientWidth, vh: innerHeight, purple: f('::before'), orange: f('::after'), hit: hit?.closest('.page-bg') ? 'layer' : 'content' };
      });
      expect(r.n, url).toBe(1);
      expect([r.position, r.pe, r.hit], url).toEqual(['fixed', 'none', 'content']);
      expect(r.z, `${url}: behind the content`).toBeLessThan(0);
      expect(r.rect[0], url).toBe(0); expect(r.rect[1], url).toBe(0);
      expect(r.rect[2], url).toBeGreaterThanOrEqual(r.vw); expect(r.rect[3], url).toBeGreaterThanOrEqual(r.vh);
      for (const [name, fld, col, peak] of [['purple', r.purple, PURPLE, 0.2], ['orange', r.orange, ORANGE, 0.25]] as const) {
        const stops = [...fld.bg.matchAll(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)(?: ([\d.]+)%)?/g)].map((m) => ({ c: [+m[1], +m[2], +m[3]], a: m[4] === undefined ? 1 : +m[4], at: m[5] === undefined ? null : +m[5] }));
        expect(fld.bg, `${name}: one soft radial field`).toMatch(/^radial-gradient\(/);
        expect(stops.length, `${name}: stops`).toBeGreaterThanOrEqual(3);
        for (const s of stops) expect(s.c, `${name}: brand colour in every stop`).toEqual(col);
        expect(stops[0].a, `${name}: ${peak * 100} % at the centre`).toBeCloseTo(peak, 5);
        expect(stops.at(-1)!.a, `${name}: clear at the edge`).toBe(0);
        for (let i = 1; i < stops.length; i++) {
          expect(stops[i].a, `${name}: fades out`).toBeLessThan(stops[i - 1].a);
          // no hard stop: each step down by at most 40 % of the peak, never two stops at one position
          expect(stops[i - 1].a - stops[i].a, `${name}: no hard step`).toBeLessThanOrEqual(peak * 0.4 + 1e-9);
          if (stops[i].at !== null && stops[i - 1].at !== null) expect(stops[i].at!, `${name}: no hard stop`).toBeGreaterThan(stops[i - 1].at!);
        }
      }
      expect(r.purple.w * r.purple.h, 'purple is the larger field').toBeGreaterThan(r.orange.w * r.orange.h * 1.5);
    }
  });

  test('movement: one loop 40–60 s, ease-in-out, transform / opacity only, travel ≤ 10 % of the screen; the fields never overlap at 0 / 25 / 50 / 75 / 100 % of the loop (pixels)', async ({ page }) => {
    await page.goto('/');
    const anims = await page.evaluate(() => document.getAnimations().map((a) => {
      const e = a.effect as KeyframeEffect; const pe = e.pseudoElement ?? '';
      return { target: (e.target as Element).className + pe, duration: Number(e.getTiming().duration), iterations: e.getTiming().iterations, easing: getComputedStyle(e.target as Element, pe || null).animationTimingFunction,
        props: [...new Set(e.getKeyframes().flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)))] };
    }));
    expect(anims.map((a) => a.target).sort(), 'only the two fields move').toEqual(['page-bg::after', 'page-bg::before']);
    for (const a of anims) {
      expect(a.duration, a.target).toBeGreaterThanOrEqual(40000); expect(a.duration, a.target).toBeLessThanOrEqual(60000);
      expect(a.iterations, a.target).toBe(Infinity);
      expect(a.easing, a.target).toBe('ease-in-out');
      for (const p of a.props) expect(['transform', 'opacity'], `${a.target} animates ${p}`).toContain(p);
    }
    expect(new Set(anims.map((a) => a.duration)).size, 'one loop for both').toBe(1);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      await seek(page, f);
      const t = await page.evaluate(() => ['::before', '::after'].map((p) => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.page-bg')!, p).transform); return [m.m41, m.m42, m.a, m.d]; }).concat([[document.documentElement.clientWidth, innerHeight, 0, 0]]));
      const [vw, vh] = t[2];
      for (const [x, y, sx, sy] of t.slice(0, 2)) {
        expect(Math.abs(x), `travel x at ${f * 100} %`).toBeLessThanOrEqual(vw * 0.1 + 0.5);
        expect(Math.abs(y), `travel y at ${f * 100} %`).toBeLessThanOrEqual(vh * 0.1 + 0.5);
        expect([sx, sy], 'no scaling').toEqual([1, 1]);
      }
      const p = await layerPixels(page, 'purple'), o = await layerPixels(page, 'orange');
      let both = 0, pn = 0, on = 0;
      for (let i = 0; i < p.data.length; i += 3) { const a = tinted(p.data, i), b = tinted(o.data, i); if (a) pn++; if (b) on++; if (a && b) both++; }
      expect(pn, `purple field visible at ${f * 100} %`).toBeGreaterThan(0);
      expect(on, `orange field visible at ${f * 100} %`).toBeGreaterThan(0);
      expect(both, `pixels where purple and orange overlap at ${f * 100} % of the loop`).toBe(0);
    }
    const d = await darkest(page);
    // the darkest point of each field = its peak over white (±2 for rendering)
    for (const [got, want] of [[d.purple, over(PURPLE, 0.2, [255, 255, 255])], [d.orange, over(ORANGE, 0.25, [255, 255, 255])]]) {
      for (let i = 0; i < 3; i++) expect(Math.abs(got[i] - want[i]), `darkest point ${got} vs ${want.map(Math.round)}`).toBeLessThanOrEqual(2);
    }
    test.info().annotations.push({ type: 'darkest', description: `purple ${d.purple} · orange ${d.orange}` });
  });

  test('reduced motion: nothing moves; the fields stay (static)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const r = await page.evaluate(() => ({ n: document.getAnimations().filter((a) => ((a.effect as KeyframeEffect).target as Element)?.closest('.page-bg')).length, all: document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? a.constructor.name), names: ['::before', '::after'].map((p) => getComputedStyle(document.querySelector('.page-bg')!, p).animationName), bg: ['::before', '::after'].map((p) => getComputedStyle(document.querySelector('.page-bg')!, p).backgroundImage) }));
    expect(r.n, `layer animations (page: ${r.all})`).toBe(0);
    expect(r.all.filter((n) => /^pg-/.test(n)), 'no drift running').toEqual([]);
    expect(r.names).toEqual(['none', 'none']);
    for (const b of r.bg) expect(b).toMatch(/^radial-gradient\(/);
  });

  test('print: plain white — no layer, no gradient, no card shadow anywhere', async ({ page }) => {
    for (const url of ['/', '/programmes.html']) {
      await page.goto(url);
      await page.emulateMedia({ media: 'print' });
      const r = await page.evaluate(() => {
        const bad: string[] = [];
        for (const el of [document.documentElement, document.body, ...document.querySelectorAll('body *')]) {
          if (el.getClientRects().length === 0 && el !== document.documentElement) continue; // not rendered in print (display: none)
          for (const p of [null, '::before', '::after']) {
            const s = getComputedStyle(el, p);
            if (p && s.content === 'none') continue;
            if (/gradient/.test(s.backgroundImage)) bad.push(`${el.className || el.tagName}${p ?? ''}: ${s.backgroundImage.slice(0, 40)}`);
            if (/26, 14, 80, 0\.16/.test(s.boxShadow)) bad.push(`${el.className || el.tagName}${p ?? ''}: shadow`);
          }
        }
        return { bad, layer: getComputedStyle(document.querySelector('.page-bg')!).display, body: getComputedStyle(document.body).backgroundColor };
      });
      expect(r.layer, url).toBe('none');
      expect(r.body, url).toBe('rgb(255, 255, 255)');
      expect(r.bad, url).toEqual([]);
    }
  });

  for (const [url, sels] of Object.entries(PAGES)) {
    test(`${url}: IN cards solid white + the soft shadow, no tint; light bands see-through; fine print on the page in the secondary grey, inside cards unchanged; nothing else changes`, async ({ page }) => {
      await page.goto(url);
      // 1. the IN cards
      const cards = await page.evaluate(({ IN }) => IN.flatMap((c) => [...document.querySelectorAll(c.sel)].map((e) => {
        const s = getComputedStyle(e); const body = e.querySelector(':scope > .chat-body'); const bar = e.querySelector(':scope > .chat-bar');
        return { sel: c.sel, headed: !!c.headed, bg: s.backgroundColor, img: s.backgroundImage, shadow: s.boxShadow, bodyBg: body ? getComputedStyle(body).backgroundColor : null, bodyShadow: body ? getComputedStyle(body).boxShadow : null, barShadow: bar ? getComputedStyle(bar).boxShadow : null };
      })), { IN });
      for (const s of sels) expect(cards.some((c) => c.sel === s), `${url}: ${s} present`).toBe(true);
      // the light bands are see-through (the page shows)
      const bands = await page.evaluate(() => [...document.querySelectorAll('.blk-lav')].map((e) => getComputedStyle(e).backgroundColor));
      for (const b of bands) expect(b, `${url}: light band see-through`).toBe('rgba(0, 0, 0, 0)');
      for (const c of cards) {
        if (c.headed) {
          expect([c.shadow, c.bodyBg, c.bodyShadow, c.barShadow, c.img], `${url} ${c.sel}: shadow on header + white chat body`).toEqual(['none', 'rgb(255, 255, 255)', SHADOW, SHADOW, 'none']);
        } else {
          expect([c.bg, c.img, c.shadow], `${url} ${c.sel}: solid white, no tint, soft shadow`).toEqual(['rgb(255, 255, 255)', 'none', SHADOW]);
        }
      }
      // 2. everything else: the look with the stylesheet ON vs OFF (the same page, page-gradient.css disabled)
      const snap = () => page.evaluate(() => {
        // settle the page's own transitions (e.g. the floating WhatsApp button fading in) so both snapshots see end states
        for (const a of document.getAnimations()) if (Number(a.effect?.getTiming().iterations) !== Infinity) a.finish();
        const out: Record<string, Record<string, string>> = {};
        let i = 0;
        for (const el of document.querySelectorAll('body *')) {
          i++;
          if (el.closest('.page-bg')) continue;
          const s = getComputedStyle(el); const b = getComputedStyle(el, '::before');
          let onPage = 'y';
          for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); const m = (cs.backgroundColor.match(/[\d.]+/g) ?? []).map(Number); if (cs.backgroundImage !== 'none' || (m.length === 3 || m[3] >= 1)) { onPage = 'n'; break; } }
          const isCard = el.matches('[data-card-depth]') || (el.matches('.chat-bar, .chat-body') && !!el.parentElement?.matches('[data-card-depth="headed"]'));
          out[i] = { tag: `${el.tagName.toLowerCase()}.${typeof el.className === 'string' ? el.className.trim().replace(/\s+/g, '.') : ''}`, inCard: el.closest('[data-card-depth]') ? 'y' : 'n', isCard: isCard ? 'y' : 'n', onPage,
            backgroundColor: s.backgroundColor, backgroundImage: s.backgroundImage, color: s.color, boxShadow: s.boxShadow, border: (s.borderWidth.split(' ').every((w) => w === '0px') ? '' : s.borderColor + ' ') + s.borderWidth + ' ' + s.borderRadius, opacity: s.opacity, before: b.content === 'none' ? '' : b.color };
        }
        return out;
      });
      const on = await snap();
      await page.evaluate(() => { for (const s of document.styleSheets) if (s.href && /page-gradient/.test(s.href)) s.disabled = true; });
      const off = await snap();
      const bad: string[] = [];
      for (const [k, a] of Object.entries(on)) {
        const b = off[k];
        for (const prop of ['backgroundColor', 'backgroundImage', 'color', 'boxShadow', 'border', 'opacity', 'before'] as const) {
          if (a[prop] === b[prop]) continue;
          const what = `${a.tag} ${prop}: ${b[prop]} → ${a[prop]}`;
          // allowed: the IN cards themselves and the chat card header + body (background, tint, shadow), the light bands, fine print on the page
          if (['backgroundColor', 'backgroundImage', 'boxShadow'].includes(prop) && a.isCard === 'y') continue;
          if (prop === 'backgroundColor' && /^section\..*blk-lav/.test(a.tag) && a[prop] === 'rgba(0, 0, 0, 0)') continue;
          if ((prop === 'color' || prop === 'before') && b[prop] === FAINT && a[prop] === MUTED && a.onPage === 'y') continue;
          bad.push(what);
        }
        if (a.inCard === 'y' && b.color === FAINT && a.color !== FAINT) bad.push(`${a.tag}: fine print inside a card changed`);
      }
      expect(bad, `${url}: changes the switch must not make`).toEqual([]);
    });
  }

  for (const url of PROBE) {
    test(`${url}: every text on the page background ≥ 4.5:1 (3:1 for 24 px+ bold) at the darkest point of each field`, async ({ page }) => {
      await page.goto('/');
      const d = await darkest(page);
      // measured against the real layer: its darkest points are the brand peaks (else the check would run on white)
      for (const [got, want] of [[d.purple, over(PURPLE, 0.2, [255, 255, 255])], [d.orange, over(ORANGE, 0.25, [255, 255, 255])]]) {
        for (let i = 0; i < 3; i++) expect(Math.abs(got[i] - want[i]), `darkest point ${got} vs ${want.map(Math.round)}`).toBeLessThanOrEqual(2);
      }
      const r = await page.goto(url);
      expect(r!.status() < 400 || url === '/404.html', url).toBe(true);
      const texts = await page.evaluate(() => {
        const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
        const res: { what: string; color: number[]; layers: number[][]; px: number; bold: boolean }[] = [];
        const consider = (el: Element, pseudo: string | null, text: string) => {
          const s = getComputedStyle(el, pseudo);
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || s.visibility === 'hidden' || el.closest('.skip-link, .sr-only, .visually-hidden, [aria-hidden="true"] svg')) return;
          if (r.width <= 1 || r.height <= 1) return; // visually hidden (sr-only)
          // the backgrounds between the text and the page: see-through ones are layered over the page; an opaque one = not on the page
          const layers: number[][] = [];
          for (let a: Element | null = el; a && a !== document.body; a = a.parentElement) {
            const cs = getComputedStyle(a);
            if (cs.backgroundImage !== 'none') return;
            const c = parse(cs.backgroundColor);
            const alpha = c.length > 3 ? c[3] : 1;
            if (alpha >= 1) return;
            if (alpha > 0) layers.unshift(c);
          }
          res.push({ what: `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : ''}${pseudo ?? ''} "${text.slice(0, 40)}"`, color: parse(s.color), layers, px: parseFloat(s.fontSize), bold: Number(s.fontWeight) >= 700 });
        };
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const seen = new Set<Element>();
        while (w.nextNode()) { const t = w.currentNode.textContent!.trim(); const el = w.currentNode.parentElement!; if (t && !seen.has(el)) { seen.add(el); consider(el, null, t); } }
        for (const el of document.querySelectorAll('body *')) for (const p of ['::before', '::after']) { const c = getComputedStyle(el, p).content; if (c && c !== 'none' && c !== 'normal' && c.replace(/["'\s]/g, '')) consider(el, p, c); }
        return res;
      });
      expect(texts.length, `${url}: texts found on the page background`).toBeGreaterThan(0);
      const fails: string[] = [];
      const lowest = new Map<string, { r: number; line: string }>();  // per text colour + field: the lowest ratio (the report's table)
      for (const t of texts) {
        for (const [field, base] of [['purple', d.purple], ['orange', d.orange]] as const) {
          let bg = base.slice();
          for (const l of t.layers) bg = over(l.slice(0, 3), l[3] ?? 1, bg);
          const fg = t.color.length > 3 ? over(t.color.slice(0, 3), t.color[3], bg) : t.color;
          const need = t.px >= 24 && t.bold ? 3 : 4.5;
          const r = ratio(fg, bg);
          if (r < need) fails.push(`${t.what}: ${r.toFixed(2)}:1 on the ${field} field (needs ${need})`);
          const key = `${field} | rgb(${t.color.slice(0, 3).join(', ')})${t.layers.length ? ' on a see-through bg' : ''}`;
          if (!lowest.has(key) || r < lowest.get(key)!.r) lowest.set(key, { r, line: `${r.toFixed(2)} on rgb(${bg.map(Math.round).join(', ')}) ${t.what}` });
        }
      }
      for (const [k, v] of lowest) console.log(`[contrast] ${page.viewportSize()!.width} | ${url} | ${k} | ${v.line}`);
      expect(fails, `${url}: text under the contrast floor on the page background`).toEqual([]);
    });
  }
});
