// Reads the fact data from a project folder (default: this repo) and applies Jithin's answers to it (FIX-2 Task 8).
// Everything goes through `--root <dir>` so tests work on a COPY and never touch the real data.
//   readFacts(root)                  → every fact (open or not), straight from src/content, src/data/site.ts, src/data/videos.ts
//   planAnswers(facts, rows, today)  → { errors, steps }: nothing is written; errors name the row id and the fix
//   applySteps(root, steps)          → writes the changed files
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { buildFacts, normaliseAnswer, bannedWord, parseRupees, YOUTUBE_ID, looksLikePhone, ANSWERS } from '../src/lib/facts.ts';
import type { Fact, Answer, SiteFacts, VideoRow } from '../src/lib/facts.ts';
import { placeMapUrl } from '../src/lib/format.ts';

export interface SheetRow { row: number; id: string; answer: string; value: string }
export type Step =
  | { id: string; fact: Fact; answer: Answer; value: string; old: string; next: string; confirmed: boolean; resolved: 'confirmed' | 'changed' | 'removed' | 'noop' }
  | { id: string; fact: Fact; answer: 'NOT SURE'; value: ''; old: string; next: string; confirmed: false; resolved: 'unsure' };

const ADDRESS_ENGLISH = /[ഀ-ൿ]/;

// ---------- reading ----------
export async function readFacts(root: string): Promise<{ facts: Fact[] }> {
  const { errors, data } = validateData(loadDir(path.join(root, 'src/content')));
  if (errors.length) throw new Error(`data check FAILED in ${root}:\n  ${errors.join('\n  ')}`);
  const bust = `?t=${Date.now()}`;
  const siteMod = await import(pathToFileURL(path.join(root, 'src/data/site.ts')).href + bust);
  const videoMod = await import(pathToFileURL(path.join(root, 'src/data/videos.ts')).href + bust);
  const site = siteMod.site as SiteFacts;
  const shownIds: string[] = [...videoMod.videoSets.home.main, ...videoMod.videoSets.home.shorts, ...videoMod.videoSets.metabolicCheck];
  // removed videos drop out of videoSets, so list every video the pages could show (removed or not) from the video list itself
  const allIds = new Set<string>([...shownIds, ...(videoMod.videos as VideoRow[]).filter((v) => v.removed).map((v) => v.id)]);
  const videos = (videoMod.videos as VideoRow[]).filter((v) => allIds.has(v.id));
  return { facts: buildFacts({ clinics: data.clinics, programmes: data.programmes, packages: data.packages, news: data.news, posts: data.posts, backers: data.backers, site, videos }) };
}

// ---------- planning (no files are written) ----------
function checkText(fact: Fact, v: string): string | null {
  if (/[<>]/.test(v)) return 'it has < or >: plain words only';
  if (/[\r\n]/.test(v)) return 'it has a line break: one line only';
  const bad = bannedWord(v);
  if (bad) return `it has the word "${bad}" — not allowed on the site (cure, reversal, diabetes-free, guaranteed, best, No. 1)`;
  if (fact.kind !== 'programme-price' && fact.kind !== 'package-price' && fact.kind !== 'package-separate' && fact.key !== 'grievanceContact' && looksLikePhone(v)) return 'it looks like a phone number — no staff phone numbers on the site';
  return null;
}

export function planAnswers(facts: Fact[], rows: SheetRow[], today: string): { errors: string[]; steps: Step[] } {
  const errors: string[] = [];
  const byId = new Map(facts.map((f) => [f.id, f]));
  const seen = new Map<string, number>();
  const steps: Step[] = [];
  for (const r of rows) {
    const where = `row ${r.row} (${r.id || 'no id'})`;
    if (!r.id) { errors.push(`${where}: the id is empty — do not change the id column`); continue; }
    const fact = byId.get(r.id);
    if (!fact) { errors.push(`${where}: unknown id "${r.id}" — the id column must stay as sent; remove nothing, retype nothing`); continue; }
    if (seen.has(r.id)) { errors.push(`${where}: the id appears twice (also row ${seen.get(r.id)}) — keep one row per id`); continue; }
    seen.set(r.id, r.row);
    const answer = normaliseAnswer(r.answer);
    if (!answer) { errors.push(`${where}: the answer "${r.answer}" is not allowed — use OK, CHANGE, REMOVE FROM SITE or NOT SURE`); continue; }
    const value = r.value.trim();
    if (answer === 'NOT SURE') { steps.push({ id: fact.id, fact, answer, value: '', old: fact.value, next: fact.value, confirmed: false, resolved: 'unsure' }); continue; }
    if (answer === 'OK') {
      if (value) { errors.push(`${where}: answer OK but CORRECT_VALUE is filled — did you mean CHANGE? Clear CORRECT_VALUE, or answer CHANGE`); continue; }
      if (fact.kind === 'site') { errors.push(`${where}: nothing to confirm yet (the fact is not given) — answer CHANGE with the value, or REMOVE FROM SITE`); continue; }
      if (fact.kind === 'clinic-address' && fact.value.startsWith('(none')) { errors.push(`${where}: there is no address yet to say OK to — answer CHANGE and write the address`); continue; }
      if (fact.kind === 'clinic-map' && !placeMapUrl(fact.value)) { errors.push(`${where}: the current link is a search, not the clinic's place — answer CHANGE with the Google Maps place link`); continue; }
      steps.push({ id: fact.id, fact, answer, value: '', old: fact.open ? 'not confirmed' : 'confirmed', next: 'confirmed', confirmed: true, resolved: fact.open ? 'confirmed' : 'noop' });
      continue;
    }
    if (answer === 'REMOVE FROM SITE') {
      if (!fact.canRemove) { errors.push(`${where}: cannot be removed — ${fact.note || 'the site is built around it'}. Answer OK, CHANGE or NOT SURE`); continue; }
      if (value) { errors.push(`${where}: answer REMOVE FROM SITE but CORRECT_VALUE is filled — clear it, or answer CHANGE`); continue; }
      steps.push({ id: fact.id, fact, answer, value: '', old: fact.value, next: '(removed from the site)', confirmed: true, resolved: fact.removed ? 'noop' : 'removed' });
      continue;
    }
    // CHANGE
    if (!fact.canChange) { errors.push(`${where}: cannot be changed here — write the correction in NOTE and answer NOT SURE (or OK / REMOVE FROM SITE)`); continue; }
    if (!value) { errors.push(`${where}: answer CHANGE but CORRECT_VALUE is empty — write the right value, or answer OK`); continue; }
    const bad = checkText(fact, value);
    if (bad) { errors.push(`${where}: CORRECT_VALUE "${value}" is refused: ${bad}`); continue; }
    let next = value;
    if (fact.kind === 'programme-price' || fact.kind === 'package-price' || fact.kind === 'package-separate') {
      const n = parseRupees(value);
      if (n === null) { errors.push(`${where}: CORRECT_VALUE "${value}" is not a price — write whole rupees, e.g. 1400`); continue; }
      next = String(n);
    } else if (fact.kind === 'clinic-address') {
      if (ADDRESS_ENGLISH.test(value)) { errors.push(`${where}: the address must be in English (Malayalam goes in the sheet's own column)`); continue; }
      if (value.length < 5 || value.length > 200) { errors.push(`${where}: the address must be 5 to 200 characters`); continue; }
    } else if (fact.kind === 'clinic-map') {
      if (!/^https:\/\//.test(value) || !placeMapUrl(value)) { errors.push(`${where}: CORRECT_VALUE must be a Google Maps PLACE link (https://maps.app.goo.gl/… or https://www.google.com/maps/place/…), not a search`); continue; }
    } else if (fact.kind === 'video-id') {
      if (!YOUTUBE_ID.test(value)) { errors.push(`${where}: a YouTube id is 11 letters, digits, - or _ (the part after v= or youtu.be/)`); continue; }
    } else if (fact.kind === 'site') {
      if (value.length > 200) { errors.push(`${where}: CORRECT_VALUE is longer than 200 characters`); continue; }
      if (fact.key === 'grievanceContact' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { errors.push(`${where}: the grievance contact must be an email address (no phone numbers on the site)`); continue; }
    }
    steps.push({ id: fact.id, fact, answer, value: next, old: fact.value, next, confirmed: true, resolved: 'changed' });
  }
  // the site cannot lose ALL of its programmes, clinics, news items or blog posts (their pages and menus are built around them)
  for (const [kind, noun] of [['programme-entry', 'programmes'], ['clinic-entry', 'clinics'], ['news-entry', 'news items'], ['post-entry', 'blog posts']] as const) {
    const all = facts.filter((f) => f.kind === kind);
    const goneNow = (f: Fact) => f.removed || steps.some((s) => s.resolved === 'removed' && s.fact.file === f.file && ['programme-price', 'programme-entry', 'clinic-entry', 'news-entry', 'post-entry', 'post-signoff'].includes(s.fact.kind));
    if (all.length && all.every(goneNow)) errors.push(`${noun}: every one of the ${all.length} ${noun} is answered REMOVE FROM SITE — the site needs at least one; change one answer`);
  }
  // every open fact needs a row (a blank answer is NOT SURE, but the row must be there so nothing is dropped by mistake)
  for (const f of facts.filter((x) => x.open)) if (!seen.has(f.id)) errors.push(`missing row: ${f.id} (${f.what}) — the file must keep every row it was sent`);
  return { errors, steps };
}

// ---------- writing ----------
const jsonPath = (root: string, file: string) => path.join(root, 'src/content', `${file}.json`);

/** JSON in the file's own layout: JSON.stringify(…, 2) when the file already is in that layout, else only the top-level lines that change */
function editJson(file: string, edit: (o: Record<string, any>) => void): void {
  const text = readFileSync(file, 'utf8');
  const before = JSON.parse(text);
  const after = structuredClone(before);
  edit(after);
  const stable = JSON.stringify(before, null, 2) + '\n' === text;
  if (stable) { writeFileSync(file, JSON.stringify(after, null, 2) + '\n'); return; }
  let out = text;
  for (const key of Object.keys({ ...before, ...after })) {
    if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
    const line = `  ${JSON.stringify(key)}: ${JSON.stringify(after[key])}`;
    const re = new RegExp(`^  ${JSON.stringify(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: .*?(,?)$`, 'm');
    if (re.test(out) && after[key] !== undefined && typeof before[key] !== 'object') out = out.replace(re, (_m, comma) => `${line}${comma}`);
    else if (before[key] === undefined) out = out.replace(/^  "source":/m, `${line},\n  "source":`);
    else throw new Error(`${file}: cannot edit "${key}" in place — edit by hand`);
  }
  const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
  if (canon(JSON.parse(out)) !== canon(after)) throw new Error(`${file}: the in-place edit did not give the expected data — nothing written`);
  writeFileSync(file, out);
}

const sq = (v: string) => `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
function editSiteTs(file: string, key: string, value: string | null, removedAdd?: string): void {
  let t = readFileSync(file, 'utf8');
  if (removedAdd) {
    const m = t.match(/^(  removed: )\[([^\]]*)\]( as readonly string\[\],)$/m);
    if (!m) throw new Error('site.ts: the "removed" line is missing');
    const list = m[2].split(',').map((x) => x.trim()).filter(Boolean);
    if (!list.includes(sq(removedAdd))) list.push(sq(removedAdd));
    t = t.replace(m[0], `${m[1]}[${list.join(', ')}]${m[3]}`);
  } else if (value !== null) {
    const [a, b] = key.includes('.') ? key.split('.') : [key, ''];
    if (key === 'grievanceName' || key === 'grievanceContact') {
      const re = /^(  grievance: \{ name: )'((?:[^'\\]|\\.)*)'(, email: )'((?:[^'\\]|\\.)*)'(, phone: )'((?:[^'\\]|\\.)*)'( \},)$/m;
      if (!re.test(t)) throw new Error('site.ts: the "grievance" line is not in the expected shape');
      t = t.replace(re, (_m, p1, name, p3, email, p5, phone, p7) => (key === 'grievanceName' ? `${p1}${sq(value)}${p3}'${email}'${p5}'${phone}'${p7}` : `${p1}'${name}'${p3}${sq(value)}${p5}'${phone}'${p7}`));
    } else if (b) {
      const re = new RegExp(`(^  ${a}: \\{[^}\\n]*\\b${b}: )'((?:[^'\\\\]|\\\\.)*)'`, 'm');
      if (!re.test(t)) throw new Error(`site.ts: "${key}" is not in the expected shape`);
      t = t.replace(re, (_m, p1) => `${p1}${sq(value)}`);
    } else {
      const re = new RegExp(`(^  ${a}: )'((?:[^'\\\\]|\\\\.)*)'`, 'm');
      if (!re.test(t)) throw new Error(`site.ts: "${key}" is not in the expected shape`);
      t = t.replace(re, (_m, p1) => `${p1}${sq(value)}`);
    }
  }
  writeFileSync(file, t);
}

function editVideosTs(file: string, id: string, patch: { youtubeId?: string; verified?: boolean; audioChecked?: boolean; removed?: boolean }): void {
  let t = readFileSync(file, 'utf8');
  const short = new RegExp(`short\\('${id}', '([^']*)', '((?:[^'\\\\]|\\\\.)*)'(?:, (\\{[^}]*\\}))?\\)`);
  const m = t.match(short);
  if (m) {
    const state: Record<string, boolean> = {};
    for (const [, k, v] of (m[3] ?? '').matchAll(/(\w+): (true|false)/g)) state[k] = v === 'true';
    for (const k of ['verified', 'audioChecked', 'removed'] as const) if (patch[k] !== undefined) state[k] = patch[k]!;
    const body = ['verified', 'audioChecked', 'removed'].filter((k) => state[k] !== undefined).map((k) => `${k}: ${state[k]}`).join(', ');
    t = t.replace(short, `short('${id}', '${patch.youtubeId ?? m[1]}', '${m[2]}'${body ? `, { ${body} }` : ''})`);
  } else {
    const block = new RegExp(`(id: '${id}', youtubeId: ')([^']*)('[\\s\\S]*?verified: )(true|false)(, audioChecked: )(true|false)(,)`);
    if (!block.test(t)) throw new Error(`videos.ts: video "${id}" is not in the expected shape`);
    t = t.replace(block, (_m, a, yt, c, v, e, au, g) => `${a}${patch.youtubeId ?? yt}${c}${patch.verified ?? v}${e}${patch.audioChecked ?? au}${g}`);
    if (patch.removed) t = t.replace(new RegExp(`(id: '${id}', youtubeId: '[^']*')`), `$1, removed: true`);
  }
  writeFileSync(file, t);
}

export function applySteps(root: string, steps: Step[], today: string): void {
  const stamp = `Jithin, confirm sheet, ${today}`;
  for (const s of steps) {
    if (s.resolved === 'unsure' || s.resolved === 'noop') continue;
    const f = s.fact;
    const [coll, slug] = f.file.split('/');
    const remove = s.answer === 'REMOVE FROM SITE';
    switch (f.kind) {
      case 'clinic-entry': case 'programme-entry': case 'news-entry': case 'post-entry': case 'backer-entry':
        editJson(jsonPath(root, f.file), (o) => { if (remove) o.removed = [...new Set([...(o.removed ?? []), 'entry'])]; else o.verified = true; });
        break;
      case 'clinic-address':
        editJson(jsonPath(root, f.file), (o) => {
          if (remove) { o.removed = [...new Set([...(o.removed ?? []), 'address'])]; return; }
          if (s.answer === 'CHANGE') { o.address = s.value; o.addressSource = stamp; }
          o.addressVerified = true;
          if (o.confirm) { o.confirm = o.confirm.filter((n: string) => !/address/i.test(n)); if (!o.confirm.length) delete o.confirm; }
        });
        break;
      case 'clinic-map':
        editJson(jsonPath(root, f.file), (o) => {
          if (remove) { o.removed = [...new Set([...(o.removed ?? []), 'map'])]; return; }
          if (s.answer === 'CHANGE') o.mapsUrl = s.value;
          o.mapsVerified = true;
        });
        break;
      case 'programme-price':
        editJson(jsonPath(root, f.file), (o) => { if (remove) o.removed = [...new Set([...(o.removed ?? []), 'entry'])]; else { if (s.answer === 'CHANGE') o.pricePerMonth.rupees = Number(s.value); o.pricePerMonth.verified = true; } });
        break;
      case 'package-entry':
        editJson(jsonPath(root, f.file), (o) => { o.verified = true; });
        break;
      case 'package-price':
        editJson(jsonPath(root, f.file), (o) => { if (s.answer === 'CHANGE') o.price.rupees = Number(s.value); o.price.verified = true; });
        break;
      case 'package-separate':
        editJson(jsonPath(root, f.file), (o) => { if (remove) o.removed = [...new Set([...(o.removed ?? []), 'separatePrice'])]; else { if (s.answer === 'CHANGE') o.separatePrice.rupees = Number(s.value); o.separatePrice.verified = true; } });
        break;
      case 'post-signoff':
        editJson(jsonPath(root, f.file), (o) => { if (remove) o.removed = [...new Set([...(o.removed ?? []), 'entry'])]; else o.signedOff = true; });
        break;
      case 'backer-logo':
        editJson(jsonPath(root, f.file), (o) => { if (remove) o.removed = [...new Set([...(o.removed ?? []), 'entry'])]; else delete o.confirm; });
        break;
      case 'video-id':
        editVideosTs(path.join(root, 'src/data/videos.ts'), slug, remove ? { removed: true } : { ...(s.answer === 'CHANGE' ? { youtubeId: s.value } : {}), verified: true });
        break;
      case 'video-audio':
        editVideosTs(path.join(root, 'src/data/videos.ts'), slug, remove ? { removed: true } : { audioChecked: true });
        break;
      case 'site':
        if (remove) editSiteTs(path.join(root, 'src/data/site.ts'), f.key!, null, f.key);
        else editSiteTs(path.join(root, 'src/data/site.ts'), f.key!, s.value);
        break;
      default:
        throw new Error(`unhandled fact kind ${f.kind} (${coll})`);
    }
  }
}

export function writeSheet(root: string, csv: string): string {
  const dir = path.join(root, 'docs/confirm');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'facts-to-confirm.csv');
  writeFileSync(file, csv);
  return file;
}

export { ANSWERS };
