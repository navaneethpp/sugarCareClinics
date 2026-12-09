// CARD-DEPTH (9 Dec 2026): the `cardDepth` switch — a soft top tint (purple 6 %, top 25 %) and a soft two-layer shadow on the
// IN cards, for Jithin to judge on a preview. CLAUDE.md bans gradients and heavy shadows, so: OFF in src/data/flags.ts, and
// PREVIEW_CARD_DEPTH=1 turns it ON for a PREVIEW build only (same guards as PREVIEW_HOME_INTERACTIVE).
// Breaks it catches: the switch committed ON; an unknown value silently ignored; the preview variable accepted on a Vercel
// production build, on a non-preview Vercel build or on a live build; a preview build written into dist/ on the laptop.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { flags } from '../src/data/flags.ts';
import { cardDepthSwitch, cardDepthOutDir } from '../src/lib/switches.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';

test('cardDepth: the switch is committed OFF', () => {
  assert.equal(flags.cardDepth, false);
});

test('PREVIEW_CARD_DEPTH: "1" turns it ON for a preview build; unset, "" or "0" leaves it OFF; any other value is refused', () => {
  assert.deepEqual(cardDepthSwitch({}), { on: false, preview: false, problems: [] });
  assert.deepEqual(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '0' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '1' }), { on: true, preview: true, problems: [] });
  assert.deepEqual(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '1', VERCEL: '1', VERCEL_ENV: 'preview' }), { on: true, preview: true, problems: [] });
  for (const bad of ['true', 'yes', 'on', ' 1']) {
    const r = cardDepthSwitch({ PREVIEW_CARD_DEPTH: bad });
    assert.equal(r.on, false, bad);
    assert.match(r.problems.join('\n'), /PREVIEW_CARD_DEPTH must be "1" or empty/, bad);
  }
});

test('PREVIEW_CARD_DEPTH=1 on a Vercel PRODUCTION build is refused; on Vercel only VERCEL_ENV=preview is accepted', () => {
  assert.match(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '1', VERCEL: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_CARD_DEPTH=1 on a Vercel production build/);
  assert.match(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_CARD_DEPTH=1 on a Vercel production build/);
  for (const env of ['development', '', undefined]) {
    assert.match(cardDepthSwitch({ PREVIEW_CARD_DEPTH: '1', VERCEL: '1', VERCEL_ENV: env }).problems.join('\n'), /PREVIEW_CARD_DEPTH=1 works on Vercel only for a Preview deployment/, String(env));
  }
  assert.deepEqual(cardDepthSwitch({ VERCEL: '1', VERCEL_ENV: 'production' }).problems, []);
});

test('the committed flag ON (no preview variable) is ON but not a preview', () => {
  assert.deepEqual(cardDepthSwitch({}, true), { on: true, preview: false, problems: [] });
});

test('output folder: dist-card-depth/ on the laptop, never dist/; the normal folder only on a Vercel Preview deployment', () => {
  assert.deepEqual(cardDepthOutDir({}, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(cardDepthOutDir({ PREVIEW_CARD_DEPTH: '1' }, './dist'), { dir: './dist-card-depth', problems: [] });
  assert.deepEqual(cardDepthOutDir({ PREVIEW_CARD_DEPTH: '1', SC_OUT_DIR: './dist-x' }, './dist-x'), { dir: './dist-x', problems: [] });
  assert.deepEqual(cardDepthOutDir({ PREVIEW_CARD_DEPTH: '1', VERCEL: '1', VERCEL_ENV: 'preview' }, './dist'), { dir: './dist', problems: [] });
  // with the home-interactive preview too, its own folder is kept (never dist)
  assert.deepEqual(cardDepthOutDir({ PREVIEW_CARD_DEPTH: '1', PREVIEW_HOME_INTERACTIVE: '1' }, './dist-home-interactive'), { dir: './dist-home-interactive', problems: [] });
  for (const d of ['./dist', 'dist', '/x/dist/', './dist/.', './x/../dist', path.join(process.cwd(), 'dist')]) {
    const r = cardDepthOutDir({ PREVIEW_CARD_DEPTH: '1', SC_OUT_DIR: d }, d);
    assert.match(r.problems.join('\n'), /never into dist/, d);
  }
});

// go-live guard
const fixture = () => structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data);
const site = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true }, patients: { text: '', verified: true }, courtsCity: 'X', analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' }, delivery: { areas: 'X', time: 'X', charges: 'X' },
} as any;

test('go-live: PREVIEW_CARD_DEPTH=1 is never allowed in a live build', () => {
  const p = goLiveProblems(fixture(), site, { cardDepth: { on: true, preview: true } });
  assert.ok(p.includes('PREVIEW_CARD_DEPTH=1 turns the cardDepth switch on — preview builds only, never live'), p.join('\n'));
  const off = goLiveProblems(fixture(), site, { cardDepth: { on: false, preview: false } });
  assert.ok(!off.some((l) => /cardDepth|CARD_DEPTH/.test(l)), off.join('\n'));
});

test('go-live: the switch ON (even committed ON) blocks a live build until Jithin\'s exception to the brand rule is recorded', () => {
  const p = goLiveProblems(fixture(), site, { cardDepth: { on: true, preview: false } });
  assert.ok(p.some((l) => /^cardDepth: Jithin's decision not recorded — decision-card-depth /.test(l)), p.join('\n'));
});
