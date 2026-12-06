#!/usr/bin/env node
// Phase 4 screenshots (light mode, Chromium via Playwright) → $SHOTS_DIR/{key,390-light,1440-light}/ (the orphan branch's worktree).
// Three builds, one run each (build first with the SAME env, then run this with it):
//   normal          npm run build                                   → node scripts/screenshots-phase4.mjs off
//   tracking ON     TEST_TRACKING=1 npm run build                   → TEST_TRACKING=1 node scripts/screenshots-phase4.mjs tracking
//   switches ON     TEST_SWITCHES=malayalam,glp1 npm run build      → TEST_SWITCHES=malayalam,glp1 node scripts/screenshots-phase4.mjs switches
// FIX-1 (review fixes, folder fix-1/ on the shots branch; two runs, same pairing of build and mode):
//   normal          npm run build                                   → node scripts/screenshots-phase4.mjs fix1
//   tracking ON     TEST_TRACKING=1 npm run build                   → TEST_TRACKING=1 node scripts/screenshots-phase4.mjs fix1-tracking
// Files from a test build end in -on (never live). Made-up data only; no patient data. Starts and stops its own preview on 4322.
import { spawn } from 'node:child_process';
import { mkdir, writeFile, appendFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';

const MODE = process.argv[2];
if (!['off', 'tracking', 'switches', 'fix1', 'fix1-tracking'].includes(MODE)) { console.error('usage: node scripts/screenshots-phase4.mjs off|tracking|switches|fix1|fix1-tracking'); process.exit(1); }
if (!process.env.SHOTS_DIR) { console.error('SHOTS_DIR is required (the shots branch worktree, e.g. ../shots-phase-4)'); process.exit(1); }
const PORT = 4322;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.env.SHOTS_DIR);
const ON = ['off', 'fix1'].includes(MODE) ? '' : '-on';
const BUILD = { off: 'normal build (dist/)', tracking: 'TEST BUILD, TEST_TRACKING=1 (dist-tracking/): banner, Cookie settings and the ON texts — never live', switches: 'TEST BUILD, TEST_SWITCHES=malayalam,glp1 (dist-switches/): /ml/ pages, GLP-1 page — never live', fix1: 'FIX-1, normal build (dist/)', 'fix1-tracking': 'FIX-1, TEST BUILD, TEST_TRACKING=1 (dist-tracking/): the consent banner on a phone held sideways — never live' }[MODE];

const noSticky = (page) => page.addStyleTag({ content: 'header.site-header { position: static !important; } .action-bar, .wa-float { display: none !important; }' });
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const portInUse = (port) => new Promise((resolve) => { const s = createConnection({ port, host: 'localhost' }); s.once('connect', () => { s.destroy(); resolve(true); }); s.once('error', () => resolve(false)); });
if (await portInUse(PORT)) { console.error(`STOP: port ${PORT} is already in use — not touching it.`); process.exit(2); }

const preview = spawn(path.join(ROOT, 'node_modules/.bin/astro'), ['preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
let browser;
const lines = { key: [], '390-light': [], '1440-light': [], 'fix-1': [] };
const note = (dir, text) => lines[dir].push(text);
try {
  let up = false;
  for (let i = 0; i < 120 && !up; i++) { try { up = (await fetch(`${BASE}/`)).ok; } catch { /* starting */ } if (!up) await new Promise((r) => setTimeout(r, 250)); }
  if (!up) throw new Error('preview did not answer');
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctxFor = (w, h, scale = 2, mobile = w < 900) => browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: scale, colorScheme: 'light' });
  const go = async (page, url) => { const r = await page.goto(BASE + url); if (r?.status() !== 200) throw new Error(`${url} answered ${r?.status()}`); await page.waitForLoadState('networkidle'); };
  const key = (f) => path.join(OUT, 'key', f);
  await mkdir(path.join(OUT, 'key'), { recursive: true });
  const shot = async (page, file, text, opts = {}) => { await page.screenshot({ path: key(file), ...opts }); note('key', `${file} — ${text}`); console.log(`key/${file}`); };
  const section = async (page, sel, file, text) => { await noSticky(page); await settle(page); await page.locator(sel).first().screenshot({ path: key(file) }); note('key', `${file} — ${text} (section only; sticky header and fixed buttons off for the capture only)`); console.log(`key/${file}`); };

  if (MODE === 'off') {
    // ---- 390 ----
    let ctx = await ctxFor(390, 844); let page = await ctx.newPage();
    await go(page, '/cookies.html');
    await shot(page, 'cookies-top-390.png', 'open /cookies.html at 390 px (tracking OFF text: nothing measured; amber DRAFT notice, Last updated)');
    await go(page, '/privacy.html');
    {
      await noSticky(page); await settle(page);
      const box = await page.evaluate(() => { const hs = [...document.querySelectorAll('main h2')]; const i = hs.findIndex((h) => h.textContent.trim() === 'This website'); const a = hs[i].getBoundingClientRect().top + scrollY; const b = hs[i + 1] ? hs[i + 1].getBoundingClientRect().top + scrollY : a + 400; return { a, b }; });
      await page.screenshot({ path: key('privacy-website-390.png'), fullPage: true, clip: { x: 0, y: box.a - 16, width: 390, height: box.b - box.a + 8 } });
      note('key', 'privacy-website-390.png — open /privacy.html at 390 px: the "This website" part (tracking OFF: no cookies or tracking; YouTube line; link to the cookie policy)');
    }
    await ctx.close();
    ctx = await ctxFor(390, 844); page = await ctx.newPage();
    // video before and after the tap (the YouTube player is answered locally: no request leaves this laptop; the frame shows the stub)
    await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#EDE9F9;font:600 16px sans-serif;color:#1A0E50;display:grid;place-items:center;height:100vh;text-align:center;padding:16px">Video player (answered locally for this capture — the real player is YouTube’s)</body>' }));
    await go(page, '/');
    await page.locator('#home-videos').scrollIntoViewIfNeeded(); await settle(page);
    await shot(page, 'video-before-tap-390.png', 'open / at 390 px, scroll to "Videos": a plain poster and a play button, nothing from YouTube loaded yet');
    await page.locator('#home-videos button.yt').first().click(); await page.waitForTimeout(600);
    await shot(page, 'video-after-tap-390.png', 'same screen after TAPPING play: the poster is replaced by the player frame (youtube-nocookie.com; answered locally here, so the frame shows a stub); "Open on YouTube" link below');
    await go(page, '/');
    await section(page, 'section:has(#news-h)', 'home-news-390.png', 'open / at 390 px: "In the news" strip');
    await go(page, '/');
    await page.evaluate(() => scrollTo(0, 0));
    await page.locator('button.menu-btn').tap(); await page.locator('#menu-panel').waitFor({ state: 'visible' });
    await shot(page, 'menu-open-390.png', 'open / at 390 px, TAP the menu button: four main items, then the lighter secondary list (Our doctors, Pricing, Blog, Our story, Contact us)');
    await go(page, '/blog/diabetes-bp-kidneys.html');
    await shot(page, 'post-top-390.png', 'open a blog post at 390 px, first screen');
    await go(page, '/');
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await noSticky(page); await settle(page);
    await page.locator('footer.site-footer').screenshot({ path: key('footer-390.png') });
    note('key', 'footer-390.png — open / at 390 px, scroll to the end: footer (Cookie policy in the Legal column; no Cookie settings button, tracking OFF)');
    await ctx.close();
    ctx = await ctxFor(320, 780); page = await ctx.newPage();
    await go(page, '/contact.html');
    await shot(page, 'contact-320.png', 'open /contact.html at 320 px, first screen (smallest phone)');
    await ctx.close();
    // ---- 1440 ----
    ctx = await ctxFor(1440, 900, 2, false); page = await ctx.newPage();
    await go(page, '/our-story.html');
    await shot(page, 'our-story-top-1440.png', 'open /our-story.html at 1440 px, first screen');
    await section(page, '#backers', 'backed-by-1440.png', 'open /our-story.html at 1440 px: "Backed by"');
    await go(page, '/');
    await section(page, 'section:has(#news-h)', 'home-news-1440.png', 'open / at 1440 px: "In the news" strip');
    await go(page, '/');
    await section(page, 'section:has(#blog-strip-h)', 'home-blog-1440.png', 'open / at 1440 px: blog cards');
    await go(page, '/');
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await noSticky(page); await settle(page);
    await page.locator('footer.site-footer').screenshot({ path: key('footer-1440.png') });
    note('key', 'footer-1440.png — open / at 1440 px, scroll to the end: footer');
    await ctx.close();
    // full pages (new or changed this phase), both sizes
    for (const [dir, w, h, mobile] of [['390-light', 390, 844, true], ['1440-light', 1440, 900, false]]) {
      await mkdir(path.join(OUT, dir), { recursive: true });
      const c = await ctxFor(w, h, 1, mobile); const p = await c.newPage();
      await p.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.abort());
      for (const [n, [file, url, what]] of [['01-home.png', '/', 'Home — now with the video row after the blog strip'], ['02-metabolic-check.png', '/metabolic-check.html', 'Metabolic Health Check — "Why these tests matter" videos; questions'], ['03-cookies.png', '/cookies.html', 'Cookie policy (DRAFT) — footer'], ['04-privacy.png', '/privacy.html', 'Privacy policy (DRAFT) — "This website" with the cookie policy link']].entries()) {
        await go(p, url); await noSticky(p); await settle(p);
        await p.screenshot({ path: path.join(OUT, dir, file), fullPage: true });
        note(dir, `${n + 1}. Open ${url} → HTTP 200 → ${file}: ${what}`);
      }
      await c.close();
    }
  }

  if (MODE === 'tracking') {
    const bannerNote = 'the cookie banner: heading, short text, link to the cookie policy, Accept and Reject the same size';
    let ctx = await ctxFor(390, 844); let page = await ctx.newPage();
    await go(page, '/');
    await page.locator('#cookie-banner').waitFor({ state: 'visible' });
    await shot(page, `banner-390${ON}.png`, `TEST BUILD: open / at 390 px with no stored choice — ${bannerNote}`);
    await page.locator('#cookie-banner [data-consent="accepted"]').click();
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await settle(page);
    await page.locator('.site-footer button[data-cookie-open]').click();
    await page.locator('#cookie-banner').waitFor({ state: 'visible' }); await settle(page);
    await shot(page, `banner-reopened-390${ON}.png`, 'TEST BUILD: same visit, choice made (Accept), scrolled to the footer, TAP "Cookie settings": the banner is back so the choice can be changed (Reject stops events at once)');
    await go(page, '/cookies.html');
    await shot(page, `cookies-top-390${ON}.png`, 'TEST BUILD: /cookies.html at 390 px with the tracking switch ON (what is measured, what is never sent, how to change the choice)');
    await go(page, '/privacy.html');
    {
      await noSticky(page); await settle(page);
      const box = await page.evaluate(() => { const hs = [...document.querySelectorAll('main h2')]; const i = hs.findIndex((h) => h.textContent.trim() === 'This website'); const a = hs[i].getBoundingClientRect().top + scrollY; const b = hs[i + 1] ? hs[i + 1].getBoundingClientRect().top + scrollY : a + 400; return { a, b }; });
      await page.screenshot({ path: key(`privacy-website-390${ON}.png`), fullPage: true, clip: { x: 0, y: box.a - 16, width: 390, height: box.b - box.a + 8 } });
      note('key', `privacy-website-390${ON}.png — TEST BUILD: /privacy.html at 390 px, "This website" with the switch ON (measured only after Accept; never health details)`);
    }
    await ctx.close();
    ctx = await ctxFor(1440, 900, 2, false); page = await ctx.newPage();
    await go(page, '/');
    await page.locator('#cookie-banner').waitFor({ state: 'visible' });
    await shot(page, `banner-1440${ON}.png`, `TEST BUILD: open / at 1440 px with no stored choice — ${bannerNote}`);
    await ctx.close();
    ctx = await ctxFor(844, 390, 2, true); page = await ctx.newPage();
    await go(page, '/');
    await page.locator('#cookie-banner').waitFor({ state: 'visible' });
    await shot(page, `banner-844x390${ON}.png`, `TEST BUILD: open / on a phone held sideways (844 × 390) — ${bannerNote}; Reject is not hidden`);
    await ctx.close();
  }

  if (MODE === 'switches') {
    let ctx = await ctxFor(390, 844); let page = await ctx.newPage();
    await go(page, '/ml.html');
    await shot(page, `ml-home-390${ON}.png`, 'TEST BUILD: open /ml.html at 390 px — Malayalam home (lang ml, Noto Sans Malayalam 26/22/19, line height 1.7, header toggle EN | മലയാളം). Text is the demo’s; not read by a native speaker yet');
    await go(page, '/glp1-care.html');
    await shot(page, `glp1-top-390${ON}.png`, 'TEST BUILD: open /glp1-care.html at 390 px — amber DRAFT label, h1, lead, Call + WhatsApp (no form, no tick); noindex');
    await ctx.close();
    for (const [dir, w, h, mobile] of [['390-light', 390, 844, true], ['1440-light', 1440, 900, false]]) {
      await mkdir(path.join(OUT, dir), { recursive: true });
      const c = await ctxFor(w, h, 1, mobile); const p = await c.newPage();
      for (const [n, [file, url, what]] of [['11-ml-home-on.png', '/ml.html', 'TEST BUILD: Malayalam home'], ['12-ml-metabolic-check-on.png', '/ml/metabolic-check.html', 'TEST BUILD: Malayalam Metabolic Health Check'], ['13-ml-our-story-on.png', '/ml/our-story.html', 'TEST BUILD: Malayalam Our story'], ['14-glp1-care-on.png', '/glp1-care.html', 'TEST BUILD: GLP-1 care page (DRAFT, noindex)']].entries()) {
        await go(p, url); await noSticky(p); await settle(p);
        await p.screenshot({ path: path.join(OUT, dir, file), fullPage: true });
        note(dir, `${n + 11}. Open ${url} → HTTP 200 → ${file}: ${what}`);
      }
      await c.close();
    }
  }

  // ---- Phase 4 FIX-1: one folder, fix-1/ (light). Steps are written into steps.txt below.
  if (MODE === 'fix1' || MODE === 'fix1-tracking') {
    const fx = (f) => path.join(OUT, 'fix-1', f);
    await mkdir(path.join(OUT, 'fix-1'), { recursive: true });
    const fshot = async (page, file, text, opts = {}) => { await page.screenshot({ path: fx(file), ...opts }); note('fix-1', `${file} — ${text}`); console.log(`fix-1/${file}`); };
    const fsection = async (page, sel, file, text) => { await noSticky(page); await settle(page); await page.locator(sel).first().screenshot({ path: fx(file) }); note('fix-1', `${file} — ${text} (section only; sticky header and fixed buttons off for the capture only)`); console.log(`fix-1/${file}`); };
    const scrollEnd = async (page) => { await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await noSticky(page); await settle(page); };
    if (MODE === 'fix1') {
      let ctx = await ctxFor(320, 780); let page = await ctx.newPage();
      await go(page, '/contact.html');
      await fshot(page, 'contact-320.png', 'open /contact.html at 320 px (smallest phone), first screen: the email breaks at "@" / "." only — "marketing@sugarcareclinics" then ".com"');
      await go(page, '/');
      await scrollEnd(page);
      await page.locator('footer.site-footer').screenshot({ path: fx('footer-320.png') });
      note('fix-1', 'footer-320.png — open / at 320 px, scroll to the end: footer (the email on one line; Cookie settings is not shown, tracking OFF)');
      await ctx.close();
      ctx = await ctxFor(390, 844); page = await ctx.newPage();
      await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#EDE9F9;font:600 16px sans-serif;color:#1A0E50;display:grid;place-items:center;height:100vh;text-align:center;padding:16px">Video player (answered locally for this capture — the real player is YouTube’s)</body>' }));
      await go(page, '/');
      await page.locator('#home-videos').scrollIntoViewIfNeeded(); await settle(page);
      await fshot(page, 'video-before-tap-390.png', 'open / at 390 px, scroll to "Videos": the big poster has only the play button (the title is in the caption under it); each small card shows its title with the play button right under it, centred');
      await page.locator('#home-videos button.yt').first().click(); await page.waitForTimeout(600);
      await fshot(page, 'video-after-tap-390.png', 'same screen after TAPPING play on the big poster: the player frame (youtube-nocookie.com, answered locally here) and the caption still under it');
      await go(page, '/');
      await scrollEnd(page);
      await page.locator('footer.site-footer').screenshot({ path: fx('footer-390.png') });
      note('fix-1', 'footer-390.png — open / at 390 px, scroll to the end: footer; "Metabolic Health Check" wraps to two lines and the space between the rows is the same as everywhere else');
      await ctx.close();
      ctx = await ctxFor(1440, 900, 2, false); page = await ctx.newPage();
      await go(page, '/our-story.html');
      await fshot(page, 'our-story-top-1440.png', 'open /our-story.html at 1440 px, first screen: the intro line is shorter (68 characters at most), left edge as before');
      await go(page, '/');
      await fshot(page, 'home-hero-1440.png', 'open / at 1440 px, first screen: the lead under the h1 is shorter (61 characters at most), left edge as before');
      await ctx.close();
    }
    if (MODE === 'fix1-tracking') {
      for (const [w, h] of [[844, 390], [667, 375]]) {
        const ctx = await ctxFor(w, h, 2, true); const page = await ctx.newPage();
        await go(page, '/');
        await page.locator('#cookie-banner').waitFor({ state: 'visible' });
        const hh = await page.evaluate(() => Math.round(document.getElementById('cookie-banner').getBoundingClientRect().height));
        await fshot(page, `banner-${w}x${h}${ON}.png`, `TEST BUILD: open / on a phone held sideways (${w} × ${h}) with no stored choice — a compact banner (${hh} px, ${Math.round(100 * hh / h)}% of the screen): words left, Cookie policy link and Accept | Reject right; the heading's first line and the ${w > 768 ? 'WhatsApp button' : 'Call / WhatsApp bar'} are not covered`);
        await ctx.close();
      }
    }
  }

  // steps.txt: append per run (the three runs share the folders)
  for (const [dir, list] of Object.entries(lines)) {
    if (!list.length) continue;
    const f = path.join(OUT, dir, 'steps.txt');
    await mkdir(path.join(OUT, dir), { recursive: true });
    await appendFile(f, `# ${BUILD}\n${list.join('\n')}\n\n`);
  }
} finally {
  await browser?.close();
  preview.kill('SIGTERM');
}
