// HOME-INTERACTIVE (9 Dec 2026): the `homeInteractive` switch (plate photo, body map, two new WhatsApp cards on the home page).
// OFF in src/data/flags.ts. PREVIEW_HOME_INTERACTIVE=1 turns it ON for a PREVIEW build only (Vercel: the variable is set for the
// Preview environment only). Breaks it catches: the switch committed ON; an unknown value silently ignored; the preview variable
// accepted on a Vercel production build or on a live build; the draft words counted (or not counted) by the go-live guard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { flags } from '../src/data/flags.ts';
import { homeInteractiveSwitch, homeInteractiveOutDir } from '../src/lib/switches.ts';
import { HOME_INTERACTIVE_DECISIONS } from '../src/data/home-interactive-decisions.ts';
import { homeInteractive as hiCopy } from '../src/data/copy.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';

test('the switch is committed OFF', () => {
  assert.equal(flags.homeInteractive, false);
});

test('PREVIEW_HOME_INTERACTIVE: "1" turns it ON for a preview build; unset, "" or "0" leaves it OFF; any other value is refused', () => {
  assert.deepEqual(homeInteractiveSwitch({}), { on: false, preview: false, problems: [] });
  assert.deepEqual(homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '0' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '1' }), { on: true, preview: true, problems: [] });
  assert.deepEqual(homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '1', VERCEL_ENV: 'preview' }), { on: true, preview: true, problems: [] });
  for (const bad of ['true', 'yes', 'on', ' 1']) {
    const r = homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: bad });
    assert.equal(r.on, false, bad);
    assert.match(r.problems.join('\n'), /PREVIEW_HOME_INTERACTIVE must be "1" or empty/, bad);
  }
});

test('PREVIEW_HOME_INTERACTIVE=1 on a Vercel PRODUCTION build is refused (preview builds only)', () => {
  const r = homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '1', VERCEL_ENV: 'production' });
  assert.match(r.problems.join('\n'), /PREVIEW_HOME_INTERACTIVE=1 on a Vercel production build/);
  assert.deepEqual(homeInteractiveSwitch({ VERCEL_ENV: 'production' }).problems, []);
});

test('the committed flag ON (no preview variable) is ON but not a preview', () => {
  assert.deepEqual(homeInteractiveSwitch({}, true), { on: true, preview: false, problems: [] });
});

// go-live guard: a live build never takes the preview variable, and the draft rows count only while the switch is ON
const fixture = () => structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data);
const site = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true }, patients: { text: '', verified: true }, courtsCity: 'X', analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' }, delivery: { areas: 'X', time: 'X', charges: 'X' },
} as any;
const draftRow = { id: 'c-hitest', text: 'A draft line', approved: false, when: 'homeInteractive' };

test('go-live: PREVIEW_HOME_INTERACTIVE=1 is never allowed in a live build', () => {
  const p = goLiveProblems(fixture(), site, { homeInteractive: { on: true, preview: true } });
  assert.ok(p.includes('PREVIEW_HOME_INTERACTIVE=1 turns the homeInteractive switch on — preview builds only, never live'), p.join('\n'));
  const off = goLiveProblems(fixture(), site, { homeInteractive: { on: false, preview: false } });
  assert.ok(!off.some((l) => /PREVIEW_HOME_INTERACTIVE/.test(l)));
});

test('go-live: a homeInteractive draft row is not counted while the switch is OFF, and blocks a live build while it is ON', () => {
  const off = goLiveProblems(fixture(), site, { homeInteractive: { on: false, preview: false }, claims: [draftRow] });
  assert.ok(!off.some((l) => l.includes('A draft line')), off.join('\n'));
  const on = goLiveProblems(fixture(), site, { homeInteractive: { on: true, preview: false }, claims: [draftRow] });
  assert.ok(on.includes('claims: not approved — "A draft line" (id c-hitest)'), on.join('\n'));
});

// the claims check on the draft words: none may promise a cure or reversal, give a risk score or say a number about the visitor
test('the draft words: no cure / reversal / remission / diabetes-free / guarantee wording, no risk score, nothing about "your" numbers', async () => {
  const { HOME_INTERACTIVE_ROWS } = await import('../scripts/claims-to-review.mjs');
  const { TERMS } = await import('../scripts/compliance-scan.mjs');
  const { homeInteractive } = await import('../src/data/copy.ts');
  const words = [...HOME_INTERACTIVE_ROWS.map((r: { text: string }) => r.text), homeInteractive.plate.alt];
  const VISITOR = [/risk\s*score/i, /\byour (?:risk|score|result|reading|sugar|hba1c|level)s?\b/i, /\byou (?:have|are at)\b/i];
  const hits = words.flatMap((w: string) => [
    ...(TERMS as [string, RegExp][]).filter(([, re]) => re.test(w)).map(([l]) => `${l}: ${w}`),
    ...VISITOR.filter((re) => re.test(w)).map((re) => `${re}: ${w}`),
  ]);
  assert.deepEqual(hits, []);
});

// Review fix (9 Dec 2026, finding 2): on Vercel the variable works ONLY for a preview deployment (allow-list, not "not production"),
// and a preview build never writes into dist/ on the laptop. Breaks it catches: VERCEL_ENV=development or a stray VERCEL=1 accepted;
// SC_OUT_DIR=./dist with the variable building the ON page into the real site folder.
test('on Vercel, PREVIEW_HOME_INTERACTIVE=1 is accepted only when VERCEL_ENV is "preview"', () => {
  assert.deepEqual(homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '1', VERCEL: '1', VERCEL_ENV: 'preview' }).problems, []);
  for (const e of ['development', '', undefined]) {
    const r = homeInteractiveSwitch({ PREVIEW_HOME_INTERACTIVE: '1', VERCEL: '1', VERCEL_ENV: e });
    assert.match(r.problems.join('\n'), /on Vercel only for a Preview deployment/, String(e));
  }
  assert.deepEqual(homeInteractiveSwitch({ VERCEL: '1', VERCEL_ENV: 'development' }).problems, []);
});

test('the output folder: a local preview build goes to dist-home-interactive, never dist; on a Vercel preview it is the normal folder', () => {
  assert.deepEqual(homeInteractiveOutDir({ PREVIEW_HOME_INTERACTIVE: '1' }, './dist'), { dir: './dist-home-interactive', problems: [] });
  assert.deepEqual(homeInteractiveOutDir({ PREVIEW_HOME_INTERACTIVE: '1', VERCEL: '1', VERCEL_ENV: 'preview' }, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(homeInteractiveOutDir({ PREVIEW_HOME_INTERACTIVE: '1', SC_OUT_DIR: './tmp-x' }, './dist'), { dir: './tmp-x', problems: [] });
  assert.deepEqual(homeInteractiveOutDir({}, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(homeInteractiveOutDir({ SC_OUT_DIR: './dist' }, './dist'), { dir: './dist', problems: [] });
  for (const out of ['./dist', 'dist', '/somewhere/dist/']) {
    const r = homeInteractiveOutDir({ PREVIEW_HOME_INTERACTIVE: '1', SC_OUT_DIR: out }, './dist');
    assert.match(r.problems.join('\n'), /never into dist/, out);
  }
});

// Review fix (finding 5): Jithin's decisions (AI photo, shadow, Malayalam on the English page, the labels) block a live build while the
// switch is ON, like the draft rows. Breaks it catches: a decision skipped by the guard; a decision counted while the switch is OFF.
// follow-up 1 (9 Dec): + Dr. Rakesh's row for the Weight → Cholesterol link (added to the drawing so it matches the Weight line).
test('the homeInteractive decisions: four for Jithin and one for Dr. Rakesh, none approved yet, and the guard lists each one while the switch is ON', () => {
  assert.deepEqual(HOME_INTERACTIVE_DECISIONS.map((d) => [d.id, d.owner]), [
    ['image-plate-photo', 'Jithin'], ['decision-hi-shadow', 'Jithin'], ['decision-hi-malayalam-on-en', 'Jithin'], ['decision-hi-labels', 'Jithin'],
    ['decision-hi-wt-chol-link', 'Dr. Rakesh'],
  ]);
  const link = HOME_INTERACTIVE_DECISIONS.find((d) => d.id === 'decision-hi-wt-chol-link')!;
  assert.equal(link.en, 'Dr. Rakesh: confirm Weight -> Cholesterol link');
  for (const d of HOME_INTERACTIVE_DECISIONS) assert.equal(d.approved, false, d.id);
  const on = goLiveProblems(fixture(), site, { homeInteractive: { on: true, preview: false, decisions: HOME_INTERACTIVE_DECISIONS } });
  for (const d of HOME_INTERACTIVE_DECISIONS) assert.ok(on.includes(`homeInteractive: ${d.owner}'s decision not recorded — ${d.id} ("${d.en}")`), on.join('\n'));
  const off = goLiveProblems(fixture(), site, { homeInteractive: { on: false, preview: false, decisions: HOME_INTERACTIVE_DECISIONS } });
  assert.ok(!off.some((l) => l.includes("'s decision")), off.join('\n'));
  const ok = goLiveProblems(fixture(), site, { homeInteractive: { on: true, preview: false, decisions: [{ ...HOME_INTERACTIVE_DECISIONS[0], approved: true }] } });
  assert.ok(!ok.some((l) => l.includes("Jithin's decision")), ok.join('\n'));
});

// Review fix (finding 4): every new word is on the sign-off list. The labels a screen reader or the alt text reads (not shown as
// sentences) are one decision row for Jithin, each word set written out. Break it catches: a label added to copy.ts but not listed.
test('the labels row lists every label word: the plate alt, the portion and dot names, "Body map", the voice-note names and messages', () => {
  const row = HOME_INTERACTIVE_DECISIONS.find((d) => d.id === 'decision-hi-labels')!;
  const c = hiCopy;
  const words = [c.plate.alt, ...Object.values(c.plate.portions).map((p) => p.name), ...c.plate.labels, c.body.label, ...Object.values(c.body.dots).map((d) => d.name),
    c.chats.play(24), c.chats.play(18), c.chats.pause, c.chats.playing, c.chats.paused, c.chats.ended];
  for (const w of words) assert.ok(row.note.includes(w), `"${w}" missing from the labels row`);
});
