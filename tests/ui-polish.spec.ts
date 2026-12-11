import { test, expect, type Page, type Locator } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { distDir } from './helpers/dist';
import { distManifest } from './helpers/golden';
import { builtCss } from './helpers/brand';
import { IN, PAGES } from './helpers/card-inventory';

// UI-POLISH (10 Dec 2026). The `uiPolish` switch (src/data/flags.ts, OFF):
//   switch OFF (the normal build)   EVERY built file is byte-for-byte the base build's (tests/expected/dist-fc40452.sha256)
//   switch ON (`npm run test:ui-polish`: PREVIEW_UI_POLISH=1 → dist-ui-polish/; + PREVIEW_HOME_INTERACTIVE=1 → dist-ui-polish-hi/;
//             all four preview switches → dist-all-four/)   the nine items of docs/reports/UI_POLISH_REPORT.md
// Breaks it catches: an OFF switch that changes a page or ships a file; per item, the rules written above each describe block.
const ON = process.env.PREVIEW_UI_POLISH === '1';
const HI = process.env.PREVIEW_HOME_INTERACTIVE === '1';
const CD = process.env.PREVIEW_CARD_DEPTH === '1';
const PG = process.env.PREVIEW_PAGE_GRADIENT === '1';
const TRACK = process.env.TEST_TRACKING === '1'; // the cookie banner is only in a build with tracking ON
const DIST = distDir();
/** every built page of the base build (the ON build has the same pages) */
const ALL = readFileSync(path.join(process.cwd(), 'tests/expected/dist-fc40452.sha256'), 'utf8').trim().split('\n')
  .map((l) => l.split(/\s+/)[1].replace(/^\.\//, '')).filter((f) => f.endsWith('.html'))
  .map((f) => '/' + f.replace(/(^|\/)index\.html$/, '$1'));

const INK = [26, 14, 80];
const WHITE = [255, 255, 255];
// ————— colour maths (WCAG 2.1) —————
const lum = (c: number[]) => { const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).map(Number);
const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 769;
const isMobileVp = isMobile;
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
      // every SEEN text, pictures of text included (aria-hidden "SC", "Message"); screen-reader-only text is not seen
      if (!n.textContent!.trim() || el.closest('.sr-only')) continue;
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

  test('every built file is byte-identical to the build at fc40452 (main + website/online-book; was 1f202de) (tests/expected/dist-fc40452.sha256; the footer year aside)', () => {
    const want = readFileSync(path.join(process.cwd(), 'tests/expected/dist-fc40452.sha256'), 'utf8').trim().split('\n');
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

    // UI-FIXES-1 B3 (Navaneeth, 10 Dec 2026): the cut-out stands on the page. Breaks it catches: a panel (white, border, radius, shadow)
    // back behind the photo; a re-cut picture with another canvas (the dots' % would drift), a lost alpha or a bigger file; a ring that
    // does not stand out from what is behind it once the panel is gone (page gradient: purple top-left, orange bottom-right).
    test('B3: no panel behind the photo — transparent, no border, radius or shadow; the pictures are the 920be49 files (canvas, alpha)', async ({ page }) => {
      await page.goto('/');
      const fig = await page.locator('.hi-body-fig.is-photo').evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.backgroundImage, c.borderTopWidth, c.borderTopLeftRadius, c.boxShadow]; });
      expect(fig).toEqual(['rgba(0, 0, 0, 0)', 'none', '0px', '0px', 'none']);
      const photo = await page.locator('.hi-body-photo').evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.boxShadow]; });
      expect(photo).toEqual(['rgba(0, 0, 0, 0)', 'none']);
      const srcset = (await page.locator('.hi-body-photo > img').getAttribute('srcset'))!;
      const files = srcset.split(',').map((x) => x.trim().split(' ')[0]);
      // follow-up 1 (Navaneeth, 11 Dec 2026): the 1 px defringe was reverted — the photos are the 920be49 files, byte for byte
      const SHA = { 220: '10470382bf80fa175e2ce0a28dc0768137519fc1f318caa1e7cac77c15d9d9f4', 440: 'b9554a43adf07ebf456bf16d5d7fa460f59a1c404fff7d39d165b37e5f48c23f' };
      for (const [u, w, h] of [[files[0], 220, 567], [files[1], 440, 1134]] as const) {
        const f = path.join(DIST, u);
        const m = await sharp(f).metadata();
        expect([m.width, m.height, m.format, m.hasAlpha], u).toEqual([w, h, 'webp', true]);
        expect(createHash('sha256').update(readFileSync(f)).digest('hex'), `${u}: the 920be49 photo`).toBe(SHA[w]);
      }
    });

    // Review fix (10 Dec 2026): a white disc with a purple edge ALWAYS has one of the two at ≥ 3.09:1 against any colour (purple's
    // luminance is 0.060, so the worse of the two is lowest, 1.05 / 0.340, at L = 0.29) — a "purple OR white" check can never fail.
    // What is tested instead: (1) the ring keeps that look (purple 2 px edge, white disc, 24 px), so the guarantee holds over the photo;
    // (2) where a ring stands on the PAGE (photo and dots hidden), its purple edge stands out 3:1 from the gradient right around it —
    // figure near the top of the screen (purple field) and near the bottom (orange field at 1440).
    test('B3: each ring is a white disc with a 2 px purple edge, and the purple edge stands out 3:1 from the page gradient around it, top and bottom of the screen', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // the page gradient holds still
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      for (const k of Object.keys(WANT)) {
        const ring = await page.locator(`.hi-dot-${k} .hi-dot-ring`).evaluate((e) => { const c = getComputedStyle(e, '::before'); return [c.width, c.borderTopWidth, c.borderTopColor, c.backgroundColor]; });
        const org = await page.locator(`.hi-dot-${k}`).evaluate((e) => e.classList.contains('is-org')); // Heart, Kidneys: purple disc, white centre
        expect(ring, `${k}: ring look`).toEqual(['24px', '2px', 'rgb(74, 47, 160)', org ? 'rgb(74, 47, 160)' : 'rgb(255, 255, 255)']);
      }
      await page.locator('.hi-body-photo').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.hi-body-photo img')].every((i) => i.complete));
      const PURPLE = [74, 47, 160];
      const ringOut = async (hidePhoto: boolean) => {
        const centres = await page.locator('.hi-dot-ring').evaluateAll((rs) => rs.map((r) => { const b = r.getBoundingClientRect(); return { k: r.closest('.hi-dot')!.className.match(/hi-dot-(\w+)/)![1], x: b.x + b.width / 2, y: b.y + b.height / 2 }; }));
        // what is behind: the same view with the dots (and the photo, for the page) hidden, and every fixed or sticky bar (header,
        // phone action bar, WhatsApp button) out of the way — the page gradient layer stays. CSSOM, allowed by the CSP
        await page.evaluate((hp) => {
          const bars = [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => /fixed|sticky/.test(getComputedStyle(e).position) && !e.classList.contains('page-bg'));
          for (const d of [...bars, ...document.querySelectorAll<HTMLElement>(`.hi-dot${hp ? ', .hi-body-photo img' : ''}`)]) { d.dataset.b3 = ''; d.style.visibility = 'hidden'; }
        }, hidePhoto);
        // the buttons' transition lets `visibility` change a frame later: wait until every hidden part really is hidden
        await page.waitForFunction(() => [...document.querySelectorAll<HTMLElement>('[data-b3], [data-b3] *')].every((e) => getComputedStyle(e).visibility === 'hidden'));
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const shot = await page.screenshot({ scale: 'css' });
        await page.evaluate(() => { for (const d of document.querySelectorAll<HTMLElement>('[data-b3]')) { d.style.visibility = ''; delete d.dataset.b3; } });
        const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true });
        return centres.map((c) => {
          let purple = 99, white = 99;
          for (let a = 0; a < 360; a += 15) for (const rad of [13, 15]) {
            const x = Math.round(c.x + rad * Math.cos((a * Math.PI) / 180)), y = Math.round(c.y + rad * Math.sin((a * Math.PI) / 180));
            if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
            const i = (y * info.width + x) * info.channels;
            const bg = [data[i], data[i + 1], data[i + 2]];
            purple = Math.min(purple, ratio(PURPLE, bg));
            white = Math.min(white, ratio(WHITE, bg));
          }
          return { k: c.k, purple, white };
        });
      };
      for (const where of ['top', 'bottom']) {
        await page.evaluate((wh) => { const r = document.querySelector('.hi-body-photo')!.getBoundingClientRect(); const hd = document.querySelector('header')!.getBoundingClientRect().bottom; scrollTo(0, scrollY + r.top - (wh === 'top' ? hd + 8 : innerHeight - r.height - 8)); }, where);
        await page.waitForTimeout(300);
        for (const r of await ringOut(true)) {
          note(`B3 ring "${r.k}" (${where} of screen) on the page gradient: purple edge ${r.purple.toFixed(2)}`);
          expect(r.purple, `${r.k} (${where}): the purple edge against the page gradient around it`).toBeGreaterThanOrEqual(3);
        }
        for (const r of await ringOut(false)) note(`B3 ring "${r.k}" (${where} of screen) over the photo: purple edge ${r.purple.toFixed(2)}, white disc ${r.white.toFixed(2)} (one of the two is always ≥ 3.09)`);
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

    // BODYMAP-FLAKE follow-up 1 (Navaneeth, 10 Dec 2026), decision 2: the photo body map uses the same box, so it gets the same guard. Breaks:
    // the box grows or shrinks with its line (the page then scrolls under a still mouse and the box flickers open/closed every frame).
    test('the box under the photo keeps one height: closed and with each of the 6 lines', async ({ page }) => {
      await page.goto('/');
      const box = page.locator('.hi-body-box');
      const h = () => box.evaluate((b) => b.getBoundingClientRect().height);
      const closed = await h();
      for (const k of Object.keys(WANT)) {
        const ring = page.locator(`.hi-dot-${k} .hi-dot-ring`);
        await ring.click();
        await expect(box).toHaveClass(/is-on/);
        await expect(box.locator('span')).not.toBeEmpty();
        expect(await h(), `${k}: closed ${closed} px`).toBeCloseTo(closed, 0);
        await ring.click();
        await expect(box).not.toHaveClass(/is-on/);
        await page.waitForTimeout(400);
        expect(await h(), `${k}: closed again`).toBeCloseTo(closed, 0);
      }
    });

    test('a still mouse on each dot (near the top and in the middle of the screen) opens it exactly once; the page does not move', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => { const w = window as any; w.__flips = 0; new MutationObserver(() => w.__flips++).observe(document.querySelector('.hi-body-box')!, { attributes: true, attributeFilter: ['class'] }); });
      const vh = page.viewportSize()!.height;
      const bad: string[] = [];
      for (const k of Object.keys(WANT)) {
        for (const at of [150, Math.round(vh / 2)]) {
          await page.mouse.move(2, 2);
          await page.waitForTimeout(350);
          await page.locator(`.hi-dot-${k} .hi-dot-ring`).evaluate((d, at) => { const r = d.getBoundingClientRect(); scrollBy(0, r.top + r.height / 2 - at); }, at);
          await page.waitForTimeout(100);
          const y0 = await page.evaluate(() => { (window as any).__flips = 0; return scrollY; });
          const r = (await page.locator(`.hi-dot-${k} .hi-dot-ring`).boundingBox())!;
          await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
          await page.waitForTimeout(800);
          const [flips, y, on] = await page.evaluate(() => [(window as any).__flips, scrollY, document.querySelector('.hi-body-box')!.classList.contains('is-on')]);
          if (flips !== 1 || y !== y0 || !on) bad.push(`${k} at ${at} px: opened/closed ${flips}×, scroll ${y0} → ${y}, open ${on}`);
        }
      }
      expect(bad).toEqual([]);
    });
  });
  // ——— item 3: WhatsApp-look chat cards ———
  // Breaks: a header that is not #008069 with white name + "online"; a picture of a control that can be focused or tapped; the chat area not
  // beige with our pattern; bubbles without their colours, tails, ticks or time inside; a text size changed; Malayalam not Noto Sans
  // Malayalam at 1.7; any text colour on its bubble under 4.5:1; the cardDepth "shadow only" rule lost.
  test.describe('item 3 — WhatsApp chat cards', () => {
    test('header: #008069, white name and "online", round SC avatar; back / video / call icons are pictures only', async ({ page }) => {
      await page.goto('/');
      const bars = page.locator('figure.chat .chat-bar');
      const n = await bars.count();
      expect(n, "3 chat cards; homeInteractive adds the Malayalam and voice-note cards").toBe(HI ? 5 : 3);
      for (let i = 0; i < n; i++) {
        const bar = bars.nth(i);
        await expect(bar).toHaveCSS('background-color', 'rgb(0, 128, 105)');
        await expect(bar.locator('.chat-who')).toHaveCSS('color', 'rgb(255, 255, 255)');
        await expect(bar.locator('small')).toHaveText('online');
        await expect(bar.locator('small')).toHaveCSS('color', 'rgb(255, 255, 255)');
        const dot = bar.locator('.chat-dot');
        await expect(dot).toHaveText('SC');
        await expect(dot).toHaveCSS('border-radius', '50%');
        const icons = bar.locator('svg');
        expect(await icons.count()).toBe(3);
        for (let j = 0; j < 3; j++) {
          const ic = icons.nth(j);
          expect(await ic.evaluate((e) => !!e.closest('[aria-hidden="true"]') || e.getAttribute('aria-hidden') === 'true'), 'aria-hidden').toBe(true);
          await expect(ic).toHaveAttribute('focusable', 'false');
          await expect(ic).toHaveCSS('pointer-events', 'none');
          // nothing between the icon and the card can take focus or a tap (the scroll row has tabindex=0 so arrow keys scroll it;
          // <main tabindex=-1> is the skip link's target, not a Tab stop)
          expect(await ic.evaluate((e) => !!e.closest('a, button, [tabindex]:not(.chats):not([tabindex="-1"])'))).toBe(false);
        }
      }
    });

    test('chat area beige with our own 6 % pattern; Today chip; bubbles white / #D9FDD3 with tails; time inside bottom-right; ticks on sent', async ({ page }) => {
      await page.goto('/');
      const pattern = readdirSync(path.join(DIST, '_astro')).find((f) => f.startsWith('chat-pattern'))!;
      expect(pattern, 'the pattern is our own file').toBeTruthy();
      const svgText = readFileSync(path.join(DIST, '_astro', pattern), 'utf8');
      expect(svgText).not.toMatch(/href|<image|<text/);
      for (const op of svgText.match(/(stroke|fill)-opacity="([\d.]+)"/g)!) expect(Number(op.split('"')[1])).toBeLessThanOrEqual(0.06);
      for (const card of await page.locator('figure.chat').all()) {
        const body = card.locator('.chat-body');
        await expect(body).toHaveCSS('background-color', 'rgb(239, 234, 226)');
        expect(await body.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain(pattern);
        await expect(body.locator('> :first-child')).toHaveText('Today');
        for (const m of await body.locator('p.msg').all()) {
          const me = await m.evaluate((e) => e.classList.contains('msg-me'));
          await expect(m).toHaveCSS('background-color', me ? 'rgb(217, 253, 211)' : 'rgb(255, 255, 255)');
          const tail = await m.evaluate((e) => { const c = getComputedStyle(e, '::before'); return { content: c.content, bg: c.backgroundColor, w: c.width }; });
          expect(tail.content, 'tail').toBe('""');
          expect(tail.bg, 'the tail is the bubble colour').toBe(me ? 'rgb(217, 253, 211)' : 'rgb(255, 255, 255)');
          const time = m.locator('time');
          if (await time.count()) {
            const [mb, tb] = [(await m.boundingBox())!, (await time.boundingBox())!];
            expect(tb.x + tb.width, 'time at the right').toBeLessThanOrEqual(mb.x + mb.width);
            expect(mb.x + mb.width - (tb.x + tb.width), 'time at the right').toBeLessThanOrEqual(12);
            expect(mb.y + mb.height - (tb.y + tb.height), 'time at the bottom').toBeLessThanOrEqual(8);
            await expect(time.locator('.msg-ticks')).toHaveCount(me ? 1 : 0);
            if (me) await expect(time.locator('.msg-ticks')).toHaveCSS('stroke', 'rgb(83, 189, 235)');
          }
        }
      }
    });

    test('typing bar and voice-note avatar are pictures only; text sizes unchanged; Malayalam Noto Sans Malayalam 1.7', async ({ page }) => {
      await page.goto('/');
      for (const tb of await page.locator('.chat-tb').all()) {
        await expect(tb).toHaveAttribute('aria-hidden', 'true');
        await expect(tb).toHaveCSS('pointer-events', 'none');
        await expect(tb).toContainText('Message');
        expect(await tb.locator('a, button, input, [tabindex]').count()).toBe(0);
      }
      expect(await page.locator('.chat-tb').count()).toBe(await page.locator('figure.chat').count());
      await expect(page.locator('figure.chat .msg').first()).toHaveCSS('font-size', '15px');
      await expect(page.locator('figure.chat .msg time').first()).toHaveCSS('font-size', '14px');
      await expect(page.locator('figure.chat .chat-who').first()).toHaveCSS('font-size', '15px');
      await expect(page.locator('figure.chat .chat-bar small').first()).toHaveCSS('font-size', '14px');
      await expect(page.locator('figure.chat figcaption').first()).toHaveCSS('font-size', '16px');
      if (HI) {
        const ml = page.locator('figure.chat .hi-ml').first();
        expect(await ml.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/Noto Sans Malayalam/);
        const [fs, lh] = await ml.evaluate((e) => [parseFloat(getComputedStyle(e).fontSize), parseFloat(getComputedStyle(e).lineHeight)]);
        expect(lh / fs).toBeCloseTo(1.7, 2);
        for (const av of await page.locator('.hi-vn-av').all()) {
          await expect(av).toHaveAttribute('aria-hidden', 'true');
          await expect(av.locator('.hi-vn-mic')).toHaveCount(1);
        }
        expect(await page.locator('.hi-vn-av').count()).toBe(await page.locator('.hi-vn').count());
        // UI-FIXES-1 B1: the play icon is a picture now (no button, read as "Voice note, N seconds" by the bubble's sr-only text)
        await expect(page.locator('.hi-vn-btn').first()).toHaveAttribute('aria-hidden', 'true');
        await expect(page.locator('.hi-vn button')).toHaveCount(0);
      }
    });

    // UI-FIXES-1 B1 (Navaneeth, 10 Dec 2026): the mocks' pictures of controls do nothing. Break it catches: a back arrow, call icon,
    // emoji, attach, mic, "Message" field or voice-note part that is focusable, shows a hand, or changes the page when tapped.
    test('B1: every phone mock is "Example conversation: <caption>"; its pictures of controls are not focusable, show no hand and change nothing when tapped', async ({ page }) => {
      await page.goto('/');
      await page.locator('.chats').scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
      const reqs: string[] = [];
      page.on('request', (r) => reqs.push(r.url()));
      for (const f of await page.locator('figure.chat').all()) {
        const cap = (await f.locator('figcaption').textContent())!.replace('Example conversation: ', '');
        await expect(f).toHaveAccessibleName(`Example conversation: ${cap}`);
      }
      await expect(page.locator('figure.chat').locator('a, button, input, select, textarea, [tabindex], [contenteditable], [role="button"]')).toHaveCount(0);
      const row = page.locator('.chats');
      const before = await row.evaluate((e) => e.outerHTML);
      const parts = page.locator('figure.chat :is(.chat-bar > .chat-ic, .chat-ics .chat-ic, .chat-tb-field svg, .chat-tb-field > span, .chat-tb-mic, .hi-vn-btn, .hi-vn-wave, .hi-vn-av)');
      expect(await parts.count()).toBeGreaterThanOrEqual((await page.locator('figure.chat').count()) * 6);
      for (const el of await parts.all()) {
        await el.scrollIntoViewIfNeeded();
        const b = (await el.boundingBox())!;
        const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
        expect(await page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x, y]), 'cursor over a picture of a control').toBe('default');
        if (!isMobile(page)) await page.mouse.move(x, y);
        await page.mouse.click(x, y);
      }
      await page.waitForTimeout(300);
      expect(await row.evaluate((e) => e.outerHTML), 'the chat row changed after the taps').toBe(before);
      expect(reqs).toEqual([]);
      await row.focus();
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('figure.chat')), 'Tab went into a mock').toBe(false);
    });

    test('contrast: every text colour on its bubble / header / chip ≥ 4.5:1 (measured, logged for the report)', async ({ page }) => {
      await page.goto('/');
      for (const card of await page.locator('figure.chat').all()) {
        for (const p of await textPairs(card)) {
          const r = ratio(rgb(p.fg), rgb(p.bg));
          note(`chat "${p.text}" ${p.fg} on ${p.bg}: ${r.toFixed(2)}`);
          expect(r, `${p.text}: ${p.fg} on ${p.bg}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    test('the swipe row and the captions stay; with cardDepth the card keeps "shadow only" (no tint)', async ({ page }) => {
      await page.goto('/');
      await expect(page.locator('.chats')).toHaveCSS('overflow-x', 'auto');
      await expect(page.locator('.chats').locator('xpath=following-sibling::*[1]')).toHaveCount(1);
      await expect(page.locator('figure.chat figcaption').first()).toHaveCSS('font-weight', '700');
      if (CD || PG) {
        for (const part of ['.chat-bar', '.chat-body']) {
          const c = page.locator(`figure.chat > ${part}`).first();
          expect(await c.evaluate((e) => getComputedStyle(e).boxShadow), part).not.toBe('none');
        }
        await expect(page.locator('figure.chat > .chat-bar').first()).toHaveCSS('background-image', 'none');
      }
    });
  });
  // ——— item 5: clinic card photo ———
  // Breaks: a physical clinic card without the 16:9 top photo, or with a placeholder that claims to be the clinic (alt not ""), not lazy,
  // no width/height, too heavy; the online card with a photo instead of the video icon; cards in a row that no longer line up.
  test.describe('item 5 — clinic card photo', () => {
    for (const url of ['/clinics.html', '/']) {
      test(`${url}: physical clinics get the 16:9 placeholder on top (alt="", lazy, width/height); online gets the line video icon`, async ({ page }) => {
        await page.goto(url);
        const cards = page.locator('article.clinic-card');
        const n = await cards.count();
        expect(n).toBeGreaterThan(0);
        for (let i = 0; i < n; i++) {
          const card = cards.nth(i);
          const online = await card.evaluate((e) => e.classList.contains('clinic-card-online'));
          const top = card.locator('> :first-child');
          if (online) {
            await expect(top).toHaveClass(/cc-photo-online/);
            await expect(top).toHaveAttribute('aria-hidden', 'true');
            await expect(card.locator('img')).toHaveCount(0);
            await expect(top.locator('svg')).toHaveCSS('stroke-width', '1.5px');
            // the 1.5 px is DRAWN at 1.5 px: vector-effect does not inherit, so every shape needs it (else it scales to 4.5 px at 72 px)
            expect(await top.locator('svg *').evaluateAll((els) => els.map((e) => getComputedStyle(e).vectorEffect))).toEqual(expect.arrayContaining(['non-scaling-stroke']));
            expect(await top.locator('svg *').evaluateAll((els) => els.filter((e) => getComputedStyle(e).vectorEffect !== 'non-scaling-stroke').length)).toBe(0);
          } else {
            await expect(top).toHaveJSProperty('tagName', 'IMG');
            await expect(top).toHaveAttribute('alt', '');
            await expect(top).toHaveAttribute('loading', 'lazy');
            await expect(top).toHaveAttribute('width', '800');
            await expect(top).toHaveAttribute('height', '450');
            expect(await top.getAttribute('src')).toMatch(/^\/_astro\/placeholder\.[\w-]+\.webp$/);
          }
          await top.scrollIntoViewIfNeeded();
          const [tb, cb] = [(await top.boundingBox())!, (await card.boundingBox())!];
          expect(tb.width / tb.height, 'photo 16:9').toBeCloseTo(16 / 9, 1);
          expect(Math.abs(tb.x - cb.x) + Math.abs(tb.y - cb.y), 'edge to edge at the top of the card').toBeLessThanOrEqual(2);
          expect(Math.abs(tb.width - cb.width)).toBeLessThanOrEqual(2);
          const r = await top.evaluate((e) => getComputedStyle(e).borderTopLeftRadius);
          expect(parseFloat(r)).toBeGreaterThanOrEqual(20);
        }
      });
    }

    test('the placeholder file: webp ≤ 40 KB, 16:9, no text in the page about a clinic photo', async ({ page }) => {
      const f = readdirSync(path.join(DIST, '_astro')).find((x) => /^placeholder\..*\.webp$/.test(x))!;
      expect(statSync(path.join(DIST, '_astro', f)).size).toBeLessThanOrEqual(40 * 1024);
      const m = await sharp(path.join(DIST, '_astro', f)).metadata();
      expect([m.format, m.width! / m.height!]).toEqual(['webp', 16 / 9]);
      await page.goto('/clinics.html');
      expect(await page.locator('img[alt*="clinic" i][src*="placeholder"]').count(), 'a placeholder never names a clinic').toBe(0);
    });

    test('/clinics.html: cards in a row line up (same top, same height, photos the same height)', async ({ page }) => {
      await page.goto('/clinics.html');
      const boxes = await page.locator('article.clinic-card').evaluateAll((cs) => cs.map((c) => { const r = c.getBoundingClientRect(); const p = c.firstElementChild!.getBoundingClientRect(); return { y: Math.round(r.top), h: Math.round(r.height), ph: Math.round(p.height) }; }));
      const rows = new Map<number, typeof boxes>();
      for (const b of boxes) rows.set(b.y, [...(rows.get(b.y) ?? []), b]);
      if (!isMobile(page)) expect(rows.size, 'several cards per row at 1440').toBeLessThan(boxes.length);
      for (const row of rows.values()) {
        expect(new Set(row.map((b) => b.h)).size, 'card heights in a row').toBe(1);
        expect(new Set(row.map((b) => b.ph)).size, 'photo heights in a row').toBe(1);
      }
    });
  });
  // ——— item 1: the floating WhatsApp button is always there ———
  // Breaks: the button hidden, faded or click-through anywhere (the OFF script's .wa-away, the phone display:none); something on top of it
  // (header, action bar, cookie banner, a card); at the end of a page it covers a link, a button or a line of text; under the action bar
  // or without the 12 px gap; over the open menu (a user-opened dialog must cover it); printed.
  test.describe('item 1 — WhatsApp button always visible', () => {
    test('every page, top / middle / bottom: the button is the topmost thing at its centre, opaque, ≥ 44 px; at the end it covers nothing', async ({ page }) => {
      test.setTimeout(240_000);
      const bad: string[] = [];
      for (const url of ALL) {
        await page.goto(url);
        for (const where of ['top', 'middle', 'bottom'] as const) {
          await page.evaluate((w) => { const h = document.documentElement.scrollHeight - innerHeight; scrollTo(0, w === 'top' ? 0 : w === 'middle' ? h / 2 : h); }, where);
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          const r = await page.evaluate(() => {
            const fab = document.querySelector<HTMLElement>('a.wa-float')!;
            const f = fab.getBoundingClientRect(); const cs = getComputedStyle(fab);
            const hit = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
            return { top: !!hit && fab.contains(hit), op: cs.opacity, pe: cs.pointerEvents, vis: cs.visibility, h: f.height, w: f.width, inView: f.bottom <= innerHeight && f.top >= 0 };
          });
          if (!r.top || r.op !== '1' || r.pe === 'none' || r.vis !== 'visible' || r.h < 44 || !r.inView) bad.push(`${url} ${where}: ${JSON.stringify(r)}`);
        }
        // at the very end of the page: nothing seen (link, button, field, text) under the button or within 6 px of it
        const under = await page.evaluate(() => {
          const fab = document.querySelector<HTMLElement>('a.wa-float')!;
          const f = fab.getBoundingClientRect(); const G = 6;
          const hit = (r: DOMRect) => r.width > 0 && r.height > 0 && r.right > f.left - G && r.left < f.right + G && r.bottom > f.top - G && r.top < f.bottom + G;
          const seen = (e: Element) => (e as HTMLElement).checkVisibility({ visibilityProperty: true, opacityProperty: true });
          const out: string[] = [];
          for (const el of document.querySelectorAll('a[href], button, summary, [role="button"], input, select, textarea')) {
            if (fab.contains(el) || el.closest('.action-bar')) continue;
            for (const r of el.getClientRects()) if (hit(r) && seen(el)) out.push(el.outerHTML.slice(0, 60));
          }
          const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const range = document.createRange();
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const el = n.parentElement!;
            if (!n.textContent!.trim() || fab.contains(el) || el.closest('.sr-only, .skip-link, .action-bar')) continue;
            range.selectNodeContents(n);
            for (const r of range.getClientRects()) if (hit(r) && seen(el)) out.push(`text "${n.textContent!.trim().slice(0, 30)}"`);
          }
          return out;
        });
        if (under.length) bad.push(`${url} end: covers ${under.join(' | ')}`);
      }
      expect(bad).toEqual([]);
    });

    // Break: the room kept clear of the button when a link is reached with Tab (scroll-padding-bottom) lost to base.css or missing above
    // 768 px — a keyboard user's focused link then sits under the button (WCAG 2.4.11).
    test('keyboard: every link or button reached with Tab scrolls clear of the button (never half or more under it), phone, desktop and a landscape phone', async ({ page }) => {
      test.setTimeout(240_000);
      const sizes = isMobile(page) ? [page.viewportSize()!] : [page.viewportSize()!, { width: 844, height: 390 }];
      const bad: string[] = [];
      for (const vp of sizes) {
        await page.setViewportSize(vp);
        for (const url of ['/', '/clinics.html', '/blog.html', '/in-the-news.html', '/programmes.html', '/contact.html']) {
          await page.goto(url);
          await page.locator('body').click({ position: { x: 1, y: 1 } }).catch(() => {});
          await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
          for (let i = 0; i < 90; i++) {
            await page.keyboard.press('Tab');
            const r = await page.evaluate(() => {
              const a = document.activeElement as HTMLElement | null; const fab = document.querySelector('a.wa-float')!;
              if (!a || a === document.body || fab.contains(a) || a.closest('.action-bar, dialog')) return null;
              const e = a.getBoundingClientRect(), f = fab.getBoundingClientRect();
              const w = Math.max(0, Math.min(e.right, f.right) - Math.max(e.left, f.left)), h = Math.max(0, Math.min(e.bottom, f.bottom) - Math.max(e.top, f.top));
              const area = e.width * e.height;
              return area > 0 && (w * h) / area >= 0.5 ? `${(a.textContent || a.getAttribute('aria-label') || a.tagName).trim().slice(0, 30)} ${Math.round((100 * w * h) / area)} %` : null;
            });
            if (r) bad.push(`${vp.width}×${vp.height} ${url}: ${r}`);
          }
        }
      }
      expect(bad).toEqual([]);
    });

    test('phones: 12 px above the action bar, on top of it; the user-opened menu covers it; desktop: 18 px from the corner', async ({ page }) => {
      await page.goto('/');
      const fab = page.locator('a.wa-float');
      await expect(fab).toHaveCSS('z-index', '70');
      const f = (await fab.boundingBox())!;
      if (isMobile(page)) {
        const bar = (await page.locator('.action-bar').boundingBox())!;
        expect(Math.round(bar.y - (f.y + f.height)), 'gap to the action bar').toBe(12);
        await page.locator('.menu-btn').click();
        await expect(page.locator('#menu-panel')).toHaveJSProperty('open', true);
        expect(await page.evaluate(() => { const r = document.querySelector('a.wa-float')!.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h?.closest('a.wa-float'); }), 'the open menu sits above it').toBe(false);
      } else {
        const vp = page.viewportSize()!;
        expect(Math.round(vp.height - (f.y + f.height))).toBe(18);
        expect(Math.round(vp.width - (f.x + f.width))).toBe(18);
      }
    });

    test('the cookie banner (when shown) sits 12 px above the button; the button keeps its text, link and focus ring; not printed', async ({ page }) => {
      await page.goto('/');
      const fab = page.locator('a.wa-float');
      await expect(fab).toHaveAttribute('aria-label', 'Chat on WhatsApp');
      expect(await fab.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\d+/);
      await fab.focus();
      if (!isMobile(page)) { await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); }
      expect(await fab.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
      if (TRACK) {
        // the banner opens on its own on a first visit (no choice stored): measured, not read from the CSS
        const banner = page.locator('#cookie-banner');
        await expect(banner).toBeVisible();
        const [b, f] = [(await banner.boundingBox())!, (await fab.boundingBox())!];
        expect(Math.round(f.y - (b.y + b.height)), 'the banner sits 12 px above the button').toBe(12);
        expect(await page.evaluate(() => { const r = document.querySelector('a.wa-float')!.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h?.closest('a.wa-float'); }), 'the button is not under the banner').toBe(true);
      } else console.log('[cookie] not in this build (tracking OFF) — measured in the TEST_TRACKING=1 run of test:ui-polish');
      await page.emulateMedia({ media: 'print' });
      await expect(fab).toBeHidden();
    });
  });
  // ——— item 6: the plate without the cloth (only with homeInteractive) ———
  // Breaks: the cloth still there, or the plate photo resized / moved (the portion shapes would no longer sit on the food); the dim layer
  // a white square outside the plate; the vegetables not at rest once the section is in view (UI-FIXES-1 B2 replaced "open on load"),
  // or that opening takes focus, scrolls or is read out; a tap outside or Escape that does not go back to the vegetables; another part
  // that no longer takes over; a numbers change.
  test.describe('item 6 — plate cut-out, vegetables at rest once in view', () => {
    test.skip(!HI, 'homeInteractive ON builds only');
    const SHAPES = ['0,0 560,0 560,570 470,500 80,470 0,470', '560,0 1000,0 1000,1000 560,1000', '0,470 80,470 470,500 560,570 560,1000 0,1000'];

    test('the photo: same 1254 × 1254 canvas, see-through outside the rim, solid inside; portion shapes unchanged; dim cut to the rim', async ({ page }) => {
      await page.goto('/');
      const srcset = (await page.locator('.hi-plate-base source[type="image/webp"]').getAttribute('srcset'))!;
      const files = srcset.split(',').map((x) => x.trim().split(' '));
      expect(files.map((f) => f[1])).toEqual(['480w', '720w', '1040w', '1254w']);
      const big = path.join(DIST, files[3][0]);
      const { data, info } = await sharp(big).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect([info.width, info.height]).toEqual([1254, 1254]);
      const a = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
      for (const [x, y] of [[5, 5], [1248, 5], [5, 1248], [1248, 1248], [620, 1220]]) expect(a(x, y), `cloth at ${x},${y}`).toBe(0);
      for (const [x, y] of [[620, 605], [60, 605], [1180, 605], [620, 40], [620, 1170]]) expect(a(x, y), `plate at ${x},${y}`).toBe(255);
      expect(await page.locator('.hi-plate-hits polygon').evaluateAll((ps) => ps.map((p) => p.getAttribute('points')))).toEqual(SHAPES);
      expect(await page.locator('.hi-plate-hits circle').evaluate((c) => [c.getAttribute('cx'), c.getAttribute('cy'), c.getAttribute('r')])).toEqual(['500', '486', '468']);
      await expect(page.locator('.hi-plate-dim')).toHaveCSS('clip-path', 'ellipse(46.99% 46.35% at 49.49% 48.27%)');
      await expect(page.locator('.hi-plate-base img')).toHaveAttribute('width', '1254');
    });

    test('in view the vegetables are open: box shown, not read out, no focus moved (UI-FIXES-1 B2: not before the section is seen)', async ({ page }) => {
      await page.goto('/');
      await page.waitForLoadState('networkidle');
      await expect(page.locator('.hi-plate-tip'), 'open before the section was seen').not.toHaveClass(/is-on/);
      await page.locator('#home-plate').scrollIntoViewIfNeeded();
      await expect(page.locator('.hi-plate-lift-veg')).toHaveClass(/is-on/);
      const tip = page.locator('.hi-plate-tip');
      await expect(tip).toHaveClass(/is-on/);
      await expect(tip).toHaveAttribute('data-k', 'veg');
      await expect(tip).toHaveAttribute('aria-live', 'off');
      await expect(tip).toContainText('150 kcal');
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
      for (const b of await page.locator('.hi-plate-btn').all()) await expect(b).toHaveAttribute('aria-pressed', 'false');
    });

    test('a tap outside or Escape goes back to the vegetables; another part takes over; every part reachable by keyboard and tap', async ({ page }) => {
      await page.goto('/');
      const tip = page.locator('.hi-plate-tip');
      await page.locator('.hi-plate').scrollIntoViewIfNeeded();
      const box = (await page.locator('.hi-plate').boundingBox())!;
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);  // rice
      await expect(tip).toHaveAttribute('data-k', 'rice');
      await page.locator('#home-plate h2').click();
      await expect(tip).toHaveAttribute('data-k', 'veg');
      await expect(tip).toHaveClass(/is-on/);
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);  // rice
      await expect(tip).toHaveAttribute('data-k', 'rice');
      await page.keyboard.press('Escape');
      await expect(tip).toHaveAttribute('data-k', 'veg');
      await expect(tip).toHaveClass(/is-on/);
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);  // rice
      await expect(page.locator('.hi-plate-lift-rice')).toHaveClass(/is-on/);
      await expect(page.locator('.hi-plate-lift-veg')).not.toHaveClass(/is-on/);
      await expect(tip).toHaveAttribute('data-k', 'rice');
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.75);  // fish
      await expect(tip).toHaveAttribute('data-k', 'fish');
      for (const k of ['rice', 'veg', 'fish']) {
        const b = page.locator(`.hi-plate-btn-${k}`);
        await b.focus();
        await page.keyboard.press('Enter');
        await expect(b).toHaveAttribute('aria-pressed', 'true');
        await expect(tip).toHaveAttribute('data-k', k);
        await expect(tip).toHaveAttribute('aria-live', 'polite');
      }
    });
  });
  // ——— item 4: hover on every IN card ———
  // Breaks: a card that does not lift 3 px with the deeper shadow on hover, or changes anything else (border, colour, background, scale);
  // a timing other than 180 ms ease-out; a lift on phones (sticky hover); a link card that does not lift for the keyboard; movement with
  // reduced motion; a lifted card in print.
  test.describe('item 4 — card hover', () => {
    const HOVER = 'rgba(26, 14, 80, 0.08) 0px 2px 4px 0px, rgba(26, 14, 80, 0.22) 0px 16px 32px -12px';
    const look = (l: Locator) => l.evaluate((e) => { const c = getComputedStyle(e); return { b: c.borderColor, bg: c.backgroundColor, fg: c.color, o: c.outlineStyle }; });
    const shadowOf = (card: Locator, sel: string) => sel === 'figure.chat' ? card.locator('> .chat-body') : card;
    for (const [url, sels] of Object.entries(PAGES)) {
      test(`${url}: each IN card lifts 3 px with the deeper shadow on hover (mouse only), nothing else changes`, async ({ page }) => {
        await page.goto(url);
        const hoverDevice = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches);
        expect(hoverDevice, 'desktop has a mouse, the phone has not').toBe(!isMobileVp(page));
        for (const sel of sels) {
          const card = page.locator(sel).first();
          await card.scrollIntoViewIfNeeded();
          await expect(card).toHaveCSS('transition', /transform 0\.18s ease-out/);
          const before = await look(card);
          const box = (await card.boundingBox())!;
          await page.mouse.move(box.x + 6, box.y + box.height - 6);
          if (hoverDevice) {
            await expect(card, sel).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -3)');
            await expect(shadowOf(card, sel), sel).toHaveCSS('box-shadow', HOVER);
          } else {
            await expect(card, sel).toHaveCSS('transform', 'none');
          }
          expect(await look(card), `${sel}: only transform + shadow change`).toEqual(before);
          await page.mouse.move(0, 0);
          await expect(card).toHaveCSS('transform', 'none');
        }
      });
    }

    test('keyboard: a card with a link lifts while a link in it has keyboard focus; reduced motion: shadow only; print: nothing', async ({ page }) => {
      await page.goto('/in-the-news.html');
      const card = page.locator('.news-card').first();
      await card.locator('a').focus();
      await expect(card).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -3)');
      await expect(card).toHaveCSS('outline-style', 'solid');  // the focus ring stays
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(card).toHaveCSS('transform', 'none');
      await expect(card).toHaveCSS('box-shadow', HOVER);
      await page.emulateMedia({ reducedMotion: null, media: 'print' });
      await expect(card).toHaveCSS('transform', 'none');
    });

    test('every card of the inventory is covered by the hover rule', () => {
      const css = builtCss(DIST).filter((f) => /ui-polish/.test(f.file)).map((f) => f.css).join('\n');
      for (const c of IN) expect(css, c.sel).toContain(c.sel.replace(':not(.clinic-card-online)', '').replace(' > ', '>'));
    });
  });

  // ——— item 7: the hero call block ———
  // Breaks: sizes / weights / colours other than the brief's; words changed; the block below the fold at 1440 × 768; the number wrapping.
  test.describe('item 7 — hero call block', () => {
    test('number 28 / 24 px 800 ink; the line under it 15 px 600 grey; trust points 17 / 15 px 700 ink, icons 20 px purple; same words', async ({ page }) => {
      await page.goto('/');
      const m = isMobileVp(page);
      const num = page.locator('.hero .callline > span');
      await expect(num).toHaveCSS('font-size', m ? '24px' : '28px');
      await expect(num).toHaveCSS('font-weight', '800');
      await expect(num).toHaveCSS('color', 'rgb(26, 14, 80)');
      const small = page.locator('.hero .callline small');
      await expect(small).toHaveCSS('font-size', '15px');
      await expect(small).toHaveCSS('font-weight', '600');
      await expect(small).toHaveCSS('color', 'rgb(92, 84, 120)');
      await expect(small).toHaveText('Call us to book. Call line: 8 am – 8 pm, all 7 days');
      const trust = page.locator('.hero .trust');
      await expect(trust).toHaveCSS('font-size', m ? '15px' : '17px');
      await expect(trust).toHaveCSS('font-weight', '700');
      await expect(trust).toHaveCSS('color', 'rgb(26, 14, 80)');
      await expect(trust.locator('li')).toHaveText(['60,000+ patients in Kerala', 'Doctor-led', 'Evidence-based modern medicine']);
      for (const ic of await trust.locator('svg').all()) {
        expect(await ic.evaluate((e) => [e.getBoundingClientRect().width, getComputedStyle(e).color])).toEqual([20, 'rgb(74, 47, 160)']);
      }
      for (const [t, bg] of [[num, WHITE], [small, WHITE], [trust, WHITE]] as const) {
        const r = ratio(rgb(await t.evaluate((e) => getComputedStyle(e).color)), bg);
        note(`hero "${(await t.innerText()).slice(0, 24)}" on white: ${r.toFixed(2)}`);
        expect(r).toBeGreaterThanOrEqual(4.5);
      }
      // the number stays on one line; nothing sticks out sideways
      const lh = await num.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e.firstChild!); return r.getClientRects().length; });
      expect(lh, 'the number on one line').toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });

    test('desktop 1440 × 768: the whole call block and trust points are above the fold', async ({ page }) => {
      test.skip(isMobileVp(page), 'desktop only');
      await page.setViewportSize({ width: 1440, height: 768 });
      await page.goto('/');
      expect((await page.locator('.hero .trust').boundingBox())!.y + (await page.locator('.hero .trust').boundingBox())!.height).toBeLessThanOrEqual(768);
    });
  });

  // ——— item 8: text links with an arrow ———
  // Breaks: no underline growing on hover / keyboard focus, or one that is not 2 px brand purple from the left in 200 ms; the arrow not
  // moving 2 px up-right; movement with reduced motion; the focus ring gone.
  test.describe('item 8 — arrow links', () => {
    for (const [url, link] of [['/in-the-news.html', '.nw-read'], ['/blog.html', '.pc-link'], ['/our-story.html', '.nw-read']] as const) {
      test(`${url} ${link}: underline grows from the left, arrow moves 2 px up-right; same on keyboard focus; reduced motion`, async ({ page }) => {
        await page.goto(url);
        const a = page.locator(link).first();
        const line = async () => a.locator('.ul-t').evaluate((e) => { const c = getComputedStyle(e, '::after'); return { t: c.transform, h: c.height, bg: c.backgroundColor, o: c.transformOrigin, tr: c.transition }; });
        const icon = a.locator('.ico');
        await a.scrollIntoViewIfNeeded();
        expect(await line()).toMatchObject({ t: 'matrix(0, 0, 0, 1, 0, 0)', h: '2px', bg: 'rgb(74, 47, 160)', tr: 'transform 0.2s ease-out' });
        expect((await line()).o).toMatch(/^0px /);
        if (!isMobileVp(page)) {
          await a.hover();
          await expect.poll(async () => (await line()).t).toBe('matrix(1, 0, 0, 1, 0, 0)');
          await expect(icon).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 2, -2)');
          await page.mouse.move(0, 0);
        }
        await a.focus();
        await expect.poll(async () => (await line()).t).toBe('matrix(1, 0, 0, 1, 0, 0)');
        await expect(icon).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 2, -2)');
        const card = page.locator(link === '.nw-read' ? '.news-card' : '.post-card').first();
        await expect(card).toHaveCSS('outline-style', 'solid');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(icon).toHaveCSS('transform', 'none');
        expect((await line()).t).toBe('matrix(1, 0, 0, 1, 0, 0)');
        expect((await line()).tr).toMatch(/^(none|all 0s ease 0s|transform 0s)/);
      });
    }
  });
  // ——— item 9: the white footer logo ———
  // Breaks: a redrawn or recoloured logo (anything but the "Sugar" fills changed), the white tile still behind it, a different size or
  // alt, the header logo changed.
  test.describe('item 9 — white footer logo', () => {
    test('the file is the logo with only #512480 → #FFFFFF; footer: no tile, 44 px tall, same alt; header logo unchanged', async ({ page }) => {
      const orig = readFileSync(path.join(process.cwd(), 'public/sugarcare-logo.svg'), 'utf8');
      const rev = readFileSync(path.join(DIST, 'images/sugarcare-logo-reversed.svg'), 'utf8');
      expect(rev).toBe(orig.replaceAll('#512480', '#FFFFFF'));
      expect((rev.match(/#FFFFFF/g) ?? []).length).toBe(5);
      expect(rev).toContain('fill="#F36F21"');
      await page.goto('/');
      const logo = page.locator('.site-footer img.logo');
      await expect(logo).toHaveAttribute('src', '/images/sugarcare-logo-reversed.svg');
      await expect(logo).toHaveAttribute('alt', 'SugarCARE Clinics');
      await expect(page.locator('.site-footer .logo-tile')).toHaveCount(0);
      await logo.scrollIntoViewIfNeeded();
      expect((await logo.boundingBox())!.height).toBe(44);
      expect(await logo.evaluate((e) => getComputedStyle(e.parentElement!).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
      await expect(page.locator('header img').first()).toHaveAttribute('src', '/sugarcare-logo.svg');
    });
  });
});
