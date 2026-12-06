#!/usr/bin/env node
// Demo-parity screenshots (docs/reports/DEMO_PARITY_REPORT.md), light mode, Chromium:
//   key/home-full-{390,1440}.png     the whole home page
//   {390,1440}-light/<page>.png      every page this build changed
//   pairs/<section>-{demo,site}-1440.png   one pair per home section (demo v16 next to the built site)
// The demo is the LOCAL file design-source/demo-v16/index.html, opened with every outside request blocked (no fonts, no
// thumbnails, nothing leaves the machine); it has no analytics or pixel. Nothing from the live site is fetched.
// Usage: npm run build && SHOTS_DIR=../shots-website-demo-parity node scripts/screenshots-parity.mjs
// Starts and stops its own preview on port 4322 (STOPs if the port is busy).
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4322;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.resolve(ROOT, process.env.SHOTS_DIR ?? 'docs/shots/website-demo-parity');
const DEMO = 'file://' + path.join(ROOT, 'design-source/demo-v16/index.html');

const PAGES = [
  ['home.png', '/', 'Home — evidence, 3-circle picture, plate, care team, why we started, 4 articles, ‹ › buttons'],
  ['metabolic-check.png', '/metabolic-check.html', 'Metabolic Health Check — ‹ › buttons under the video row'],
  ['blog.png', '/blog.html', 'Blog — 4 article cards in the demo order'],
  ['blog-matta-rice.png', '/blog/matta-rice.html', 'Article: matta rice (no photo)'],
  ['blog-hba1c.png', '/blog/hba1c.html', 'Article: HbA1c, with the click-to-play video (readings left out — needs decision)'],
];
const SIZES = [
  { dir: '390-light', tag: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { dir: '1440-light', tag: '1440', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
];
// [slug, site selector, demo heading (null = no demo shot), why]
const SECTIONS = [
  ['clinics', '#home-clinics', 'Find your nearest clinic'],
  ['treat', '#home-treat', 'Diabetes is rarely just about sugar.'],
  ['check', '#home-check', 'Test first. Know where you stand.'],
  ['care', '#home-care', 'Not one visit. Care that continues.'],
  ['evidence', '#home-evidence', 'Modern medicine, backed by evidence.'],
  ['how', '#home-how', null, 'the demo section shows a food photo (food/* is not allowed in this repo), so only the site is shown'],
  ['tests', '#home-tests', 'Tests, treatment and medicines — all in one place.'],
  ['weight', '#home-weight', 'Weight care led by your doctor, not a diet chart.'],
  ['plate', '#home-plate', 'Keep eating Kerala food. Just plate it smarter.'],
  ['plans', '#home-plans', 'Simple monthly programmes'],
  ['team', '#home-team', null, 'the demo section shows doctor photos (rakesh.jpg, ajay.jpg, mimitha.jpg) — a photo needs the doctor\'s consent, so only the site is shown'],
  ['why', '#home-why', 'Why we started SugarCARE'],
  ['news', '#home-news', 'In the news'],
  ['videos', '#home-videos', 'Watch our doctors explain'],
];

const portInUse = (port) => new Promise((resolve) => {
  const s = createConnection({ port, host: 'localhost' });
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('error', () => resolve(false));
});
if (await portInUse(PORT)) { console.error(`STOP: port ${PORT} is already in use — not touching it.`); process.exit(2); }
const preview = spawn(path.join(ROOT, 'node_modules/.bin/astro'), ['preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
// capture only: header back in the page flow, fixed buttons off (a tall capture is stitched from several screens)
const CAPTURE_CSS = 'header.site-header{position:static!important}.action-bar,.wa-float{display:none!important}';
let browser;
try {
  let up = false;
  for (let i = 0; i < 120 && !up; i++) { try { up = (await fetch(`${BASE}/`)).ok; } catch { /* starting */ } if (!up) await new Promise((r) => setTimeout(r, 250)); }
  if (!up) throw new Error(`preview did not answer on ${BASE}/ within 30 s`);
  browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  await mkdir(path.join(OUT, 'key'), { recursive: true });
  const keySteps = ['Key screens: demo parity, light mode, Chromium (Playwright), scale 1, full page.', ''];

  for (const size of SIZES) {
    const dir = path.join(OUT, size.dir);
    await mkdir(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: size.viewport, isMobile: size.isMobile, hasTouch: size.hasTouch, deviceScaleFactor: 1, colorScheme: 'light' });
    const page = await ctx.newPage();
    const steps = [`Screenshots: demo parity, ${size.viewport.width}×${size.viewport.height}, light mode, Chromium (Playwright), full page. For the capture only: sticky header and fixed buttons are switched off.`, ''];
    for (const [n, [file, url, what]] of PAGES.entries()) {
      const res = await page.goto(BASE + url);
      if (res?.status() !== 200) throw new Error(`${url} answered ${res?.status()}`);
      await page.waitForLoadState('networkidle');
      await page.addStyleTag({ content: CAPTURE_CSS });
      await settle(page);
      await page.screenshot({ path: path.join(dir, file), fullPage: true });
      steps.push(`${n + 1}. Open ${url} → HTTP 200 → ${file}: ${what}`);
      if (url === '/') {
        await page.screenshot({ path: path.join(OUT, 'key', `home-full-${size.tag}.png`), fullPage: true });
        keySteps.push(`home-full-${size.tag}.png: open / at ${size.tag} px, whole page`);
      }
      console.log(`${size.dir}/${file}`);
    }
    await writeFile(path.join(dir, 'steps.txt'), steps.join('\n') + '\n');
    await ctx.close();
  }
  await writeFile(path.join(OUT, 'key', 'steps.txt'), keySteps.join('\n') + '\n');

  // demo-vs-site pair per home section at 1440
  const pairDir = path.join(OUT, 'pairs');
  await mkdir(pairDir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'light' });
  await ctx.route((url) => !(url.protocol === 'file:' || url.origin === BASE), (r) => r.abort());
  const site = await ctx.newPage();
  await site.goto(BASE + '/');
  await site.waitForLoadState('networkidle');
  await site.addStyleTag({ content: CAPTURE_CSS });
  const demo = await ctx.newPage();
  await demo.goto(DEMO);
  await demo.waitForTimeout(800);
  await demo.addStyleTag({ content: '.cookie,.wa,header{display:none!important}' }); // the demo's own cookie box and WhatsApp button float over the section
  const notes = [];
  for (const [slug, sel, heading, why] of SECTIONS) {
    await site.locator(sel).scrollIntoViewIfNeeded();
    await site.locator(sel).screenshot({ path: path.join(pairDir, `${slug}-site-1440.png`) });
    if (!heading) { notes.push(`${slug}: site only — ${why}`); continue; }
    const sec = demo.locator('#v-home section', { has: demo.locator('h2', { hasText: heading }) }).first();
    if (!(await sec.count())) { notes.push(`${slug}: demo section not found (heading "${heading}")`); continue; }
    await sec.scrollIntoViewIfNeeded();
    await sec.screenshot({ path: path.join(pairDir, `${slug}-demo-1440.png`) });
    notes.push(`${slug}: pair`);
  }
  await writeFile(path.join(pairDir, 'steps.txt'), ['Demo-vs-site pairs, 1440 px, light mode. Left: the local demo file (outside requests blocked). Right: the built site.', '', ...notes].join('\n') + '\n');
  console.log(notes.join('\n'));
} finally {
  await browser?.close();
  preview.kill('SIGTERM');
}
