import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// SEO head + JSON-LD on every built page (read from dist/, no browser needed).
const DIST = path.join(process.cwd(), 'dist');
const SITE = 'https://sugarcareclinics.com';
const LIVE = process.env.PUBLIC_SITE_LIVE === 'true';

function pages(): { file: string; html: string }[] {
  const out: { file: string; html: string }[] = [];
  const walk = (d: string) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const full = path.join(d, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name.endsWith('.html')) out.push({ file: path.relative(DIST, full).split(path.sep).join('/'), html: readFileSync(full, 'utf8') });
  });
  walk(DIST);
  return out;
}
const meta = (html: string, attr: 'name' | 'property', key: string) =>
  html.match(new RegExp(`<meta[^>]*${attr}="${key.replace(/[:.]/g, '\\$&')}"[^>]*content="([^"]*)"`, 'i'))?.[1] ??
  html.match(new RegExp(`<meta[^>]*content="([^"]*)"[^>]*${attr}="${key.replace(/[:.]/g, '\\$&')}"`, 'i'))?.[1];

test('every page has a title, a description, OG and Twitter tags', () => {
  for (const { file, html } of pages()) {
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    if (file === 'index.html') expect(title, file).toBe('SugarCARE Clinics — diabetes, BP and weight care in Kerala');
    else expect(title, file).toMatch(/^.+ \| SugarCARE Clinics$/);
    const desc = meta(html, 'name', 'description');
    expect(desc && desc.length > 20, `${file} description`).toBe(true);
    expect(meta(html, 'property', 'og:title'), file).toBeTruthy();
    expect(meta(html, 'property', 'og:description'), file).toBe(desc);
    expect(meta(html, 'property', 'og:site_name'), file).toBe('SugarCARE Clinics');
    expect(meta(html, 'property', 'og:locale'), file).toBe('en_IN');
    expect(meta(html, 'name', 'twitter:card'), file).toBeTruthy();
    expect(meta(html, 'name', 'twitter:title'), file).toBeTruthy();
  }
});

test('canonical = https://sugarcareclinics.com/<name>.html (home = /), none on the 404', () => {
  for (const { file, html } of pages()) {
    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1];
    if (file === '404.html') { expect(canonical, file).toBeUndefined(); continue; }
    const expected = file === 'index.html' ? `${SITE}/` : `${SITE}/${file}`;
    expect(canonical, file).toBe(expected);
    expect(meta(html, 'property', 'og:url'), file).toBe(expected);
  }
});

test('robots follow the switch; the 404 is always noindex', () => {
  for (const { file, html } of pages()) {
    const robots = meta(html, 'name', 'robots');
    if (file === '404.html' || !LIVE) expect(robots, file).toBe('noindex, nofollow');
    else expect(robots, file).toBeUndefined();
  }
});

test('JSON-LD on every page parses, has @context/@type, no empty values, no ratings or reviews', () => {
  let blocks = 0;
  for (const { file, html } of pages()) {
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data = JSON.parse(m[1]);
      for (const b of Array.isArray(data) ? data : [data]) {
        blocks++;
        expect(b['@context'], file).toBe('https://schema.org');
        expect(typeof b['@type'], file).toBe('string');
        const walk = (v: unknown, at: string): void => {
          if (Array.isArray(v)) { expect(v.length, `${file} ${at} empty array`).toBeGreaterThan(0); v.forEach((x, i) => walk(x, `${at}[${i}]`)); return; }
          if (v && typeof v === 'object') {
            for (const [k, x] of Object.entries(v)) {
              expect(k, `${file} ${at}.${k}`).not.toMatch(/^(aggregateRating|review|reviews|reviewRating|rating|ratingValue|ratingCount|reviewCount)$/i);
              if (k === '@type') expect(x, `${file} ${at} @type`).not.toMatch(/^(AggregateRating|Rating|Review|CriticReview|UserReview)$/);
              walk(x, `${at}.${k}`);
            }
            return;
          }
          if (typeof v === 'string') expect(v.trim(), `${file} ${at} empty string`).not.toBe('');
          expect(v, `${file} ${at}`).not.toBeNull();
        };
        walk(b, '$');
      }
    }
  }
  expect(blocks).toBeGreaterThan(0);
});

test('home page carries the MedicalOrganization block', () => {
  const home = pages().find((p) => p.file === 'index.html')!;
  const blocks = [...home.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const org = blocks.find((b) => b['@type'] === 'MedicalOrganization');
  expect(org).toBeTruthy();
  expect(org.legalName).toBe('HomoRx Healthtech Private Limited');
  expect(org.alternateName).toEqual(['Preventify', 'SugarCARE Clinics by Preventify']);
  expect(org.telephone).toBe('+91-7994884799');
  expect(org.sameAs.length).toBe(4);
});

test('sitemap lists .html addresses only and never the 404 or the gallery', () => {
  const sm = readFileSync(path.join(DIST, 'sitemap-0.xml'), 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toContain(`${SITE}/`);
  for (const l of locs) {
    expect(l === `${SITE}/` || /\.html$/.test(l), l).toBe(true);
    expect(l).not.toMatch(/404|components/);
  }
});
