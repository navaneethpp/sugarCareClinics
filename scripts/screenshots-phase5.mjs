#!/usr/bin/env node
// Phase 5 screenshots (light mode, Chromium via Playwright) → $SHOTS_DIR/{key,390-light,1440-light}/ (the ORPHAN branch's worktree,
// shots/website-phase-5 — never the feature branch, never docs/shots).
//   normal build      npm run build                          → SHOTS_DIR=../shots-website-phase-5 node scripts/screenshots-phase5.mjs normal
//   tracking test build  TEST_TRACKING=1 npm run build       → SHOTS_DIR=… node scripts/screenshots-phase5.mjs tracking   (banner shots, files end in -on)
// The built folder is served WITH the headers of vercel.json (scripts/serve-with-headers.mjs), so the pictures show the real CSP at work.
// Made-up data only. The Our story team-preview shot (PREVIEW_ALL_PEOPLE) is never taken: no preview build is used here.
// No request leaves this machine: the YouTube player is answered locally with a stub.
import { mkdir, appendFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from './serve-with-headers.mjs';

const MODE = process.argv[2];
if (!['normal', 'tracking'].includes(MODE)) { console.error('usage: node scripts/screenshots-phase5.mjs normal|tracking'); process.exit(1); }
if (!process.env.SHOTS_DIR) { console.error('SHOTS_DIR is required (the shots branch worktree, e.g. ../shots-website-phase-5)'); process.exit(1); }
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.env.SHOTS_DIR);
const DIST = path.join(ROOT, MODE === 'normal' ? 'dist' : 'dist-tracking');
const ON = MODE === 'normal' ? '' : '-on';

const noSticky = (page) => page.addStyleTag({ content: 'header.site-header { position: static !important; } .action-bar, .wa-float { display: none !important; }' });
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const htmlPages = async (dir, base = dir) => {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlPages(full, base)));
    else if (e.name.endsWith('.html')) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
};

const srv = await serve({ dir: DIST });
const BASE = srv.url;
const STUB = { status: 200, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#EDE9F9;font:600 16px sans-serif;display:grid;place-items:center;height:100vh;color:#1A0E50">Video player (stub — nothing was fetched)</body>' };
let browser;
const notes = { key: [], '390-light': [], '1440-light': [] };
try {
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctxFor = (w, h, scale = 2, mobile = w < 900) => browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: scale, colorScheme: 'light', bypassCSP: true /* only so the picture helper may add a <style> that hides the sticky bars; the header test is tests/csp.spec.ts */ });
  const go = async (page, url) => {
    await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill(STUB));
    const r = await page.goto(BASE + url);
    if (r?.status() !== 200) throw new Error(`${url} answered ${r?.status()}`);
    await page.waitForLoadState('networkidle');
  };
  await mkdir(path.join(OUT, 'key'), { recursive: true });
  const key = (f) => path.join(OUT, 'key', f);
  const shot = async (page, file, text, opts = {}) => { await page.screenshot({ path: key(file), ...opts }); notes.key.push(`${file} — ${text}`); console.log(`key/${file}`); };
  const section = async (page, sel, file, text) => {
    await noSticky(page); await settle(page);
    await page.locator(sel).first().scrollIntoViewIfNeeded(); await settle(page);
    await page.locator(sel).first().screenshot({ path: key(file) });
    notes.key.push(`${file} — ${text} (this section only; the sticky header and floating buttons are hidden for the picture)`); console.log(`key/${file}`);
  };

  if (MODE === 'normal') {
    // ---- 390 and 1440: first screens of the key pages ----
    for (const [w, h, mobile] of [[390, 844, true], [1440, 900, false]]) {
      const ctx = await ctxFor(w, h, 2, mobile); const page = await ctx.newPage();
      await go(page, '/');
      await shot(page, `home-${w}.png`, `open / at ${w} px, first screen (hero lead: no one-word last line, A3)`);
      await go(page, '/edappal.html');
      await shot(page, `clinic-edappal-${w}.png`, `open /edappal.html (a clinic page) at ${w} px, first screen`);
      await go(page, '/programmes.html');
      await shot(page, `programmes-${w}.png`, `open /programmes.html (a programme page) at ${w} px, first screen (hero lead: A3)`);
      await go(page, '/our-story.html');
      await shot(page, `our-story-${w}.png`, `open /our-story.html at ${w} px, first screen (hero lead: A3; the normal build, no team preview)`);
      await go(page, '/what-we-treat.html');
      await shot(page, `what-we-treat-${w}.png`, `open /what-we-treat.html (a service page) at ${w} px, first screen (hero lead: A3)`);
      await go(page, '/disclaimer.html');
      await shot(page, `legal-disclaimer-${w}.png`, `open /disclaimer.html (a legal page) at ${w} px, first screen`);
      // A4: a section lead under an h2 spans the content width
      await go(page, '/');
      await section(page, '#home-videos', `home-videos-${w}.png`, `open / at ${w} px: the "Videos" section — a row of small video cards, each with its play button at the card centre and the title 12px above it (A1), one frame only (A5)`);
      await go(page, '/metabolic-check.html');
      await section(page, 'section:has(.yt-tall)', `metabolic-check-videos-${w}.png`, `open /metabolic-check.html at ${w} px: "Why these tests matter" — small video cards (A1, A5)`);
      await go(page, '/what-we-treat.html');
      await noSticky(page); await settle(page);
      await page.locator('main .wrap > h2 + p.big').first().scrollIntoViewIfNeeded(); await settle(page);
      await page.locator('main .wrap:has(> h2 + p.big)').first().screenshot({ path: key(`section-lead-${w}.png`) });
      notes.key.push(`section-lead-${w}.png — open /what-we-treat.html at ${w} px: an h2 with its lead under it; at 1440 the lead is as wide as the content area (A4)`); console.log(`key/section-lead-${w}.png`);
      await ctx.close();
    }
    // 320: the hero lead of the home page (text wrap at the smallest phone)
    {
      const ctx = await ctxFor(320, 700, 2, true); const page = await ctx.newPage();
      await go(page, '/');
      await shot(page, 'home-320.png', 'open / at 320 px (smallest phone), first screen: the hero lead does not end on one word (A3)');
      await ctx.close();
    }
    // ---- every page, both sizes ----
    const pages = (await htmlPages(DIST)).sort();
    for (const [dir, w, h, mobile] of [['390-light', 390, 844, true], ['1440-light', 1440, 900, false]]) {
      await mkdir(path.join(OUT, dir), { recursive: true });
      const c = await ctxFor(w, h, 1, mobile); const p = await c.newPage();
      let n = 0;
      for (const f of pages) {
        const url = f === 'index.html' ? '/' : '/' + f;
        const slug = (f === 'index.html' ? 'home' : f.replace(/\.html$/, '').replace(/\//g, '-'));
        const file = `${String(++n).padStart(2, '0')}-${slug}.png`;
        const r = await p.goto(BASE + url);
        if (url !== '/404.html' && r?.status() !== 200) throw new Error(`${url} answered ${r?.status()}`);
        await p.waitForLoadState('networkidle'); await noSticky(p); await settle(p);
        await p.screenshot({ path: path.join(OUT, dir, file), fullPage: true });
        notes[dir].push(`${n}. Open ${url} → HTTP ${r?.status()} → ${file}`);
      }
      await c.close();
      console.log(`${dir}: ${n} pages`);
    }
  }

  if (MODE === 'tracking') {
    const bannerNote = 'the consent banner: heading, short text, link to the cookie policy, Accept and Reject the same size, both visible';
    // 390 portrait
    let ctx = await ctxFor(390, 844); let page = await ctx.newPage();
    await go(page, '/');
    await page.locator('#cookie-banner').waitFor({ state: 'visible' });
    await shot(page, `banner-390${ON}.png`, `TEST BUILD (TEST_TRACKING=1): open / at 390 px with no stored choice — ${bannerNote}`);
    await ctx.close();
    // 568x320 landscape: the banner is at most 40% of the height (128 px)
    for (const [w, h, name] of [[568, 320, 'banner-568x320'], [667, 375, 'banner-667x375'], [844, 390, 'banner-844x390']]) {
      ctx = await ctxFor(w, h, 2, true); page = await ctx.newPage();
      await go(page, '/');
      await page.locator('#cookie-banner').waitFor({ state: 'visible' }); await settle(page);
      const px = await page.locator('#cookie-banner').evaluate((el) => Math.round(el.getBoundingClientRect().height));
      await shot(page, `${name}${ON}.png`, `TEST BUILD: open / on a phone held sideways (${w} × ${h}) — ${bannerNote}. The banner is ${px} px high = ${Math.round((px / h) * 100)}% of the screen${w === 568 ? ' (limit 40%)' : ''}`);
      await ctx.close();
    }
    ctx = await ctxFor(1440, 900, 2, false); page = await ctx.newPage();
    await go(page, '/');
    await page.locator('#cookie-banner').waitFor({ state: 'visible' });
    await shot(page, `banner-1440${ON}.png`, `TEST BUILD: open / at 1440 px with no stored choice — ${bannerNote}`);
    await ctx.close();
  }
} finally {
  await browser?.close();
  await srv.close();
}
for (const [dir, lines] of Object.entries(notes)) {
  if (!lines.length) continue;
  const header = dir === 'key' ? `Key pictures — ${MODE === 'normal' ? 'normal build (dist/)' : 'TEST BUILD, TEST_TRACKING=1 (dist-tracking/): the consent banner is built; never live'}. Light mode only. Made-up data only.\n` : `Every page of the normal build (dist/), light mode, ${dir.startsWith('390') ? '390 × 844' : '1440 × 900'}, full page. Each step: open the address by typing it (these are pictures, not walks).\n`;
  const file = path.join(OUT, dir, 'steps.txt');
  await mkdir(path.dirname(file), { recursive: true });
  // the key folder gets one block per run (normal, then tracking); the full-page folders are written once
  if (dir === 'key') await appendFile(file, `${header}${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}\n\n`);
  else await writeFile(file, `${header}${lines.join('\n')}\n`);
}
