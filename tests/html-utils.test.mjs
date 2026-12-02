// Unit tests for the crawler's HTML parsing and CSV helpers (node:test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePage, parseSitemap, csvRow } from '../scripts/lib/html-utils.mjs';

const HTML = `<!doctype html><html><head>
<TITLE> Diabetes care &amp; more </TITLE>
<link href="https://sugarcareclinics.com/about.html" rel="canonical">
<meta content="index, follow" name="robots">
<meta property="og:image" content="/img/og.jpg">
</head><body>
<a href="/a.html">A</a>
<a class="x" href='b.html#top'>B</a>
<a href="mailto:x@example.com">mail</a>
<a name="no-href">anchor</a>
<A HREF="/C.html">C</A>
</body></html>`;

test('parsePage reads title, canonical, meta robots, og:image', () => {
  const p = parsePage(HTML);
  assert.equal(p.title, 'Diabetes care & more');
  assert.equal(p.canonical, 'https://sugarcareclinics.com/about.html');
  assert.equal(p.metaRobots, 'index, follow');
  assert.equal(p.ogImage, '/img/og.jpg');
});

test('parsePage lists every <a href> in page order, ignoring anchors without href', () => {
  assert.deepEqual(parsePage(HTML).links, ['/a.html', 'b.html#top', 'mailto:x@example.com', '/C.html']);
});

test('parsePage copes with missing tags', () => {
  const p = parsePage('<html><body>hi</body></html>');
  assert.equal(p.title, '');
  assert.equal(p.canonical, '');
  assert.equal(p.metaRobots, '');
  assert.equal(p.ogImage, '');
  assert.deepEqual(p.links, []);
});

test('parseSitemap reads urlset locs + lastmod, and sitemapindex children', () => {
  const urlset = `<?xml version="1.0"?><urlset>
    <url><loc>https://sugarcareclinics.com/</loc><lastmod>2026-01-02</lastmod></url>
    <url><loc> https://sugarcareclinics.com/a.html </loc></url></urlset>`;
  assert.deepEqual(parseSitemap(urlset), {
    kind: 'urlset',
    entries: [
      { loc: 'https://sugarcareclinics.com/', lastmod: '2026-01-02' },
      { loc: 'https://sugarcareclinics.com/a.html', lastmod: '' },
    ],
  });
  const index = `<sitemapindex><sitemap><loc>https://sugarcareclinics.com/s1.xml</loc></sitemap></sitemapindex>`;
  assert.deepEqual(parseSitemap(index), {
    kind: 'index',
    entries: [{ loc: 'https://sugarcareclinics.com/s1.xml', lastmod: '' }],
  });
});

test('csvRow quotes commas, quotes and newlines', () => {
  assert.equal(csvRow(['a', 'b,c', 'say "hi"', 'x\ny', 3, '']), 'a,"b,c","say ""hi""","x\ny",3,');
});

test('parseCsv reads quoted fields, escaped quotes, commas and newlines', async () => {
  const { parseCsv } = await import('../scripts/lib/html-utils.mjs');
  const text = 'a,b,c\n1,"x, y","say ""hi"""\n2,"multi\nline",\n';
  assert.deepEqual(parseCsv(text), [
    { a: '1', b: 'x, y', c: 'say "hi"' },
    { a: '2', b: 'multi\nline', c: '' },
  ]);
});

test('parseCsv round-trips csvRow output', async () => {
  const { parseCsv } = await import('../scripts/lib/html-utils.mjs');
  const cells = ['p', 'q,r', '"s"', 't\nu'];
  assert.deepEqual(parseCsv(`${csvRow(['h1', 'h2', 'h3', 'h4'])}\n${csvRow(cells)}\n`), [
    { h1: 'p', h2: 'q,r', h3: '"s"', h4: 't\nu' },
  ]);
});
