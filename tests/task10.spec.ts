import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';

// FIX-2 follow-up 2, Task 10 (Jithin, 8 Dec 2026): two wrong facts out.
//  10a. We do NOT collect samples at home (Nirmal, 13 Nov 2026). No page, alt text, meta or script may say so.
//       Medicine HOME DELIVERY is a different service and stays.
//  10b. No "Endocrine" medical specialty in any JSON-LD (our doctors are physicians).
// The phrases are typed here on purpose (not imported from src/): if the copy drifts back, this fails.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal or draft build only');
const DIST = distDir();

export const HOME_COLLECTION: RegExp[] = [
  /at home or at the clinic/i,
  /picked up from home/i,
  /collects? (your|the) blood sample/i,
  /blood sample (be )?(collected|picked up) (at|from) (your )?home/i,
  /sample[s]? (collection|pick-?up) (at|from) home/i,
  /home sample/i,
  /without leaving home/i,
  /collect (it |the blood sample |your sample )?from home/i,
  /team comes to your home/i,
  /സാമ്പിൾ വീട്ടിൽ/,
  /വീട്ടിൽ വന്ന് രക്ത/,
  /വീട്ടിലോ ക്ലിനിക്കിലോ/,
];

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const f = path.join(dir, n); return statSync(f).isDirectory() ? files(f) : [f]; });
}
const read = (name: string) => readFileSync(path.join(DIST, name), 'utf8');
const textFiles = () => files(DIST).filter((f) => /\.(html|xml|txt|json|js|webmanifest)$/.test(f));
const SOURCES = ['src/data/copy.ts', 'src/data/faq.ts', 'src/data/ml.ts', 'src/data/site.ts'];

test.describe('Task 10a: no home sample collection', () => {
  test('no built file says we collect samples at home (English and Malayalam phrases)', async ({}, info) => {
    test.skip(info.project.name !== 'mobile-390', 'file check, no browser: run once');
    const bad: string[] = [];
    for (const f of textFiles()) {
      const raw = readFileSync(f, 'utf8');
      for (const re of HOME_COLLECTION) { const m = raw.match(re); if (m) bad.push(`${path.relative(DIST, f)}: ${m[0]}`); }
    }
    expect(bad).toEqual([]);
  });

  test('the data files that feed the pages (English and Malayalam) do not say it either', async ({}, info) => {
    test.skip(info.project.name !== 'mobile-390', 'file check, no browser: run once');
    const bad: string[] = [];
    for (const s of SOURCES) {
      const raw = readFileSync(path.join(process.cwd(), s), 'utf8');
      for (const re of HOME_COLLECTION) { const m = raw.match(re); if (m) bad.push(`${s}: ${m[0]}`); }
    }
    expect(bad).toEqual([]);
  });

  test('medicine home delivery stays (home tile, FAQ, WhatsApp story, blog)', async ({}, info) => {
    test.skip(info.project.name !== 'mobile-390', 'file check, no browser: run once');
    const home = read('index.html');
    expect(home).toContain('Medicines delivered home');
    expect(home).toContain('Your prescribed medicines from our licensed pharmacy, delivered before they run out.');
    expect(home).toContain('Medicines at your door');
    expect(home).toContain('get them delivered home in Kerala');
    expect(read('blog/gulf-parents.html')).toContain('Medicines at home:');
  });

  test('home: "Tests, treatment and medicines" has 3 tiles in the same order; the home-pickup tile is gone', async ({ page }) => {
    await page.goto('/');
    const tiles = page.locator('#home-tests .tile');
    await expect(tiles).toHaveCount(3);
    await expect(page.locator('#home-tests .tile-h')).toHaveText(['Tests to find out', 'Complications checked early', 'Medicines delivered home']);
    await expect(page.locator('#home-tests')).not.toContainText('In selected areas');
  });

  test('home: the 3 tiles fill the row with no gap (1440: one row of 3 · 390: stacked)', async ({ page }, info) => {
    await page.goto('/');
    const boxes = [];
    for (const t of await page.locator('#home-tests .tile').all()) boxes.push((await t.boundingBox())!);
    expect(boxes).toHaveLength(3);
    if (info.project.name === 'desktop-1440') {
      expect(new Set(boxes.map((b) => Math.round(b.y))).size, 'one row').toBe(1);
      const sec = (await page.locator('#home-tests .tiles').boundingBox())!;
      const right = Math.max(...boxes.map((b) => b.x + b.width));
      expect(Math.abs(right - (sec.x + sec.width)), 'the row reaches the right edge: no empty slot').toBeLessThan(2);
    } else {
      expect(new Set(boxes.map((b) => Math.round(b.x))).size, 'one column').toBe(1);
      for (let i = 1; i < boxes.length; i++) expect(boxes[i].y).toBeGreaterThan(boxes[i - 1].y + boxes[i - 1].height - 1);
    }
  });

  test('home FAQ: 10 questions, none about blood samples at home; clinic pages ask 4', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'same on both sizes');
    await page.goto('/');
    await expect(page.locator('main details')).toHaveCount(10);
    await expect(page.locator('main details summary')).not.toContainText(['Can my blood sample be collected at home?']);
    await page.goto('/kondotty.html');
    const q = page.locator('main details summary');
    await expect(q).toHaveCount(4);
    expect(await q.allInnerTexts()).not.toContain('Can my blood sample be collected at home?');
  });

  test('WhatsApp stories: 3 left; the lab story is gone; ‹ › and swipe still work', async ({ page }, info) => {
    await page.goto('/');
    await expect(page.locator('#home-how .chat')).toHaveCount(3);
    await expect(page.locator('#home-how')).not.toContainText('Tests without leaving home');
    await expect(page.locator('#home-how')).toContainText('Medicines at your door');
    await expect(page.getByRole('button', { name: 'Previous chat' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next chat' })).toBeVisible();
    if (info.project.name === 'mobile-390') {
      const row = page.locator('.chats').first();
      await row.scrollIntoViewIfNeeded();
      await page.getByRole('button', { name: 'Next chat' }).click();
      await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
    }
  });

  for (const where of ['/', '/metabolic-check.html']) {
    test(`Metabolic Health Check on ${where}: sample group says "at the clinic"; step 2 says "at the clinic"`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile-390', 'same on both sizes');
      await page.goto(where);
      const main = page.locator('main');
      await expect(main).toContainText('Blood and urine sample — at the clinic');
      await expect(main).not.toContainText('at home or at the clinic');
      if (where !== '/') {
        const step2 = page.locator('.steps > li').nth(1);
        await expect(step2).toContainText('Give your samples');
        await expect(step2).toContainText('Blood and urine, at the clinic.');
      }
    });
  }

  test('home meta description no longer promises home sample pickup', async ({}, info) => {
    test.skip(info.project.name !== 'mobile-390', 'file check, no browser: run once');
    const html = read('index.html');
    expect(html).not.toMatch(/home sample/i);
    expect(html).toMatch(/medicines delivered home/i);
  });
});

test.describe('Task 10b: no "Endocrine" in JSON-LD', () => {
  test('every page: JSON-LD parses, and no medicalSpecialty / Endocrine anywhere in it', async ({}, info) => {
    test.skip(info.project.name !== 'mobile-390', 'file check, no browser: run once');
    let blocks = 0;
    const bad: string[] = [];
    for (const f of files(DIST).filter((x) => x.endsWith('.html'))) {
      const html = readFileSync(f, 'utf8');
      for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        blocks++;
        let data: unknown;
        try { data = JSON.parse(m[1]); } catch { bad.push(`${path.relative(DIST, f)}: JSON-LD does not parse`); continue; }
        const s = JSON.stringify(data);
        if (/endocrin/i.test(s) || /medicalSpecialty/i.test(s)) bad.push(`${path.relative(DIST, f)}: has an Endocrine / medicalSpecialty value`);
      }
    }
    expect(blocks).toBeGreaterThan(5);
    expect(bad).toEqual([]);
  });
});
