import { test, expect } from '@playwright/test';
import { distDir } from './helpers/dist';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';

// Every built page in dist/, at 390 and 1440: no sideways scroll, axe 0 serious/critical, text ≥14px,
// taps ≥44px, and no request to any other host (fonts self-hosted, no analytics, pixels or map embeds).
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const DIST = distDir(false);
function html(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? html(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
}
const PAGES = html(DIST).map((f) => (f === 'index.html' ? '/' : `/${f}`)).sort();

for (const url of PAGES) {
  test(`${url}: no sideways scroll, axe, 14px / 44px, no third-party requests`, async ({ page, baseURL }) => {
    const foreign: string[] = [];
    const origin = new URL(baseURL!).origin;
    page.on('request', (r) => { if (!r.url().startsWith(origin) && !r.url().startsWith('data:')) foreign.push(r.url()); });
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth), 'sideways scroll').toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(await seriousAxe(page)).toEqual([]);
    expect(await tooSmall(page)).toEqual([]);
    expect(foreign).toEqual([]);
  });
}
