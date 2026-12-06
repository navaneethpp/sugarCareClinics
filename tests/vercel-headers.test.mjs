import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { headersFor, sourceToRegExp } from '../scripts/serve-with-headers.mjs';

// vercel.json — security headers (Phase 5, A7). The one third-party domain the site may LOAD from is YouTube's no-cookie player,
// and only after a tap (src/components/VideoPlayer.astro). Fonts are self-hosted.
const ALLOWED_LOAD_HOSTS = ['www.youtube-nocookie.com'];

assert.ok(existsSync('vercel.json'), 'vercel.json is missing');
const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const all = headersFor(config, '/anything.html');
const directives = Object.fromEntries((all['Content-Security-Policy'] ?? '').split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const [k, ...v] = d.split(/\s+/); return [k, v]; }));

test('every page gets the five security headers', () => {
  for (const k of ['Content-Security-Policy', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(all[k], `${k} missing`);
  assert.equal(all['X-Content-Type-Options'], 'nosniff');
  assert.equal(all['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.deepEqual(directives['frame-ancestors'], ["'none'"]);
});

test('the rule applies to the home page, a page and a file under _astro', () => {
  for (const p of ['/', '/index.html', '/about.html', '/ml/index.html', '/_astro/x.js', '/robots.txt', '/sitemap-index.xml']) assert.ok(headersFor(config, p)['Content-Security-Policy'], p);
  assert.ok(sourceToRegExp('/(.*)').test('/a/b'));
});

test('the CSP is closed by default: own address only, no inline, no eval, no wildcard', () => {
  assert.deepEqual(directives['default-src'], ["'self'"]);
  for (const d of ['script-src', 'style-src', 'font-src', 'connect-src', 'base-uri', 'form-action']) assert.deepEqual(directives[d], ["'self'"], d);
  assert.deepEqual(directives['object-src'], ["'none'"]);
  assert.deepEqual(directives['img-src'], ["'self'", 'data:']); // data: = the empty favicon link (<link rel="icon" href="data:,">)
  const text = all['Content-Security-Policy'];
  assert.doesNotMatch(text, /unsafe-inline|unsafe-eval|\*/, 'no unsafe-inline, unsafe-eval or wildcard');
  assert.doesNotMatch(text, /http:/, 'no plain http');
});

test('the only third-party domain in the CSP is the YouTube no-cookie player, as a frame', () => {
  const hosts = Object.entries(directives).flatMap(([k, v]) => v.filter((x) => /^https?:\/\//.test(x)).map((x) => [k, new URL(x).host]));
  assert.deepEqual(hosts, [['frame-src', 'www.youtube-nocookie.com']]);
  assert.deepEqual(hosts.map(([, h]) => h), ALLOWED_LOAD_HOSTS);
});

test('Permissions-Policy switches off what the site never uses and lets the video player have what it needs', () => {
  const pp = Object.fromEntries(all['Permissions-Policy'].split(',').map((s) => s.trim()).map((s) => { const m = s.match(/^([a-z-]+)=\((.*)\)$/); return [m[1], m[2].trim()]; }));
  for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'accelerometer', 'gyroscope', 'magnetometer']) assert.equal(pp[f], '', `${f} must be off`);
  for (const f of ['autoplay', 'encrypted-media', 'picture-in-picture', 'fullscreen']) assert.equal(pp[f], 'self "https://www.youtube-nocookie.com"', `${f} for the player only`);
});

// T2 (Jithin, 6 Dec 2026): three old addresses answer a permanent 301 to the page that replaces them.
// /stories.html goes to the blog list at /blog.html (the page is built as blog.html; "/blog/" would answer 404 on this site).
import { redirectFor } from '../scripts/serve-with-headers.mjs';
for (const [from, to] of [['/our-team.html', '/our-story.html'], ['/stories.html', '/blog.html'], ['/partner.html', '/our-story.html']]) {
  test(`${from} answers 301 to ${to}`, () => {
    const r = redirectFor(config, from);
    assert.ok(r, `${from}: no redirect in vercel.json`);
    assert.equal(r.statusCode, 301);
    assert.equal(r.destination, to);
  });
}
test('a built page is not redirected (only the three old addresses are)', () => {
  for (const p of ['/', '/our-story.html', '/blog.html', '/about.html']) assert.equal(redirectFor(config, p), null, p);
});
