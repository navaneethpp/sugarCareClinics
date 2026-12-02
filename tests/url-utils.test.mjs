// Unit tests for the live-URL crawler helpers (node:test, no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLink, isSameSite, classifyPath } from '../scripts/lib/url-utils.mjs';

const BASE = 'https://sugarcareclinics.com/about.html';

test('same-site check accepts apex and www, http and https', () => {
  assert.equal(isSameSite('https://sugarcareclinics.com/x'), true);
  assert.equal(isSameSite('http://sugarcareclinics.com/x'), true);
  assert.equal(isSameSite('https://www.sugarcareclinics.com/x'), true);
  assert.equal(isSameSite('https://WWW.SugarCareClinics.com/x'), true);
});

test('same-site check rejects other hosts, look-alikes and sub-domains', () => {
  assert.equal(isSameSite('https://example.com/'), false);
  assert.equal(isSameSite('https://sugarcareclinics.com.evil.test/'), false);
  assert.equal(isSameSite('https://notsugarcareclinics.com/'), false);
  assert.equal(isSameSite('https://blog.sugarcareclinics.com/'), false);
  assert.equal(isSameSite('ftp://sugarcareclinics.com/'), false);
  assert.equal(isSameSite('not a url'), false);
});

test('www and apex normalise to the same path', () => {
  const a = normalizeLink('https://www.sugarcareclinics.com/clinics.html', BASE);
  const b = normalizeLink('https://sugarcareclinics.com/clinics.html', BASE);
  const c = normalizeLink('http://sugarcareclinics.com/clinics.html', BASE);
  assert.equal(a.path, '/clinics.html');
  assert.equal(b.path, '/clinics.html');
  assert.equal(c.path, '/clinics.html');
});

test('relative links resolve against the page they are on', () => {
  assert.equal(normalizeLink('contact.html', BASE).path, '/contact.html');
  assert.equal(normalizeLink('/blog/post.html', BASE).path, '/blog/post.html');
  assert.equal(normalizeLink('../x.html', 'https://sugarcareclinics.com/a/b.html').path, '/x.html');
});

test('trailing slash is removed, but the root stays "/"', () => {
  assert.equal(normalizeLink('/services/', BASE).path, '/services');
  assert.equal(normalizeLink('/', BASE).path, '/');
  assert.equal(normalizeLink('https://sugarcareclinics.com', BASE).path, '/');
  assert.equal(normalizeLink('https://sugarcareclinics.com/', BASE).path, '/');
});

test('query strings are noted, then stripped', () => {
  const r = normalizeLink('/book.html?utm_source=fb&x=1', BASE);
  assert.equal(r.path, '/book.html');
  assert.equal(r.query, '?utm_source=fb&x=1');
});

test('no query → query is empty string', () => {
  assert.equal(normalizeLink('/book.html', BASE).query, '');
});

test('fragments are dropped', () => {
  const r = normalizeLink('/faq.html#fees', BASE);
  assert.equal(r.path, '/faq.html');
  assert.equal(normalizeLink('#top', BASE).path, '/about.html');
});

test('mailto, tel, sms, javascript and WhatsApp links are ignored', () => {
  for (const href of [
    'mailto:someone@example.com',
    'tel:+910000000000',
    'sms:+910000000000',
    'javascript:void(0)',
    'https://wa.me/910000000000',
    'https://api.whatsapp.com/send?phone=910000000000',
    'whatsapp://send?phone=910000000000',
  ]) {
    assert.equal(normalizeLink(href, BASE), null, href);
  }
});

test('other hosts are ignored', () => {
  assert.equal(normalizeLink('https://www.facebook.com/x', BASE), null);
  assert.equal(normalizeLink('//cdn.example.com/a.html', BASE), null);
});

test('empty and junk hrefs are ignored', () => {
  assert.equal(normalizeLink('', BASE), null);
  assert.equal(normalizeLink('   ', BASE), null);
  assert.equal(normalizeLink(undefined, BASE), null);
});

test('classifyPath: html pages and pdfs are crawled; images, css, js are skipped', () => {
  assert.equal(classifyPath('/'), 'html');
  assert.equal(classifyPath('/about.html'), 'html');
  assert.equal(classifyPath('/about.htm'), 'html');
  assert.equal(classifyPath('/about'), 'html');
  assert.equal(classifyPath('/docs/Brochure.PDF'), 'pdf');
  for (const p of ['/a.png', '/a.jpg', '/a.jpeg', '/a.webp', '/a.svg', '/a.gif', '/a.ico',
    '/s.css', '/s.js', '/s.mjs', '/f.woff2', '/v.mp4', '/x.json', '/x.xml', '/x.txt']) {
    assert.equal(classifyPath(p), 'skip', p);
  }
});

test('same-site check rejects explicit non-default ports', () => {
  assert.equal(isSameSite('http://sugarcareclinics.com:22/'), false);
  assert.equal(isSameSite('https://sugarcareclinics.com:8443/x.html'), false);
  assert.equal(isSameSite('https://sugarcareclinics.com:443/x.html'), true); // default port is dropped by URL
});
