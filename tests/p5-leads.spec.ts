import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// Phase 5 Part A, leads (normal build): A2 hero lead width only on hero pages, A3 no one-word last line, A4 section leads at full width.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES, 'normal build only');

const DIST = distDir();
const pages = (dir = DIST): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? pages(path.join(dir, e.name)) : e.name.endsWith('.html') && e.name !== '404.html' ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
const html = (f: string) => readFileSync(path.join(DIST, f), 'utf8');
const urlOf = (f: string) => (f === 'index.html' ? '/' : `/${f}`);

// ---------- A2 / A3: hero leads ----------
const heroPages = pages().filter((f) => /class="[^"]*\bhero-lead\b/.test(html(f)));
const plainPages = ['contact.html', ...pages().filter((f) => /class="wrap narrow legal\b/.test(html(f)))];

test.describe('A2: the hero lead cap (40ch) is only on pages with a hero', () => {
  test('hero pages include home, Our story, programmes, a service page and a clinic; legal pages and Contact have none', () => {
    expect(heroPages).toEqual(expect.arrayContaining(['index.html', 'our-story.html', 'programmes.html', 'what-we-treat.html', 'edappal.html']));
    for (const f of plainPages) expect(heroPages, `${f} is a plain page`).not.toContain(f);
    expect(plainPages.length).toBeGreaterThan(5);
  });
  test('hero leads keep the cap: at 1440 the longest line is ≤ 75 characters', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'measured at 1440');
    for (const f of heroPages) {
      await page.goto(urlOf(f));
      const r = await page.evaluate(() => {
        const p = document.querySelector<HTMLElement>('main .hero-lead')!;
        const lines = new Map<number, string>();
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) for (let i = 0; i < n.data.length; i++) {
          const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
          const rect = rg.getClientRects()[0]; if (!rect) continue;
          const key = Math.round(rect.top / 4);
          lines.set(key, (lines.get(key) ?? '') + n.data[i]);
        }
        return Math.max(...[...lines.values()].map((s) => s.replace(/\s+$/, '').length));
      });
      expect(r, `${f}: longest line of the lead`).toBeLessThanOrEqual(75);
    }
  });
  test('legal pages and Contact: the first paragraph has the same reading width (60ch) as the paragraphs below it', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'measured at 1440');
    for (const f of plainPages) {
      await page.goto(urlOf(f));
      const r = await page.evaluate(() => {
        // a paragraph's max-width in "ch" of its own font
        const inCh = (p: Element) => {
          const probe = document.createElement('span');
          probe.style.cssText = 'position:absolute;visibility:hidden;width:1ch;font:' + getComputedStyle(p).font;
          p.append(probe); const ch = probe.getBoundingClientRect().width; probe.remove();
          const mw = parseFloat(getComputedStyle(p).maxWidth);
          return Number.isFinite(mw) ? Math.round(mw / ch) : Infinity;
        };
        const h1 = document.querySelector('main h1')!;
        // the paragraph right after the h1 (the "first paragraph"): on a legal page a "Last updated" line may sit behind the draft notice,
        // so also put a plain paragraph straight after the h1 and measure that (the rule must not depend on the page's own markup)
        const probeP = document.createElement('p'); probeP.textContent = 'x'; h1.after(probeP);
        const first = inCh(probeP); probeP.remove();
        const own = h1.nextElementSibling?.tagName === 'P' ? inCh(h1.nextElementSibling) : null;
        const later = [...document.querySelectorAll('main p')].filter((p) => !h1.nextElementSibling?.isSameNode(p)).slice(0, 3).map(inCh);
        return { first, own, later };
      });
      expect(r.first, `${f}: a paragraph right after the h1`).toBe(60);
      if (r.own !== null) expect(r.own, `${f}: the page's own first paragraph`).toBe(60);
      expect(r.later.length, `${f}: paragraphs below`).toBeGreaterThan(0);
      for (const l of r.later) expect(l, `${f}: paragraphs below`).toBe(60);
    }
  });
});

test.describe('A3: no hero lead ends with a single word on its last line (390 and 1440)', () => {
  test('every hero lead: the last line has at least two words', async ({ page }, info) => {
    const bad: string[] = [];
    for (const f of heroPages) {
      await page.goto(urlOf(f));
      const r = await page.evaluate(() => {
        const p = document.querySelector<HTMLElement>('main .hero-lead')!;
        const lines = new Map<number, string>();
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) for (let i = 0; i < n.data.length; i++) {
          const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
          const rect = rg.getClientRects()[0]; if (!rect) continue;
          const key = Math.round(rect.top / 4);
          lines.set(key, (lines.get(key) ?? '') + n.data[i]);
        }
        const all = [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, s]) => s.trim());
        return { last: all[all.length - 1], n: all.length };
      });
      if (r.n > 1 && r.last.split(/\s+/).filter(Boolean).length < 2) bad.push(`${f} (${info.project.name}): last line "${r.last}" of ${r.n}`);
    }
    expect(bad, 'one-word last lines').toEqual([]);
  });
});
