// CARD-DEPTH follow-up 1 (9 Dec 2026): the `pageGradient` switch — a slowly drifting purple + orange background behind every page,
// solid white cards, for Jithin to judge on a preview. CLAUDE.md bans gradients and orange backgrounds, so: OFF in src/data/flags.ts,
// and PREVIEW_PAGE_GRADIENT=1 turns it ON for a PREVIEW build only (same guards as PREVIEW_CARD_DEPTH), independent of the other two.
// Breaks it catches: the switch committed ON; an unknown value silently ignored; the preview variable accepted on a Vercel production
// build, on a non-preview Vercel build or on a live build; a preview build written into dist/ on the laptop; one switch turning another on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { flags } from '../src/data/flags.ts';
import { pageGradientSwitch, pageGradientOutDir, cardDepthSwitch, homeInteractiveSwitch } from '../src/lib/switches.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';

test('pageGradient: the switch is committed OFF', () => {
  assert.equal(flags.pageGradient, false);
});

test('PREVIEW_PAGE_GRADIENT: "1" turns it ON for a preview build; unset, "" or "0" leaves it OFF; any other value is refused', () => {
  assert.deepEqual(pageGradientSwitch({}), { on: false, preview: false, problems: [] });
  assert.deepEqual(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '0' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '1' }), { on: true, preview: true, problems: [] });
  assert.deepEqual(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '1', VERCEL: '1', VERCEL_ENV: 'preview' }), { on: true, preview: true, problems: [] });
  for (const bad of ['true', 'yes', 'on', ' 1']) {
    const r = pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: bad });
    assert.equal(r.on, false, bad);
    assert.match(r.problems.join('\n'), /PREVIEW_PAGE_GRADIENT must be "1" or empty/, bad);
  }
});

test('PREVIEW_PAGE_GRADIENT=1 on a Vercel PRODUCTION build is refused; on Vercel only VERCEL_ENV=preview is accepted', () => {
  assert.match(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '1', VERCEL: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_PAGE_GRADIENT=1 on a Vercel production build/);
  assert.match(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_PAGE_GRADIENT=1 on a Vercel production build/);
  for (const env of ['development', '', undefined]) {
    assert.match(pageGradientSwitch({ PREVIEW_PAGE_GRADIENT: '1', VERCEL: '1', VERCEL_ENV: env }).problems.join('\n'), /PREVIEW_PAGE_GRADIENT=1 works on Vercel only for a Preview deployment/, String(env));
  }
  assert.deepEqual(pageGradientSwitch({ VERCEL: '1', VERCEL_ENV: 'production' }).problems, []);
});

test('the committed flag ON (no preview variable) is ON but not a preview', () => {
  assert.deepEqual(pageGradientSwitch({}, true), { on: true, preview: false, problems: [] });
});

test('independent: each preview variable turns on its own switch only', () => {
  assert.equal(pageGradientSwitch({ PREVIEW_CARD_DEPTH: '1', PREVIEW_HOME_INTERACTIVE: '1' }).on, false);
  assert.equal(cardDepthSwitch({ PREVIEW_PAGE_GRADIENT: '1' }).on, false);
  assert.equal(homeInteractiveSwitch({ PREVIEW_PAGE_GRADIENT: '1' }).on, false);
});

test('output folder: dist-page-gradient/ on the laptop, never dist/; another preview folder is kept; the normal folder only on a Vercel Preview', () => {
  assert.deepEqual(pageGradientOutDir({}, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1' }, './dist'), { dir: './dist-page-gradient', problems: [] });
  assert.deepEqual(pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1', SC_OUT_DIR: './dist-x' }, './dist-x'), { dir: './dist-x', problems: [] });
  assert.deepEqual(pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1', VERCEL: '1', VERCEL_ENV: 'preview' }, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1', PREVIEW_CARD_DEPTH: '1' }, './dist-card-depth'), { dir: './dist-card-depth', problems: [] });
  assert.deepEqual(pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1', PREVIEW_HOME_INTERACTIVE: '1' }, './dist-home-interactive'), { dir: './dist-home-interactive', problems: [] });
  for (const d of ['./dist', 'dist', '/x/dist/', './dist/.', './x/../dist', path.join(process.cwd(), 'dist')]) {
    const r = pageGradientOutDir({ PREVIEW_PAGE_GRADIENT: '1', SC_OUT_DIR: d }, d);
    assert.match(r.problems.join('\n'), /never into dist/, d);
  }
});

const fixture = () => structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data);
const site = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true }, patients: { text: '', verified: true }, courtsCity: 'X', analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' }, delivery: { areas: 'X', time: 'X', charges: 'X' },
} as any;

test('go-live: PREVIEW_PAGE_GRADIENT=1 is never allowed in a live build', () => {
  const p = goLiveProblems(fixture(), site, { pageGradient: { on: true, preview: true } });
  assert.ok(p.includes('PREVIEW_PAGE_GRADIENT=1 turns the pageGradient switch on — preview builds only, never live'), p.join('\n'));
  const off = goLiveProblems(fixture(), site, { pageGradient: { on: false, preview: false } });
  assert.ok(!off.some((l) => /pageGradient|PAGE_GRADIENT/.test(l)), off.join('\n'));
});

test('go-live: the switch ON (even committed ON) blocks a live build until Jithin\'s exception to the brand rules is recorded', () => {
  const p = goLiveProblems(fixture(), site, { pageGradient: { on: true, preview: false } });
  assert.ok(p.some((l) => /^pageGradient: Jithin's decision not recorded — decision-page-gradient /.test(l)), p.join('\n'));
});
