#!/usr/bin/env node
// Phone audit (Jithin, 4 Dec 2026): every built page at 360, 375, 390, 414, 430 portrait and 390 landscape.
// Measures what a test can measure — sideways overflow, anything sticking out past the screen edge, text cut off,
// H1 size and lines, the empty gap between the header and the first content, uneven button rows, card padding,
// tables, images, Malayalam line height — and prints a JSON report. The issue list (with severities and fixes) is
// written by hand in docs/reports/PHASE_2_MOBILE.md from this output plus screenshots.
// Usage: npm run build && node scripts/mobile-audit.mjs [out.json]   (default: the system temp folder, not the repo)
// The pass/fail rules live in tests/mobile.spec.ts; this script only gathers numbers for the written review.
// Starts and stops its own preview on port 4322 (STOPs if the port is busy).
import { spawn } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4322;
const BASE = `http://localhost:${PORT}`;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
export const SIZES = [
  { name: '360', width: 360, height: 780 },
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '414', width: 414, height: 896 },
  { name: '430', width: 430, height: 932 },
  { name: '390-landscape', width: 844, height: 390 },
];
const html = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? html(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
const PAGES = html(DIST).map((f) => (f === 'index.html' ? '/' : `/${f}`)).sort();

/** runs in the page */
function measure() {
  const W = document.documentElement.clientWidth;
  const sel = (el) => {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 4; e = e.parentElement) {
      parts.unshift(e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].slice(0, 2).join('.') : ''));
    }
    return parts.join(' > ');
  };
  const scroller = (el) => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; } return false; };
  const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !el.closest('.sr-only, .skip-link, dialog:not([open])');
  const out = { sideways: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W, sticksOut: [], cut: [], h1: null, gapAboveContent: null, unevenRows: [], cardPadding: [], wideTables: [], wideImages: [], malayalam: [] };
  for (const el of document.querySelectorAll('main *, header *, footer *, .action-bar *')) {
    if (!shown(el) || scroller(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > W + 1 || r.left < -1) out.sticksOut.push(`${sel(el)} (${Math.round(r.left)}…${Math.round(r.right)} of ${W})`);
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.textOverflow === 'ellipsis') && el.scrollWidth > el.clientWidth + 1 && el.textContent.trim()) out.cut.push(`${sel(el)} "${el.textContent.trim().slice(0, 30)}"`);
    if (el.matches('img, picture, svg:not(.ico)') && el.parentElement && r.width > el.parentElement.getBoundingClientRect().width + 1) out.wideImages.push(sel(el));
    if (el.matches('table') && r.width > W) out.wideTables.push(sel(el));
  }
  // text whose own line box is wider than its block (a long word that does not wrap)
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main li, main a, main dd, main dt, main button, footer a, footer p')) {
    if (!shown(el) || scroller(el)) continue;
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') out.cut.push(`${sel(el)} overflows its box by ${el.scrollWidth - el.clientWidth}px: "${el.textContent.trim().slice(0, 30)}"`);
  }
  const h1 = document.querySelector('main h1');
  if (h1) {
    const cs = getComputedStyle(h1);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.06;
    out.h1 = { text: h1.textContent.trim().slice(0, 40), size: parseFloat(cs.fontSize), lines: Math.round(h1.getBoundingClientRect().height / lh) };
  }
  const header = document.querySelector('header.site-header');
  const first = [...document.querySelectorAll('main nav, main h1, main p, main .eyebrow, main img')].find(shown);
  if (header && first) out.gapAboveContent = Math.round(first.getBoundingClientRect().top - header.getBoundingClientRect().bottom);
  // button rows: a wrapped row where buttons end up with different widths (not full-width stacked)
  for (const row of document.querySelectorAll('main .cta-row, main .cc-acts, main [class*="acts"], main [class*="btns"]')) {
    if (!shown(row)) continue;
    const btns = [...row.children].filter((c) => shown(c) && c.matches('a, button'));
    if (btns.length < 2) continue;
    const rects = btns.map((b) => b.getBoundingClientRect());
    const tops = new Set(rects.map((r) => Math.round(r.top)));
    const widths = rects.map((r) => Math.round(r.width));
    if (tops.size > 1 && tops.size < btns.length) out.unevenRows.push(`${sel(row)}: ${btns.length} buttons on ${tops.size} lines, widths ${widths.join('/')}`);
  }
  for (const card of document.querySelectorAll('main .clinic-card, main .card, main [class*="card"]:not([class*="card-"])')) {
    if (!shown(card)) continue;
    const cs = getComputedStyle(card);
    if (cs.paddingLeft !== cs.paddingRight) out.cardPadding.push(`${sel(card)}: ${cs.paddingLeft} / ${cs.paddingRight}`);
  }
  for (const el of document.querySelectorAll(':lang(ml)')) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    const ratio = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
    if (!(ratio > 1.65 && ratio < 1.75)) out.malayalam.push(`${sel(el)}: line-height ${cs.lineHeight} / ${cs.fontSize}`);
  }
  out.sticksOut = [...new Set(out.sticksOut)].slice(0, 12);
  out.cut = [...new Set(out.cut)].slice(0, 12);
  return out;
}

const portInUse = (port) => new Promise((resolve) => {
  const s = createConnection({ port, host: 'localhost' });
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('error', () => resolve(false));
});

if (fileURLToPath(import.meta.url) === path.resolve(process.argv[1] ?? '')) {
  if (await portInUse(PORT)) { console.error(`STOP: port ${PORT} is already in use — not touching it.`); process.exit(2); }
  const preview = spawn(path.join(ROOT, 'node_modules/.bin/astro'), ['preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
  let browser;
  try {
    let up = false;
    for (let i = 0; i < 120 && !up; i++) { try { up = (await fetch(`${BASE}/`)).ok; } catch { /* starting */ } if (!up) await new Promise((r) => setTimeout(r, 250)); }
    if (!up) throw new Error('preview did not start');
    browser = await chromium.launch();
    const report = {};
    for (const size of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: true, hasTouch: true, colorScheme: 'light' });
      const page = await ctx.newPage();
      for (const url of PAGES) {
        await page.goto(BASE + url);
        await page.waitForLoadState('networkidle');
        (report[url] ??= {})[size.name] = await page.evaluate(measure);
      }
      await ctx.close();
    }
    const file = process.argv[2] ?? path.join(tmpdir(), 'sugarcare-mobile-audit.json');
    writeFileSync(file, JSON.stringify(report, null, 1));
    console.log(`wrote ${file}`);
  } finally {
    await browser?.close();
    preview.kill('SIGTERM');
  }
}
