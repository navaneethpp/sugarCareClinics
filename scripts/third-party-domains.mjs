#!/usr/bin/env node
// Every third-party domain a built site can call or link to, read from the built files (HTML, CSS, JS).
//   node scripts/third-party-domains.mjs [dir]       (default dist/)
// Three groups:
//   loads        a domain a page can LOAD from (script/img/link/iframe/source/form action in HTML, url() in CSS, or a string in a JS
//                bundle that is not just an <a href> target). The CSP must allow exactly these.
//   navigation   a domain a visitor can only GO TO by tapping a link (<a href>, "Open on YouTube", wa.me ...). A CSP does not limit it.
//   inert        names that are never fetched (XML namespaces, schema.org in JSON-LD, the site's own address)
// Fonts are self-hosted (@fontsource), so fonts add none.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OWN = new Set(['sugarcareclinics.com', 'www.sugarcareclinics.com']);
const INERT = new Set(['www.w3.org', 'schema.org', 'localhost', ...OWN]);

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const hostsIn = (text) => [...text.matchAll(/https?:\/\/([a-z0-9.-]+\.[a-z]{2,})(?::\d+)?/gi)].map((m) => m[1].toLowerCase());

export function thirdPartyDomains(dir) {
  const loads = new Map(), navigation = new Map(), inert = new Set();
  const add = (map, host, where) => { if (INERT.has(host)) { inert.add(host); return; } (map.get(host) ?? map.set(host, new Set()).get(host)).add(where); };
  for (const file of walk(dir)) {
    const rel = path.relative(dir, file);
    const ext = path.extname(file);
    if (!['.html', '.css', '.js', '.mjs', '.xml', '.txt', '.json', '.svg'].includes(ext)) continue;
    const text = readFileSync(file, 'utf8');
    if (ext === '.html') {
      // JSON-LD is data, not a load
      const body = text.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
      for (const tag of body.matchAll(/<([a-z0-9-]+)\b([^>]*)>/gi)) {
        const [, name, attrs] = tag;
        for (const a of attrs.matchAll(/\s(src|href|action|data|poster|srcset|content)="([^"]*)"/gi)) {
          const h = hostsIn(a[2]);
          const isNav = name.toLowerCase() === 'a' && a[1].toLowerCase() === 'href';
          // <meta content="https://…"> (canonical-style data such as og:image) and <link rel=canonical/alternate> are not loads
          const isData = (name.toLowerCase() === 'meta' && a[1].toLowerCase() === 'content') || (name.toLowerCase() === 'link' && /rel="(canonical|alternate)"/i.test(attrs));
          for (const host of h) add(isNav || isData ? navigation : loads, host, `${rel} <${name} ${a[1]}>`);
        }
      }
    } else if (ext === '.css') {
      for (const m of text.matchAll(/url\(\s*['"]?(https?:\/\/[^)'"]+)/gi)) for (const host of hostsIn(m[1])) add(loads, host, `${rel} url()`);
    } else if (ext === '.js' || ext === '.mjs') {
      // a string in a bundle: the YouTube embed address is built here; "watch" and social links are navigation
      for (const m of text.matchAll(/["'`](https?:\/\/[^"'`\s]+)["'`]/g)) for (const host of hostsIn(m[1])) {
        const nav = /youtube\.com\/watch|wa\.me\//.test(m[1]);
        add(nav ? navigation : loads, host, `${rel} string`);
      }
    }
  }
  const sort = (m) => Object.fromEntries([...m].sort(([a], [b]) => a.localeCompare(b)).map(([h, w]) => [h, [...w].sort()]));
  return { loads: sort(loads), navigation: sort(navigation), inert: [...inert].sort() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] ?? 'dist');
  const r = thirdPartyDomains(dir);
  console.log(`third-party domains in ${path.relative(process.cwd(), dir) || '.'}`);
  console.log('\nLOADS (the CSP allows exactly these):');
  for (const [h, w] of Object.entries(r.loads)) console.log(`  ${h}   (${w.length} place${w.length === 1 ? '' : 's'}: ${w.slice(0, 2).join('; ')}${w.length > 2 ? '; …' : ''})`);
  if (!Object.keys(r.loads).length) console.log('  (none)');
  console.log('\nNAVIGATION ONLY (a tap on a link; no CSP rule):');
  for (const [h, w] of Object.entries(r.navigation)) console.log(`  ${h}   (${w.length})`);
  console.log(`\nINERT (names, never fetched): ${r.inert.join(', ') || '(none)'}`);
}
