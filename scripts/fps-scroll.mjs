// CARD-DEPTH follow-up 1 (9 Dec 2026). Not part of npm test (timing depends on the machine). Results: docs/reports/CARD_DEPTH_REPORT.md.
// CARD-DEPTH follow-up 1: frames per second on the home page at 390 px with a 4× CPU throttle, during a 5 s scroll.
// usage (repo root; the builds must exist): node scripts/fps-scroll.mjs <label>=<dist folder> ... [--runs 3] [--trace <dir>]
// Starts its own `astro preview` on 4322 per folder (port must be free), stops it after. Chrome DevTools Protocol scrolls the page
// (Input.synthesizeScrollGesture, default source: a touch gesture does not scroll an emulated phone in headless Chromium) while a
// Chrome trace records the compositor frames; over exactly 5 s it counts frames presented (DrawFrame) and dropped (DroppedFrame).
// The headline is the main thread's requestAnimationFrame rate and the dropped frames; presented frames are context (a running compositor
// animation presents every vsync anyway). The 4× throttle slows the main thread, not the compositor or raster; headless Chromium
// composites in software. So it shows whether scrolling stays smooth on a slow phone CPU, not the exact cost on a real GPU.
import { spawn } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('@playwright/test');

const args = process.argv.slice(2);
const runs = Number(args.includes('--runs') ? args[args.indexOf('--runs') + 1] : 3);
const traceDir = args.includes('--trace') ? args[args.indexOf('--trace') + 1] : null;
const builds = args.filter((a) => a.includes('=')).map((a) => a.split('='));
const PORT = 4322;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function serve(dir) {
  // the port must be free: never time somebody else's server under this build's name (CLAUDE.md: ports)
  try { await fetch(`http://localhost:${PORT}/`); throw new Error(`port ${PORT} is in use — stop that server first`); } catch (e) { if (/in use/.test(e.message)) throw e; }
  const p = spawn('npx', ['astro', 'preview', '--port', String(PORT), '--ignore-lock', '--outDir', dir], { stdio: 'ignore', detached: true });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) return p; } catch {} await wait(500); }
  throw new Error('preview did not start');
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

const browser = await chromium.launch();
const rows = [];
for (const [label, dir] of builds) {
  const server = await serve(dir);
  try {
    const res = [];
    for (let i = 0; i < runs; i++) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });
      await wait(1000);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const tracePath = path.join(traceDir ?? os.tmpdir(), `chrome-trace-${label.replace(/\W+/g, '_')}-${i}.json`);
      await browser.startTracing(page, { path: tracePath, categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'benchmark', 'cc'] });
      await page.evaluate(() => {
        window.__f = []; const tick = (t) => { window.__f.push(t); if (!window.__stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      });
      // scrolling down the page (default gesture: a touch gesture does not scroll an emulated phone in headless Chromium); frames counted over exactly 5 s from its start (4× CPU throttle makes the gesture itself slower)
      const g = cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 600, yDistance: -6000, speed: 1200, gestureSourceType: 'default', repeatCount: 1 });
      const t0 = await page.evaluate(() => performance.now());
      await wait(5000);
      const f = await page.evaluate((t0) => { window.__stop = true; return window.__f.filter((t) => t >= t0 && t <= t0 + 5000); }, t0);
      const scrolled = await page.evaluate(() => scrollY);
      const buf = await browser.stopTracing();
      await g.catch(() => {});
      const ev = JSON.parse(buf.toString()).traceEvents ?? JSON.parse(buf.toString());
      // compositor frames: DrawFrame = a frame presented; DroppedFrame = one dropped — inside the 5 s window
      const firstTs = Math.min(...ev.filter((e) => e.name === 'DrawFrame' || e.name === 'DroppedFrame').map((e) => e.ts));
      const inWin = (e) => e.ts >= firstTs && e.ts <= firstTs + 5e6;
      const drawn = ev.filter((e) => e.name === 'DrawFrame' && inWin(e)).length;
      const dropped = ev.filter((e) => e.name === 'DroppedFrame' && inWin(e)).length;
      const gaps = f.slice(1).map((t, j) => t - f[j]);
      res.push({ fps: drawn / 5, raf: (f.length - 1) / 5, dropped, scrolled, long: gaps.filter((x) => x > 1000 / 30).length, p95: [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.95)] ?? 0 });
      await ctx.close();
    }
    rows.push({ label, dir, fps: median(res.map((r) => r.fps)), all: res.map((r) => r.fps.toFixed(1)).join(' / '), raf: median(res.map((r) => r.raf)), dropped: median(res.map((r) => r.dropped)), scrolled: median(res.map((r) => r.scrolled)), long: median(res.map((r) => r.long)), p95: median(res.map((r) => r.p95)) });
  } finally { process.kill(-server.pid); await wait(1500); }
}
await browser.close();
// headline = the main thread's frames (requestAnimationFrame) and the dropped frames; the compositor's presented frames are context only:
// a running compositor animation (the drift) presents a frame every vsync whether or not the scroll is smooth (review, 9 Dec)
console.log('| build | rAF frames/s (main thread) | dropped frames | gaps > 33 ms | p95 frame gap | presented frames/s (compositor; runs) | scrolled in 5 s | flag |');
for (const r of rows) console.log(`| ${r.label} | ${r.raf.toFixed(1)} | ${r.dropped} | ${r.long} | ${r.p95.toFixed(1)} ms | ${r.fps.toFixed(1)} (${r.all}) | ${r.scrolled} px | ${r.raf < 45 ? 'BELOW 45' : 'ok'} |`);
