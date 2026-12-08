// Applies Jithin's answers (the filled docs/confirm/facts-to-confirm.csv) to the data.
//   npm run facts:apply -- <filled.csv>            dry run: prints what would change, writes NOTHING
//   npm run facts:apply -- <filled.csv> --write    applies it (it never commits)
// Options for tests: --root <dir> works on a copy of the project; --date YYYY-MM-DD stamps the changed values.
// The whole file is refused (nothing written) if any row is wrong; the message names the row id and the fix.
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFacts, planAnswers, applySteps } from './facts-io.ts';
import type { SheetRow, Step } from './facts-io.ts';
import { parseCsv, openFacts } from '../src/lib/facts.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { legalPages } from '../src/data/legal.ts';
import { legalSourceProblems } from '../src/lib/legal-source.ts';
import { legalLive } from '../src/data/legal-live.ts';
import { CLAIMS } from './claims-to-review.mjs';
import { flags } from '../src/data/flags.ts';
import { glp1 } from '../src/data/glp1.ts';

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(n);
const opt = (n: string) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--root' && args[i - 1] !== '--date');
const root = path.resolve(opt('--root') ?? process.cwd());
const today = opt('--date') ?? new Date().toISOString().slice(0, 10);
const write = flag('--write');

function fail(lines: string[]): never {
  console.error(`REFUSED — nothing was written. ${lines.length} problem(s):\n${lines.map((l) => `  ${l}`).join('\n')}`);
  process.exit(1);
}
if (!file) fail(['no file given. Use: npm run facts:apply -- <path-to-filled.csv> [--write]']);
if (!existsSync(file)) fail([`file not found: ${file}`]);

// ---- read the sheet by column NAME (Google Sheets may add or reorder columns) ----
const table = parseCsv(readFileSync(file, 'utf8'));
const head = (table[0] ?? []).map((h) => h.trim());
const col = (n: string) => head.findIndex((h) => h.toLowerCase() === n.toLowerCase());
const [cId, cAns, cVal] = [col('id'), col('JITHIN_ANSWER'), col('CORRECT_VALUE')];
if (cId < 0 || cAns < 0 || cVal < 0) fail(['the first row must have the columns id, JITHIN_ANSWER and CORRECT_VALUE — send back the file as it was sent']);
const rows: SheetRow[] = table.slice(1).map((r, i) => ({ row: i + 2, id: (r[cId] ?? '').trim(), answer: r[cAns] ?? '', value: r[cVal] ?? '' }));

const { facts } = await readFacts(root);
const { errors, steps } = planAnswers(facts, rows, today);
if (errors.length) fail(errors);

// ---- table ----
const label = (s: Step) => (s.resolved === 'unsure' ? 'NOT SURE' : s.resolved === 'noop' ? `${s.answer} (nothing to do)` : s.answer);
const cut = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
console.log(`${write ? 'APPLYING' : 'DRY RUN (nothing is written; add --write to apply)'} — ${rows.length} rows from ${file}\n`);
console.log(['id'.padEnd(46), 'answer'.padEnd(18), 'old → new'.padEnd(70), 'confirmed'].join('  '));
for (const s of steps) {
  const change = s.resolved === 'unsure' || s.resolved === 'noop' ? '(unchanged)' : `${cut(s.old, 30)} → ${cut(s.next, 34)}`;
  console.log([cut(s.id, 46).padEnd(46), label(s).padEnd(18), change.padEnd(70), s.confirmed ? 'yes' : 'no'].join('  '));
}

// ---- the result: run the real go-live guard on the data AFTER the answers (on a copy for a dry run) ----
async function verdict(dir: string) {
  const { errors: dataErrors, data } = validateData(loadDir(path.join(dir, 'src/content')));
  if (dataErrors.length) throw new Error(`the data no longer validates:\n  ${dataErrors.join('\n  ')}`);
  const bust = `?t=${Date.now()}${Math.random()}`;
  const site = (await import(pathToFileURL(path.join(dir, 'src/data/site.ts')).href + bust)).site;
  const vids = await import(pathToFileURL(path.join(dir, 'src/data/videos.ts')).href + bust);
  // the same inputs the live build uses (astro.config.mjs): only pages with a live version, GLP-1 rows only while its switch is ON
  const problems = goLiveProblems(data, site, { videos: vids.shownVideos(), claims: CLAIMS, legal: legalPages.filter((l) => l.onLive), legalSource: legalSourceProblems(legalPages.filter((l) => l.onLive), legalLive), tracking: flags.tracking, glp1: { on: flags.glp1, lawyerReviewed: glp1.lawyerReviewed, signedOff: glp1.signedOff } });
  const other = { claims: problems.filter((p) => p.startsWith('claims:')).length, legal: problems.filter((p) => p.startsWith('legal/')).length, patients: problems.filter((p) => p.startsWith('site: patient count')).length };
  const onSheet = problems.length - other.claims - other.legal - other.patients;
  return { total: problems.length, onSheet, other };
}
let target = root;
let scratch = '';
if (write) applySteps(root, steps, today);
else {
  scratch = mkdtempSync(path.join(tmpdir(), 'facts-dry-'));
  for (const p of ['src/content', 'src/data/site.ts', 'src/data/videos.ts']) { mkdirSync(path.dirname(path.join(scratch, p)), { recursive: true }); cpSync(path.join(root, p), path.join(scratch, p), { recursive: true }); }
  applySteps(scratch, steps, today);
  target = scratch;
}
const v = await verdict(target);
if (scratch) rmSync(scratch, { recursive: true, force: true });
const n = (r: Step['resolved']) => steps.filter((s) => s.resolved === r).length;
const still = steps.filter((s) => s.resolved === 'unsure' && s.fact.open).length;
console.log(`\n${n('confirmed')} confirmed, ${n('changed')} changed, ${n('removed')} removed, ${still} still not confirmed — live build will ${v.total === 0 ? 'PASS' : 'FAIL'}${write ? '' : ' (if applied)'}`);
console.log(`  the live build still has ${v.total} problem(s): ${v.onSheet} on this sheet, ${v.other.claims} draft claims (own approval), ${v.other.legal} legal pages (lawyer's review), ${v.other.patients} patient count (a claim)`);
if (!write) console.log('  nothing was written. Add --write to apply.');
