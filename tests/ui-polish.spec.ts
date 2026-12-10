import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { distDir } from './helpers/dist';
import { distManifest } from './helpers/golden';
import { builtCss } from './helpers/brand';

// UI-POLISH (10 Dec 2026). The `uiPolish` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build)   EVERY built file is byte-for-byte the base build's (tests/expected/dist-1f202de.sha256)
//   switch ON (`npm run test:ui-polish`: PREVIEW_UI_POLISH=1 → dist-ui-polish/; + PREVIEW_HOME_INTERACTIVE=1 → dist-ui-polish-hi/;
//             all four preview switches → dist-all-four/)   the nine items of docs/reports/UI_POLISH_REPORT.md
// Breaks it catches: an OFF switch that changes a page or ships a file; per item, the rules written above each describe block.
const ON = process.env.PREVIEW_UI_POLISH === '1';
const HI = process.env.PREVIEW_HOME_INTERACTIVE === '1';
const CD = process.env.PREVIEW_CARD_DEPTH === '1';
const PG = process.env.PREVIEW_PAGE_GRADIENT === '1';
const DIST = distDir();
/** every built page of the base build (the ON build has the same pages) */
const ALL = readFileSync(path.join(process.cwd(), 'tests/expected/dist-1f202de.sha256'), 'utf8').trim().split('\n')
  .map((l) => l.split(/\s+/)[1].replace(/^\.\//, '')).filter((f) => f.endsWith('.html'))
  .map((f) => '/' + f.replace(/(^|\/)index\.html$/, '$1'));

const INK = [26, 14, 80];
const WHITE = [255, 255, 255];
// ————— colour maths (WCAG 2.1) —————
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 769;
/** the reports' contrast table: one line per measured pair, printed once per project */
const logged = new Set<string>();
const note = (line: string) => { if (!logged.has(line)) { logged.add(line); console.log(`[contrast] ${line}`); } };

/** every text colour inside `root` (no sr-only), against the first solid background behind it: [text, fg, bg, ratio] */
async function textPairs(root: Locator) {
  return root.evaluate((r) => {
    const out: { text: string; fg: string; bg: string; size: number; weight: number }[] = [];
    const walk = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      if (!n.textContent!.trim() || el.closest('.sr-only, [aria-hidden="true"]') && !el.closest('.chat-bar')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let b: Element | null = el, bg = '';
      while (b) { const c = getComputedStyle(b).backgroundColor; const a = c.match(/[\d.]+/g)!.map(Number); if (a.length === 3 || a[3] === 1) { bg = c; break; } b = b.parentElement; }
      out.push({ text: n.textContent!.trim().slice(0, 30), fg: cs.color, bg: bg || 'rgb(255, 255, 255)', size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) });
    }
    return out;
  });
}

// ———————————————————————————————— OFF ————————————————————————————————
test.describe('uiPolish OFF (normal build)', () => {
  test.skip(ON || HI || CD || PG || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.SC_OUT_DIR || !!process.env.TEST_SWITCHES || process.env.SHOW_DRAFT_CLAIMS === '1' || process.env.TEST_TRACKING === '1', 'normal build only');

  test('every built file is byte-identical to the build at 1f202de (tests/expected/dist-1f202de.sha256; the footer year aside)', () => {
    const want = readFileSync(path.join(process.cwd(), 'tests/expected/dist-1f202de.sha256'), 'utf8').trim().split('\n');
    expect(distManifest(DIST), 'dist/ differs from the base build (how to regenerate: tests/expected/README.md)').toEqual(want);
  });

  test('no trace of the switch: no ui-polish stylesheet, no white logo, no images/ folder, no clinic photo', async ({ page }) => {
    for (const f of readdirSync(path.join(DIST, '_astro'))) expect(f, 'ui-polish file shipped while OFF').not.toMatch(/ui-polish|body-figure|clinic-placeholder|smarter-plate-cut/);
    expect(readdirSync(DIST)).not.toContain('images');
    await page.goto('/');
    await expect(page.locator('link[href*="ui-polish"], .cc-photo, .chat-tb, .hi-body-photo')).toHaveCount(0);
  });
});

// ———————————————————————————————— ON ————————————————————————————————
test.describe('uiPolish ON (preview build)', () => {
  test.skip(!ON, 'PREVIEW_UI_POLISH=1 build only (npm run test:ui-polish)');

  test('the ON build has exactly the base pages, each linking the ui-polish stylesheet once, after the other switch stylesheets', () => {
    const built = ALL.filter((p) => { const f = p.endsWith('/') ? `${p}index.html` : p; try { return statSync(path.join(DIST, f)).isFile(); } catch { return false; } });
    expect(built).toEqual(ALL);
    for (const p of ALL) {
      const html = readFileSync(path.join(DIST, p.endsWith('/') ? `${p}index.html` : p), 'utf8');
      const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
      expect(links.filter((l) => l.includes('ui-polish')), p).toHaveLength(1);
      // Astro links switch stylesheets before the component CSS (so ui-polish.css rules carry an `html` prefix); among the switch sheets it comes last
      const at = (k: string) => links.findIndex((l) => l.includes(k));
      for (const k of ['card-depth', 'page-gradient', 'home-interactive']) if (at(k) >= 0) expect(at('ui-polish'), `${p}: after ${k}`).toBeGreaterThan(at(k));
    }
  });

  // ——— item 2: the body map photo (only with homeInteractive) ———
  // Breaks: the flat figure kept or both shown; a photo without alpha / too heavy / without width + height (layout shift); a dot off its body
  // part (moved by a CSS edit); a dot under 44 px; a name pill that is not solid white with ink text; the glow on more than the active dot or
  // as a drawing on the skin; keyboard or tap that no longer opens a dot; the alt text changed.
  test.describe('item 2 — body map photo', () => {
    test.skip(!HI, 'homeInteractive ON builds only');
    const WANT: Record<string, [number, number]> = { sugar: [26.06, 42.21], bp: [87.15, 29.92], chol: [47.54, 18.31], wt: [50.18, 48.36], heart: [57.75, 28.89], kid: [73.94, 39.82] };

    test('the photo replaces the flat figure: alt text, width/height, 1x + 2x webp with alpha, each ≤ 120 KB', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('.hi-body-fig svg .hi-b1')).toHaveCount(0);
      const img = page.locator('.hi-body-photo > img');
      await expect(img).toHaveAttribute('alt', 'Illustration of a man showing where diabetes affects the body');
      await expect(img).toHaveAttribute('width', '220');
      await expect(img).toHaveAttribute('height', '567');
      const srcset = (await img.getAttribute('srcset'))!;
      for (const u of srcset.split(',').map((s) => s.trim().split(' ')[0])) {
        const f = path.join(DIST, u);
        expect(statSync(f).size, u).toBeLessThanOrEqual(120 * 1024);
        const m = await sharp(f).metadata();
        expect(m.format, u).toBe('webp');
        expect(m.hasAlpha, u).toBe(true);
        const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        expect(data[3], `${u}: the corner must be see-through`).toBe(0);
        expect(data[(Math.round(info.height * 0.3) * info.width + Math.round(info.width * 0.5)) * 4 + 3], `${u}: the chest must be solid`).toBe(255);
      }
      // no layout shift: the box has its size before the photo arrives
      const box = await page.locator('.hi-body-photo').boundingBox();
      expect(box!.height).toBeCloseTo(Math.min(560, 1.2 * page.viewportSize()!.width), 0);
      expect(box!.width / box!.height).toBeCloseTo(568 / 1464, 2);
    });

    test('each dot sits on its body part (centre at its % of the photo), 44 px round target, solid white name pill with ink text', async ({ page }) => {
      await page.goto('/');
      const photo = (await page.locator('.hi-body-photo').boundingBox())!;
      for (const [k, [x, y]] of Object.entries(WANT)) {
        const ring = (await page.locator(`.hi-dot-${k} .hi-dot-ring`).boundingBox())!;
        expect(ring.width, k).toBeGreaterThanOrEqual(44);
        expect(ring.height, k).toBeGreaterThanOrEqual(44);
        expect(ring.x + ring.width / 2, `${k} x`).toBeCloseTo(photo.x + (photo.width * x) / 100, 0);
        expect(ring.y + ring.height / 2, `${k} y`).toBeCloseTo(photo.y + (photo.height * y) / 100, 0);
        const pill = await page.locator(`.hi-dot-${k} .hi-dot-label`).evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundColor, fg: c.color, img: c.backgroundImage }; });
        expect(pill.bg, `${k}: the pill must be solid white over the photo`).toBe('rgb(255, 255, 255)');
        expect(pill.img).toBe('none');
        const r = ratio(rgb(pill.fg), rgb(pill.bg));
        note(`body map name "${k}" ${pill.fg} on ${pill.bg} (solid pill over the photo): ${r.toFixed(2)}`);
        expect(r, k).toBeGreaterThanOrEqual(4.5);
      }
    });

    test('the glow shows behind the active dot only; it is the only gradient the switch adds (radial, see-through)', async ({ page }) => {
      await page.goto('/');
      await page.locator('.hi-dot-heart .hi-dot-ring').click();
      for (const k of Object.keys(WANT)) await expect(page.locator(`.hi-dot-${k} .hi-dot-glow`), k).toHaveCSS('opacity', k === 'heart' ? '1' : '0');
      const css = builtCss(DIST).filter((f) => /ui-polish/.test(f.file)).map((f) => f.css).join('\n');
      const grads = css.match(/[a-z-]*gradient\([^;]*\)/g) ?? [];
      expect(grads, 'gradients in ui-polish.css').toHaveLength(1);
      expect(grads[0], 'brand purple, see-through from the centre out').toMatch(/^radial-gradient\(closest-side,#4a2fa06b,#4a2fa02e 55%,#4a2fa000\)$/);
    });

    test('keyboard: Tab reaches every dot, Enter opens its line, Escape closes; tap opens too', async ({ page }) => {
      await page.goto('/');
      for (const k of Object.keys(WANT)) {
        const dot = page.locator(`.hi-dot-${k}`);
        await dot.focus();
        await page.keyboard.press('Enter');
        await expect(dot).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('.hi-body-box b')).toHaveText(await dot.locator('.hi-dot-label').innerText());
        await page.keyboard.press('Escape');
        await expect(dot).toHaveAttribute('aria-pressed', 'false');
        await page.locator(`.hi-dot-${k} .hi-dot-ring`).click();
        await expect(page.locator('.hi-body-box')).toHaveClass(/is-on/);
        await page.locator(`.hi-dot-${k} .hi-dot-ring`).click();
      }
    });
  });
});
