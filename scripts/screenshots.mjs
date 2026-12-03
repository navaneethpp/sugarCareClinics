#!/usr/bin/env node
// Light-mode screenshots at 390 and 1440 → docs/shots/<build>/{390-light,1440-light,key}/
// Usage:  INCLUDE_GALLERY=1 npm run build && INCLUDE_GALLERY=1 node scripts/screenshots.mjs phase-1
// With INCLUDE_GALLERY=1 it serves dist-gallery/ and also shoots the component gallery.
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
const GALLERY = process.env.INCLUDE_GALLERY === '1';
const build = process.argv[2];
if (!build || !/^[a-z0-9-]+$/.test(build)) {
  console.error('usage: node scripts/screenshots.mjs <build-name>');
  process.exit(1);
}

const SIZES = [
  { dir: '390-light', tag: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { dir: '1440-light', tag: '1440', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];
const PAGES = [
  { file: '01-home.png', url: '/', status: 200, what: 'Home page (placeholder) — header, footer, floating WhatsApp' },
  { file: '02-404.png', url: '/this-page-does-not-exist.html', status: 404, what: '404 page (unknown address)' },
  ...(GALLERY ? [{ file: '03-gallery.png', url: '/components.html', status: 200, what: 'Component gallery (sample data, built only with INCLUDE_GALLERY=1)' }] : []),
];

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
  const keyDir = path.join(ROOT, 'docs/shots', build, 'key');
  await mkdir(keyDir, { recursive: true });
  const keySteps = [`Key screens: ${build}, light mode, Chromium (Playwright).`, ''];

  for (const size of SIZES) {
    const outDir = path.join(ROOT, 'docs/shots', build, size.dir);
    await mkdir(outDir, { recursive: true });
    const ctx = await browser.newContext({ ...size, colorScheme: 'light' });
    const page = await ctx.newPage();
    const steps = [`Screenshots: ${build}, ${size.viewport.width}×${size.viewport.height}, light mode, Chromium (Playwright), full page.`, ''];
    for (const [n, s] of PAGES.entries()) {
      const res = await page.goto(BASE + s.url);
      if (res?.status() !== s.status) throw new Error(`${s.url} answered ${res?.status()}, expected ${s.status}`);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(outDir, s.file), fullPage: true });
      steps.push(`${n + 1}. Open ${s.url} (typed URL: the pages linked from the header are not built until Phase 2) → HTTP ${res?.status()} → ${s.file}: ${s.what}`);
      console.log(`${size.dir}/${s.file}  ${s.url}  HTTP ${res?.status()}`);
    }
    await writeFile(path.join(outDir, 'steps.txt'), steps.join('\n') + '\n');

    // key screens
    await page.goto(`${BASE}/`);
    await page.waitForLoadState('networkidle');
    await page.locator('header.site-header').screenshot({ path: path.join(keyDir, `header-${size.tag}.png`) });
    keySteps.push(`header-${size.tag}.png — open / at ${size.viewport.width} px, header bar only`);
    await page.locator('footer.site-footer').screenshot({ path: path.join(keyDir, `footer-${size.tag}.png`) });
    keySteps.push(`footer-${size.tag}.png — same page, footer only (the floating WhatsApp button is fixed, so it can show over the footer as on a real phone)`);
    if (size.isMobile) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator('button.menu-btn').tap();
      await page.locator('#menu-panel').waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(keyDir, 'menu-open-390.png') });
      keySteps.push('menu-open-390.png — open / at 390 px, TAP the menu button (top right)');
      await page.keyboard.press('Escape');
    }
    if (GALLERY && !size.isMobile) {
      await page.goto(`${BASE}/components.html`);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(keyDir, 'gallery-top-1440.png') });
      keySteps.push('gallery-top-1440.png — open /components.html at 1440 px (gallery build), first screen');
    }
    await ctx.close();
  }
  await writeFile(path.join(keyDir, 'steps.txt'), keySteps.join('\n') + '\n');
} finally {
  await browser?.close();
  preview.kill('SIGTERM');
}
