import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../src/data/site';
import { videoSets, videoById } from '../src/data/videos';
import { distDir } from './helpers/dist';

// Phase 4 FIX-1 (normal build): email line breaks (task 1), video posters (task 3), footer rows (task 4), hero line
// length (task 5). The landscape consent banner (task 2) is in tracking.spec.ts: it needs the tracking test build.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES, 'normal build only');

const DIST = distDir();
const pages = (dir = DIST): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? pages(path.join(dir, e.name)) : e.name.endsWith('.html') && e.name !== '404.html' ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
const html = (f: string) => readFileSync(path.join(DIST, f), 'utf8');
const urlOf = (f: string) => (f === 'index.html' ? '/' : `/${f}`);
const onlyMobile = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'sets its own sizes'));
const onlyDesktop = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'measured at 1440'));

// ---------- task 1: an email never breaks between two letters ----------
// pages that show an email: the footer is on every page (home stands for it) + each page with one inside <main>
const mailPages = ['/', ...pages().filter((f) => /<main\b[\s\S]*?href="mailto:[\s\S]*?<\/main>/.test(html(f))).map(urlOf)].filter((u, i, a) => a.indexOf(u) === i);

test.describe('task 1: email addresses break only at "@" and "."', () => {
  onlyMobile();
  test('pages that show an email include contact and In the news', () => {
    expect(mailPages).toEqual(expect.arrayContaining(['/', '/contact.html', '/in-the-news.html']));
  });
  for (const url of mailPages) {
    for (const width of [320, 360, 390]) {
      test(`${url} at ${width}: no sideways scroll; every line of an email starts at its start, "@" or "."; href and text exact`, async ({ page }) => {
        await page.setViewportSize({ width, height: 780 });
        await page.goto(url);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'sideways scroll').toBe(true);
        const found = await page.evaluate((email) => {
          const out: { href: string | null; text: string; badStarts: string[]; lines: number }[] = [];
          for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="mailto:"]')) {
            if (!a.checkVisibility()) continue;
            // every character of the link text, in order, with the text node it sits in
            const chars: { node: Text; i: number; ch: string }[] = [];
            const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
            for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) for (let i = 0; i < n.data.length; i++) chars.push({ node: n, i, ch: n.data[i] });
            const text = chars.map((c) => c.ch).join('');
            const at = text.indexOf(email);
            const badStarts: string[] = [];
            let lines = 1;
            if (at >= 0) {
              let prevTop: number | null = null;
              for (let k = at; k < at + email.length; k++) {
                const r = document.createRange();
                r.setStart(chars[k].node, chars[k].i); r.setEnd(chars[k].node, chars[k].i + 1);
                const rect = r.getClientRects()[0];
                if (!rect) continue;
                if (prevTop !== null && Math.abs(rect.top - prevTop) > 4) {
                  lines++;
                  if (k > at && !['@', '.'].includes(chars[k].ch)) badStarts.push(`${text.slice(Math.max(at, k - 6), k)}|${text.slice(k, k + 6)}`);
                }
                prevTop = rect.top;
              }
            }
            out.push({ href: a.getAttribute('href'), text: a.textContent ?? '', badStarts, lines });
          }
          return out;
        }, site.email);
        expect(found.length).toBeGreaterThan(0);
        // the narrowest phone on Contact really does wrap the address (so the break points above were exercised)
        if (url === '/contact.html' && width === 320) expect(found.some((f) => f.lines > 1), 'the address should wrap at 320').toBe(true);
        for (const f of found) {
          expect(f.href).toBe(`mailto:${site.email}`);
          expect(f.text).toContain(site.email); // the visible/copied text is the address, with no extra character in it
          expect(f.text).not.toMatch(/[­​-‍⁠﻿]/);
          expect(f.badStarts, 'a line of the email starts in the middle of a word').toEqual([]);
        }
      });
    }
  }
});

// ---------- task 3: video posters ----------
test.describe('task 3: video posters', () => {
  const stub = (page: Page) => page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));
  test('big poster: no title text on the poster; play button named "Play video: <title>"; the caption is there before and after the tap', async ({ page }) => {
    await stub(page);
    await page.goto('/');
    const v = videoById(videoSets.home.main[0]);
    const btn = page.locator('#home-videos .yt-wide button.yt');
    await expect(btn).toHaveAttribute('aria-label', `Play video: ${v.title}`);
    await expect(btn.locator('.yt-title')).toHaveCount(0);
    expect((await btn.innerText()).trim(), 'visible text on the big poster').toBe('');
    const cap = page.locator('#home-videos figcaption');
    await expect(cap).toHaveText(v.caption);
    await btn.click();
    await expect(page.locator('#home-videos .yt-wide iframe')).toHaveCount(1);
    await expect(cap).toHaveText(v.caption);
  });

  test('small cards (home row and Metabolic Health Check): title and play button are one centred group — gap ≤ 24px — and the 9:16 card keeps its size', async ({ page }, info) => {
    await stub(page);
    for (const [url, ids] of [['/', videoSets.home.shorts], ['/metabolic-check.html', videoSets.metabolicCheck]] as const) {
      await page.goto(url);
      const cards = page.locator('.short .yt-box');
      await expect(cards).toHaveCount(ids.length);
      for (const i of [0, ids.length - 1]) {
        const card = cards.nth(i);
        await card.scrollIntoViewIfNeeded();
        const m = await card.evaluate((box) => {
          const r = (el: Element) => el.getBoundingClientRect();
          const title = box.querySelector('.yt-title')!, play = box.querySelector('.yt-play')!;
          const b = r(box);
          const group = { top: Math.min(r(title).top, r(play).top), bottom: Math.max(r(title).bottom, r(play).bottom) };
          return { w: b.width, h: b.height, gap: r(play).top - r(title).bottom, above: group.top - b.top, below: b.bottom - group.bottom, order: r(title).top < r(play).top };
        });
        const label = `${url} card ${i} (${info.project.name})`;
        expect(m.order, label).toBe(true);
        expect(m.gap, `${label}: gap between title and play button`).toBeGreaterThanOrEqual(0);
        expect(m.gap, `${label}: gap between title and play button`).toBeLessThanOrEqual(24);
        expect(Math.abs(m.above - m.below), `${label}: group centred in the card`).toBeLessThanOrEqual(6);
        expect(Math.abs(m.h - (m.w * 16) / 9), `${label}: still 9:16`).toBeLessThanOrEqual(2);
      }
    }
  });

  test('small card size does not change (390: width and height as in Phase 4, ±2 px)', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'size measured at 390');
    await page.goto('/');
    const b = (await page.locator('.short .yt-box').first().boundingBox())!;
    expect(Math.abs(b.width - SHORT_390.w)).toBeLessThanOrEqual(2);
    expect(Math.abs(b.height - SHORT_390.h)).toBeLessThanOrEqual(2);
  });
});
/** measured on e25f62b (Phase 4) at 390 on this machine — the card must not change size */
const SHORT_390 = { w: 150, h: 266.7 };

// ---------- task 4: footer rows at 390 ----------
test.describe('task 4: footer link rows', () => {
  onlyMobile();
  for (const url of ['/', '/contact.html', '/pricing.html']) {
    test(`${url} at 390: every footer link is 44px tall or more, and the gap between rows is equal in each column (±2px)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(url);
      // per column: each link's box (height) and its TEXT box (the lines of its label) — the space you see between two rows
      // is the space between their texts, so it must be the same whether a label takes one line or two
      const cols = await page.evaluate(() => [...document.querySelectorAll<HTMLUListElement>('.site-footer .fgrid ul')].map((ul) =>
        [...ul.querySelectorAll<HTMLElement>('a, button')].filter((e) => e.checkVisibility()).map((e) => {
          const r = e.getBoundingClientRect();
          const rg = document.createRange(); rg.selectNodeContents(e);
          const t = rg.getBoundingClientRect();
          return { label: (e.textContent ?? '').trim().slice(0, 30), h: r.height, textTop: t.top, textBottom: t.bottom, lines: Math.round(t.height / 24) };
        })));
      let links = 0, wrapped = 0;
      for (const rows of cols) {
        for (const r of rows) { links++; if (r.lines > 1) wrapped++; expect(r.h, `footer link "${r.label}"`).toBeGreaterThanOrEqual(44); }
        const gaps = rows.slice(1).map((r, i) => r.textTop - rows[i].textBottom);
        for (const g of gaps) expect(Math.abs(g - gaps[0]), `text-to-text gaps ${gaps.map((x) => x.toFixed(1)).join(', ')} in the column starting "${rows[0]?.label}"`).toBeLessThanOrEqual(2);
      }
      expect(wrapped, 'the test must meet a label that wraps (Metabolic Health Check)').toBeGreaterThan(0);
      expect(links).toBeGreaterThan(15);
    });
  }
});

// ---------- task 5: hero intro lines at 1440 ----------
test.describe('task 5: hero intro / lead lines are at most 75 characters at 1440', () => {
  onlyDesktop();
  const heroPages = pages().filter((f) => /<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p\b/.test(html(f)));
  test('the pages with a hero lead include home and Our story', () => {
    expect(heroPages).toEqual(expect.arrayContaining(['index.html', 'our-story.html']));
    expect(heroPages.length).toBeGreaterThan(8);
  });
  for (const f of heroPages) {
    test(`${urlOf(f)}: longest rendered line of the lead ≤ 75 characters`, async ({ page }) => {
      await page.goto(urlOf(f));
      const r = await page.evaluate(() => {
        const p = document.querySelector<HTMLElement>('main h1 + p');
        if (!p) return null;
        const lines = new Map<number, string>();
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
          for (let i = 0; i < n.data.length; i++) {
            const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1);
            const rect = rg.getClientRects()[0]; if (!rect) continue;
            const key = Math.round(rect.top / 4);
            lines.set(key, (lines.get(key) ?? '') + n.data[i]);
          }
        }
        const all = [...lines.values()].map((s) => s.replace(/\s+$/, ''));
        return { longest: Math.max(...all.map((s) => s.length)), count: all.length, text: p.textContent!.slice(0, 40) };
      });
      expect(r, 'no lead paragraph').not.toBeNull();
      expect(r!.longest, `"${r!.text}…" (${r!.count} lines)`).toBeLessThanOrEqual(75);
    });
  }
});
