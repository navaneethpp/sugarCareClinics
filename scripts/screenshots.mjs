#!/usr/bin/env node
// Light-mode screenshots at 390 and 1440 → docs/shots/<build>/{390-light,1440-light,key}/ (or $SHOTS_DIR/…), plus phone shots at 360
// → docs/shots/<build>/key-360/ (Jithin, 4 Dec 2026: home, clinics, one clinic page, Metabolic Health Check).
// Usage:  npm run build && node scripts/screenshots.mjs phase-2
//         PREVIEW_ALL_PEOPLE=1 npm run build && PREVIEW_ALL_PEOPLE=1 node scripts/screenshots.mjs phase-2
//           (serves dist-preview/ and shoots ONLY key/doctor-profile-preview-390.png — never published)
// With INCLUDE_GALLERY=1 it serves dist-gallery/ and also shoots the component gallery.
// Full-page 390 shots use scale 1 (the home page is ~17,000 px tall); key shots use scale 2.
// Starts and stops its own preview on port 4322 (STOPs if the port is busy).
// Full-page, section and footer shots turn the sticky header AND the fixed buttons (phone action bar, floating
// WhatsApp) off FOR THE CAPTURE ONLY: a capture taller than the screen is stitched from several screens, and anything
// fixed to the screen would show in the middle of it (Jithin's follow-up, 4 Dec 2026). The site is not changed.
// Screen-sized shots ("first screen", "page end") keep them, as a visitor sees them.

import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { shotsDir } from './lib/shots-dir.mjs';

const PORT = 4322;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GALLERY = process.env.INCLUDE_GALLERY === '1';
const PEOPLE_PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';
const build = process.argv[2];
if (!build || !/^[a-z0-9-]+$/.test(build)) {
  console.error('usage: node scripts/screenshots.mjs <build-name>');
  process.exit(1);
}
// SHOTS_DIR=../shots-phase-3 → the shots branch's worktree; default docs/shots/<build> (unchanged)
const OUT = shotsDir(process.env, ROOT, build);

const SIZES = [
  { dir: '390-light', tag: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  { dir: '1440-light', tag: '1440', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];
const PAGES = [
  { file: '01-home.png', url: '/', status: 200, what: 'Home — demo sections in order' },
  { file: '02-clinics.png', url: '/clinics.html', status: 200, what: 'Clinics list (Online first) — header Book a visit / nav Clinics' },
  { file: '03-kondotty.png', url: '/kondotty.html', status: 200, what: 'Kondotty clinic page — address (demo English), consultation hours, call line — tap its name on Clinics' },
  { file: '04-calicut.png', url: '/calicut.html', status: 200, what: 'Calicut clinic page — no English address yet (no Address box), two doctors\' timings merged' },
  { file: '05-online-consultation.png', url: '/online-consultation.html', status: 200, what: 'Online consultation page' },
  { file: '06-doctors.png', url: '/doctors.html', status: 200, what: 'Our doctors — nobody has consent yet: coming-soon line' },
  { file: '07-dietitians.png', url: '/dietitians.html', status: 200, what: 'Our dietitians — coming-soon line' },
  { file: '08-programmes.png', url: '/programmes.html', status: 200, what: 'Programmes — nav Programmes' },
  { file: '09-pricing.png', url: '/pricing.html', status: 200, what: 'Pricing — footer Pricing' },
  { file: '10-metabolic-check.png', url: '/metabolic-check.html', status: 200, what: 'Metabolic Health Check — "See how it works" / footer' },
  { file: '11-what-we-treat.png', url: '/what-we-treat.html', status: 200, what: 'What we treat — nav What we treat' },
  { file: '12-weight-care.png', url: '/weight-care.html', status: 200, what: 'Weight care — nav Weight care' },
  { file: '13-404.png', url: '/this-page-does-not-exist.html', status: 404, what: '404 page (unknown address)' },
  ...(GALLERY ? [{ file: '14-gallery.png', url: '/components.html', status: 200, what: 'Component gallery (sample data, built only with INCLUDE_GALLERY=1)' }] : []),
];
/** key screens (scale 2): [file, url, size tag, what]; 'top' = first screen only */
const KEY = [
  ['home-top-390.png', '/', '390', 'home, first screen'],
  ['home-top-1440.png', '/', '1440', 'home, first screen'],
  ['clinics-390.png', '/clinics.html', '390', 'clinics list, first screen'],
  ['clinic-kondotty-390.png', '/kondotty.html', '390', 'one clinic page, first screen'],
  ['clinic-kondotty-1440.png', '/kondotty.html', '1440', 'one clinic page, first screen'],
  ['metabolic-check-390.png', '/metabolic-check.html', '390', 'Metabolic Health Check, first screen'],
];
/** section shots (scale 2, whole section, stitched → header and fixed buttons off): [file, url, selector, size tag, what] */
const KEY_SECTIONS = [
  ['home-clinics-390.png', '/', '#home-clinics', '390', 'home "Find your nearest clinic" section (demo #home-clinics), every clinic card'],
  ['home-clinics-1440.png', '/', '#home-clinics', '1440', 'home "Find your nearest clinic" section (demo #home-clinics), every clinic card'],
];

/** phone shots at 360 × 780 (scale 2), first screen: [file, url, what] */
const KEY_360 = [
  ['home-top-360.png', '/', 'home'],
  ['clinics-360.png', '/clinics.html', 'clinics list'],
  ['clinic-kondotty-360.png', '/kondotty.html', 'one clinic page'],
  ['metabolic-check-360.png', '/metabolic-check.html', 'Metabolic Health Check'],
];
/** one card at 320 and 360 (Jithin, 4 Dec: labels only below 400 px): [slug, what] */
const CARDS = [
  ['kondotty', 'clinic card, 3 buttons (Call · WhatsApp · Directions)'],
  ['online-consultation', 'Online card, 3 buttons (Call · WhatsApp · Video)'],
  ['kanjirathani', 'card without a place map link: 2 buttons share the row'],
];

/** capture only: footer shots leave out the phone action bar / floating button, which are fixed to the screen */
const noFixedButtons = (page) => page.addStyleTag({ content: '.action-bar, .wa-float { display: none !important; }' });
/** capture only: header back in the page flow (see the note at the top) */
const noStickyHeader = (page) => page.addStyleTag({ content: 'header.site-header { position: static !important; }' });
/** let the page settle (the floating button checks what is under it on the next frames) */
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));

const portInUse = (port) =>
  new Promise((resolve) => {
    const s = createConnection({ port, host: 'localhost' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });

if (await portInUse(PORT)) {
  console.error(`STOP: port ${PORT} is already in use — not touching it.`);
  process.exit(2);
}
const preview = spawn(path.join(ROOT, 'node_modules/.bin/astro'), ['preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
let browser;
try {
  let up = false;
  for (let i = 0; i < 120 && !up; i++) {
    try { up = (await fetch(`${BASE}/`)).ok; } catch { /* starting */ }
    if (!up) await new Promise((r) => setTimeout(r, 250));
  }
  if (!up) throw new Error(`preview did not answer on ${BASE}/ within 30 s`);
  browser = await chromium.launch();
  const keyDir = path.join(OUT, 'key');
  await mkdir(keyDir, { recursive: true });
  const keySteps = [`Key screens: ${build}, light mode, Chromium (Playwright), scale 2.`, ''];

  if (PEOPLE_PREVIEW) {
    // local review build only: one doctor profile with its red "Preview — not published" bar
    const ctx = await browser.newContext({ ...SIZES[0], deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    const res = await page.goto(`${BASE}/doctors/rakesh-kr.html`);
    if (res?.status() !== 200) throw new Error(`profile preview answered ${res?.status()}`);
    await page.waitForLoadState('networkidle');
    await noStickyHeader(page);
    await noFixedButtons(page);
    await settle(page);
    await page.screenshot({ path: path.join(keyDir, 'doctor-profile-preview-390.png'), fullPage: true });
    console.log('key/doctor-profile-preview-390.png');
    await ctx.close();
    process.exitCode = 0;
  }

  for (const size of PEOPLE_PREVIEW ? [] : SIZES) {
    const outDir = path.join(OUT, size.dir);
    await mkdir(outDir, { recursive: true });
    const ctx = await browser.newContext({ ...size, colorScheme: 'light' });
    const page = await ctx.newPage();
    const steps = [`Screenshots: ${build}, ${size.viewport.width}×${size.viewport.height}, light mode, Chromium (Playwright), full page. For the capture only: sticky header, ${size.isMobile ? 'phone action bar' : 'floating WhatsApp button'} off (a full-page capture is stitched from several screens; anything fixed to the screen would repeat in it).`, ''];
    for (const [n, s] of PAGES.entries()) {
      const res = await page.goto(BASE + s.url);
      if (res?.status() !== s.status) throw new Error(`${s.url} answered ${res?.status()}, expected ${s.status}`);
      await page.waitForLoadState('networkidle');
      await noStickyHeader(page);
      await noFixedButtons(page);
      await settle(page);
      await page.screenshot({ path: path.join(outDir, s.file), fullPage: true });
      steps.push(`${n + 1}. Open ${s.url} → HTTP ${res?.status()} → ${s.file}: ${s.what}`);
      console.log(`${size.dir}/${s.file}  ${s.url}  HTTP ${res?.status()}`);
    }
    steps.push('', 'Each page is also reached by TAPPING only (first page the only typed URL) in tests/walks.spec.ts.');
    await writeFile(path.join(outDir, 'steps.txt'), steps.join('\n') + '\n');

    const keyCtx = await browser.newContext({ ...size, deviceScaleFactor: 2, colorScheme: 'light' });
    const keyPage = await keyCtx.newPage();
    // key screens (scale 2): header, footer (re-take), phone menu
    await keyPage.goto(`${BASE}/`);
    await keyPage.waitForLoadState('networkidle');
    await keyPage.locator('header.site-header').screenshot({ path: path.join(keyDir, `header-${size.tag}.png`) });
    keySteps.push(`header-${size.tag}.png — open / at ${size.viewport.width} px, header bar only`);
    // footer: scroll to the end first (as a reader would), sticky header off for the capture only
    await keyPage.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    if (size.isMobile) {
      // the end of the page as a phone shows it: the action bar sits below the last line, covering nothing
      await settle(keyPage);
      await keyPage.screenshot({ path: path.join(keyDir, 'page-end-390.png') });
      keySteps.push('page-end-390.png — same page scrolled to the very end, screen as shown: the Call / WhatsApp bar sits below the last line (tests/action-bar.spec.ts)');
    }
    await noStickyHeader(keyPage);
    await noFixedButtons(keyPage);
    await settle(keyPage);
    await keyPage.locator('footer.site-footer').screenshot({ path: path.join(keyDir, `footer-${size.tag}.png`) });
    keySteps.push(`footer-${size.tag}.png — same page scrolled to the end, footer only (sticky header, ${size.isMobile ? 'action bar' : 'floating WhatsApp button'} off for the capture only: this capture is stitched from several screens)`);
    await keyPage.goto(`${BASE}/`);
    await keyPage.waitForLoadState('networkidle');
    if (size.isMobile) {
      await keyPage.evaluate(() => window.scrollTo(0, 0));
      await keyPage.locator('button.menu-btn').tap();
      await keyPage.locator('#menu-panel').waitFor({ state: 'visible' });
      await keyPage.screenshot({ path: path.join(keyDir, 'menu-open-390.png') });
      keySteps.push('menu-open-390.png — open / at 390 px, TAP the menu button (top right)');
      await keyPage.keyboard.press('Escape');
    }
    for (const [file, url, tag, what] of KEY.filter((k) => k[2] === size.tag)) {
      await keyPage.goto(BASE + url);
      await keyPage.waitForLoadState('networkidle');
      await keyPage.screenshot({ path: path.join(keyDir, file) });
      keySteps.push(`${file} — open ${url} at ${size.viewport.width} px: ${what}`);
    }
    for (const [file, url, sel, tag, what] of KEY_SECTIONS.filter((k) => k[3] === size.tag)) {
      await keyPage.goto(BASE + url);
      await keyPage.waitForLoadState('networkidle');
      await noStickyHeader(keyPage);
      await noFixedButtons(keyPage);
      await settle(keyPage);
      await keyPage.locator(sel).screenshot({ path: path.join(keyDir, file) });
      keySteps.push(`${file} — open ${url} at ${size.viewport.width} px: ${what} (section only; sticky header and ${size.isMobile ? 'action bar' : 'floating button'} off for the capture only)`);
    }
    await keyCtx.close();
    if (GALLERY && !size.isMobile) {
      await page.goto(`${BASE}/components.html`);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(keyDir, 'gallery-top-1440.png') });
      keySteps.push('gallery-top-1440.png — open /components.html at 1440 px (gallery build), first screen');
    }
    await ctx.close();
  }
  if (!PEOPLE_PREVIEW) {
    // a phone held sideways (844 × 390): no action bar there, the floating button stays — page end as shown
    const land = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'light' });
    const landPage = await land.newPage();
    await landPage.goto(`${BASE}/`);
    await landPage.waitForLoadState('networkidle');
    await landPage.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await settle(landPage);
    await landPage.screenshot({ path: path.join(keyDir, 'page-end-landscape.png') });
    keySteps.push('page-end-landscape.png — open / at 844 × 390 (phone held sideways), scroll to the very end, screen as shown: the floating WhatsApp button covers no text and no button (tests/float.spec.ts)');
    await land.close();
    await writeFile(path.join(keyDir, 'steps.txt'), keySteps.join('\n') + '\n');
    // phone shots at 360 (first screen, scale 2): the action bar and the phone layout as a small phone shows them
    const dir360 = path.join(OUT, 'key-360');
    await mkdir(dir360, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, colorScheme: 'light' });
    const page = await ctx.newPage();
    const steps = [`Phone shots: ${build}, 360 × 780 (mobile, touch), light mode, Chromium (Playwright), scale 2, first screen as shown (action bar on) unless the line says otherwise; card shots also at 320 px.`, ''];
    for (const [file, url, what] of KEY_360) {
      const res = await page.goto(BASE + url);
      if (res?.status() !== 200) throw new Error(`${url} answered ${res?.status()}`);
      await page.waitForLoadState('networkidle');
      await settle(page);
      await page.screenshot({ path: path.join(dir360, file) });
      steps.push(`${file} — open ${url} at 360 px: ${what}, first screen`);
      console.log(`key-360/${file}  ${url}  HTTP ${res?.status()}`);
    }
    await page.goto(`${BASE}/`);
    await page.waitForLoadState('networkidle');
    await noStickyHeader(page);
    await noFixedButtons(page);
    await settle(page);
    await page.locator('#home-clinics').screenshot({ path: path.join(dir360, 'home-clinics-360.png') });
    steps.push('home-clinics-360.png — open / at 360 px: "Find your nearest clinic" section, every card (section only; sticky header and action bar off for the capture only)');
    // one card at 320 and 360: labels only below 400 px; at 320 the card side padding is 14 px and the gap 6 px
    for (const w of [320, 360]) {
      await page.setViewportSize({ width: w, height: 780 });
      await page.goto(`${BASE}/clinics.html`);
      await page.waitForLoadState('networkidle');
      await noStickyHeader(page);
      await noFixedButtons(page);
      await settle(page);
      for (const [slug, what] of CARDS) {
        await page.locator(`#clinic-${slug}`).screenshot({ path: path.join(dir360, `card-${slug}-${w}.png`) });
        steps.push(`card-${slug}-${w}.png — open /clinics.html at ${w} px: ${what}, card only`);
      }
    }
    await writeFile(path.join(dir360, 'steps.txt'), steps.join('\n') + '\n');
    await ctx.close();
  }
} finally {
  await browser?.close();
  preview.kill('SIGTERM');
}
