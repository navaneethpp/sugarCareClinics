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
