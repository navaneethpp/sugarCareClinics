import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { distDir } from './helpers/dist';
import { CURE_SENTENCE, HBA1C_LINES, stripAllowedCure } from './helpers/allow-list';
import { gatedClaims } from '../src/data/gated-claims';

// FIX-2 Task 1: the draft-claims switch on the BUILT site.
//  - default build (dist/): no "cure", no "60,000+", no "5.7%" (nor 6.4% / 6.5%) in ANY file; the fallback wording and a closed-up page instead.
//  - SHOW_DRAFT_CLAIMS=1 build (dist-draft/, `npm run test:draft`): exactly the approved-list sentences, nothing more.
// Expected words are typed here on purpose (not imported from src/): if the page copy drifts, the check fails.
test.skip(process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES || process.env.INCLUDE_GALLERY === '1' || !!process.env.SC_OUT_DIR, 'normal or draft build only');
const DRAFT = process.env.SHOW_DRAFT_CLAIMS === '1';
const DIST = distDir();
// Only the approved FLAGS are read from src/data/gated-claims.ts (the words stay typed here). When someone sets approved:true on a row, that
// claim is expected in the default build too, so its "hidden" checks are skipped and its words are no longer scanned for (review fix, 8 Dec).
const on = (...keys: (keyof typeof gatedClaims)[]) => keys.every((k) => gatedClaims[k].approved);
const anyOn = (...keys: (keyof typeof gatedClaims)[]) => keys.some((k) => gatedClaims[k].approved);

const FALLBACK = 'Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first.';
const FULL_WARNING = `${CURE_SENTENCE} Ask your doctor first.`;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => { const f = path.join(dir, n); return statSync(f).isDirectory() ? files(f) : [f]; });
}
const rel = (f: string) => path.relative(DIST, f).split(path.sep).join('/');
const read = (name: string) => readFileSync(path.join(DIST, name), 'utf8');
const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const textFiles = () => files(DIST).filter((f) => /\.(html|xml|txt|json|js|css|svg|webmanifest|map)$/.test(f));

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile-390', 'file checks, no browser: run once'); });

if (!DRAFT) {
  test.describe('default build: draft claims are hidden', () => {
    test('no "cure", no "60,000+", no "5.7%" / "6.4%" / "6.5%" in ANY built file (pages, JSON-LD, sitemap, scripts, styles)', () => {
      const bad: string[] = [];
      for (const f of textFiles()) {
        const raw = readFileSync(f, 'utf8');
        const scan: [string, RegExp, boolean][] = [
          ['cure', /\bcur(e|es|ed|ing)\b/i, on('cureWarning')],
          ['60,000+', /60,?000/, anyOn('heroPatients', 'ourStoryPatients')],
          ['sixty thousand', /sixty[- ]thousand/i, anyOn('heroPatients', 'ourStoryPatients')],
          ['5.7%', /5\.7\s?(%|per ?cent)/i, on('hba1cLow')],
          ['6.4%', /6\.4\s?(%|per ?cent)/i, on('hba1cMid')],
          ['6.5%', /6\.5\s?(%|per ?cent)/i, on('hba1cHigh')],
        ];
        for (const [label, re, approved] of scan) {
          if (approved) continue; // approved on its row: it shows in this build too
          const m = raw.match(re);
          if (m) bad.push(`${rel(f)} has ${label}: …${raw.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 60).replace(/\s+/g, ' ')}…`);
        }
      }
      expect(bad).toEqual([]);
    });

    test('home hero trust row: the 60,000+ item is left out, the other two stay, no empty item', () => {
      test.skip(on('heroPatients'), 'heroPatients is approved: it shows by default');
      const html = read('index.html');
      const hero = html.match(/<ul class="trust"[\s\S]*?<\/ul>/)?.[0] ?? '';
      const items = [...hero.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim());
      expect(items).toEqual(['Doctor-led', 'Evidence-based modern medicine']);
    });

    test('home amber warning: the fallback wording from docs/claims-to-review.md, once, with "Ask your doctor first."', () => {
      test.skip(on('cureWarning'), 'cureWarning is approved: it shows by default');
      const t = text(read('index.html'));
      expect(t.split(FALLBACK).length - 1).toBe(1);
      expect(t).not.toContain(CURE_SENTENCE);
    });

    test('Our Story: the patient-count card is left out; no card is empty', () => {
      test.skip(on('ourStoryPatients'), 'ourStoryPatients is approved: it shows by default');
      const html = read('our-story.html');
      expect(text(html)).not.toMatch(/patients across Kerala trust SugarCARE/);
      const cards = [...html.matchAll(/<li class="story-card"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim());
      expect(cards.length).toBeGreaterThan(0);
      for (const c of cards) expect(c.length, 'an empty card').toBeGreaterThan(3);
      expect(cards.some((c) => /^\s*patients/.test(c))).toBe(false);
    });

    test('HbA1c post: "How it is usually read" and its list are gone, the rest stays, no empty list or heading', () => {
      test.skip(on('hba1cLow', 'hba1cMid', 'hba1cHigh'), 'the HbA1c readings are approved: they show by default');
      const html = read('blog/hba1c.html');
      const t = text(html);
      expect(t).not.toContain('How it is usually read');
      for (const l of HBA1C_LINES) expect(t).not.toContain(l);
      expect(t).toContain('HbA1c shows your average blood sugar over the last two to three months.');
      expect(t).toContain('If you already have diabetes, your doctor will set a target that fits you; it is not the same for everyone.');
      const body = html.match(/<div class="post-body"[^>]*>([\s\S]*?)<p class="fine post-disclaimer"/)?.[1] ?? '';
      expect(body.length).toBeGreaterThan(100);
      expect(body).not.toMatch(/<ul[^>]*>\s*<\/ul>/);
      expect(body).not.toMatch(/<h2[^>]*>\s*<\/h2>/);
      expect(body).not.toMatch(/<ul(?![^>]*link-row)/); // the only list in the body was the readings
    });
  });
} else {
  test.describe('SHOW_DRAFT_CLAIMS=1 build: the approved-list sentences, nothing more', () => {
    test('the home page has the demo\'s amber sentence exactly once, and "cure" is nowhere else in the build', () => {
      const t = text(read('index.html'));
      expect(t.split(FULL_WARNING).length - 1).toBe(1);
      const bad: string[] = [];
      for (const f of textFiles()) {
        const raw = readFileSync(f, 'utf8');
        const scanned = /\.html$/.test(f) ? stripAllowedCure(rel(f), text(raw)) : raw;
        if (/\bcur(e|es|ed|ing)\b/i.test(scanned)) bad.push(rel(f));
      }
      expect(bad).toEqual([]);
    });

    test('hero shows "60,000+ patients in Kerala" and Our Story shows the count card', () => {
      const hero = read('index.html').match(/<ul class="trust"[\s\S]*?<\/ul>/)?.[0] ?? '';
      expect([...hero.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => text(m[1]).trim())).toEqual(['60,000+ patients in Kerala', 'Doctor-led', 'Evidence-based modern medicine']);
      expect(text(read('our-story.html'))).toContain('patients across Kerala trust SugarCARE with their care.');
    });

    test('the HbA1c post shows the three readings, in this post only', () => {
      const html = read('blog/hba1c.html');
      expect(text(html)).toContain('How it is usually read');
      for (const l of HBA1C_LINES) expect(text(html)).toContain(l);
      const elsewhere = files(DIST).filter((f) => f.endsWith('.html') && rel(f) !== 'blog/hba1c.html' && /5\.7\s?%|6\.4\s?%|6\.5\s?%/.test(text(readFileSync(f, 'utf8'))));
      expect(elsewhere.map(rel)).toEqual([]);
    });

    test('it is a review build: it is not dist/, and every page is noindex', () => {
      expect(path.basename(DIST)).toBe('dist-draft');
      for (const f of files(DIST).filter((x) => x.endsWith('.html'))) expect(readFileSync(f, 'utf8'), rel(f)).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    });
  });
}
