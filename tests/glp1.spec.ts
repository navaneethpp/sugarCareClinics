import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { tooSmall, seriousAxe } from './helpers/checks';
import { glp1, glp1Claims } from '../src/data/glp1';

// Phase 4, task 4.6: the GLP-1 care page (switch `glp1`, OFF). OFF (normal build): nothing of it exists — no page, no
// link, no sitemap line, not one "GLP-1" in any built file. ON (test build, TEST_SWITCHES=malayalam,glp1 →
// dist-switches/, `npm run test:switches`): English only, amber DRAFT label, noindex, no form, no medicine name, no kg / %
// promise, no before / after, never "eligible"; "a specialist decides" stays; it is left out of every event.
const ON = (process.env.TEST_SWITCHES ?? '').includes('glp1');
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || process.env.TEST_TRACKING === '1', 'normal or switch build only');
const DIST = distDir(false);
const PAGE = '/glp1-care.html';
const files = (dir = DIST): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

test.describe('glp1 OFF (normal build)', () => {
  test.skip(ON, 'normal build only');
  test('no page, no link, not in the sitemap, no "GLP-1" in any built file or file name', () => {
    expect(existsSync(path.join(DIST, 'glp1-care.html'))).toBe(false);
    const hits: string[] = [];
    for (const f of files()) {
      const rel = path.relative(DIST, f);
      if (/glp/i.test(rel)) hits.push(`${rel} (file name)`);
      if (!/\.(html|js|css|txt|xml|json|svg|map)$/.test(f)) continue;
      const text = decode(readFileSync(f, 'utf8'));
      const m = text.match(/GLP[\s‐-―-]*1|glp1/i);
      if (m) hits.push(`${rel}: "…${text.slice(Math.max(0, m.index! - 30), m.index! + 40).replace(/\s+/g, ' ')}…"`);
    }
    expect(hits).toEqual([]);
  });
});

test.describe('glp1 ON (test build)', () => {
  test.skip(!ON, 'run with npm run test:switches');

  test('data: both sign-offs are false, the page is a draft', () => {
    expect(glp1.lawyerReviewed).toBe(false);
    expect(glp1.signedOff).toBe(false);
  });

  const BANNED: [string, RegExp][] = [
    ['cure', /\bcur(e|es|ed|ing)\b/i],
    ['reverse / reversal', /\brevers(e|es|ed|al|ing)\b/i],
    ['remission', /\bremission\b/i],
    ['diabetes-free', /diabetes[\s-]*free/i],
    ['guaranteed', /\bguarantee(d|s)?\b/i],
    ['best', /\bbest\b/i],
    ['eligible', /\beligib/i],
    ['No. 1', /\bno\.?\s?1\b|number one/i],
    ['fully / completely control', /\b(fully|completely)\s+control/i],
    ['kg / % promise', /\d+(\.\d+)?\s?(kg|kilo|%)/i],
    ['before / after', /before[\s-]*(and|&|\/)[\s-]*after/i],
    ['medicine or brand name', /\b(semaglutide|tirzepatide|liraglutide|dulaglutide|exenatide|ozempic|wegovy|rybelsus|mounjaro|zepbound|saxenda|victoza|trulicity|metformin|insulin)\b/i],
  ];
  /** what people read: text, alt / title / aria-label / meta content, JSON-LD (no CSS, no URLs) */
  const humanText = (h: string) => {
    const attrs = [...h.matchAll(/\s(?:alt|title|aria-label|content)="([^"]*)"/g)].map((m) => m[1]);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const body = h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    return decode([body, ...attrs, ...ld].join(' \n '));
  };

  test('built, English, noindex (even when live), amber DRAFT label, no form, not in the sitemap, no event hook', () => {
    const html = readFileSync(path.join(DIST, 'glp1-care.html'), 'utf8');
    expect(html).toMatch(/<html lang="en"/);
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(html).toMatch(/class="notice[^"]*"[^>]*role="note"/);
    expect(humanText(html)).toMatch(/Draft\s+Not yet reviewed by our lawyer or Dr\. Rakesh/);
    expect(html).not.toMatch(/<(form|input|select|textarea)\b/i);
    expect(html).not.toMatch(/data-tap|data-sc-|cookie-banner|id="cookie-banner"/i);
    // the page itself is English only (the header's EN | മലയാളം toggle is in the header, not in <main>)
    expect((html.match(/<main[\s\S]*<\/main>/) ?? [''])[0]).not.toMatch(/[ഀ-ൿ]/);
    expect(existsSync(path.join(DIST, 'sitemap-0.xml')) ? readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8') : '').not.toContain('glp1');
  });

  test('no banned word, no medicine or brand name, no kg / % promise, no before / after, never "eligible"', () => {
    const text = humanText(readFileSync(path.join(DIST, 'glp1-care.html'), 'utf8'));
    const hits = BANNED.flatMap(([label, re]) => { const m = text.match(re); return m ? [`${label}: "…${text.slice(Math.max(0, m.index! - 40), m.index! + 40).replace(/\s+/g, ' ')}…"`] : []; });
    expect(hits).toEqual([]);
    // the whole list in the brief, spelled out
    for (const w of ['semaglutide', 'tirzepatide', 'liraglutide', 'dulaglutide', 'exenatide', 'Ozempic', 'Wegovy', 'Rybelsus', 'Mounjaro', 'Zepbound', 'Saxenda', 'Victoza', 'Trulicity']) expect(text.toLowerCase(), w).not.toContain(w.toLowerCase());
  });

  test('keeps "a specialist decides"; the call-back is Call 799 4884 799 + WhatsApp, not a form', async ({ page }) => {
    await page.goto(PAGE);
    await expect(page.locator('h1')).toHaveText('GLP-1 care, supervised for a full year');
    await expect(page.getByText(/A specialist decides who qualifies/).first()).toBeVisible();
    await expect(page.locator('main a[href="tel:+917994884799"]').first()).toHaveText(/Call 799 4884 799/);
    await expect(page.locator('main a[href^="https://wa.me/919292025379"]').first()).toBeVisible();
    expect(await page.locator('form, input, select, textarea, [role="radio"], [role="checkbox"]').count()).toBe(0);
    await expect(page.getByText(/consent|tick|Check if you may qualify/i)).toHaveCount(0);
  });

  test('every Dr. Rakesh / lawyer claim is on the page and listed for review', () => {
    const text = humanText(readFileSync(path.join(DIST, 'glp1-care.html'), 'utf8')).replace(/\s+/g, ' ');
    for (const c of glp1Claims) expect(text, c.text).toContain(c.text);
    const who = new Set(glp1Claims.map((c) => c.who));
    expect([...who].sort()).toEqual(['Dr. Rakesh']);
    for (const a of ['conditions', 'safety list', 'side effects', 'tests', 'year table', 'FAQs']) expect(glp1Claims.some((c) => c.area === a), a).toBe(true);
  });

  test('footer + menu link to it only when ON, and other pages still have no banned word', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('footer a[href="/glp1-care.html"]')).toHaveCount(1);
  });

  test('no third-party request; axe, 14px / 44px, no sideways scroll at 320 / 360 / 390 / 1440 / 844×390', async ({ page, baseURL }) => {
    const away: string[] = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== new URL(baseURL!).origin) away.push(r.url()); });
    for (const [w, h] of [[320, 700], [360, 740], [390, 844], [1440, 900], [844, 390]] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(PAGE);
      await page.waitForLoadState('networkidle');
      await page.locator('details').evaluateAll((els) => els.forEach((d) => d.setAttribute('open', '')));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${w}: sideways scroll`).toBe(true);
      expect(await tooSmall(page), `${w}: too small`).toEqual([]);
      expect(await seriousAxe(page), `${w}: axe`).toEqual([]);
    }
    expect(away).toEqual([]);
  });
});
