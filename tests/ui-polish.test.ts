// UI-POLISH (10 Dec 2026): the `uiPolish` switch — nine visual edits (floating WhatsApp always visible, body-map photo, WhatsApp-look
// chat cards, card hover, clinic photos, plate cut-out, hero call block, arrow links, white footer logo) for Jithin to judge on a preview.
// Several break CLAUDE.md brand rules (an AI-made person, WhatsApp green, hover shadow), so: OFF in src/data/flags.ts, and
// PREVIEW_UI_POLISH=1 turns it ON for a PREVIEW build only — the same guards as PREVIEW_CARD_DEPTH / PREVIEW_PAGE_GRADIENT.
// Breaks it catches: the switch committed ON; an unknown value silently ignored; the preview variable accepted on a Vercel production
// build, on a non-preview Vercel build or on a live build; a preview build written into dist/ on the laptop; one switch turning another
// on; Jithin's decision not blocking a live build; a clinic card still showing the shared placeholder photo in a live build; a "real" photo
// that is only a copy of the placeholder counted as a photo; the test-only photo folder (SC_TEST_CLINIC_PHOTOS) accepted in a live build.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { flags } from '../src/data/flags.ts';
import { uiPolishSwitch, uiPolishOutDir, pageGradientSwitch, cardDepthSwitch, homeInteractiveSwitch } from '../src/lib/switches.ts';
import { clinicPhotos, clinicPhotoDir } from '../src/lib/clinic-photos.ts';
import { goLiveProblems } from '../src/lib/go-live.ts';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { UI_POLISH_DECISION } from '../src/data/ui-polish-decision.ts';

test('uiPolish: the switch is committed OFF', () => {
  assert.equal(flags.uiPolish, false);
});

test('PREVIEW_UI_POLISH: "1" turns it ON for a preview build; unset, "" or "0" leaves it OFF; any other value is refused', () => {
  assert.deepEqual(uiPolishSwitch({}), { on: false, preview: false, problems: [] });
  assert.deepEqual(uiPolishSwitch({ PREVIEW_UI_POLISH: '' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(uiPolishSwitch({ PREVIEW_UI_POLISH: '0' }), { on: false, preview: false, problems: [] });
  assert.deepEqual(uiPolishSwitch({ PREVIEW_UI_POLISH: '1' }), { on: true, preview: true, problems: [] });
  assert.deepEqual(uiPolishSwitch({ PREVIEW_UI_POLISH: '1', VERCEL: '1', VERCEL_ENV: 'preview' }), { on: true, preview: true, problems: [] });
  for (const bad of ['true', 'yes', '2', ' 1']) {
    const r = uiPolishSwitch({ PREVIEW_UI_POLISH: bad });
    assert.equal(r.on, false, bad);
    assert.match(r.problems.join('\n'), /PREVIEW_UI_POLISH must be "1" or empty/, bad);
  }
});

test('PREVIEW_UI_POLISH=1 on a Vercel PRODUCTION build is refused; on Vercel only VERCEL_ENV=preview is accepted', () => {
  assert.match(uiPolishSwitch({ PREVIEW_UI_POLISH: '1', VERCEL: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_UI_POLISH=1 on a Vercel production build/);
  assert.match(uiPolishSwitch({ PREVIEW_UI_POLISH: '1', VERCEL_ENV: 'production' }).problems.join('\n'), /PREVIEW_UI_POLISH=1 on a Vercel production build/);
  for (const env of ['development', '', undefined]) {
    assert.match(uiPolishSwitch({ PREVIEW_UI_POLISH: '1', VERCEL: '1', VERCEL_ENV: env }).problems.join('\n'), /PREVIEW_UI_POLISH=1 works on Vercel only for a Preview deployment/, String(env));
  }
  assert.deepEqual(uiPolishSwitch({ VERCEL: '1', VERCEL_ENV: 'production' }).problems, []);
});

test('the committed flag ON (no preview variable) is ON but not a preview', () => {
  assert.deepEqual(uiPolishSwitch({}, true), { on: true, preview: false, problems: [] });
});

test('independent: each preview variable turns on its own switch only', () => {
  assert.equal(uiPolishSwitch({ PREVIEW_CARD_DEPTH: '1', PREVIEW_HOME_INTERACTIVE: '1', PREVIEW_PAGE_GRADIENT: '1' }).on, false);
  assert.equal(pageGradientSwitch({ PREVIEW_UI_POLISH: '1' }).on, false);
  assert.equal(cardDepthSwitch({ PREVIEW_UI_POLISH: '1' }).on, false);
  assert.equal(homeInteractiveSwitch({ PREVIEW_UI_POLISH: '1' }).on, false);
});

test('output folder: dist-ui-polish/ on the laptop, never dist/; another preview folder is kept; the normal folder only on a Vercel Preview', () => {
  assert.deepEqual(uiPolishOutDir({}, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(uiPolishOutDir({ PREVIEW_UI_POLISH: '1' }, './dist'), { dir: './dist-ui-polish', problems: [] });
  assert.deepEqual(uiPolishOutDir({ PREVIEW_UI_POLISH: '1', SC_OUT_DIR: './dist-x' }, './dist-x'), { dir: './dist-x', problems: [] });
  assert.deepEqual(uiPolishOutDir({ PREVIEW_UI_POLISH: '1', VERCEL: '1', VERCEL_ENV: 'preview' }, './dist'), { dir: './dist', problems: [] });
  assert.deepEqual(uiPolishOutDir({ PREVIEW_UI_POLISH: '1', PREVIEW_HOME_INTERACTIVE: '1' }, './dist-home-interactive'), { dir: './dist-home-interactive', problems: [] });
  assert.deepEqual(uiPolishOutDir({ PREVIEW_UI_POLISH: '1', PREVIEW_PAGE_GRADIENT: '1' }, './dist-page-gradient'), { dir: './dist-page-gradient', problems: [] });
  for (const d of ['./dist', 'dist', '/x/dist/', './dist/.', './x/../dist', path.join(process.cwd(), 'dist')]) {
    const r = uiPolishOutDir({ PREVIEW_UI_POLISH: '1', SC_OUT_DIR: d }, d);
    assert.match(r.problems.join('\n'), /never into dist/, d);
  }
});

test('clinic photos: public/images/clinics/<slug>.webp is used when it exists, else none (the card shows the placeholder)', () => {
  const pub = mkdtempSync(path.join(tmpdir(), 'uip-'));
  mkdirSync(path.join(pub, 'images/clinics'), { recursive: true });
  writeFileSync(path.join(pub, 'images/clinics/tirur.webp'), 'x');
  writeFileSync(path.join(pub, 'images/clinics/Calicut.webp'), 'x'); // wrong case: not the slug
  assert.deepEqual(clinicPhotos(pub, ['tirur', 'calicut', 'edappal']), { tirur: '/images/clinics/tirur.webp', calicut: null, edappal: null });
  assert.deepEqual(clinicPhotos(path.join(pub, 'nope'), ['tirur']), { tirur: null });
});

test('clinic photos: a file that is byte-for-byte the shared placeholder is NOT a photo (the card keeps alt="", live stays blocked)', () => {
  const pub = mkdtempSync(path.join(tmpdir(), 'uip-'));
  mkdirSync(path.join(pub, 'images/clinics'), { recursive: true });
  const placeholder = Buffer.from('placeholder bytes');
  writeFileSync(path.join(pub, 'images/clinics/tirur.webp'), placeholder);
  writeFileSync(path.join(pub, 'images/clinics/edappal.webp'), 'a real photo');
  assert.deepEqual(clinicPhotos(pub, ['tirur', 'edappal'], placeholder), { tirur: null, edappal: '/images/clinics/edappal.webp' });
});

test('clinic photos: SC_TEST_CLINIC_PHOTOS (test builds only) reads the photos from another folder, so a test never writes into public/', () => {
  assert.deepEqual(clinicPhotoDir({}, './public'), { publicDir: './public', test: false });
  assert.deepEqual(clinicPhotoDir({ SC_TEST_CLINIC_PHOTOS: '' }, './public'), { publicDir: './public', test: false });
  assert.deepEqual(clinicPhotoDir({ SC_TEST_CLINIC_PHOTOS: '/tmp/x' }, './public'), { publicDir: '/tmp/x', test: true });
  const p = goLiveProblems(fixture(), site, { testClinicPhotos: true });
  assert.ok(p.includes('SC_TEST_CLINIC_PHOTOS is for test builds only, never live'), p.join('\n'));
  assert.ok(!goLiveProblems(fixture(), site, { testClinicPhotos: false }).some((l) => /SC_TEST_CLINIC_PHOTOS/.test(l)));
});

const fixture = () => structuredClone(validateData(loadDir(path.join(import.meta.dirname, 'fixtures/valid'))).data);
const site = {
  cin: 'X', gstin: 'X', registeredOffice: 'X', pharmacyLicence: 'X', grievance: { name: 'X', email: 'x@example.test', phone: '' },
  callHours: { text: '9 am to 5 pm', verified: true }, patients: { text: '', verified: true }, courtsCity: 'X', analyticsTool: '',
  refunds: { appointmentNoticeHours: '1', medicineReturnDays: '1', refundWorkingDays: '1' }, delivery: { areas: 'X', time: 'X', charges: 'X' },
} as any;
const approved = { ...UI_POLISH_DECISION, approved: true };

test('go-live: PREVIEW_UI_POLISH=1 is never allowed in a live build', () => {
  const p = goLiveProblems(fixture(), site, { uiPolish: { on: true, preview: true } });
  assert.ok(p.includes('PREVIEW_UI_POLISH=1 turns the uiPolish switch on — preview builds only, never live'), p.join('\n'));
  const off = goLiveProblems(fixture(), site, { uiPolish: { on: false, preview: false } });
  assert.ok(!off.some((l) => /uiPolish|UI_POLISH|clinic photo/.test(l)), off.join('\n'));
});

test('go-live: the switch ON (even committed ON) blocks a live build until Jithin\'s decision is recorded', () => {
  assert.equal(UI_POLISH_DECISION.id, 'decision-ui-polish');
  assert.equal(UI_POLISH_DECISION.owner, 'Jithin');
  assert.equal(UI_POLISH_DECISION.approved, false);
  const p = goLiveProblems(fixture(), site, { uiPolish: { on: true, preview: false } });
  assert.ok(p.some((l) => /^uiPolish: Jithin's decision not recorded — decision-ui-polish /.test(l)), p.join('\n'));
});

test('go-live: with the switch ON, every physical clinic still on the placeholder photo blocks a live build (online has none)', () => {
  const data = fixture();
  // the fixture has one physical clinic: a made-up second one so "one missing of several" is tested too
  const first = data.clinics.find((c: any) => c.type !== 'online');
  data.clinics.push({ ...structuredClone(first), slug: 'second-town' });
  const physical = data.clinics.filter((c: any) => c.type !== 'online').map((c: any) => c.slug);
  assert.ok(physical.length >= 2, 'two physical clinics');
  const none = goLiveProblems(data, site, { uiPolish: { on: true, preview: false, decision: approved, photos: [] } });
  for (const s of physical) assert.ok(none.includes(`clinic photo missing: ${s}`), `${s}\n${none.join('\n')}`);
  assert.ok(!none.some((l) => /clinic photo missing: .*online/.test(l)), none.join('\n'));
  const all = goLiveProblems(data, site, { uiPolish: { on: true, preview: false, decision: approved, photos: physical } });
  assert.ok(!all.some((l) => /clinic photo missing|uiPolish/.test(l)), all.join('\n'));
  const one = goLiveProblems(data, site, { uiPolish: { on: true, preview: false, decision: approved, photos: physical.slice(1) } });
  assert.deepEqual(one.filter((l) => /clinic photo missing/.test(l)), [`clinic photo missing: ${physical[0]}`]);
});
