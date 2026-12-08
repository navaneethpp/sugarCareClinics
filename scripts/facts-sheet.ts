// Writes docs/confirm/facts-to-confirm.csv: one row per fact the live build would show and that is not confirmed yet.
//   npm run facts:sheet            (writes the file)
//   npm run facts:sheet -- --check (exit 1 when the committed file is out of date)
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readFacts, writeSheet } from './facts-io.ts';
import { openFacts, toCsv, GROUPS } from '../src/lib/facts.ts';

const root = process.cwd();
const { facts } = await readFacts(root);
const csv = toCsv(openFacts(facts));
if (process.argv.includes('--check')) {
  const file = path.join(root, 'docs/confirm/facts-to-confirm.csv');
  if (!existsSync(file) || readFileSync(file, 'utf8') !== csv) { console.error('docs/confirm/facts-to-confirm.csv is out of date — run: npm run facts:sheet'); process.exit(1); }
  console.log('facts-to-confirm.csv is up to date');
} else {
  const file = writeSheet(root, csv);
  const open = openFacts(facts);
  console.log(`wrote ${file}: ${open.length} rows`);
  for (const g of GROUPS) { const n = open.filter((f) => f.group === g).length; if (n) console.log(`  ${g}: ${n}`); }
}
