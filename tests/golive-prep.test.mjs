// FIX-2 Tasks 2-4 (node:test): preview safety (X-Robots-Tag for *.vercel.app), robots.txt in both modes, redirect chains,
// and the /sitemap.xml alias. The built-site parts (every page noindex, every old address answers, the sitemap lists only built
// pages) are in tests/golive-prep.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { headersFor, redirectFor, sourceToRegExp } from '../scripts/serve-with-headers.mjs';
import { robotsTxt } from '../src/lib/robots.ts';
import { aliasSitemap } from '../scripts/lib/sitemap-alias.mjs';

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));

// ---- Task 2: X-Robots-Tag on preview hosts ----
test('vercel.json: X-Robots-Tag "noindex, nofollow" for any *.vercel.app host, via a host condition', () => {
  const rule = (config.headers ?? []).find((h) => h.headers.some((x) => x.key === 'X-Robots-Tag'));
  assert.ok(rule, 'no header rule sets X-Robots-Tag');
  assert.equal(rule.source, '/(.*)', 'every path');
  assert.equal(rule.has?.length, 1);
  assert.equal(rule.has[0].type, 'host');
  // review fix: an exact-suffix condition (no regex anchoring to get wrong): Vercel "has" value object { suf }
  assert.deepEqual(rule.has[0].value, { suf: '.vercel.app' });
  assert.equal(rule.headers.length, 1);
  assert.equal(rule.headers[0].value, 'noindex, nofollow');
});

test('X-Robots-Tag is sent on every *.vercel.app host and every path, never on the real domain', () => {
  for (const host of ['sugarcare-abc123.vercel.app', 'sugarcareclinics-git-main-team.vercel.app', 'x.vercel.app', 'SUGARCARE.VERCEL.APP']) {
    for (const p of ['/', '/index.html', '/clinics.html', '/_astro/x.js', '/robots.txt', '/sitemap.xml']) {
      assert.equal(headersFor(config, p, { host })['X-Robots-Tag'], 'noindex, nofollow', `${host}${p}`);
    }
  }
  for (const host of ['sugarcareclinics.com', 'www.sugarcareclinics.com', 'localhost:4322', '127.0.0.1', '']) {
    assert.equal(headersFor(config, '/', { host })['X-Robots-Tag'], undefined, host);
  }
});

test('the host condition cannot be fooled by a look-alike host', () => {
  for (const host of ['vercel.app', 'evil-vercel.app', 'x.vercel.app.evil.com', 'x.vercel.apps', 'sugarcareclinics.com.vercel.app.evil.io', 'xvercel.app']) {
    assert.equal(headersFor(config, '/', { host })['X-Robots-Tag'], undefined, host);
  }
});

test('the security headers still apply on a preview host (the new rule adds, it does not replace)', () => {
  const h = headersFor(config, '/', { host: 'x.vercel.app' });
  for (const k of ['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(h[k], k);
});

// ---- Task 2 + 4: robots.txt ----
test('robots.txt while not live: Disallow: / and no Sitemap line', () => {
  assert.equal(robotsTxt(false, 'https://sugarcareclinics.com'), 'User-agent: *\nDisallow: /\n');
});

test('robots.txt live: Allow + "Sitemap: <host from the site config>/sitemap.xml"', () => {
  assert.equal(robotsTxt(true, 'https://sugarcareclinics.com'), 'User-agent: *\nAllow: /\n\nSitemap: https://sugarcareclinics.com/sitemap.xml\n');
  assert.match(robotsTxt(true, 'https://example.test'), /Sitemap: https:\/\/example\.test\/sitemap\.xml/, 'the host comes from the argument, not a typed address');
  assert.doesNotMatch(robotsTxt(true, 'https://example.test'), /sugarcareclinics/);
  assert.doesNotMatch(robotsTxt(true, 'https://sugarcareclinics.com'), /Disallow: \//);
});

test('the site address is typed in ONE place (src/data/site.ts); astro.config.mjs reads it from there', () => {
  const cfg = readFileSync('astro.config.mjs', 'utf8');
  assert.doesNotMatch(cfg, /https:\/\/sugarcareclinics\.com/, 'astro.config.mjs must not type the address');
  assert.match(cfg, /site:\s*siteFacts\.url/);
  const robots = readFileSync('src/pages/robots.txt.ts', 'utf8');
  assert.doesNotMatch(robots, /sugarcareclinics/);
});

// ---- Task 3: redirect rules ----
test('vercel.json redirects: permanent, exact source, a path on this site, never "/" , no chain, no loop, no duplicate', () => {
  const rs = config.redirects ?? [];
  const sources = rs.map((r) => r.source);
  assert.equal(new Set(sources).size, sources.length, 'a source appears twice');
  for (const r of rs) {
    assert.equal(r.statusCode, 301, r.source);
    assert.match(r.destination, /^\/[^/]/, `${r.source}: destination must be a path on this site (no open redirect)`);
    assert.notEqual(r.destination, '/', `${r.source}: never a blanket redirect to the home page`);
    assert.doesNotMatch(r.destination, /^\/\//, 'protocol-relative address');
    assert.equal(redirectFor(config, r.destination), null, `${r.source} → ${r.destination} is itself redirected: a chain of 2 hops`);
    assert.notEqual(r.source, r.destination, 'loop');
  }
});

test('a redirect source is a single exact path (no pattern that could catch the whole site)', () => {
  for (const r of config.redirects ?? []) assert.doesNotMatch(r.source, /[(*:]/, r.source);
  assert.ok(sourceToRegExp('/a.html').test('/a.html') && !sourceToRegExp('/a.html').test('/b.html'));
});

// ---- Task 4: /sitemap.xml ----
test('aliasSitemap copies sitemap-index.xml to sitemap.xml, byte for byte', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'sc-sitemap-'));
  try {
    const xml = '<?xml version="1.0" encoding="UTF-8"?><sitemapindex><sitemap><loc>https://example.test/sitemap-0.xml</loc></sitemap></sitemapindex>';
    writeFileSync(path.join(dir, 'sitemap-index.xml'), xml);
    assert.equal(aliasSitemap(dir), true);
    assert.equal(readFileSync(path.join(dir, 'sitemap.xml'), 'utf8'), xml);
    assert.ok(readdirSync(dir).includes('sitemap-index.xml'), 'the original stays');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('aliasSitemap on a folder without a sitemap makes nothing and says so', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'sc-sitemap-'));
  try {
    assert.equal(aliasSitemap(dir), false);
    assert.equal(existsSync(path.join(dir, 'sitemap.xml')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
