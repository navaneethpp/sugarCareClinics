// Unit tests for the dist link checker's path resolution (node:test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distCandidates, internalPath } from '../scripts/check-links.mjs';

test('internalPath keeps site-relative links and drops query + fragment', () => {
  assert.equal(internalPath('/about.html?x=1#top', '/index.html'), '/about.html');
  assert.equal(internalPath('contact.html', '/a/b.html'), '/a/contact.html');
  assert.equal(internalPath('https://sugarcareclinics.com/x.html', '/index.html'), '/x.html');
  assert.equal(internalPath('https://www.sugarcareclinics.com/', '/index.html'), '/');
});

test('internalPath ignores other hosts, mailto, tel, WhatsApp, data and pure fragments', () => {
  for (const href of ['https://example.com/', 'mailto:a@example.com', 'tel:+910000000000',
    'https://wa.me/910000000000', 'data:,', '#main', '']) {
    assert.equal(internalPath(href, '/index.html'), null, href);
  }
});

test('distCandidates maps an address to the files that could serve it', () => {
  assert.deepEqual(distCandidates('/'), ['index.html']);
  assert.deepEqual(distCandidates('/about.html'), ['about.html']);
  assert.deepEqual(distCandidates('/about'), ['about', 'about.html', 'about/index.html']);
  assert.deepEqual(distCandidates('/docs/a.pdf'), ['docs/a.pdf']);
  assert.deepEqual(distCandidates('/blog/'), ['blog', 'blog.html', 'blog/index.html']);
});

test('internalPath does not crash on a malformed percent-escape', () => {
  assert.equal(internalPath('/bad%zz.html', '/index.html'), '/bad%zz.html');
});

test('pagesMissingNoindex lists built pages without the noindex meta', async () => {
  const { pagesMissingNoindex } = await import('../scripts/check-links.mjs');
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const dir = await mkdtemp(path.join(tmpdir(), 'noindex-'));
  try {
    await writeFile(path.join(dir, 'index.html'), '<html><head><meta name="robots" content="noindex, nofollow"></head></html>');
    await writeFile(path.join(dir, 'raw.html'), '<html><head><title>x</title></head></html>');
    assert.deepEqual(await pagesMissingNoindex(dir), ['/raw.html']);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('readPending: one path per line, # comments and blanks ignored, query/fragment dropped', async () => {
  const { parsePending } = await import('../scripts/check-links.mjs');
  assert.deepEqual([...parsePending('# pages not built yet\n/clinics.html\n\n/cookies.html#settings\n  /blog.html  \n')].sort(),
    ['/blog.html', '/clinics.html', '/cookies.html']);
});

test('splitBroken: pending paths are reported, everything else fails', async () => {
  const { splitBroken } = await import('../scripts/check-links.mjs');
  const broken = [
    { page: '/', tag: 'a', href: '/clinics.html', path: '/clinics.html' },
    { page: '/', tag: 'a', href: '/missing.html', path: '/missing.html' },
  ];
  const r = splitBroken(broken, new Set(['/clinics.html']));
  assert.deepEqual(r.pending.map((b) => b.path), ['/clinics.html']);
  assert.deepEqual(r.failing.map((b) => b.path), ['/missing.html']);
});
