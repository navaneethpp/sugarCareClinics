import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { serve } from '../scripts/serve-with-headers.mjs';
import { thirdPartyDomains } from '../scripts/third-party-domains.mjs';
import { distDir } from './helpers/dist';

// Phase 5 A7. The built folder is served WITH the headers of vercel.json (scripts/serve-with-headers.mjs: `astro preview` ignores
// vercel.json), so the browser enforces the real Content-Security-Policy.
//   normal build            npx playwright test tests/csp.spec.ts                      (npm run test:csp)
//   every switch ON         npm run test:csp-all  → dist-all/: Malayalam + GLP-1 pages, every person's page, tracking (banner) ON
// Per page: 0 CSP violations, 0 console errors, 0 third-party requests until the visitor taps a video (and, with tracking on,
// until Accept). Video: a tap loads the player from youtube-nocookie.com and "Open on YouTube" appears only after it.
const ALL = process.env.CSP_ALL === '1';
const DIR = distDir();
const YT = 'www.youtube-nocookie.com';

const files = (dir = DIR): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIR, path.join(dir, e.name)).split(path.sep).join('/')] : []);
const urlOf = (f: string) => (f === 'index.html' ? '/' : `/${f}`);

let srv: Awaited<ReturnType<typeof serve>>;
test.beforeAll(async () => { srv = await serve({ dir: DIR }); });
test.afterAll(async () => { await srv.close(); });

/** record CSP violations and console problems of a page; list requests that leave the server */
async function watch(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} blocked ${e.blockedURI} (${e.sourceFile ?? ''}:${e.lineNumber})`));
  });
  const problems: string[] = [];
  const outside: string[] = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`console ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('request', (r) => { const u = new URL(r.url()); if (!['data:', 'blob:', 'about:'].includes(u.protocol) && u.host !== new URL(srv.url).host) outside.push(r.url()); });
  await page.route(new RegExp(`^https://${YT.replace(/\./g, '\\.')}/`), (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player stub</title>' }));
  // wa.me / tel: are only ever followed by a tap; none of these tests taps them
  return { problems, outside, violations: () => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp) };
}

test.describe(`CSP — ${ALL ? 'every switch ON (dist-all/)' : `${path.basename(DIR)}/`}`, () => {
  test('the third-party domains the built files can LOAD from are exactly YouTube\'s no-cookie player', () => {
    const r = thirdPartyDomains(DIR);
    console.log(`third-party LOAD domains (${ALL ? 'all switches ON' : 'normal build'}): ${Object.keys(r.loads).join(', ') || '(none)'}; navigation only: ${Object.keys(r.navigation).join(', ')}`);
    expect(Object.keys(r.loads)).toEqual([YT]);
    // and it is only built in a script, never written into a page (nothing loads before a tap)
    expect(Object.values(r.loads).flat().every((w) => w.endsWith('string')), JSON.stringify(r.loads)).toBe(true);
  });

  // review fix: the build removes unused files from _astro/ (scripts/prune-unused-assets.mjs); nothing a page, script or stylesheet names may be gone
  test('every /_astro/ file that a page, a script or a stylesheet names exists (the prune step removed nothing needed)', () => {
    const missing: string[] = [];
    const assets = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? assets(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of assets(DIR).filter((x) => /\.(html|css|js|mjs)$/.test(x))) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/\/_astro\/([A-Za-z0-9_.\-@]+\.[a-z0-9]+)/g)) if (!existsSync(path.join(DIR, '_astro', m[1]))) missing.push(`${path.relative(DIR, f)} → /_astro/${m[1]}`);
      if (f.includes(`${path.sep}_astro${path.sep}`)) for (const m of text.matchAll(/(?:from|import)\s*["']\.\/([A-Za-z0-9_.\-@]+\.js)["']|url\(\s*["']?\.?\/?([A-Za-z0-9_.\-@]+\.(?:woff2?|svg|png))/g)) { const n = m[1] ?? m[2]; if (!existsSync(path.join(path.dirname(f), n))) missing.push(`${path.relative(DIR, f)} → ${n}`); }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  test('the headers arrive with the page, and the page has no inline script, style tag or style attribute', async ({ request }) => {
    const res = await request.get(`${srv.url}/`);
    const h = res.headers();
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['content-security-policy']).toContain(`frame-src https://${YT}`);
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy']).toContain('camera=()');
    for (const f of files()) {
      const html = readFileSync(path.join(DIR, f), 'utf8').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
      expect(html, `${f}: inline script`).not.toMatch(/<script(?![^>]*\ssrc=)[^>]*>/);
      expect(html, `${f}: <style>`).not.toMatch(/<style[\s>]/);
      expect(html, `${f}: style attribute`).not.toMatch(/\sstyle="/);
      expect(html, `${f}: inline event handler`).not.toMatch(/\son[a-z]+="/);
    }
  });

  for (const f of files()) {
    test(`${urlOf(f)}: 0 CSP violations, 0 console problems, 0 third-party requests${ALL ? ' (banner open, then Reject, then Accept)' : ''}`, async ({ page }, info) => {
      const w = await watch(page);
      const res = await page.goto(srv.url + urlOf(f));
      expect(res!.headers()['content-security-policy'], 'CSP header on the page').toBeTruthy();
      await page.waitForLoadState('networkidle');
      // use the scripts: the phone menu, a keyboard tab, scroll to the end (lazy images)
      if (info.project.name === 'mobile-390') { const m = page.locator('.menu-btn'); if (await m.isVisible()) { await m.click(); await expect(m).toHaveAttribute('aria-expanded', 'true'); await page.keyboard.press('Escape'); await expect(m).toHaveAttribute('aria-expanded', 'false'); } }
      await page.keyboard.press('Tab');
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForLoadState('networkidle');
      // with tracking on: nothing leaves before the choice; Reject, then Accept (Cookie settings reopens it)
      const banner = page.locator('#cookie-banner');
      if (await banner.count()) {
        if (await banner.isVisible()) {
          expect(w.outside, 'requests to another address before Accept').toEqual([]);
          await banner.getByRole('button', { name: 'Reject' }).click();
          await page.locator('[data-cookie-open]').first().click();
          await banner.getByRole('button', { name: 'Accept' }).click();
          await expect(banner).toBeHidden();
        }
      }
      expect(await w.violations(), 'CSP violations').toEqual([]);
      expect(w.problems, 'console problems').toEqual([]);
      expect(w.outside, 'requests to another address (no video was tapped)').toEqual([]);
      await expect(page.locator('iframe')).toHaveCount(0);
      await expect(page.locator('.yt-open')).toHaveCount(0);
    });
  }

  for (const url of ['/', '/metabolic-check.html']) {
    test(`${url}: a tap on a video loads the player from ${YT} only; "Open on YouTube" shows only after the tap; still 0 CSP violations`, async ({ page }) => {
      const w = await watch(page);
      const embeds: string[] = [];
      page.on('request', (r) => { if (new URL(r.url()).host === YT) embeds.push(r.url()); });
      await page.goto(srv.url + url);
      await page.waitForLoadState('networkidle');
      const first = page.locator('button.yt').first();
      await first.scrollIntoViewIfNeeded();
      await expect(page.locator('.yt-open')).toHaveCount(0);
      expect(embeds, 'nothing from YouTube before the tap').toEqual([]);
      await first.click();
      const frame = page.locator('iframe').first();
      await expect(frame).toBeVisible();
      await expect(frame).toHaveAttribute('src', new RegExp(`^https://${YT.replace(/\./g, '\\.')}/embed/[A-Za-z0-9_-]{11}\\?autoplay=1$`));
      await expect.poll(() => embeds.length, 'the player was requested (so the CSP let the frame through)').toBe(1);
      await expect(page.locator('.yt-open').first()).toBeVisible();
      await expect(page.locator('.yt-open').first()).toHaveAttribute('href', /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/);
      expect(await w.violations(), 'CSP violations').toEqual([]);
      expect(w.problems, 'console problems').toEqual([]);
      // the only address that was called is YouTube's player
      expect([...new Set(w.outside.map((u) => new URL(u).host))]).toEqual([YT]);
    });
  }

  if (ALL) test('/: the consent banner is open on a first visit and nothing has left the page before a choice', async ({ page }) => {
    const w = await watch(page);
    await page.goto(srv.url + '/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('#cookie-banner')).toBeVisible();
    expect(w.outside).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
    expect(await w.violations()).toEqual([]);
  });

  test('a frame from anywhere else is refused by the CSP (the policy really is enforced here)', async ({ page }) => {
    await watch(page);
    // review fix: if the policy were ever broken, this frame must still not reach the internet
    await page.route(/^https:\/\/example\.com\//, (r) => r.abort());
    await page.goto(srv.url + '/');
    const blocked = await page.evaluate(() => new Promise<string>((resolve) => {
      document.addEventListener('securitypolicyviolation', (e) => resolve(e.violatedDirective), { once: true });
      const f = document.createElement('iframe'); f.src = 'https://example.com/'; document.body.append(f);
      setTimeout(() => resolve('not blocked'), 3000);
    }));
    expect(blocked).toBe('frame-src');
  });
});
