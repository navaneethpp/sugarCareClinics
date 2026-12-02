#!/usr/bin/env node
// Lighthouse (mobile) of the preview home page → docs/lighthouse/home-mobile.html
// Uses the project's Playwright Chromium; starts and stops its own preview on port 4322.
// Run via `npm run lh` (builds first). Not part of `npm test` (slow).

import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4322;
const URL_ = `http://localhost:${PORT}/`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/lighthouse/home-mobile.html');
const bin = (name) => path.join(ROOT, 'node_modules/.bin', name);

const portInUse = (port) =>
  new Promise((resolve) => {
    const s = createConnection({ port, host: 'localhost' });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`preview did not answer on ${url} within ${ms / 1000} s`);
}

if (await portInUse(PORT)) {
  console.error(`STOP: port ${PORT} is already in use — not touching it. Free it and retry.`);
  process.exit(2);
}

// --ignore-lock keeps Astro 7 from backgrounding the server (see playwright.config.ts)
const preview = spawn(bin('astro'), ['preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
let code = 1;
try {
  await waitFor(URL_, 30_000);
  await mkdir(path.dirname(OUT), { recursive: true });
  const args = [
    URL_,
    '--form-factor=mobile',
    '--output=html',
    `--output-path=${OUT}`,
    `--chrome-path=${chromium.executablePath()}`,
    '--chrome-flags=--headless=new',
    '--only-categories=performance,accessibility,best-practices,seo',
    '--quiet',
  ];
  code = await new Promise((resolve) => {
    const lh = spawn(bin('lighthouse'), args, { cwd: ROOT, stdio: 'inherit' });
    lh.on('exit', (c) => resolve(c ?? 1));
  });
  if (code === 0) console.log(`Lighthouse report: ${path.relative(ROOT, OUT)}`);
} finally {
  preview.kill('SIGTERM');
}
process.exit(code);
