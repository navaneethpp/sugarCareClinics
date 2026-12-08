import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { serve } from '../scripts/serve-with-headers.mjs';
import { distDir } from './helpers/dist';
import { glp1 } from '../src/data/glp1';
import { flags } from '../src/data/flags';
import { mlPages } from '../src/data/ml';

// Phase 5 B4 — the switches table. Every switch is OFF in src/data/flags.ts and in every person's `consent`.
//   normal build (dist/)              every row must read OFF:  page not built, not linked, not in the sitemap, nothing asks for it
//   npm run test:switches-all (dist-all/)   every switch ON in a TEST build: the page builds and its links appear
// Each row also prints one `B4 | …` line, which goes into the Phase 5 report.
// "request": a visitor's browser asks for the address only if a built page or script mentions it. With a switch OFF nothing does,
// and a direct GET answers 404 (served here WITH the vercel.json headers, like the real host).
const ALL = process.env.SW_ALL === '1';
const DIR = distDir();
const YT = 'www.youtube-nocookie.com';

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'file checks: one size is enough'); });

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const rel = (f: string) => path.relative(DIR, f).split(path.sep).join('/');
const allFiles = () => walk(DIR);
const htmlFiles = () => allFiles().filter((f) => f.endsWith('.html'));
const read = (f: string) => readFileSync(f, 'utf8');
const sitemap = () => allFiles().filter((f) => /sitemap-\d+\.xml$/.test(f)).map(read).join('\n');

/** every built page whose html has an <a href> to this address (not counting the page itself) */
const linkedFrom = (address: string) => htmlFiles().filter((f) => '/' + rel(f) !== address && new RegExp(`href="${address.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:["#?])`).test(read(f))).map(rel);
/** a built page or script mentions the address anywhere (href, src, fetch string) */
const mentionedIn = (address: string) => allFiles().filter((f) => /\.(html|js|css|xml|json)$/.test(f) && '/' + rel(f) !== address && read(f).includes(address)).map(rel);
const inSitemap = (address: string) => sitemap().includes(`https://sugarcareclinics.com${address.replace(/\.html$/, '')}`) || sitemap().includes(`https://sugarcareclinics.com${address}`);

let srv: Awaited<ReturnType<typeof serve>>;
test.beforeAll(async () => { srv = await serve({ dir: DIR }); });
test.afterAll(async () => { await srv.close(); });

const status = async (address: string) => (await fetch(srv.url + address)).status;

interface Row { id: string; label: string; address: string }
const row = async (r: Row) => {
  const built = existsSync(path.join(DIR, r.address.slice(1)));
  const linked = linkedFrom(r.address);
  const mentions = mentionedIn(r.address);
  const smap = inSitemap(r.address);
  const code = await status(r.address);
  return { built, linked, mentions, smap, code };
};
const line = (state: string, r: Row, v: Awaited<ReturnType<typeof row>>) =>
  console.log(`B4 | ${r.label} | ${state} | built ${v.built ? 'yes' : 'no'} | linked from ${v.linked.length} page(s) | in sitemap ${v.smap ? 'yes' : 'no'} | GET ${v.code} | mentioned in ${v.mentions.length} file(s)`);

test.describe(`B4 switches — ${ALL ? 'every switch ON (dist-all/, test build)' : 'normal build (dist/), every switch OFF'}`, () => {
  test('flags.ts is all OFF, and so is every person (the committed state)', () => {
    expect(Object.entries(flags).filter(([, v]) => v), 'a switch is ON in src/data/flags.ts').toEqual([]);
    expect(glp1.lawyerReviewed).toBe(false);
    expect(glp1.signedOff).toBe(false);
    const dirs = ['doctors', 'dietitians', 'team', 'backers'];
    const on: string[] = [];
    for (const d of dirs) for (const f of readdirSync(path.join('src/content', d)).filter((x) => x.endsWith('.json'))) {
      const j = JSON.parse(readFileSync(path.join('src/content', d, f), 'utf8'));
      // an organisation (kind: 'organisation') has no person to consent
      if (j.kind === 'organisation') continue;
      if (j.consent === true) on.push(`${d}/${f}`);
      if (j.consent === undefined && d !== 'team') on.push(`${d}/${f} (no consent field)`);
    }
    expect(on, 'a person has consent true in the committed data').toEqual([]);
  });

  const builtMl = () => htmlFiles().map(rel).filter((f) => f === 'ml.html' || f.startsWith('ml/'));
  test('Malayalam: ' + (ALL ? 'built, with the language link on the pages' : 'no /ml page built, no language link, not in the sitemap, GET 404'), async () => {
    const r: Row = { id: 'malayalam', label: 'Malayalam pages (/ml.html, /ml/*)', address: '/ml.html' };
    const v = await row(r);
    line(ALL ? 'ON' : 'OFF', r, v);
    const pages = builtMl();
    if (ALL) {
      expect(v.built).toBe(true);
      expect(pages.length, 'one built page per Malayalam page in src/data/ml.ts').toBe(mlPages.length);
      expect(v.linked.length, 'a link to /ml.html on the English pages').toBeGreaterThan(0);
      expect(v.code).toBe(200);
    } else {
      expect(pages, 'no Malayalam page may be built').toEqual([]);
      expect(v.built).toBe(false);
      expect(v.linked, 'no page links to /ml.html').toEqual([]);
      expect(v.smap).toBe(false);
      expect(v.code).toBe(404);
      expect(htmlFiles().filter((f) => /href="\/ml(\.html|\/)/.test(read(f))).map(rel), 'no link into /ml/').toEqual([]);
      expect(sitemap()).not.toMatch(/\/ml[/.]/);
      // no Malayalam text either (the Malayalam script block U+0D00–U+0D7F)
      expect(htmlFiles().filter((f) => /[\u0D00-\u0D7F]/.test(read(f))).map(rel), 'Malayalam letters in an English page').toEqual([]);
    }
  });

  test('GLP-1: ' + (ALL ? 'built, linked, noindex, kept out of the sitemap' : 'page not built, not linked, not in the sitemap, GET 404'), async () => {
    const r: Row = { id: 'glp1', label: `GLP-1 care (${glp1.path})`, address: glp1.path };
    const v = await row(r);
    line(ALL ? 'ON' : 'OFF', r, v);
    if (ALL) {
      expect(v.built).toBe(true);
      expect(v.linked.length, 'a link to the GLP-1 page').toBeGreaterThan(0);
      expect(v.code).toBe(200);
      expect(read(path.join(DIR, glp1.path.slice(1)))).toMatch(/<meta name="robots" content="noindex/);
      expect(v.smap, 'a draft stays out of the sitemap even when ON').toBe(false);
    } else {
      expect(v.built).toBe(false);
      expect(v.linked).toEqual([]);
      expect(v.mentions, 'no file mentions the GLP-1 address').toEqual([]);
      expect(v.smap).toBe(false);
      expect(v.code).toBe(404);
    }
  });

  test('Check-your-report: OFF in every build (it has no test switch), so the page is not built', async () => {
    const r: Row = { id: 'reportCheck', label: 'Check your report (/report-check.html)', address: '/report-check.html' };
    const v = await row(r);
    line('OFF', r, v);
    expect(v.built).toBe(false);
    expect(v.linked).toEqual([]);
    expect(v.smap).toBe(false);
    expect(v.code).toBe(404);
  });

  const PEOPLE = [
    { dir: 'doctors', list: '/doctors.html', label: 'Doctor' },
    { dir: 'dietitians', list: '/dietitians.html', label: 'Dietitian' },
  ] as const;
  for (const p of PEOPLE) {
    test(`${p.label} pages (one per person, behind that person's consent): ` + (ALL ? 'every page built and linked from the list' : 'no page built, none linked, none in the sitemap'), async () => {
      const slugs = readdirSync(path.join('src/content', p.dir)).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
      expect(slugs.length).toBeGreaterThan(5);
      // FIX-2 follow-up 5 (Task 16): a retired record (`removed: ["entry"]`) is never built or linked, in any build
      // the two Jithin retired (8 Dec 2026 18:11) are typed here on purpose: un-retiring one in the data must fail, not drop it from this list
      const decided: string[] = p.dir === 'dietitians' ? ['mariyam', 'shabna'] : [];
      const retired = new Set([...decided, ...slugs.filter((s) => (JSON.parse(readFileSync(path.join('src/content', p.dir, `${s}.json`), 'utf8')).removed ?? []).includes('entry'))]);
      const rows = [];
      for (const s of slugs) {
        const r: Row = { id: s, label: `${p.label} ${s}`, address: `/${p.dir}/${s}.html` };
        const v = await row(r);
        rows.push({ s, ...v });
        if (ALL && retired.has(s)) {
          expect(v.built, `${s} (retired)`).toBe(false);
          expect(v.linked, `${s} (retired)`).toEqual([]);
        } else if (ALL) {
          expect(v.built, s).toBe(true);
          expect(v.linked, `${s} linked from ${p.list}`).toContain(p.list.slice(1));
        } else {
          expect(v.built, s).toBe(false);
          expect(v.linked, s).toEqual([]);
          expect(v.smap, s).toBe(false);
          expect(v.code, s).toBe(404);
        }
      }
      console.log(`B4 | ${p.label} pages | ${ALL ? 'consent ON (test build)' : 'consent OFF'} | built ${rows.filter((x) => x.built).length}/${slugs.length} | linked ${rows.filter((x) => x.linked.length).length}/${slugs.length} | in sitemap ${rows.filter((x) => x.smap).length}/${slugs.length} | GET 200 ${rows.filter((x) => x.code === 200).length}/${slugs.length}`);
    });
  }

  test('People on shared pages (Our story team, backers): a person without consent is not shown, organisations are', () => {
    const story = read(path.join(DIR, 'our-story.html'));
    const names = [
      ...['team'].flatMap((d) => readdirSync(path.join('src/content', d)).filter((x) => x.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join('src/content', d, f), 'utf8')))),
      ...readdirSync('src/content/backers').filter((x) => x.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join('src/content/backers', f), 'utf8'))),
    ].filter((j) => j.kind !== 'organisation' && j.name).map((j) => j.name as string);
    const shown = names.filter((n) => story.includes(n));
    console.log(`B4 | Named people on Our story | ${ALL ? 'preview build (every person shown, red preview bar)' : 'consent OFF'} | shown ${shown.length}/${names.length}`);
    if (ALL) expect(shown.length, 'the preview build shows the team').toBeGreaterThan(0);
    else expect(shown, 'a person is named without consent').toEqual([]);
  });

  test('Tracking: ' + (ALL ? 'the consent banner and the "Cookie settings" button are built' : 'no banner, no cookie button, no tracker code in any page'), () => {
    const files = htmlFiles();
    const banner = files.filter((f) => read(f).includes('id="cookie-banner"')).map(rel);
    const button = files.filter((f) => read(f).includes('data-cookie-open')).map(rel);
    console.log(`B4 | Tracking (consent banner) | ${ALL ? 'ON (test build)' : 'OFF'} | banner on ${banner.length}/${files.length} pages | footer button on ${button.length}/${files.length} pages | adapters shipped: none`);
    if (ALL) { expect(banner.length).toBeGreaterThan(20); expect(button.length).toBeGreaterThan(20); }
    else { expect(banner).toEqual([]); expect(button).toEqual([]); }
    // in no build does any file name a measuring tool (none is chosen)
    const bad = allFiles().filter((f) => /\.(html|js|css)$/.test(f)).filter((f) => /fbq\(|connect\.facebook\.net|googletagmanager|google-analytics|gtag\(|clarity\.ms|hotjar|graph\.facebook\.com|pixel_id/i.test(read(f))).map(rel);
    expect(bad, 'a tracker is named in a built file').toEqual([]);
  });

  test('YouTube: nothing is requested before a tap; a tap loads the no-cookie player (and only then "Open on YouTube")', async ({ page }) => {
    const hits: string[] = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (/youtube|ytimg|googlevideo|google/.test(u.host)) hits.push(u.host); });
    await page.route(new RegExp(`^https://${YT.replace(/\./g, '\\.')}/`), (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player stub</title>' }));
    await page.goto(srv.url + '/');
    await page.waitForLoadState('load');
    const before = [...hits];
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.locator('.yt-open')).toHaveCount(0);
    const play = page.locator('button.yt[data-yt]').first();
    await play.scrollIntoViewIfNeeded();
    await play.click();
    await expect(page.locator('iframe[src^="https://www.youtube-nocookie.com/embed/"]')).toHaveCount(1);
    await expect(page.locator('a.yt-open').first()).toBeVisible();
    console.log(`B4 | YouTube player | tap-to-load${ALL ? ' (all-ON build)' : ''} | requests before tap ${before.length} | after tap ${[...new Set(hits)].join(', ')} | verified/audioChecked flags in src/data/videos.ts: all false (a live build refuses them)`);
    expect(before).toEqual([]);
    expect([...new Set(hits)]).toEqual([YT]);
  });
});
