#!/usr/bin/env node
// Link checker for the built site in dist/ — offline, no network.
// Every internal href/src on every built HTML page must resolve to a file in dist/.
// External links are counted but never fetched.
// Usage: node scripts/check-links.mjs [distDir]   (exit 1 when a link is broken)

import { readdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { normalizeLink } from './lib/url-utils.mjs';
import { parseAttrs } from './lib/html-utils.mjs';

const LOCAL_BASE = 'https://sugarcareclinics.com';
const SKIP_SCHEMES = /^(mailto|tel|sms|javascript|data|whatsapp):/i;

/** Site path a link points to (query + fragment dropped), or null if it is not an internal page/file. */
export function internalPath(href, pagePath) {
  if (typeof href !== 'string') return null;
  const raw = href.trim();
  if (!raw || raw.startsWith('#') || SKIP_SCHEMES.test(raw)) return null;
  const n = normalizeLink(raw, LOCAL_BASE + pagePath);
  if (!n) return null;
  const pathname = new URL(n.url).pathname;
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname; // malformed %-escape: check the raw path (it will be reported as broken)
  }
}

/** Built pages (site paths) that lack <meta name="robots" content="noindex, nofollow">. */
export async function pagesMissingNoindex(distDir) {
  const missing = [];
  for (const file of (await walk(distDir)).filter((f) => f.endsWith('.html')).sort()) {
    const html = await readFile(file, 'utf8');
    const ok = (html.match(/<meta\b[^>]*>/gi) ?? []).some((t) => {
      const a = parseAttrs(t);
      return (a.name ?? '').toLowerCase() === 'robots' && /noindex/i.test(a.content ?? '') && /nofollow/i.test(a.content ?? '');
    });
    if (!ok) {
      const rel = path.relative(distDir, file).split(path.sep).join('/');
      missing.push(rel === 'index.html' ? '/' : `/${rel}`);
    }
  }
  return missing;
}

/** Files in dist/ (relative) that could serve a site path. */
export function distCandidates(sitePath) {
  if (sitePath === '/' || sitePath === '') return ['index.html'];
  const rel = sitePath.replace(/^\/+/, '').replace(/\/+$/, '');
  if (/\.[a-z0-9]+$/i.test(rel)) return [rel];
  return [rel, `${rel}.html`, `${rel}/index.html`];
}

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const LINK_ATTRS = [
  ['a', 'href'], ['area', 'href'], ['link', 'href'], ['script', 'src'], ['img', 'src'],
  ['source', 'src'], ['iframe', 'src'], ['video', 'src'], ['audio', 'src'], ['video', 'poster'],
];

export async function checkDist(distDir) {
  const files = (await walk(distDir)).filter((f) => f.endsWith('.html'));
  const broken = [];
  let internal = 0;
  let external = 0;
  for (const file of files) {
    const rel = path.relative(distDir, file).split(path.sep).join('/');
    const pagePath = rel === 'index.html' ? '/' : `/${rel}`;
    const html = await readFile(file, 'utf8');
    for (const [tag, attr] of LINK_ATTRS) {
      for (const t of html.match(new RegExp(`<${tag}\\b[^>]*>`, 'gi')) ?? []) {
        const a = parseAttrs(t);
        const values = [a[attr]];
        if (a.srcset) values.push(...a.srcset.split(',').map((s) => s.trim().split(/\s+/)[0]));
        for (const v of values) {
          if (v === undefined) continue;
          const p = internalPath(v, pagePath);
          if (p === null) {
            if (/^(https?:)?\/\//i.test(v.trim())) external++;
            continue;
          }
          internal++;
          let ok = false;
          for (const c of distCandidates(p)) if (await exists(path.join(distDir, c))) { ok = true; break; }
          if (!ok) broken.push({ page: pagePath, tag, href: v, path: p });
        }
      }
    }
  }
  return { pages: files.length, internal, external, broken };
}

/** tests/pending-links.txt → set of site paths (one per line; # comments; query/fragment dropped). */
export function parsePending(text) {
  const out = new Set();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) continue;
    out.add(line.replace(/[?#].*$/, ''));
  }
  return out;
}

/** Broken links whose path is pending are reported only; the rest fail the check. */
export function splitBroken(broken, pending) {
  return {
    pending: broken.filter((b) => pending.has(b.path)),
    failing: broken.filter((b) => !pending.has(b.path)),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const distDir = path.resolve(process.argv[2] ?? path.join(root, 'dist'));
  if (!(await exists(path.join(distDir, 'index.html')))) {
    console.error(`link check: ${distDir}/index.html not found — run "npm run build" first`);
    process.exit(1);
  }
  const r = await checkDist(distDir);
  // pages linked to but not built yet (Phase 5 requires this file to be empty)
  const pendingFile = path.join(root, 'tests/pending-links.txt');
  const pendingSet = (await exists(pendingFile)) ? parsePending(await readFile(pendingFile, 'utf8')) : new Set();
  const { pending, failing } = splitBroken(r.broken, pendingSet);
  console.log(`link check: ${r.pages} pages, ${r.internal} internal links checked, ${r.external} external links not fetched`);
  if (pending.length) {
    const paths = [...new Set(pending.map((b) => b.path))].sort();
    console.log(`link check: ${paths.length} pending page(s) from tests/pending-links.txt not built yet (${pending.length} links): ${paths.join(' ')}`);
  }
  const unused = [...pendingSet].filter((p) => !r.broken.some((b) => b.path === p)).sort();
  if (unused.length) console.log(`link check: listed as pending but not linked or already built (tidy the list): ${unused.join(' ')}`);
  if (failing.length) {
    for (const b of failing) console.error(`  BROKEN  ${b.page}  <${b.tag}> ${b.href}`);
    console.error(`link check FAILED: ${failing.length} broken internal link(s) not in tests/pending-links.txt`);
    process.exit(1);
  }
  console.log('link check passed: 0 broken');

  // While the site is not live, EVERY built page must be hidden from search engines
  // (catches pages that skip Base.astro, and raw .html files dropped into public/).
  if (process.env.PUBLIC_SITE_LIVE !== 'true') {
    const missing = await pagesMissingNoindex(distDir);
    if (missing.length) {
      for (const p of missing) console.error(`  NO NOINDEX  ${p}`);
      console.error(`noindex check FAILED: ${missing.length} page(s) without noindex while PUBLIC_SITE_LIVE is off`);
      process.exit(1);
    }
    console.log(`noindex check passed: all ${r.pages} pages carry noindex, nofollow`);
  }
}
