// FIX-2 Task 1 on a REAL build (node:test, ~20 s each). Builds into temp folders (SC_OUT_DIR), never dist/.
//  - PUBLIC_SITE_LIVE=true + SHOW_DRAFT_CLAIMS=1: the build FAILS and prints which claims are not approved.
//  - SHOW_DRAFT_CLAIMS=1 alone: builds, but never into a folder called dist (the real site's folder).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASTRO = path.join(ROOT, 'node_modules/.bin/astro');

function build(env, outName) {
  const base = mkdtempSync(path.join(tmpdir(), 'sc-draft-'));
  const out = path.join(base, outName);
  mkdirSync(base, { recursive: true });
  const r = spawnSync(ASTRO, ['build'], {
    cwd: ROOT, encoding: 'utf8', timeout: 180_000,
    env: { ...process.env, PUBLIC_SITE_LIVE: '', SHOW_DRAFT_CLAIMS: '', PREVIEW_ALL_PEOPLE: '', INCLUDE_GALLERY: '', TEST_TRACKING: '', TEST_SWITCHES: '', ...env, SC_OUT_DIR: out },
  });
  return { ...r, base, out, text: `${r.stdout}\n${r.stderr}` };
}

test('PUBLIC_SITE_LIVE=true with SHOW_DRAFT_CLAIMS=1: the build FAILS and lists the unapproved claims', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', SHOW_DRAFT_CLAIMS: '1' }, 'out-live-draft');
  try {
    assert.notEqual(r.status, 0, 'a live build with draft claims must fail');
    assert.match(r.text, /cannot be combined with SHOW_DRAFT_CLAIMS=1/);
    assert.match(r.text, /draft claim not approved: heroPatients — "60,000\+ patients in Kerala"/);
    assert.match(r.text, /draft claim not approved: cureWarning — "Be careful of any product that promises to cure diabetes/);
    assert.match(r.text, /draft claim not approved: hba1cLow — "Below 5\.7% — usual range"/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no page was written');
  } finally { rmSync(r.base, { recursive: true, force: true }); }
});

test('SHOW_DRAFT_CLAIMS=1 alone: builds, and the draft claims are in it', () => {
  const r = build({ SHOW_DRAFT_CLAIMS: '1' }, 'dist-draft');
  try {
    assert.equal(r.status, 0, r.text.slice(-1500));
    assert.match(readFileSync(path.join(r.out, 'index.html'), 'utf8'), /promises to cure diabetes/);
    assert.match(r.text, /SHOW_DRAFT_CLAIMS=1/);
  } finally { rmSync(r.base, { recursive: true, force: true }); }
});

test('SHOW_DRAFT_CLAIMS=1 refuses to write into a folder called "dist" (the real site folder)', () => {
  const r = build({ SHOW_DRAFT_CLAIMS: '1' }, 'dist');
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /SHOW_DRAFT_CLAIMS=1 .*never into dist/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false);
  } finally { rmSync(r.base, { recursive: true, force: true }); }
});

test('a normal build (no switch) has no draft claim and says so', () => {
  const r = build({}, 'out-normal');
  try {
    assert.equal(r.status, 0, r.text.slice(-1500));
    const home = readFileSync(path.join(r.out, 'index.html'), 'utf8');
    assert.doesNotMatch(home, /promises to cure|60,000/);
  } finally { rmSync(r.base, { recursive: true, force: true }); }
});
