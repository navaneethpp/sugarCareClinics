// FIX-2 Task 8 (node:test): the confirm sheet (docs/confirm/facts-to-confirm.csv) and `npm run facts:apply`.
// Everything runs on a COPY of src/content + src/data/site.ts + src/data/videos.ts in a temp folder, with made-up answers.
// The real data is never changed (checked at the end).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFacts, planAnswers, applySteps } from '../scripts/facts-io.ts';
import { openFacts, toCsv, parseCsv, CSV_COLUMNS, GROUPS, bannedWord, parseRupees, normaliseAnswer } from '../src/lib/facts.ts';
import type { Fact } from '../src/lib/facts.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { gone, kept, visibleData, clinicKept, packageKept } from '../src/lib/removed.ts';

const REPO = process.cwd();
const COPY = ['src/content', 'src/data/site.ts', 'src/data/videos.ts'];
const TODAY = '2026-12-08';

function makeRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'facts-test-'));
  for (const p of COPY) { mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); cpSync(path.join(REPO, p), path.join(root, p), { recursive: true }); }
  return root;
}
function files(dir: string): string[] { return readdirSync(dir).flatMap((n) => { const f = path.join(dir, n); return statSync(f).isDirectory() ? files(f) : [f]; }); }
/** one hash of every file in the folder: "nothing was written" = the hash is the same */
const treeHash = (root: string) => { const h = createHash('sha256'); for (const f of files(root).sort()) h.update(f.slice(root.length)).update(readFileSync(f)); return h.digest('hex'); };

type Answer = { a?: string; v?: string };
/** a filled sheet: `choose(fact)` gives the made-up answer; blank = NOT SURE */
function sheet(facts: Fact[], choose: (f: Fact) => Answer): string {
  const rows = openFacts(facts).map((f) => { const { a = '', v = '' } = choose(f); return [f.id, f.group, f.pages, f.what, f.value, f.source, a, v, '']; });
  const q = (s: string) => (/[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [CSV_COLUMNS.join(','), ...rows.map((r) => r.map(q).join(','))].join('\r\n') + '\r\n';
}
const allOk = (f: Fact): Answer => {
  if (f.kind === 'site') return { a: 'CHANGE', v: f.key === 'grievanceContact' ? 'grievance@example.test' : 'Made-up value' };
  if (f.id === 'clinics/calicut:address' || f.id === 'clinics/tirur:address') return { a: 'CHANGE', v: 'Made-up Road, Test Town' };
  if (f.id === 'clinics/kanjirathani:map') return { a: 'CHANGE', v: 'https://maps.app.goo.gl/madeUp123' };
  return { a: 'OK' };
};
const rowsOf = (csv: string) => { const t = parseCsv(csv); return t.slice(1).map((r, i) => ({ row: i + 2, id: r[0], answer: r[6] ?? '', value: r[7] ?? '' })); };

/** the guard's problems on a root, without the three groups that are not on the sheet */
async function sheetProblems(root: string): Promise<string[]> {
  const { data } = validateData(loadDir(path.join(root, 'src/content')));
  const bust = `?t=${Date.now()}${Math.random()}`;
  const site = (await import(pathToFileURL(path.join(root, 'src/data/site.ts')).href + bust)).site;
  const vids = await import(pathToFileURL(path.join(root, 'src/data/videos.ts')).href + bust);
  return goLiveProblems(data, site, { videos: vids.shownVideos() }).filter((p) => !p.startsWith('claims:') && !p.startsWith('legal/') && !p.startsWith('site: patient count'));
}
function cli(args: string[]) {
  const r = spawnSync(process.execPath, ['scripts/facts-apply.ts', ...args], { cwd: REPO, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

const realBefore = treeHash(path.join(REPO, 'src/content')) + treeHash(path.join(REPO, 'src/data'));
const { facts: realFacts } = await readFacts(REPO);

// ---------- the sheet ----------
test('the sheet: one row per open fact, the exact columns, committed file = what the generator writes now', () => {
  const open = openFacts(realFacts);
  const csv = toCsv(open);
  assert.equal(readFileSync(path.join(REPO, 'docs/confirm/facts-to-confirm.csv'), 'utf8'), csv, 'docs/confirm/facts-to-confirm.csv is out of date — run: npm run facts:sheet');
  const table = parseCsv(csv);
  assert.deepEqual(table[0], [...CSV_COLUMNS]);
  assert.equal(table.length - 1, open.length);
  assert.equal(new Set(open.map((f) => f.id)).size, open.length, 'ids are unique');
  for (const r of table.slice(1)) { assert.equal(r[6], ''); assert.equal(r[7], ''); }
  for (const f of open) assert.ok(GROUPS.includes(f.group), f.id);
  // sorted by group, then page
  const order = open.map((f) => GROUPS.indexOf(f.group));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('the sheet covers EVERY guard problem that is not a claim, a legal review or the patient count (no fact is missing, none is invented)', async () => {
  const problems = await sheetProblems(REPO);
  const covered = openFacts(realFacts).reduce((n, f) => n + f.covers, 0);
  assert.equal(covered, problems.length, `the facts cover ${covered} guard problems, the guard has ${problems.length}`);
  // and per group, as the report states it
  const by = (g: string) => openFacts(realFacts).filter((f) => f.group === g).length;
  assert.equal(openFacts(realFacts).length, 76);
  assert.deepEqual([by('Prices'), by('Clinic addresses'), by('Company facts'), by('Other')], [6, 9, 13, 48]);
});

test('known open questions are in NOTE', () => {
  const note = (id: string) => openFacts(realFacts).find((f) => f.id === id)?.note ?? '';
  assert.match(note('clinics/kondotty:address'), /Relief Hospital/);
  assert.match(note('clinics/kondotty:address'), /Bypass Road/);
  assert.match(note('backers/pedalstart:logo'), /logo/);
});

test('CSV: quotes, commas and line breaks inside a cell survive a round trip', () => {
  const f = { ...realFacts[0], value: 'a "quoted", value\nsecond line' } as Fact;
  const back = parseCsv(toCsv([f]));
  assert.equal(back[1][4], 'a "quoted", value\nsecond line');
});

// ---------- each answer type ----------
test('OK confirms; CHANGE replaces the value and confirms; REMOVE FROM SITE hides the item; NOT SURE changes nothing', async () => {
  const root = makeRoot();
  const csv = sheet(realFacts, (f) => {
    if (f.id === 'clinics/kanjirathani:entry') return { a: 'OK' };
    if (f.id === 'programmes/diabetes-control:price') return { a: 'CHANGE', v: '₹1,250' };
    if (f.id === 'clinics/areekode:address') return { a: 'CHANGE', v: 'Made-up Hospital, Test Road' };
    if (f.id === 'news/techstory-2026-02-09:entry') return { a: 'REMOVE FROM SITE' };
    if (f.id === 'posts/hba1c:entry') return { a: 'NOT SURE' };
    if (f.id === 'site:cin') return { a: 'REMOVE FROM SITE' };
    if (f.id === 'site:courtsCity') return { a: 'CHANGE', v: "Made-up City's court" };
    if (f.id === 'videos/laddu:audio') return { a: 'OK' };
    if (f.id === 'videos/laddu:id') return { a: 'CHANGE', v: 'AbCdEfGhIj1' };
    return {};
  });
  const { errors, steps } = planAnswers((await readFacts(root)).facts, rowsOf(csv), TODAY);
  assert.deepEqual(errors, []);
  const hashBefore = readFileSync(path.join(root, 'src/content/posts/hba1c.json'));
  applySteps(root, steps, TODAY);
  const json = (p: string) => JSON.parse(readFileSync(path.join(root, 'src/content', p), 'utf8'));
  assert.equal(json('clinics/kanjirathani.json').verified, true);
  assert.equal(json('programmes/diabetes-control.json').pricePerMonth.rupees, 1250);
  assert.equal(json('programmes/diabetes-control.json').pricePerMonth.verified, true);
  assert.equal(json('clinics/areekode.json').address, 'Made-up Hospital, Test Road');
  assert.equal(json('clinics/areekode.json').addressVerified, true);
  assert.equal(json('clinics/areekode.json').addressSource, 'Jithin, confirm sheet, 2026-12-08');
  assert.deepEqual(json('news/techstory-2026-02-09.json').removed, ['entry']);
  assert.ok(readFileSync(path.join(root, 'src/content/posts/hba1c.json')).equals(hashBefore), 'NOT SURE: the file is byte for byte the same');
  const site = readFileSync(path.join(root, 'src/data/site.ts'), 'utf8');
  assert.match(site, /removed: \['cin'\] as readonly string\[\]/);
  assert.match(site, /courtsCity: 'Made-up City\\'s court'/);
  assert.match(site, /^  cin: '',$/m, 'a removed company fact stays empty (the line stays hidden)');
  const videos = readFileSync(path.join(root, 'src/data/videos.ts'), 'utf8');
  assert.match(videos, /short\('laddu', 'AbCdEfGhIj1', 'Can you eat laddu with diabetes\?', \{ verified: true, audioChecked: true \}\)/);
  // the data still validates after every kind of edit
  assert.deepEqual(validateData(loadDir(path.join(root, 'src/content'))).errors, []);
  rmSync(root, { recursive: true, force: true });
});

test('in-place JSON edits keep a file\'s own layout (the blog posts have one-line blocks)', async () => {
  const root = makeRoot();
  const csv = sheet(realFacts, (f) => (f.id === 'posts/gulf-parents:signoff' ? { a: 'OK' } : f.id === 'posts/gulf-parents:entry' ? { a: 'REMOVE FROM SITE' } : {}));
  const { steps, errors } = planAnswers((await readFacts(root)).facts, rowsOf(csv), TODAY);
  assert.deepEqual(errors, []);
  applySteps(root, steps, TODAY);
  const before = readFileSync(path.join(REPO, 'src/content/posts/gulf-parents.json'), 'utf8').split('\n');
  const after = readFileSync(path.join(root, 'src/content/posts/gulf-parents.json'), 'utf8').split('\n');
  const changed = after.filter((l, i) => !before.includes(l));
  assert.ok(changed.length <= 3, `only the flags changed: ${changed.join(' | ')}`);
  rmSync(root, { recursive: true, force: true });
});

// ---------- refusals: the whole file, nothing written, the message names the row id and the fix ----------
const REFUSALS: { name: string; choose: (f: Fact) => Answer; tweak?: (csv: string) => string; match: RegExp }[] = [
  { name: 'an unknown id', choose: () => ({}), tweak: (c) => `${c}not-a-fact:x,Other,,,,,OK,,\r\n`, match: /unknown id "not-a-fact:x"/ },
  { name: 'a missing row', choose: () => ({}), tweak: (c) => c.split('\r\n').filter((l) => !l.startsWith('news/techstory-2026-02-09:entry')).join('\r\n'), match: /missing row: news\/techstory-2026-02-09:entry/ },
  { name: 'a duplicated row', choose: () => ({}), tweak: (c) => `${c}${c.split('\r\n')[1]}\r\n`, match: /appears twice/ },
  { name: 'an answer that is not one of the four', choose: (f) => (f.id === 'news/techstory-2026-02-09:entry' ? { a: 'YES' } : {}), match: /news\/techstory-2026-02-09:entry\): the answer "YES" is not allowed/ },
  { name: 'CHANGE with an empty CORRECT_VALUE', choose: (f) => (f.id === 'programmes/diabetes-control:price' ? { a: 'CHANGE' } : {}), match: /programmes\/diabetes-control:price\): answer CHANGE but CORRECT_VALUE is empty/ },
  ...['cure', 'reversal', 'diabetes-free', 'guaranteed', 'best', 'No. 1'].map((w) => ({ name: `CORRECT_VALUE with the banned word "${w}"`, choose: (f: Fact) => (f.id === 'clinics/calicut:address' ? { a: 'CHANGE', v: `The ${w} clinic, Test Road` } : {}), match: /clinics\/calicut:address\): CORRECT_VALUE .* is refused: it has the word/ })),
  { name: 'OK with a CORRECT_VALUE filled', choose: (f) => (f.id === 'programmes/diabetes-control:price' ? { a: 'OK', v: '1400' } : {}), match: /did you mean CHANGE/ },
  { name: 'every programme removed (the site needs at least one)', choose: (f) => (f.kind === 'programme-price' ? { a: 'REMOVE FROM SITE' } : {}), match: /every one of the 4 programmes is answered REMOVE FROM SITE/ },
  { name: 'every news item removed', choose: (f) => (f.kind === 'news-entry' ? { a: 'REMOVE FROM SITE' } : {}), match: /every one of the 11 news items is answered REMOVE FROM SITE/ },
  { name: 'REMOVE on the Metabolic Health Check price', choose: (f) => (f.id === 'packages/metabolic-health-check:price' ? { a: 'REMOVE FROM SITE' } : {}), match: /packages\/metabolic-health-check:price\): cannot be removed/ },
  { name: 'CHANGE on a fact that is not one value (a clinic entry)', choose: (f) => (f.id === 'clinics/kanjirathani:entry' ? { a: 'CHANGE', v: 'x y z' } : {}), match: /cannot be changed here/ },
  { name: 'a phone number as a value', choose: (f) => (f.id === 'clinics/calicut:address' ? { a: 'CHANGE', v: 'Test Road, call 7994884799' } : {}), match: /looks like a phone number/ },
  { name: 'a grievance contact that is a phone number', choose: (f) => (f.id === 'site:grievanceContact' ? { a: 'CHANGE', v: '9876543210' } : {}), match: /must be an email address/ },
  { name: 'a price that is not a number', choose: (f) => (f.id === 'programmes/diabetes-control:price' ? { a: 'CHANGE', v: 'twelve hundred' } : {}), match: /is not a price/ },
  { name: 'a YouTube id of the wrong length', choose: (f) => (f.id === 'videos/laddu:id' ? { a: 'CHANGE', v: 'short' } : {}), match: /YouTube id is 11/ },
  { name: 'a map search link instead of a place link', choose: (f) => (f.id === 'clinics/kanjirathani:map' ? { a: 'CHANGE', v: 'https://www.google.com/maps/search/?api=1&query=x' } : {}), match: /PLACE link/ },
  { name: 'OK on the Kanjirathani map while it is a search link', choose: (f) => (f.id === 'clinics/kanjirathani:map' ? { a: 'OK' } : {}), match: /is a search, not the clinic's place/ },
  { name: 'OK on a company fact that is not given yet', choose: (f) => (f.id === 'site:cin' ? { a: 'OK' } : {}), match: /nothing to confirm yet/ },
  { name: 'a Malayalam address', choose: (f) => (f.id === 'clinics/calicut:address' ? { a: 'CHANGE', v: 'കോഴിക്കോട് റോഡ്' } : {}), match: /must be in English/ },
];
for (const r of REFUSALS) {
  test(`refused, nothing written: ${r.name}`, async () => {
    const root = makeRoot();
    const before = treeHash(root);
    let csv = sheet(realFacts, r.choose);
    if (r.tweak) csv = r.tweak(csv);
    const { errors } = planAnswers((await readFacts(root)).facts, rowsOf(csv), TODAY);
    assert.ok(errors.some((e) => r.match.test(e)), `expected ${r.match} in:\n${errors.join('\n')}`);
    // through the real command too: exit 1, REFUSED, and the folder is untouched even with --write
    const file = path.join(root, 'filled.csv');
    writeFileSync(file, csv);
    const run = cli([file, '--root', root, '--write', '--date', TODAY]);
    assert.equal(run.code, 1);
    assert.match(run.out, /REFUSED — nothing was written/);
    assert.match(run.out, r.match);
    rmSync(file);
    assert.equal(treeHash(root), before, 'a refused file changes nothing');
    rmSync(root, { recursive: true, force: true });
  });
}

test('answers are read the way a person types them: case, spaces, "remove from site", blank = NOT SURE', () => {
  assert.equal(normaliseAnswer(' ok '), 'OK');
  assert.equal(normaliseAnswer('Change'), 'CHANGE');
  assert.equal(normaliseAnswer('remove  from site'), 'REMOVE FROM SITE');
  assert.equal(normaliseAnswer(''), 'NOT SURE');
  assert.equal(normaliseAnswer('maybe'), null);
});
test('banned words and prices', () => {
  for (const w of ['cure', 'Cured', 'curing', 'reversal', 'reverse', 'diabetes-free', 'diabetes free', 'guaranteed', 'the best', 'No. 1', 'No 1']) assert.ok(bannedWord(w), w);
  for (const w of ['accurate', 'procure', 'bestow', 'Rest Road', 'Bypass Road']) assert.equal(bannedWord(w), null, w);
  assert.equal(parseRupees('₹1,400'), 1400); assert.equal(parseRupees('Rs 1400'), 1400); assert.equal(parseRupees('1400.50'), null); assert.equal(parseRupees('0'), null);
});

// ---------- the command: dry run vs --write ----------
test('dry run (the default) prints the table and writes NOTHING; --write applies', async () => {
  const root = makeRoot();
  const csv = sheet(realFacts, (f) => (f.id === 'programmes/diabetes-control:price' ? { a: 'CHANGE', v: '1250' } : f.id === 'news/techstory-2026-02-09:entry' ? { a: 'REMOVE FROM SITE' } : f.id === 'posts/hba1c:entry' ? { a: 'OK' } : {}));
  const file = path.join(root, 'filled.csv');
  writeFileSync(file, csv);
  const before = treeHash(root);
  const dry = cli([file, '--root', root, '--date', TODAY]);
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /DRY RUN/);
  assert.match(dry.out, /programmes\/diabetes-control:price\s+CHANGE\s+₹1,200 a month → 1250\s+yes/);
  assert.match(dry.out, /news\/techstory-2026-02-09:entry\s+REMOVE FROM SITE/);
  assert.match(dry.out, /1 confirmed, 1 changed, 1 removed, \d+ still not confirmed — live build will FAIL \(if applied\)/);
  assert.equal(treeHash(root), before, 'a dry run writes nothing');
  const real = cli([file, '--root', root, '--write', '--date', TODAY]);
  assert.equal(real.code, 0, real.out);
  assert.match(real.out, /APPLYING/);
  assert.match(real.out, /1 confirmed, 1 changed, 1 removed, \d+ still not confirmed — live build will FAIL$/m);
  assert.notEqual(treeHash(root), before);
  assert.equal(JSON.parse(readFileSync(path.join(root, 'src/content/programmes/diabetes-control.json'), 'utf8')).pricePerMonth.rupees, 1250);
  rmSync(root, { recursive: true, force: true });
});

test('the command never commits and never touches git', () => {
  const src = readFileSync(path.join(REPO, 'scripts/facts-apply.ts'), 'utf8') + readFileSync(path.join(REPO, 'scripts/facts-io.ts'), 'utf8');
  assert.doesNotMatch(src, /child_process|git (add|commit|push)|execSync|spawn/);
});

// ---------- the guard ----------
test('the guard passes the sheet\'s facts only when every one is OK / CHANGE / REMOVE FROM SITE', async () => {
  // 1. everything answered: no sheet problem is left
  const a = makeRoot();
  const csvA = sheet(realFacts, allOk);
  const planA = planAnswers((await readFacts(a)).facts, rowsOf(csvA), TODAY);
  assert.deepEqual(planA.errors, []);
  applySteps(a, planA.steps, TODAY);
  assert.deepEqual(await sheetProblems(a), []);
  assert.equal(openFacts((await readFacts(a)).facts).length, 0);

  // 2. everything NOT SURE (or blank): every problem is still there
  const b = makeRoot();
  const before = (await sheetProblems(b)).length;
  const planB = planAnswers((await readFacts(b)).facts, rowsOf(sheet(realFacts, () => ({ a: 'NOT SURE' }))), TODAY);
  applySteps(b, planB.steps, TODAY);
  assert.equal((await sheetProblems(b)).length, before);
  assert.equal(before, 79);

  // 3. one fact NOT SURE: exactly that fact's problems stay
  const c = makeRoot();
  const planC = planAnswers((await readFacts(c)).facts, rowsOf(sheet(realFacts, (f) => (f.id === 'clinics/kondotty:address' ? { a: 'NOT SURE' } : allOk(f)))), TODAY);
  applySteps(c, planC.steps, TODAY);
  const left = await sheetProblems(c);
  assert.equal(left.length, 2, left.join('\n'));
  assert.ok(left.every((p) => p.startsWith('clinics/kondotty:')));

  // 4. everything that can be removed is removed, the rest OK: no problem is left, and a removed item no longer counts
  const d = makeRoot();
  const planD = planAnswers((await readFacts(d)).facts, rowsOf(sheet(realFacts, (f) => (f.canRemove && f.kind !== 'site' && !/^(programmes\/diabetes-control|news\/techstory|posts\/hba1c)/.test(f.id) ? { a: 'REMOVE FROM SITE' } : allOk(f)))), TODAY);
  assert.deepEqual(planD.errors, []);
  applySteps(d, planD.steps, TODAY);
  assert.deepEqual(await sheetProblems(d), []);
  for (const r of [a, b, c, d]) rmSync(r, { recursive: true, force: true });
});

test('a removed company fact stops blocking, and it stays hidden', async () => {
  const root = makeRoot();
  const planR = planAnswers((await readFacts(root)).facts, rowsOf(sheet(realFacts, (f) => (f.kind === 'site' ? { a: 'REMOVE FROM SITE' } : {}))), TODAY);
  applySteps(root, planR.steps, TODAY);
  const p = await sheetProblems(root);
  assert.ok(!p.some((x) => x.startsWith('site:')), p.filter((x) => x.startsWith('site:')).join('\n'));
  const removedLine = readFileSync(path.join(root, 'src/data/site.ts'), 'utf8').match(/^  removed: \[(.*)\] as readonly string\[\],$/m)?.[1] ?? '';
  for (const k of ['cin', 'gstin', 'courtsCity', 'refunds.refundWorkingDays', 'delivery.charges']) assert.ok(removedLine.includes(`'${k}'`), k);
  rmSync(root, { recursive: true, force: true });
});

test('the draft claims and the patient count are never touched', async () => {
  const claimIds = realFacts.filter((f) => /^claims|patient/i.test(f.id) || /patient/i.test(f.key ?? ''));
  assert.deepEqual(claimIds.map((f) => f.id), [], 'no fact on the sheet is a claim');
  const root = makeRoot();
  const planAll = planAnswers((await readFacts(root)).facts, rowsOf(sheet(realFacts, allOk)), TODAY);
  applySteps(root, planAll.steps, TODAY);
  const site = readFileSync(path.join(root, 'src/data/site.ts'), 'utf8');
  assert.match(site, /patients: \{ text: '60,000\+', verified: false \}/, 'the patient count keeps its own approval path');
  assert.ok(!existsSync(path.join(root, 'src/data/gated-claims.ts')));
  assert.equal(createHash('sha256').update(readFileSync(path.join(REPO, 'src/data/gated-claims.ts'))).digest('hex').length, 64);
  rmSync(root, { recursive: true, force: true });
});

// ---------- removed items ----------
test('removed items are left out: kept(), clinicKept(), packageKept(), visibleData()', () => {
  assert.equal(gone({ removed: ['entry'] }), true);
  assert.equal(gone({ removed: ['address'] }), false);
  assert.equal(gone({ removed: ['address'] }, 'address'), true);
  assert.deepEqual(kept([{ id: 1 }, { id: 2, removed: ['entry'] }, { id: 3, removed: [] }]).map((x) => x.id), [1, 3]);
  assert.deepEqual(clinicKept({ address: 'A', mapsUrl: 'https://x', removed: ['address', 'map'] }), { address: '', mapsUrl: undefined, removed: ['address', 'map'] });
  assert.equal(packageKept({ separatePrice: { rupees: 1 }, removed: ['separatePrice'] }).separatePrice, undefined);
  const v = visibleData({ clinics: [{ removed: ['entry'] }, {}], programmes: [], packages: [], news: [{ removed: ['entry'] }], posts: [{}, { removed: ['entry'] }] });
  assert.equal(v.clinics.length, 1); assert.equal(v.news.length, 0); assert.equal(v.posts?.length, 1);
});

test('the real data was not changed by any of this', async () => {
  assert.equal(treeHash(path.join(REPO, 'src/content')) + treeHash(path.join(REPO, 'src/data')), realBefore);
  const out = execFileSync('git', ['status', '--short', 'src/content'], { cwd: REPO, encoding: 'utf8' });
  assert.equal(out.trim(), '', 'git status of src/content is clean');
});

// ---------- FIX-2 follow-up 3, Task 13: the summary counts what the live build counts ----------
test('summary: with every fact filled nothing is left: the 2 live legal pages equal their source (Task 12), GLP-1 rows (page OFF) are not counted, the patient count follows its claim', () => {
  const root = makeRoot();
  const file = path.join(root, 'filled.csv');
  writeFileSync(file, sheet(realFacts, allOk));
  const dry = cli([file, '--root', root, '--date', TODAY]);
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /0 still not confirmed — live build will PASS \(if applied\)/);
  assert.match(dry.out, /the live build still has 0 problem\(s\): 0 on this sheet, 0 draft claims \(own approval\), 0 legal pages \(lawyer's review\), 0 patient count \(a claim\)/);
  rmSync(root, { recursive: true, force: true });
});
