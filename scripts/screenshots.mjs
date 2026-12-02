#!/usr/bin/env node
// Light-mode screenshots of the built site at 390 and 1440 → docs/shots/<build>/<size>-light/
// Usage: npm run build && node scripts/screenshots.mjs phase-0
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
const build = process.argv[2];
if (!build || !/^[a-z0-9-]+$/.test(build)) {
  console.error('usage: node scripts/screenshots.mjs <build-name>');
  process.exit(1);
}

const SIZES = [
  { dir: '390-light', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { dir: '1440-light', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];
const SHOTS = [
  { file: '01-home.png', url: '/', what: 'Home page (placeholder)' },
  { file: '02-404.png', url: '/this-page-does-not-exist.html', what: '404 page (unknown address)' },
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
  for (const size of SIZES) {
    const outDir = path.join(ROOT, 'docs/shots', build, size.dir);
    await mkdir(outDir, { recursive: true });
    const ctx = await browser.newContext({ ...size, colorScheme: 'light' });
    const page = await ctx.newPage();
    const steps = [`Screenshots: ${build}, ${size.viewport.width}×${size.viewport.height}, light mode, Chromium (Playwright).`, ''];
    for (const [n, s] of SHOTS.entries()) {
      const res = await page.goto(BASE + s.url);
      const expected = s.url === '/' ? 200 : 404;
      if (res?.status() !== expected) throw new Error(`${s.url} answered ${res?.status()}, expected ${expected}`);
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: path.join(outDir, s.file), fullPage: true });
      steps.push(`${n + 1}. Open ${s.url} (typed URL — no links to tap yet in Phase 0) → HTTP ${res?.status()} → ${s.file}: ${s.what}`);
      console.log(`${size.dir}/${s.file}  ${s.url}  HTTP ${res?.status()}`);
    }
    await writeFile(path.join(outDir, 'steps.txt'), steps.join('\n') + '\n');
    await ctx.close();
  }
} finally {
  await browser?.close();
  preview.kill('SIGTERM');
}
