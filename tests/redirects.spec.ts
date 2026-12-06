import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parseCsv } from '../scripts/lib/html-utils.mjs';
import { serve, loadConfig } from '../scripts/serve-with-headers.mjs';
import { distDir } from './helpers/dist';

// Phase 5 B2: every row of docs/url-map.csv answers 200 (the page is in dist/), or a 301 from vercel.json to a page that exists,
// or — for a row that is a 404 on the live site and marked keep-404 — stays a 404. The site is served with vercel.json
// (scripts/serve-with-headers.mjs), so this reads what a visitor with an old bookmark would get.
// Rows waiting for Jithin's decision are in tests/pending-redirects.txt (see there); STRICT_URL_MAP=1 makes them fail.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES, 'normal build only');
const STRICT = process.env.STRICT_URL_MAP === '1';
const read = (f: string) => readFileSync(path.join(process.cwd(), f), 'utf8');

test('old addresses: 200, 301 to a page that exists, or the same 404', async ({}, info) => {
  test.skip(info.project.name !== 'mobile-390', 'no browser needed: run once');
  const rows: Record<string, string>[] = parseCsv(read('docs/url-map.csv'));
  const pending = new Set(read('tests/pending-redirects.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')));
  const config = loadConfig();
  const srv = await serve({ dir: distDir(), config });
  const table: { path: string; live: string; action: string; now: string; to: string }[] = [];
  const problems: string[] = [];
  try {
    for (const r of rows) {
      const res = await fetch(srv.url + r.path, { redirect: 'manual' });
      let now: string, to = '';
      if (res.status === 200) now = '200';
      else if (res.status === 301) {
        to = res.headers.get('location') ?? '';
        // review fix: a destination must be a path on this site; never fetch an absolute address (that would reach the live site)
        if (!/^\/[^/]/.test(to)) { problems.push(`${r.path}: 301 destination "${to}" is not a path on this site — not fetched`); now = '301 → NOT A PATH'; table.push({ path: r.path, live: r.status, action: r.proposed_action, now, to }); continue; }
        const target = new URL(to, srv.url);
        const t = await fetch(target, { redirect: 'manual' });
        now = t.status === 200 ? '301 → 200' : `301 → ${t.status} (BROKEN)`;
        if (t.status !== 200) problems.push(`${r.path}: 301 to ${to}, which answers ${t.status}`);
      } else if (res.status === 404 && r.proposed_action === 'keep-404' && r.status === '404') now = '404 (stays gone)';
      else { now = `${res.status} MISSING`; if (!pending.has(r.path)) problems.push(`${r.path}: live answers ${r.status} (${r.proposed_action}), the new site answers ${res.status} — build the page or add a 301 to vercel.json (Jithin decides)`); }
      if (res.status === 200 && r.status !== '200') problems.push(`${r.path}: a live ${r.status} ("${r.proposed_action}") is now a 200`);
      if (res.status !== 301 && res.status !== 404 && res.status !== 200) problems.push(`${r.path}: unexpected ${res.status}`);
      table.push({ path: r.path, live: r.status, action: r.proposed_action, now, to });
    }
  } finally { await srv.close(); }
  const missing = table.filter((t) => t.now.includes('MISSING'));
  const count = (p: (t: (typeof table)[number]) => boolean) => table.filter(p).length;
  console.log(`url-map addresses: total ${table.length} · 200: ${count((t) => t.now === '200')} · 301: ${count((t) => t.now.startsWith('301'))} · 404 stays gone: ${count((t) => t.now === '404 (stays gone)')} · missing: ${missing.length}${missing.length ? ` (${missing.map((m) => m.path).join(' ')}) — waiting for Jithin` : ''}`);
  console.log('| path | live | action | now | 301 to |\n|---|---|---|---|---|\n' + table.map((t) => `| ${t.path} | ${t.live} | ${t.action} | ${t.now} | ${t.to} |`).join('\n'));
  // a line in the pending file that is no longer missing must be removed (so the file only shrinks)
  for (const p of pending) if (!missing.some((m) => m.path === p)) problems.push(`${p} is listed in tests/pending-redirects.txt but is no longer missing — remove the line`);
  if (STRICT) for (const m of missing) problems.push(`STRICT_URL_MAP: ${m.path} still has neither a page nor a 301`);
  expect(problems).toEqual([]);
});

test('every 301 in vercel.json is permanent (301, not 302/307/308), goes to a path on this site, and has an exact source', () => {
  const config = loadConfig();
  for (const r of config.redirects ?? []) {
    expect(r.statusCode, `${r.source}`).toBe(301);
    expect(r.destination, `${r.source}`).toMatch(/^\/[^/]/);
    expect(r.source, 'exact path, no pattern').not.toMatch(/[:*(]/);
  }
  expect(existsSync(path.join(process.cwd(), 'vercel.json'))).toBe(true);
});
