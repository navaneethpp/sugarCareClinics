import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parseCsv } from '../scripts/lib/html-utils.mjs';
import { distCandidates } from '../scripts/check-links.mjs';

// Every live address marked "keep" in docs/url-map.csv must exist in dist/.
// Report-only for now; STRICT_URL_MAP=1 (Phase 5) makes a missing address fail the run.
const STRICT = process.env.STRICT_URL_MAP === '1';
const ROOT = process.cwd();

test('live addresses marked "keep" are built in dist/', () => {
  const csvPath = path.join(ROOT, 'docs/url-map.csv');
  expect(existsSync(csvPath), 'docs/url-map.csv is missing — run npm run urlmap').toBe(true);
  const rows: Record<string, string>[] = parseCsv(readFileSync(csvPath, 'utf8'));
  const keep = rows.filter((r) => r.proposed_action === 'keep');
  expect(keep.length, 'url-map.csv has no "keep" rows').toBeGreaterThan(0);

  const missing = keep.filter(
    (r) => !(distCandidates(r.path) as string[]).some((f) => existsSync(path.join(ROOT, 'dist', f))),
  );
  const built = keep.length - missing.length;
  console.log(`url-map: ${built} of ${keep.length} live addresses built${STRICT ? ' (STRICT)' : ' (report only)'}`);
  if (missing.length) console.log(`url-map: not built yet: ${missing.map((r) => r.path).join(' ')}`);

  if (STRICT) expect(missing.map((r) => r.path)).toEqual([]);
});
