#!/usr/bin/env node
// Serves a built folder (dist/ by default) with the headers and redirects of vercel.json — the way Vercel will.
// `astro preview` ignores vercel.json, so the header and redirect tests (tests/csp.spec.ts, tests/redirects.spec.ts)
// and the Lighthouse script use this small server instead. Static files only; nothing leaves the machine.
//   node scripts/serve-with-headers.mjs [dir] [port]      (port 0 = any free port; prints the address)
// Supported in vercel.json: "headers" (source: an exact path or a pattern with "(.*)", optional "has" host condition), "redirects" (exact source,
// destination, statusCode), cleanUrls/trailingSlash are not used by this site.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json',
};

/** a vercel.json "source" as a RegExp: exact path, or "(.*)" for anything */
export const sourceToRegExp = (source) => new RegExp(`^${source.split('(.*)').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);

export const loadConfig = (file = path.join(ROOT, 'vercel.json')) => JSON.parse(readFileSync(file, 'utf8'));

/** a vercel.json "has" list (only type "host" is supported here): every condition must match the request host.
 *  The value is a regular expression that must match the whole host (as on Vercel); the host is compared in lower case, without a port. */
export function hasMatches(has, req = {}) {
  const host = String(req.host ?? '').toLowerCase().replace(/:\d+$/, '');
  return (has ?? []).every((c) => {
    if (c.type !== 'host') throw new Error(`vercel.json "has" type "${c.type}" is not supported by this test server`);
    // Vercel: `value` is a string (regex-like) or an object of conditions (eq, suf, pre, re …). This test server knows the forms vercel.json uses.
    if (typeof c.value === 'string') return new RegExp(`^(?:${c.value})$`, 'i').test(host);
    if (c.value && typeof c.value === 'object') {
      const keys = Object.keys(c.value);
      if (keys.some((k) => !['eq', 'suf', 'pre'].includes(k))) throw new Error(`vercel.json "has" host condition ${keys.join(',')} is not supported by this test server`);
      return (c.value.eq === undefined || host === c.value.eq.toLowerCase()) && (c.value.suf === undefined || host.endsWith(c.value.suf.toLowerCase())) && (c.value.pre === undefined || host.startsWith(c.value.pre.toLowerCase()));
    }
    return false;
  });
}

/** headers vercel.json adds for a request path (later rules win, as on Vercel). `req.host` is needed for rules with a "has" host condition. */
export function headersFor(config, pathname, req = {}) {
  const out = {};
  for (const rule of config.headers ?? []) {
    if (sourceToRegExp(rule.source).test(pathname) && hasMatches(rule.has, req)) for (const h of rule.headers) out[h.key] = h.value;
  }
  return out;
}

/** the redirect rule for a request path, or null */
export function redirectFor(config, pathname) {
  return (config.redirects ?? []).find((r) => sourceToRegExp(r.source).test(pathname)) ?? null;
}

async function find(dir, pathname) {
  const clean = decodeURIComponent(pathname.split('?')[0]);
  const file = path.join(dir, path.normalize(clean));
  if (file !== dir && !file.startsWith(dir + path.sep)) return null; // never above the folder (nor in a sibling such as dist-all next to dist)
  for (const f of [file, path.join(file, 'index.html')]) {
    try { if ((await stat(f)).isFile()) return f; } catch { /* next */ }
  }
  return null;
}

/** start the server; resolves { server, url, close } */
/** gzip: compress text files when the browser accepts it, as the real host does (used by the Lighthouse script; off for the tests) */
export function serve({ dir = path.join(ROOT, 'dist'), port = 0, config = loadConfig(), gzip = false } = {}) {
  const root = path.resolve(dir);
  const server = createServer(async (req, res) => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
      const { pathname } = new URL(req.url ?? '/', 'http://x');
      const redirect = redirectFor(config, pathname);
      if (redirect) { res.writeHead(redirect.statusCode ?? (redirect.permanent ? 308 : 307), { Location: redirect.destination }).end(); return; }
      let status = 200;
      let file = await find(root, pathname);
      if (!file) { status = 404; file = await find(root, '/404.html'); }
      const headers = { ...headersFor(config, pathname, { host: req.headers.host }) };
      if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...headers }).end('Not found'); return; }
      headers['Content-Type'] = TYPES[path.extname(file)] ?? 'application/octet-stream';
      let body = await readFile(file);
      if (gzip && /gzip/.test(String(req.headers['accept-encoding'] ?? '')) && /^(text\/|application\/(json|xml)|image\/svg)/.test(headers['Content-Type'])) {
        body = gzipSync(body); headers['Content-Encoding'] = 'gzip'; headers.Vary = 'Accept-Encoding';
      }
      headers['Content-Length'] = String(body.length);
      res.writeHead(status, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (e) { res.writeHead(500).end(String(e)); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      const { port: p } = server.address();
      resolve({ server, port: p, url: `http://127.0.0.1:${p}`, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'dist');
  const s = await serve({ dir, port: Number(process.argv[3] ?? 0) });
  console.log(`serving ${path.relative(ROOT, dir) || '.'} with the headers of vercel.json at ${s.url}`);
}
