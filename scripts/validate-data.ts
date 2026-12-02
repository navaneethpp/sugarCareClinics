#!/usr/bin/env node
// Build-time data check: every src/content entry against its schema, unique slugs, references.
// Runs before `astro build` (npm run build). Usage: node scripts/validate-data.ts [dataDir]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDir, validateData } from '../src/lib/schemas.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.resolve(process.argv[2] ?? path.join(root, 'src/content'));
const { errors, data } = validateData(loadDir(dir));
const counts = Object.entries(data).map(([k, v]) => `${k} ${v.length}`).join(', ');
if (errors.length) {
  for (const e of errors) console.error(`  DATA  ${e}`);
  console.error(`data check FAILED (${path.relative(root, dir) || dir}): ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`data check passed (${path.relative(root, dir) || dir}): ${counts}`);
