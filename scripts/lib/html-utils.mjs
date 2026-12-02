// Tiny, dependency-free HTML / sitemap / CSV helpers for the live-URL crawler.
// Regex-based on purpose: we only need a few tags from server-rendered HTML.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };

export function decodeEntities(s) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z0-9#]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Parse the attributes of one tag's source, e.g. `<link rel="x" href='y'>`. Keys lower-cased. */
export function parseAttrs(tag) {
  const attrs = {};
  const re = /([^\s=<>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  const inner = tag.replace(/^<\s*[a-z0-9-]+/i, '').replace(/\/?>$/, '');
  let m;
  while ((m = re.exec(inner))) {
    const key = m[1].toLowerCase();
    if (!(key in attrs)) attrs[key] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function tags(html, name) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
}

/** Title, canonical, meta robots, og:image and every <a href> (raw, in page order). */
export function parsePage(html) {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s+/g, ' ').trim() : '';

  let canonical = '';
  for (const t of tags(html, 'link')) {
    const a = parseAttrs(t);
    if ((a.rel ?? '').toLowerCase().split(/\s+/).includes('canonical') && a.href) {
      canonical = a.href.trim();
      break;
    }
  }

  let metaRobots = '';
  let ogImage = '';
  for (const t of tags(html, 'meta')) {
    const a = parseAttrs(t);
    if (!metaRobots && (a.name ?? '').toLowerCase() === 'robots') metaRobots = (a.content ?? '').trim();
    if (!ogImage && (a.property ?? '').toLowerCase() === 'og:image') ogImage = (a.content ?? '').trim();
  }

  const links = [];
  for (const t of tags(html, 'a')) {
    const a = parseAttrs(t);
    if ('href' in a) links.push(a.href);
  }

  return { title, canonical, metaRobots, ogImage, links };
}

/** Read a sitemap: { kind: 'urlset' | 'index' | 'unknown', entries: [{ loc, lastmod }] }. */
export function parseSitemap(xml) {
  const isIndex = /<sitemapindex\b/i.test(xml);
  const isSet = /<urlset\b/i.test(xml);
  const block = isIndex ? 'sitemap' : 'url';
  const entries = [];
  for (const m of xml.matchAll(new RegExp(`<${block}\\b[^>]*>([\\s\\S]*?)<\\/${block}>`, 'gi'))) {
    const loc = m[1].match(/<loc>([\s\S]*?)<\/loc>/i);
    const lastmod = m[1].match(/<lastmod>([\s\S]*?)<\/lastmod>/i);
    if (loc) entries.push({ loc: decodeEntities(loc[1].trim()), lastmod: lastmod ? lastmod[1].trim() : '' });
  }
  return { kind: isIndex ? 'index' : isSet ? 'urlset' : 'unknown', entries };
}

/** One CSV line (RFC 4180 quoting). */
export function csvRow(cells) {
  return cells
    .map((c) => {
      const s = c === undefined || c === null ? '' : String(c);
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    })
    .join(',');
}

/** Parse CSV text (RFC 4180) into objects keyed by the header row. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [header = [], ...body] = rows;
  return body.filter((r) => r.length > 1 || r[0] !== '').map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}
