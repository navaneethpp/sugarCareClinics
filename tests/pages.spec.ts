import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

// Phase 2 page checks on the normal build (dist/): NAP, consent gate, banned words, images, JSON-LD, sources.
// Data is read from src/content — the same files the pages are built from.
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const clinics = readJsonDir('clinics');
const doctors = readJsonDir('doctors');
const dietitians = readJsonDir('dietitians');
const html = (file: string) => readFileSync(path.join(DIST, file), 'utf8');
function builtFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? builtFiles(path.join(dir, e.name)) : [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')]);
}
const pages = () => builtFiles().filter((f) => f.endsWith('.html'));
const BOOKING_TEL = 'tel:+917994884799';
const decode = (s: string) => s.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

test.describe('clinics: name, address and phone come from one entry', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only — once is enough'));

  test('every clinic with its own page is built at its slug; Kanjirathani (card only) is not', () => {
    for (const c of clinics) expect(existsSync(path.join(DIST, `${c.slug}.html`)), c.slug).toBe(c.ownPage !== false);
  });

  test('list card and clinic page show the same name, address and phone as the data entry', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics) {
      const card = page.locator(`#clinic-${c.slug}`);
      await expect(card.locator('.cc-name'), c.slug).toHaveText(c.name);
      if (c.address) await expect(card.locator('.cc-addr'), c.slug).toHaveText(c.address);
      else await expect(card.locator('.cc-addr'), c.slug).toHaveCount(c.type === 'online' ? 0 : 0);
      await expect(card.locator('a[href^="tel:"]'), c.slug).toHaveAttribute('href', c.phone ? `tel:+91${c.phone}` : BOOKING_TEL);
    }
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      await page.goto(`/${c.slug}.html`);
      await expect(page.locator('h1'), c.slug).toHaveText(c.type === 'online' ? c.name : `SugarCARE ${c.town}`);
      if (c.type === 'clinic' && c.address) await expect(page.locator('.cp-addr'), c.slug).toHaveText(`${c.address}, ${c.town}`);
      await expect(page.locator('.cp-call'), c.slug).toHaveAttribute('href', c.phone ? `tel:+91${c.phone}` : BOOKING_TEL);
      const wa = await page.locator('.cp-wa').getAttribute('href');
      expect(decodeURIComponent(wa!), c.slug).toBe(
        c.type === 'online' ? 'https://wa.me/919292025379?text=Hi, I want to book an online consultation.' : `https://wa.me/919292025379?text=Hi, I want to book a visit at SugarCARE ${c.town}.`);
      if (c.mapsUrl) await expect(page.locator('.cp-maps'), c.slug).toHaveAttribute('href', c.mapsUrl);
      else await expect(page.locator('.cp-maps'), c.slug).toHaveCount(0);
    }
  });

  test('unknown hours never read "Closed": clinic pages and cards say to call for timings', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics.filter((x) => !x.hours)) await expect(page.locator(`#clinic-${c.slug}`), c.slug).not.toContainText('Closed');
    await page.goto('/calicut.html');
    await expect(page.locator('.cp-timings')).toHaveText('Timings: call 799 4884 799');
    await expect(page.locator('.cp-addr')).toHaveText('Call 799 4884 799 and our team will tell you how to reach the clinic.');
    await expect(page.locator('main')).not.toContainText('Closed');
  });
});

test.describe('JSON-LD on clinic pages', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('every clinic page has a MedicalClinic block with the entry\'s real values (and BreadcrumbList)', () => {
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      const blocks = [...html(`${c.slug}.html`).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      const mc = blocks.find((b) => b['@type'] === 'MedicalClinic');
      expect(mc, c.slug).toBeTruthy();
      expect(mc.name).toBe(c.name);
      expect(mc.url).toBe(`https://sugarcareclinics.com/${c.slug}.html`);
      expect(mc.telephone).toBe(`+91-${c.phone ?? '7994884799'}`);
      if (c.type === 'clinic') {
        expect(mc.address.addressLocality).toBe(c.town);
        if (c.address) expect(mc.address.streetAddress).toBe(c.address);
        else expect(mc.address.streetAddress).toBeUndefined();
      } else expect(mc.address).toBeUndefined();
      if (c.mapsUrl) expect(mc.hasMap).toBe(c.mapsUrl);
      else expect(mc.hasMap).toBeUndefined();
      expect(mc.openingHoursSpecification).toBeUndefined(); // no hours in data yet
      expect(blocks.some((b) => b['@type'] === 'BreadcrumbList'), c.slug).toBe(true);
    }
  });
});

test.describe('consent gate (normal build)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('no doctor or dietitian profile pages, and no name of anyone without consent on any page', () => {
    const noConsent = [...doctors, ...dietitians].filter((p) => !p.consent);
    expect(noConsent.length).toBeGreaterThan(0);
    expect(existsSync(path.join(DIST, 'doctors'))).toBe(false);
    expect(existsSync(path.join(DIST, 'dietitians'))).toBe(false);
    for (const f of pages()) {
      const h = decode(html(f));
      for (const p of noConsent) {
        const bare = p.name.replace(/^D[rt]\.\s*/, '');
        expect(h.includes(p.name) || h.includes(bare), `${f} names ${p.name}`).toBe(false);
      }
    }
  });

  test('clinic pages say "Doctor days: call 799 4884 799" instead of names', () => {
    for (const c of clinics.filter((x) => x.ownPage !== false)) expect(html(`${c.slug}.html`).replace(/<[^>]+>/g, ''), c.slug).toContain('Doctor days: call 799 4884 799');
  });
});

test.describe('sources: facts only from src/data and src/content', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads source files only'));

  test('no phone number or ₹ price is typed into a page, component or copy file', () => {
    const files = ['src/pages', 'src/components', 'src/layouts', 'src/data/copy.ts', 'src/data/faq.ts'].flatMap((p) => {
      const full = path.join(ROOT, p);
      return p.endsWith('.ts') ? [full] : readdirSync(full, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
    });
    const bad: string[] = [];
    for (const f of files) {
      if (f.endsWith('_components.astro')) continue; // gallery: obviously fake sample data
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/799\s?4884|7994884799|92920\s?25379|9292025379|₹\s?\d/g)) bad.push(`${path.relative(ROOT, f)}: "${m[0]}"`);
    }
    expect(bad).toEqual([]);
  });
});

test.describe('claims list for Dr. Rakesh (docs/claims-to-review.md)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('every listed claim is still shown word for word on at least one page (the list is not stale)', async () => {
    const { claimPages } = await import('../scripts/claims-to-review.mjs');
    const where: Map<string, string[]> = claimPages(DIST);
    const missing = [...where].filter(([, list]) => list.length === 0);
    expect(missing.map(([t]) => t)).toEqual([]);
  });
});
