import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { builtCss, cssRules, gradientFiles, orangeMisuse } from './helpers/brand';
import { distManifest } from './helpers/golden';

// CARD-DEPTH (9 Dec 2026). The `cardDepth` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build, `npx playwright test`)   EVERY built file (all 38 pages, CSS, JS, pictures, sitemap) is byte-for-byte the
//                                                          base build's at deead17 (tests/expected/dist-deead17.sha256)
//   switch ON  (`npm run test:card-depth`: PREVIEW_CARD_DEPTH=1 → dist-card-depth/)   the IN cards get the soft top tint and the soft
//                                                          shadow; nothing else changes
// Breaks it catches: an OFF switch that still changes a page or ships a file; the style on an OUT element (button, chip, banner, header,
// footer, photo…); a tint that is not brand purple 5–7 % or ends outside 20–30 %; text that drops under 4.5:1 on the tint; the tint or
// shadow in print; orange anywhere in it; a hover animation; a change to a card's border or radius.
const ON = process.env.PREVIEW_CARD_DEPTH === '1';
const DIST = distDir();

// ————— the inventory (docs/reports/CARD_DEPTH_REPORT.md): IN = the cards that get the style. `shadowOnly` = the shadow, no tint: a card
// where the tint would take a text under 4.5:1 at its darkest point (lavender cards: 4.23:1 on /programmes.html; chat cards: 4.34:1).
// `headed` = a purple header on top (WhatsApp chat cards): the shadow on the header + chat body, not on the figure (its caption is below). —————
const IN: { sel: string; name: string; headed?: boolean; shadowOnly?: boolean }[] = [
  { sel: '.clinic-card:not(.clinic-card-online)', name: 'clinic card (ClinicCard)' },
  { sel: '.clinic-card-online', name: 'online-consultation clinic card (ClinicCard; lavender fill: shadow only)', shadowOnly: true },
  { sel: '.tile', name: 'condition / "what we treat" tile (Tiles)' },
  { sel: 'ol.steps > li', name: 'step card (Steps)' },
  { sel: '.plan', name: 'programme / price card (ProgrammeCards)' },
  { sel: '.pkg-tests', name: 'metabolic check: tests box (CheckBox)' },
  { sel: '.pkg-buy', name: 'metabolic check: price + booking box (CheckBox; lavender fill: shadow only)', shadowOnly: true },
  { sel: '.news-card', name: 'news card (NewsCard)' },
  { sel: '.post-card', name: 'blog card (PostCard)' },
  { sel: 'figure.chat', name: 'WhatsApp chat card (ChatStories; purple header: shadow on header + body, no tint)', headed: true, shadowOnly: true },
  { sel: '.pts > li', name: 'weight-care point card (WeightBlock)' },
  { sel: '.cp-facts > li', name: 'clinic page fact card ([clinic].astro)' },
  { sel: '.story-card', name: 'our-story card (our-story.astro)' },
  { sel: '.team-card', name: 'our-story team card (our-story.astro; only in the people preview build)' },
  { sel: '.bk', name: 'our-story backer box (our-story.astro)' },
  { sel: '.people-empty', name: 'doctors / dietitians contact box (PeopleList)' },
];
const IN_SEL = IN.map((c) => c.sel).join(', ');
/** where each IN card shows in the normal build (every one must carry the mark there) */
const PAGES: Record<string, string[]> = {
  '/': ['.clinic-card:not(.clinic-card-online)', '.clinic-card-online', '.tile', 'ol.steps > li', '.plan', '.pkg-tests', '.pkg-buy', '.post-card', 'figure.chat', '.pts > li'],
  '/clinics.html': ['.clinic-card:not(.clinic-card-online)', '.clinic-card-online'],
  '/programmes.html': ['.plan', '.pkg-tests', '.pkg-buy'],
  '/blog.html': ['.post-card'],
  '/in-the-news.html': ['.news-card'],
  '/what-we-treat.html': ['.tile'],
  '/metabolic-check.html': ['ol.steps > li', '.pkg-tests', '.pkg-buy'],
  '/weight-care.html': ['.pts > li'],
  '/our-story.html': ['.story-card', '.bk', '.news-card'],
  '/chemmad.html': ['.cp-facts > li', '.tile', 'ol.steps > li', '.pkg-tests', '.pkg-buy'],
  '/doctors.html': ['.people-empty'],
};
/** OUT by default (task): buttons, chips, form fields, the plate, the body map, header, footer, banners / alerts, photos and videos */
const OUT_SEL = '.btn, button, .chip, input, select, textarea, header, footer, .site-header, .site-footer, .notice, .legal-note, .hero-img, .yt-box, .doctor-card, .faq details, .action-bar, .wa-float, .msg, .chat-btns span, .plate, .ckm, figure:not(.chat), [data-hi-plate], [data-hi-body], .cookie-banner';

const SHADOW = 'rgba(26, 14, 80, 0.06) 0px 1px 2px 0px, rgba(26, 14, 80, 0.16) 0px 10px 24px -10px';
/** computed background-image of a tinted card → { alpha of the purple at the top, where it ends (% of the card height) } */
function tint(bg: string): { alpha: number; stop: number } | null {
  const m = bg.match(/^linear-gradient\((?:to bottom, |180deg, )?rgba\(74, 47, 160, ([\d.]+)\)(?: 0%)?, rgba\(74, 47, 160, 0\) ([\d.]+)%\)$/);
  return m ? { alpha: Number(m[1]), stop: Number(m[2]) } : null;
}

test.describe('cardDepth OFF (normal build)', () => {
  test.skip(ON || process.env.PREVIEW_HOME_INTERACTIVE === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.SC_OUT_DIR || !!process.env.TEST_SWITCHES || process.env.SHOW_DRAFT_CLAIMS === '1' || process.env.TEST_TRACKING === '1', 'normal build only');

  test('every built file is byte-identical to the base build @ deead17 (all pages, CSS, JS, pictures, sitemap; no file added or missing; the footer year aside)', () => {
    const want = readFileSync(path.join(process.cwd(), 'tests/expected/dist-deead17.sha256'), 'utf8').trim().split('\n');
    expect(distManifest(DIST), 'dist/ differs from the base build (tests/expected/dist-deead17.sha256; how to regenerate: tests/expected/README.md)').toEqual(want);
  });

  test('no trace of the switch: no card-depth file, no data-card-depth mark in any page', () => {
    expect(readdirSync(path.join(DIST, '_astro')).filter((f) => /card-depth/i.test(f))).toEqual([]);
    const pages = readdirSync(DIST).filter((f) => f.endsWith('.html'));
    expect(pages.filter((p) => readFileSync(path.join(DIST, p), 'utf8').includes('data-card-depth'))).toEqual([]);
  });
});

// ————— switch ON (PREVIEW_CARD_DEPTH=1 → dist-card-depth/) —————
test.describe('cardDepth ON (preview build)', () => {
  test.skip(!ON, 'PREVIEW_CARD_DEPTH=1 build only (npm run test:card-depth)');

  /** the card-depth stylesheet: one file in _astro/ */
  const sheet = () => {
    const f = readdirSync(path.join(DIST, '_astro')).filter((x) => /^card-depth\..*\.css$/.test(x));
    expect(f, 'exactly one card-depth stylesheet').toHaveLength(1);
    return { file: f[0], css: readFileSync(path.join(DIST, '_astro', f[0]), 'utf8') };
  };

  test('every page links the stylesheet once, in <head>; no inline style (CSP)', () => {
    const { file } = sheet();
    for (const p of readdirSync(DIST).filter((f) => f.endsWith('.html'))) {
      const html = readFileSync(path.join(DIST, p), 'utf8');
      const head = html.slice(0, html.indexOf('</head>'));
      expect(html.split(`/_astro/${file}`).length - 1, p).toBe(1);
      expect(head.includes(`/_astro/${file}`), `${p}: in <head>`).toBe(true);
      expect(/\sstyle="/.test(html), `${p}: inline style`).toBe(false);
    }
  });

  test('the stylesheet: only the tint and the shadow (no border, no radius); no orange, no hover, no animation; print has neither', () => {
    const { css } = sheet();
    const rules = cssRules(css);
    const props = new Set(rules.flatMap((r) => r.body.split(';').map((d) => d.split(':')[0].trim()).filter(Boolean)));
    for (const p of props) expect(p.startsWith('--card-depth-') || ['background-image', 'box-shadow'].includes(p), `unexpected property ${p}`).toBe(true);
    expect(css).not.toMatch(/#e86a1a|--sc-orange|232,\s*106,\s*26|:hover|transition|animation|@keyframes/i);
    const print = css.slice(css.search(/@media\s*print/));
    expect(print.length, '@media print block').toBeLessThan(css.length);
    for (const r of cssRules(print)) {
      for (const d of r.body.split(';').filter((x) => x.trim())) expect(d.replace(/\s/g, '')).toMatch(/^(background-image:none|box-shadow:none)!important$/);
    }
    expect(print).not.toMatch(/gradient/);
  });

  test('built CSS: the only gradient is the card-depth tint; orange still only in the rule and the wordmark', () => {
    const { file } = sheet();
    expect(gradientFiles(DIST)).toEqual([`_astro/${file}`]);
    expect(orangeMisuse(DIST)).toEqual([]);
    expect(builtCss(DIST).filter(({ css }) => /gradient\s*\(/i.test(css) && /#e86a1a|--sc-orange/i.test(css))).toEqual([]);
  });

  test('every built page: the mark only on IN cards; every IN card has it', async ({ page }) => {
    for (const p of readdirSync(DIST).filter((f) => f.endsWith('.html'))) {
      await page.goto(`/${p === 'index.html' ? '' : p}`);
      const r = await page.evaluate(({ IN_SEL }) => ({
        marked: [...document.querySelectorAll('[data-card-depth]')].filter((e) => !e.matches(IN_SEL)).map((e) => e.outerHTML.slice(0, 80)),
        unmarked: [...document.querySelectorAll(IN_SEL)].filter((e) => !e.hasAttribute('data-card-depth')).map((e) => e.outerHTML.slice(0, 80)),
      }), { IN_SEL });
      expect(r.marked, `${p}: marked but not IN`).toEqual([]);
      expect(r.unmarked, `${p}: IN but not marked`).toEqual([]);
    }
  });

  for (const [url, sels] of Object.entries(PAGES)) {
    test(`${url}: each IN card has the tint (purple 5–7 %, ends at 20–30 %) and the soft shadow; OUT elements have neither; text ≥ 4.5:1 on the darkest tint`, async ({ page }) => {
      await page.goto(url);
      for (const sel of sels) {
        const c = IN.find((x) => x.sel === sel)!;
        const cards = page.locator(sel);
        expect(await cards.count(), `${url}: ${sel} present`).toBeGreaterThan(0);
        const found = await cards.evaluateAll((els) => els.map((el) => {
          const cs = (e: Element | null) => (e ? getComputedStyle(e) : null);
          const s = getComputedStyle(el), bar = cs(el.querySelector(':scope > .chat-bar')), body = cs(el.querySelector(':scope > .chat-body'));
          return { mark: el.getAttribute('data-card-depth'), shadow: s.boxShadow, bg: s.backgroundImage,
            bar: bar && { shadow: bar.boxShadow, bg: bar.backgroundImage }, body: body && { shadow: body.boxShadow, bg: body.backgroundImage } };
        }));
        for (const f of found) {
          expect(f.mark, `${sel} mark`).toBe(c.headed ? 'headed' : c.shadowOnly ? 'shadow-only' : '');
          if (c.headed) {
            // the card = header + chat body: each has the shadow; the figure (with its caption below the card) has none; no tint anywhere
            expect(f.shadow, `${sel}: no shadow round the caption`).toBe('none');
            expect([f.bar?.shadow, f.body?.shadow], `${sel}: header + body shadow`).toEqual([SHADOW, SHADOW]);
            expect([f.bg, f.bar?.bg, f.body?.bg], `${sel}: no tint`).toEqual(['none', 'none', 'none']);
            continue;
          }
          expect(f.shadow, `${sel} shadow`).toBe(SHADOW);
          if (c.shadowOnly) { expect(f.bg, `${sel}: no tint (shadow only)`).toBe('none'); continue; }
          const t = tint(f.bg);
          expect(t, `${sel} tint: ${f.bg}`).not.toBeNull();
          expect(t!.alpha).toBeGreaterThanOrEqual(0.05);
          expect(t!.alpha).toBeLessThanOrEqual(0.07);
          expect(t!.stop).toBeGreaterThanOrEqual(20);
          expect(t!.stop).toBeLessThanOrEqual(30);
        }
      }
      // OUT: none carries the mark, the tint or the card shadow (unless it sits inside an IN card's own box — then it only inherits nothing)
      const out = await page.evaluate(({ OUT_SEL, SHADOW }) => [...document.querySelectorAll(OUT_SEL)]
        .filter((e) => e.hasAttribute('data-card-depth') || /linear-gradient/.test(getComputedStyle(e).backgroundImage) || getComputedStyle(e).boxShadow === SHADOW)
        .map((e) => e.outerHTML.slice(0, 80)), { OUT_SEL, SHADOW });
      expect(out, `${url}: OUT elements with the style`).toEqual([]);
      // nothing outside the IN cards (and the chat bodies) has a gradient at all
      const stray = await page.evaluate((IN_SEL) => [...document.querySelectorAll('body *')]
        .filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) && !e.matches(IN_SEL))
        .map((e) => e.outerHTML.slice(0, 80)), IN_SEL);
      expect(stray, `${url}: gradient outside the IN cards`).toEqual([]);
      // contrast at the DARKEST point of the tint, for every text on a tinted card (see-through backgrounds layered on top); the
      // shadow-only cards are measured as IF tinted 6 % and only logged — that is why they have no tint
      const tinted = sels.filter((s) => !IN.find((x) => x.sel === s)!.shadowOnly);
      expect(await contrastOnTint(page, tinted), `${url}: text under 4.5:1 on the tint`).toEqual([]);
      const flat = sels.filter((s) => IN.find((x) => x.sel === s)!.shadowOnly).map((s) => (IN.find((x) => x.sel === s)!.headed ? `${s} > .chat-body` : s));
      if (flat.length) await contrastOnTint(page, flat, 0.06);
    });
  }

  test('print: no tint and no shadow on any card', async ({ page }) => {
    for (const url of ['/', '/clinics.html', '/our-story.html']) {
      await page.goto(url);
      await page.emulateMedia({ media: 'print' });
      const styled = await page.evaluate(() => [...document.querySelectorAll('body *')]
        .filter((e) => /gradient/.test(getComputedStyle(e).backgroundImage) || /26, 14, 80, 0\.16/.test(getComputedStyle(e).boxShadow))
        .map((e) => e.outerHTML.slice(0, 80)));
      expect(styled, `${url} in print`).toEqual([]);
      await page.emulateMedia({ media: 'screen' });
    }
  });

  test('border and radius of every IN card are the ones the stylesheet of the page already gives (the switch adds none)', async ({ page }) => {
    // the card-depth stylesheet is the only one that could change them: disable it and compare
    for (const url of Object.keys(PAGES)) {
      await page.goto(url);
      const read = () => page.evaluate((IN_SEL) => [...document.querySelectorAll(IN_SEL)].map((e) => {
        const s = getComputedStyle(e);
        const b = e.matches('figure.chat') ? getComputedStyle(e.querySelector('.chat-body')!) : s;
        return `${b.borderTopWidth} ${b.borderTopStyle} ${b.borderTopColor} | ${b.borderTopLeftRadius} ${b.borderBottomRightRadius}`;
      }), IN_SEL);
      const on = await read();
      await page.evaluate(() => { for (const l of document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')) if (/card-depth/.test(l.href)) l.disabled = true; });
      expect(await read(), url).toEqual(on);
    }
  });
});

/** for each card: the darkest point of the tint (its first stop over the card's own background). Every visible text in the card is
 *  checked against it, with any SEE-THROUGH background between the text and the card layered on top (an opaque one or a picture = the
 *  text has its own surface: skipped). Returns the texts under 4.5:1 and logs every card's lowest. `ifTint`: measure a card that has no
 *  tint as if it had this one (logged only). */
async function contrastOnTint(page: Page, sels: string[], ifTint?: number): Promise<string[]> {
  const res = await page.evaluate(({ sels, ifTint }) => {
    const rgba = (c: string) => { const p = c.match(/rgba?\(([^)]+)\)/)![1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; };
    const over = (t: number[], b: number[]) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
    const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    /** the solid colour behind an element: its own background over its parents' (to the page) */
    const solid = (el: Element | null): number[] => {
      const stack: number[][] = [];
      for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) { stack.push(c); if (c[3] === 1) break; } }
      return stack.reverse().reduce((b, t) => over(t, b), [255, 255, 255, 1]);
    };
    const low: string[] = [];
    const worst: Record<string, string> = {};
    for (const sel of sels) for (const card of document.querySelectorAll(sel)) {
      const m = getComputedStyle(card).backgroundImage.match(/rgba\(74, 47, 160, ([\d.]+)\)/);
      const alpha = m ? Number(m[1]) : ifTint;
      if (alpha === undefined) { low.push(`${sel}: no tint`); continue; }
      const dark = over([74, 47, 160, alpha], solid(card));
      for (const el of card.querySelectorAll('*')) {
        const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
        const r = el.getBoundingClientRect();
        if (!text || r.width < 2 || r.height < 2 || getComputedStyle(el).visibility === 'hidden') continue;
        let own = false;
        const layers: number[][] = [];
        for (let e: Element | null = el; e && e !== card; e = e.parentElement) {
          const s = getComputedStyle(e);
          const bg = rgba(s.backgroundColor);
          if (bg[3] === 1 || s.backgroundImage !== 'none') { own = true; break; }
          if (bg[3] > 0) layers.push(bg);
        }
        if (own) continue;
        const under = layers.reverse().reduce((b, t) => over(t, b), dark);
        const c = rgba(getComputedStyle(el).color);
        const k = ratio(over(c, under), under);
        const key = `${sel}${m ? '' : ` (no tint; if ${ifTint})`} ${getComputedStyle(el).color}${layers.length ? ' on a see-through bg' : ''}`;
        if (!worst[key] || k < Number(worst[key].split(' ')[0])) worst[key] = `${k.toFixed(2)} on rgb(${under.slice(0, 3).map((v) => Math.round(v)).join(', ')}) "${el.textContent!.trim().slice(0, 24)}"`;
        if (k < 4.5 && m) low.push(`${sel}: ${k.toFixed(2)}:1 "${el.textContent!.trim().slice(0, 40)}"`);
      }
    }
    return { low, worst };
  }, { sels, ifTint });
  for (const [k, v] of Object.entries(res.worst)) console.log(`[contrast] ${page.url().replace(/^https?:\/\/[^/]+/, '')} | ${k} | ${v}`);
  return res.low;
}
