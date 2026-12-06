// Go-live guard on a REAL build (node:test, ~20 s). Builds into a temp folder (SC_OUT_DIR), never dist/.
// Breaks it catches: the guard not wired into astro build; a live build with demo (unverified) data
// finishing; the guard firing on normal hidden builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASTRO = path.join(ROOT, 'node_modules/.bin/astro');

function build(env) {
  const out = mkdtempSync(path.join(tmpdir(), 'sc-golive-'));
  const r = spawnSync(ASTRO, ['build'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, PUBLIC_SITE_LIVE: '', PREVIEW_ALL_PEOPLE: '', INCLUDE_GALLERY: '', ...env, SC_OUT_DIR: out },
    timeout: 120_000,
  });
  return { ...r, out, text: `${r.stdout}\n${r.stderr}` };
}

test('PUBLIC_SITE_LIVE=true with unverified demo data: the build FAILS and prints the list', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true' });
  try {
    assert.notEqual(r.status, 0, 'live build should fail');
    assert.match(r.text, /go-live check FAILED/);
    assert.match(r.text, /clinics\/kanjirathani: not verified/);
    assert.doesNotMatch(r.text, /clinics\/kanjirathani: to confirm/);
    // Saturday afternoon confirmed (Jithin, 4 Dec 10:42): Chemmad's only problem is the demo English address
    assert.doesNotMatch(r.text, /clinics\/chemmad: (?!address not verified \(demo-v16 \(30 Nov 2026\)\))/);
    // follow-up 4 Dec: English addresses from the demo are not verified; Kondotty sheet vs demo; Calicut/Tirur empty
    assert.match(r.text, /clinics\/chemmad: address not verified \(demo-v16 \(30 Nov 2026\)\)/);
    assert.match(r.text, /clinics\/kondotty: to confirm — address: sheet says 'near Relief Hospital', demo says 'Bypass Road'/);
    assert.match(r.text, /clinics\/calicut: address is empty/);
    assert.match(r.text, /clinics\/tirur: to confirm — English address missing/);
    assert.match(r.text, /clinics\/kanjirathani: map link is a search, not a place/); // the demo search link: Jithin gives the place link (Phase 6)
    // names: a warning printed before the failure list, never one of the problems
    assert.match(r.text, /go-live WARNING — 10 people's full names are not confirmed/);
    assert.match(r.text, /doctors\/sameena-mn: Dr\. Sameena M N — full name/);
    assert.doesNotMatch(r.text, /to confirm — full name/);
    assert.match(r.text, /packages\/metabolic-health-check: price not verified/);
    assert.match(r.text, /claims: not approved — "Remission and Early Management Programme"/);
    // Phase 3: legal pages, company facts, posts, backers, news
    assert.match(r.text, /legal\/privacy: Privacy policy not reviewed by the lawyer \(legalReviewed false\)/);
    assert.match(r.text, /site: CIN is empty/);
    assert.match(r.text, /site: GSTIN is empty/);
    assert.match(r.text, /site: registered office is empty/);
    assert.match(r.text, /site: grievance officer name is empty/);
    assert.match(r.text, /site: grievance officer email or phone is empty/);
    assert.match(r.text, /site: courts' city \(terms\) is empty/);
    assert.match(r.text, /site: refunds — medicine return days is empty/);
    assert.match(r.text, /site: delivery — areas is empty/);
    assert.match(r.text, /posts\/gulf-parents: not signed off by Dr\. Rakesh/);
    assert.match(r.text, /backers\/pedalstart: not verified/);
    assert.match(r.text, /backers\/pedalstart: to confirm — PedalStart OK to use logo \+ link — Jithin/);
    assert.doesNotMatch(r.text, /backers\/viren-shetty/); // hidden (no consent), so not a go-live problem
    assert.match(r.text, /news\/entrackr-2026-02-09: not verified/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('normal (hidden) build passes', () => {
  const r = build({});
  try {
    assert.equal(r.status, 0, r.text.slice(-2000));
    assert.equal(existsSync(path.join(r.out, 'index.html')), true);
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

// Phase 4: the guard on a real LIVE build with every switch forced on — test builds are refused, and each Phase 4 sign-off
// that is still false is named. (The logic is unit-tested in go-live.test.ts; this one catches a dropped option in astro.config.mjs.)
test('live build with the Phase 4 switches forced on: refused, every reason listed', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', TEST_TRACKING: '1', TEST_SWITCHES: 'malayalam,glp1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /TEST_TRACKING=1 forces the tracking switch on/);
    assert.match(r.text, /TEST_SWITCHES=malayalam,glp1 forces switches on/);
    assert.match(r.text, /legal\/cookies: Cookie policy not reviewed by the lawyer/);
    assert.match(r.text, /ml\/index: Malayalam text not signed off by a native reader/);
    assert.match(r.text, /ml\/our-story: Malayalam text not signed off by a native reader/);
    assert.match(r.text, /glp1: the GLP-1 page is not reviewed by the lawyer/);
    assert.match(r.text, /glp1: the GLP-1 page is not signed off by Dr\. Rakesh/);
    assert.match(r.text, /videos\/kerala-diabetes-capital: .*YouTube id not verified/);
    assert.match(r.text, /videos\/kerala-diabetes-capital: .*sound not checked/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('live build, the shipped switches (all OFF): no Phase 4 switch problem is listed (nothing to sign off for a page that is not built)', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true' });
  try {
    assert.notEqual(r.status, 0);
    assert.doesNotMatch(r.text, /glp1:|ml\/|TEST_TRACKING|TEST_SWITCHES|allow-list file/);
    assert.match(r.text, /legal\/cookies: Cookie policy not reviewed by the lawyer/); // the cookie policy page is always built
    assert.match(r.text, /videos\/kerala-diabetes-capital: /); // shown videos are always listed until checked
    assert.match(r.text, /claims: not approved — "This website has no forms, and it uses no cookies or tracking\."/); // FIX-1 task 6: the privacy row is still listed
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});
