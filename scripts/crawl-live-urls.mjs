#!/usr/bin/env node
// Live URL inventory of sugarcareclinics.com — READ ONLY.
//
//  - plain Node fetch, GET only, never a browser (the live site runs a Meta pixel)
//  - 1 request per second, 15 s timeout, 1 retry, max 300 URLs
//  - redirects followed by hand so every hop is recorded
//  - only sugarcareclinics.com / www.sugarcareclinics.com; HTML pages and PDFs only
//
// Outputs (overwritten every run): docs/url-map.csv, docs/url-variants.csv, docs/url-map-summary.md
// Exit code 2 = STOP condition (site not answering, no sitemap, fewer than 10 pages).

import { writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { normalizeLink, isSameSite, classifyPath } from './lib/url-utils.mjs';
import { parsePage, parseSitemap, csvRow } from './lib/html-utils.mjs';

const START_ORIGIN = 'https://sugarcareclinics.com';
const USER_AGENT = 'SugarCARE website rebuild - URL inventory';
const DELAY_MS = 1000;
const TIMEOUT_MS = 15_000;
const MAX_URLS = 300;
const MAX_HOPS = 10;
const MAX_REQUESTS = 2000; // hard safety stop
const REMOVED_PATHS = [
  '/kanjirathani.html',
  '/vattamkulam.html',
  '/competitive-analysis.html',
  '/index-demo.html',
  '/CLAUDE.md',
];

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_CSV = path.join(ROOT, 'docs/url-map.csv');
const OUT_VARIANTS = path.join(ROOT, 'docs/url-variants.csv');
const OUT_SUMMARY = path.join(ROOT, 'docs/url-map-summary.md');
// On a STOP the committed outputs above are NOT touched; the reason goes here instead (git-ignored).
const OUT_STOPPED = path.join(ROOT, 'docs/url-map-STOPPED.md');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);

// ---------------------------------------------------------------- network
let lastRequestAt = 0;
let requestCount = 0;
let budgetHit = false;

/** One polite GET (never follows redirects). Retries once on network error, timeout, 429 or 5xx. */
async function politeGet(url, { readBody }) {
  let lastError = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    const wait = lastRequestAt + DELAY_MS - Date.now();
    if (wait > 0) await sleep(wait);
    if (requestCount >= MAX_REQUESTS) {
      budgetHit = true;
      return { status: 0, contentType: '', location: '', body: '', error: 'request budget used up' };
    }
    lastRequestAt = Date.now();
    requestCount++;
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((res.status >= 500 || res.status === 429) && attempt === 1) {
        await res.body?.cancel();
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const contentType = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      const location = res.headers.get('location') ?? '';
      let body = '';
      if (res.status === 200 && readBody(contentType)) body = await res.text();
      else await res.body?.cancel();
      return { status: res.status, contentType, location, body, error: '' };
    } catch (err) {
      lastError = err?.name === 'TimeoutError' ? 'timeout' : err?.cause?.code || err?.message || String(err);
    }
  }
  return { status: 0, contentType: '', location: '', body: '', error: lastError };
}

const chainCache = new Map();

/** GET a URL and follow redirects by hand. Every hop is recorded. Off-site targets are not fetched. */
async function fetchChain(startUrl, readBody = (ct) => ct === 'text/html') {
  if (chainCache.has(startUrl)) return chainCache.get(startUrl);
  const hops = [];
  let url = startUrl;
  const seen = new Set();
  let final;
  for (let i = 0; i <= MAX_HOPS; i++) {
    seen.add(url);
    const r = await politeGet(url, { readBody });
    let abs = '';
    if (r.location) {
      try {
        abs = new URL(r.location, url).href;
      } catch {
        hops.push({ url, status: r.status, location: r.location, error: 'malformed Location header' });
        final = { url, ...r, status: 0, error: 'malformed Location header' };
        break;
      }
    }
    hops.push({ url, status: r.status, location: abs, error: r.error });
    final = { url, ...r };
    if (r.status >= 300 && r.status < 400 && abs) {
      if (!isSameSite(abs)) { final = { url: abs, status: 0, contentType: '', location: '', body: '', error: 'off-site (not followed)' }; break; }
      if (seen.has(abs)) { final = { url: abs, status: 0, contentType: '', location: '', body: '', error: 'redirect loop' }; break; }
      url = abs;
      continue;
    }
    break;
  }
  const result = { hops, final };
  chainCache.set(startUrl, result);
  return result;
}

const chainText = (hops) => hops.map((h) => `${h.status || h.error}${h.location ? ` → ${h.location}` : ''}`).join(' | ');

// ---------------------------------------------------------------- main
async function main() {
  const startedAt = Date.now();
  const stops = [];
  log(`Live URL inventory — GET only, 1 req/s. UA: "${USER_AGENT}"`);

  // 1. robots.txt
  const robots = await fetchChain(`${START_ORIGIN}/robots.txt`, (ct) => ct.startsWith('text/'));
  const robotsBody = robots.final.status === 200 ? robots.final.body : '';
  const robotsSitemaps = [...robotsBody.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]);
  log(`robots.txt: ${chainText(robots.hops)}; sitemaps listed: ${robotsSitemaps.length}`);

  // 2. home page → which origin is primary (apex or www)
  const home = await fetchChain(`${START_ORIGIN}/`);
  if (home.final.status !== 200 || !isSameSite(home.final.url)) {
    stops.push(`Home page did not answer 200 (${chainText(home.hops)}).`);
    await writeStopSummary(stops, startedAt);
    process.exit(2);
  }
  const PRIMARY = new URL(home.final.url).origin;
  log(`primary origin: ${PRIMARY}`);

  // 3. sitemaps (robots-listed + /sitemap.xml, and any sitemap index children)
  const sitemapPaths = new Map(); // path -> lastmod
  const sitemapOffSite = [];
  const sitemapLog = [];
  const sitemapQueue = [...new Set([...robotsSitemaps, `${PRIMARY}/sitemap.xml`])];
  const sitemapSeen = new Set();
  while (sitemapQueue.length) {
    const smUrl = sitemapQueue.shift();
    const n = normalizeLink(smUrl, PRIMARY);
    if (!n) { sitemapLog.push(`${smUrl} — off-site, not fetched`); continue; }
    if (sitemapSeen.has(n.path)) continue;
    sitemapSeen.add(n.path);
    const sm = await fetchChain(PRIMARY + n.path, (ct) => ct.includes('xml') || ct.startsWith('text/'));
    sitemapLog.push(`${n.path} — ${chainText(sm.hops)}`);
    if (sm.final.status !== 200) continue;
    const parsed = parseSitemap(sm.final.body);
    if (parsed.kind === 'index') parsed.entries.forEach((e) => sitemapQueue.push(e.loc));
    if (parsed.kind === 'urlset') {
      for (const e of parsed.entries) {
        const p = normalizeLink(e.loc, PRIMARY);
        if (!p) { sitemapOffSite.push(e.loc); continue; }
        if (!sitemapPaths.has(p.path)) sitemapPaths.set(p.path, e.lastmod);
      }
    }
  }
  log(`sitemap URLs: ${sitemapPaths.size}`);
  if (sitemapPaths.size === 0) {
    stops.push(`No sitemap found (or it lists no URLs): ${sitemapLog.join('; ')}`);
    await writeStopSummary(stops, startedAt);
    process.exit(2);
  }

  // 4. crawl
  const pages = new Map();
  const queue = [];
  let capReached = false;
  const addPath = (p, foundOn, force = false) => {
    if (pages.has(p)) return pages.get(p);
    if (!force && pages.size >= MAX_URLS) { capReached = true; return null; }
    const rec = {
      path: p, status: '', redirects_to: '', final_status: '', content_type: '', title: '',
      canonical: '', meta_robots: '', first_found_on: foundOn, inbound: new Set(),
      queries: new Set(), notes: [], hash: '', kind: classifyPath(p), chain: '',
    };
    pages.set(p, rec);
    queue.push(p);
    return rec;
  };

  addPath('/', 'seed: home page');
  for (const p of sitemapPaths.keys()) addPath(p, 'sitemap');

  let ogImage = '';
  while (queue.length) {
    const p = queue.shift();
    const rec = pages.get(p);
    const { hops, final } = await fetchChain(PRIMARY + p);
    const first = hops[0];
    rec.status = first.status || `error: ${first.error}`;
    rec.redirects_to = first.status >= 300 && first.status < 400 ? first.location : '';
    rec.final_status = final.status || `error: ${final.error}`;
    rec.content_type = final.contentType;
    rec.chain = chainText(hops);
    if (hops.length > 1) rec.notes.push(`chain: ${rec.chain}`);
    log(`${String(pages.size).padStart(3)} ${p}  ${rec.chain}`);

    // a same-site redirect target is an address too
    if (hops.length > 1 && isSameSite(final.url)) {
      const t = normalizeLink(final.url, PRIMARY);
      if (t && classifyPath(t.path) !== 'skip') {
        const tr = addPath(t.path, `redirect from ${p}`);
        tr?.inbound.add(`(redirect) ${p}`);
      }
    }

    if (hops.length === 1 && final.status === 200 && final.contentType === 'text/html') {
      const info = parsePage(final.body);
      rec.title = info.title;
      rec.canonical = info.canonical;
      rec.meta_robots = info.metaRobots;
      rec.hash = createHash('sha1').update(final.body).digest('hex');
      if (p === '/') ogImage = info.ogImage;
      for (const href of info.links) {
        const n = normalizeLink(href, final.url);
        if (!n || classifyPath(n.path) === 'skip') continue;
        const target = addPath(n.path, p);
        if (!target) continue;
        // sitemap-seeded pages: first_found_on = first page that links to them
        if (target.first_found_on === 'sitemap' && n.path !== p) target.first_found_on = p;
        if (n.path !== p) target.inbound.add(p);
        if (n.query) target.queries.add(n.query);
      }
    }
  }

  // 5. removed paths — must stay gone
  for (const p of REMOVED_PATHS) {
    const linked = pages.has(p);
    const rec = pages.get(p) ?? addPath(p, 'removed-path check', true);
    rec.removed = true;
    rec.linkedOnLive = linked && rec.inbound.size > 0;
    if (!rec.status) {
      const { hops, final } = await fetchChain(PRIMARY + p, () => false); // never read the body
      rec.status = hops[0].status || `error: ${hops[0].error}`;
      rec.redirects_to = hops[0].status >= 300 && hops[0].status < 400 ? hops[0].location : '';
      rec.final_status = final.status || `error: ${final.error}`;
      rec.content_type = final.contentType;
      rec.chain = chainText(hops);
      log(`removed ${p}  ${rec.chain}`);
    }
  }

  // 6. variants for every live 200 page: http vs https, www vs apex, with/without .html
  const variants = [];
  const primaryUrl = new URL(PRIMARY);
  const otherHost = primaryUrl.hostname.startsWith('www.') ? primaryUrl.hostname.slice(4) : `www.${primaryUrl.hostname}`;
  for (const rec of [...pages.values()].sort(byPath)) {
    if (rec.removed || rec.status !== 200) continue;
    const htmlVariant =
      rec.path === '/' ? '/index.html'
        : /\.html$/i.test(rec.path) ? rec.path.replace(/\.html$/i, '')
          : rec.kind === 'html' ? `${rec.path}.html` : null;
    const list = [
      ['http', `http://${primaryUrl.hostname}${rec.path}`],
      [otherHost.startsWith('www.') ? 'www' : 'apex', `https://${otherHost}${rec.path}`],
      [otherHost.startsWith('www.') ? 'http-www' : 'http-apex', `http://${otherHost}${rec.path}`],
    ];
    if (htmlVariant) list.push([/\.html$/i.test(htmlVariant) ? 'with-.html' : 'no-.html', `${PRIMARY}${htmlVariant}`]);
    const bits = [];
    for (const [name, url] of list) {
      const { hops, final } = await fetchChain(url, () => false);
      const v = {
        path: rec.path, variant: name, url, status: hops[0].status || `error: ${hops[0].error}`,
        location: hops[0].location, final_url: final.url, final_status: final.status || `error: ${final.error}`,
      };
      variants.push(v);
      bits.push(`${name}: ${v.status}${v.location ? ` → ${v.location}` : ''}`);
    }
    rec.variantNote = bits.join('; ');
    log(`variants ${rec.path}  ${rec.variantNote}`);
  }

  // 7. proposed action + notes
  const byHash = new Map();
  for (const r of pages.values()) if (r.hash) byHash.set(r.hash, [...(byHash.get(r.hash) ?? []), r.path]);
  const qRows = [];
  for (const r of pages.values()) {
    const why = [];
    if (r.removed) {
      r.action = 'keep-404';
      if (r.final_status !== 404 && r.final_status !== 410) why.push(`NOT GONE: live answers ${r.chain}`);
      if (r.linkedOnLive) why.push(`still linked from ${[...r.inbound].sort().join(' ')}`);
    } else if (r.status === 200) {
      r.action = 'keep';
      if (r.canonical) {
        const c = normalizeLink(r.canonical, PRIMARY);
        if (!c) why.push(`canonical points off-site: ${r.canonical}`);
        else if (c.path !== r.path) why.push(`canonical points to another page: ${c.path}`);
      } else if (r.kind === 'html') {
        r.notes.push('no canonical tag');
      }
      if (/noindex/i.test(r.meta_robots)) why.push(`meta robots: ${r.meta_robots}`);
      // "/" and "/index.html" are the same file by definition; only /index.html is flagged
      const dupes = (byHash.get(r.hash) ?? []).filter((x) => x !== r.path && !(r.path === '/' && x === '/index.html'));
      if (r.hash && dupes.length) why.push(`identical content to ${dupes.join(' ')}`);
      if (r.path !== '/' && r.inbound.size === 0) why.push('nothing on the site links to it (sitemap only)');
    } else if (typeof r.status === 'number' && r.status >= 300 && r.status < 400) {
      r.action = '?';
      why.push(`already redirects on live: ${r.chain}`);
    } else {
      r.action = '?';
      why.push(`answers ${r.chain}${r.inbound.size ? ` — linked from ${[...r.inbound].sort().join(' ')}` : ''}`);
    }
    if (why.length && r.action === 'keep') r.action = '?';
    if (why.length) qRows.push({ path: r.path, action: r.action, why: why.join('; ') });
    r.notes.unshift(...why);
    if (r.queries.size) r.notes.push(`linked with query: ${[...r.queries].sort().join(' ')}`);
    if (r.variantNote) r.notes.push(`variants — ${r.variantNote}`);
    if (r.path === '/' && ogImage) r.notes.push(`og:image ${ogImage}`);
  }

  // 8. write outputs — only when nothing went wrong, so a bad run never replaces a good committed list
  const live200 = [...pages.values()].filter((r) => !r.removed && r.status === 200).length;
  if (live200 < 10) stops.push(`Only ${live200} live pages answered 200 (fewer than 10).`);
  if (budgetHit) stops.push(`Request budget of ${MAX_REQUESTS} used up — the list would be incomplete.`);
  if (stops.length) {
    await writeStopSummary(stops, startedAt);
    process.exit(2);
  }
  await mkdir(path.dirname(OUT_CSV), { recursive: true });
  const header = ['path', 'status', 'redirects_to', 'final_status', 'content_type', 'title', 'canonical',
    'meta_robots', 'in_sitemap', 'sitemap_lastmod', 'first_found_on', 'proposed_action', 'notes'];
  const rows = [...pages.values()].sort(byPath).map((r) => csvRow([
    r.path, r.status, r.redirects_to, r.final_status, r.content_type, r.title, r.canonical, r.meta_robots,
    sitemapPaths.has(r.path) ? 'yes' : 'no', sitemapPaths.get(r.path) ?? '', r.first_found_on, r.action,
    r.notes.join('; '),
  ]));
  await writeFile(OUT_CSV, [csvRow(header), ...rows].join('\n') + '\n');

  const vHeader = ['path', 'variant', 'url', 'status', 'location', 'final_url', 'final_status'];
  await writeFile(OUT_VARIANTS, [csvRow(vHeader), ...variants.map((v) => csvRow(vHeader.map((k) => v[k])))].join('\n') + '\n');

  await writeFile(OUT_SUMMARY, summaryMd({
    PRIMARY, robots, robotsSitemaps, sitemapLog, sitemapPaths, sitemapOffSite, pages, variants, qRows,
    ogImage, capReached, stops, startedAt,
  }));

  log(`\nWrote ${path.relative(ROOT, OUT_CSV)} (${pages.size} rows), ${path.relative(ROOT, OUT_VARIANTS)} (${variants.length} rows), ${path.relative(ROOT, OUT_SUMMARY)}`);
  log(`Requests: ${requestCount}; time: ${Math.round((Date.now() - startedAt) / 1000)} s`);
}

function byPath(a, b) {
  return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
}

function countBy(items, key) {
  const m = new Map();
  for (const it of items) m.set(String(key(it)), (m.get(String(key(it))) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

function mdEsc(s) {
  return String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function summaryMd(d) {
  const all = [...d.pages.values()].sort(byPath);
  const L = [];
  L.push('# Live URL inventory — summary', '');
  L.push(`Generated by \`npm run urlmap\` (scripts/crawl-live-urls.mjs) on ${new Date().toISOString().slice(0, 10)}.`);
  L.push(`GET only, 1 request/second, no browser. Primary origin: **${d.PRIMARY}**. Requests made: ${requestCount}.`);
  L.push('Full data: `docs/url-map.csv` (one row per address) and `docs/url-variants.csv` (http/https, www/apex, .html variants).', '');
  if (d.stops.length) L.push(`> **STOP:** ${d.stops.join(' ')}`, '');
  if (d.capReached) L.push(`> Cap of ${MAX_URLS} URLs reached — the list may be incomplete.`, '');

  L.push('## Counts', '', '| first status | rows |', '|---|---|');
  for (const [k, v] of countBy(all, (r) => r.status)) L.push(`| ${k} | ${v} |`);
  L.push('', '| final status | rows |', '|---|---|');
  for (const [k, v] of countBy(all, (r) => r.final_status)) L.push(`| ${k} | ${v} |`);
  L.push('', '| proposed_action | rows |', '|---|---|');
  for (const [k, v] of countBy(all, (r) => r.action)) L.push(`| ${k} | ${v} |`);
  L.push('', '| kind | rows |', '|---|---|');
  for (const [k, v] of countBy(all.filter((r) => !r.removed), (r) => r.kind)) L.push(`| ${k} | ${v} |`);

  L.push('', '## Rows marked "?" (Jithin decides)', '');
  if (!d.qRows.length) L.push('None.');
  else {
    L.push('| path | why |', '|---|---|');
    for (const q of d.qRows.filter((q) => q.action === '?').sort(byPath)) L.push(`| ${mdEsc(q.path)} | ${mdEsc(q.why)} |`);
  }

  L.push('', '## Removed paths (must stay gone)', '', '| path | live answer | linked on live? |', '|---|---|---|');
  for (const p of REMOVED_PATHS) {
    const r = d.pages.get(p);
    L.push(`| ${p} | ${r ? mdEsc(r.chain) : 'not checked'} | ${r?.linkedOnLive ? 'YES' : 'no'} |`);
  }

  L.push('', '## Redirects already on live', '');
  const redirectRows = all.filter((r) => !r.removed && typeof r.status === 'number' && r.status >= 300 && r.status < 400);
  if (redirectRows.length) {
    L.push('Addresses in the crawl that redirect:', '', '| path | chain |', '|---|---|');
    for (const r of redirectRows) L.push(`| ${mdEsc(r.path)} | ${mdEsc(r.chain)} |`);
    L.push('');
  } else L.push('No crawled address redirects at its primary URL.', '');
  L.push('Variant behaviour (for every live 200 page):', '', '| variant | answer | pages |', '|---|---|---|');
  const vc = countBy(d.variants, (v) => `${v.variant}|${v.status}${v.location ? ' → ' + shape(v, d.PRIMARY) : ''}`);
  for (const [k, n] of vc) { const [a, b] = k.split('|'); L.push(`| ${a} | ${mdEsc(b)} | ${n} |`); }

  const linked = new Set(all.filter((r) => [...r.inbound].some((x) => !x.startsWith('(redirect)'))).map((r) => r.path));
  L.push('', '## In the sitemap but not linked from any page', '');
  const smNotLinked = [...d.sitemapPaths.keys()].filter((p) => p !== '/' && !linked.has(p)).sort();
  L.push(smNotLinked.length ? smNotLinked.map((p) => `- ${p}`).join('\n') : 'None.');
  L.push('', '## Linked (live 200) but not in the sitemap', '');
  const linkedNotSm = all.filter((r) => !r.removed && r.status === 200 && !d.sitemapPaths.has(r.path)).map((r) => r.path);
  L.push(linkedNotSm.length ? linkedNotSm.map((p) => `- ${p}`).join('\n') : 'None.');
  if (d.sitemapOffSite.length) L.push('', '## Sitemap entries on other hosts (not crawled)', '', ...d.sitemapOffSite.map((u) => `- ${u}`));

  L.push('', '## Sources', '');
  L.push(`- robots.txt: ${mdEsc(chainText(d.robots.hops))}; Sitemap lines: ${d.robotsSitemaps.length ? d.robotsSitemaps.join(', ') : 'none'}`);
  for (const s of d.sitemapLog) L.push(`- sitemap ${mdEsc(s)}`);
  L.push(`- sitemap URLs found: ${d.sitemapPaths.size}`);
  L.push(`- home page og:image: ${d.ogImage ? '`' + d.ogImage + '`' : 'none'}`);
  L.push('');
  return L.join('\n');
}

/** Describe where a variant redirects in general terms, e.g. "https://sugarcareclinics.com<same path>". */
function shape(v, primary) {
  if (v.location === primary + v.path || (v.path === '/' && v.location === primary + '/')) return `${primary}<same path>`;
  try {
    const u = new URL(v.location);
    if (u.pathname === v.path) return `${u.origin}<same path>`;
    if (u.pathname === v.path.replace(/\.html$/, '')) return `${u.origin}<path without .html>`;
    if (u.pathname === `${v.path}.html`) return `${u.origin}<path + .html>`;
  } catch { /* fall through */ }
  return v.location;
}

async function writeStopSummary(stops, startedAt) {
  await mkdir(path.dirname(OUT_STOPPED), { recursive: true });
  await writeFile(OUT_STOPPED, `# Live URL inventory — STOPPED (${new Date().toISOString()})\n\n${stops.map((x) => `- ${x}`).join('\n')}\n\nRequests: ${requestCount}; ${Math.round((Date.now() - startedAt) / 1000)} s.\nThe committed docs/url-map.csv, url-variants.csv and url-map-summary.md were NOT changed.\n`);
  log(`\nSTOP: ${stops.join(' ')}\nCommitted outputs left unchanged; details in ${path.relative(ROOT, OUT_STOPPED)}`);
}

main().catch((err) => {
  console.error(`crawler failed: ${err?.message ?? err}`);
  process.exit(1);
});
