// Go-live guard on a REAL build (node:test, ~20 s). Builds into a temp folder (SC_OUT_DIR), never dist/.
// Breaks it catches: the guard not wired into astro build; a live build with demo (unverified) data
// finishing; the guard firing on normal hidden builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, existsSync, rmSync, readFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ASTRO = path.join(ROOT, 'node_modules/.bin/astro');

function build(env, outName) {
  // outName: build into <temp>/<outName> (FIX-2: the draft build must refuse a folder called "dist"); r.out is then that folder
  const base = mkdtempSync(path.join(tmpdir(), 'sc-golive-'));
  const out = outName ? path.join(base, outName) : base;
  const r = spawnSync(ASTRO, ['build'], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, PUBLIC_SITE_LIVE: '', PREVIEW_ALL_PEOPLE: '', INCLUDE_GALLERY: '', SHOW_DRAFT_CLAIMS: '', PREVIEW_HOME_INTERACTIVE: '', PREVIEW_CARD_DEPTH: '', PREVIEW_PAGE_GRADIENT: '', PREVIEW_UI_POLISH: '', SC_TEST_CLINIC_PHOTOS: '', VERCEL_ENV: '', ...env, SC_OUT_DIR: out },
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
    // follow-up 4 (Jithin, 8 Dec 17:29): the last four names confirmed → no name warning at all
    assert.doesNotMatch(r.text, /go-live WARNING/);
    assert.doesNotMatch(r.text, /doctors\/(ameena-ok|fiyas-jasim-pk|sameena-mn)|dietitians\/(mariyam|shabna)/);
    assert.doesNotMatch(r.text, /to confirm — full name/);
    assert.match(r.text, /packages\/metabolic-health-check: price not verified/);
    // FIX-2 follow-up 2 (Jithin, 8 Dec): every shown claim row carries an approval record, so the claims step passes; the facts still fail the build
    assert.doesNotMatch(r.text, /claims: not approved/);
    // Phase 3: legal pages, company facts, posts, backers, news
    assert.doesNotMatch(r.text, /legal\//); // Task 12 (8 Dec): Privacy and Terms are the live text, recorded as reviewed by decision; the guard checks their words against docs/legal-source instead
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
    assert.doesNotMatch(r.text, /legal\/cookies/); // Task 9b: the cookie policy has no live version, so it is not in the legal review list
    assert.doesNotMatch(r.text, /legal\//); // Task 12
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
    assert.doesNotMatch(r.text, /legal\/(cookies|refunds|shipping|disclaimer|ai-use|grievance|accessibility)/); // Task 9b: pages with no live version are not part of the legal review list
    assert.doesNotMatch(r.text, /legal\//); // Task 12: no legal line while the two pages equal their source
    assert.match(r.text, /videos\/kerala-diabetes-capital: /); // shown videos are always listed until checked
    assert.doesNotMatch(r.text, /claims: not approved/); // the privacy row is approved too (go-live decision 8 Dec); GLP-1 rows are not shown while the switch is OFF
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

// FIX-2 Task 1 (draft claims) on REAL builds. They live in this file, not their own, so no two astro builds run at once in the
// same repo (node:test runs files in parallel; the content cache is shared).
test('PUBLIC_SITE_LIVE=true with SHOW_DRAFT_CLAIMS=1: the build FAILS and lists the unapproved claims', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', SHOW_DRAFT_CLAIMS: '1' }, 'out-live-draft');
  try {
    assert.notEqual(r.status, 0, 'a live build with draft claims must fail');
    assert.match(r.text, /cannot be combined with SHOW_DRAFT_CLAIMS=1/);
    // all six gated claims carry Jithin's record now (8 Dec): none is listed as open, and the message says so (the listing itself is tested with made-up rows in draft-claims.test.ts)
    assert.match(r.text, /every gated claim is already approved: drop SHOW_DRAFT_CLAIMS/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no page was written');
  } finally { rmSync(path.dirname(r.out), { recursive: true, force: true }); }
});

test('SHOW_DRAFT_CLAIMS=1 alone: builds, and the draft claims are in it', () => {
  const r = build({ SHOW_DRAFT_CLAIMS: '1' }, 'dist-draft');
  try {
    assert.equal(r.status, 0, r.text.slice(-1500));
    assert.match(readFileSync(path.join(r.out, 'index.html'), 'utf8'), /promises to cure diabetes/);
    assert.match(r.text, /SHOW_DRAFT_CLAIMS=1/);
  } finally { rmSync(path.dirname(r.out), { recursive: true, force: true }); }
});

test('SHOW_DRAFT_CLAIMS=1 refuses to write into a folder called "dist" (the real site folder)', () => {
  const r = build({ SHOW_DRAFT_CLAIMS: '1' }, 'dist');
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /SHOW_DRAFT_CLAIMS=1 shows draft claims and must never be built into dist/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false);
  } finally { rmSync(path.dirname(r.out), { recursive: true, force: true }); }
});

test('a normal build (no switch) shows the claims Jithin approved on 8 Dec (60,000+ and the amber warning), and nothing else is hidden', () => {
  const r = build({}, 'out-normal');
  try {
    assert.equal(r.status, 0, r.text.slice(-1500));
    assert.match(readFileSync(path.join(r.out, 'index.html'), 'utf8'), /promises to cure diabetes/);
    assert.match(readFileSync(path.join(r.out, 'index.html'), 'utf8'), /60,000\+ patients in Kerala/);
  } finally { rmSync(path.dirname(r.out), { recursive: true, force: true }); }
});

// HOME-INTERACTIVE (9 Dec 2026): PREVIEW_HOME_INTERACTIVE=1 is for PREVIEW builds only — a live build and a Vercel production build refuse it.
test('PUBLIC_SITE_LIVE=true with PREVIEW_HOME_INTERACTIVE=1: the build FAILS, names the variable and lists the unapproved draft rows', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', PREVIEW_HOME_INTERACTIVE: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_HOME_INTERACTIVE=1 turns the homeInteractive switch on — preview builds only, never live/);
    assert.match(r.text, /claims: not approved — "High sugar slowly harms the small blood vessels of the heart and kidneys\."/);
    assert.match(r.text, /claims: not approved — "Red rice \(about 1 cup\) Calories 170 kcal Carbs 36 g Protein 4 g"/);
    for (const id of ['image-plate-photo', 'decision-hi-shadow', 'decision-hi-malayalam-on-en', 'decision-hi-labels']) assert.match(r.text, new RegExp(`homeInteractive: Jithin's decision not recorded — ${id} `));
    assert.match(r.text, /homeInteractive: Dr\. Rakesh's decision not recorded — decision-hi-wt-chol-link /); // follow-up 1
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('Vercel production build (VERCEL_ENV=production) with PREVIEW_HOME_INTERACTIVE=1: refused before anything is built', () => {
  const r = build({ VERCEL_ENV: 'production', PREVIEW_HOME_INTERACTIVE: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_HOME_INTERACTIVE=1 on a Vercel production build/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('preview build (PREVIEW_HOME_INTERACTIVE=1, VERCEL_ENV=preview): builds, with the three sections; the normal build has none of them', () => {
  const on = build({ VERCEL_ENV: 'preview', PREVIEW_HOME_INTERACTIVE: '1' });
  const off = build({});
  try {
    assert.equal(on.status, 0, on.text.slice(-2000));
    assert.equal(off.status, 0, off.text.slice(-2000));
    const a = readFileSync(path.join(on.out, 'index.html'), 'utf8');
    const b = readFileSync(path.join(off.out, 'index.html'), 'utf8');
    for (const mark of ['data-hi-plate', 'data-hi-body', 'data-hi-vn', '/_astro/home-interactive.']) {
      assert.ok(a.includes(mark), `ON build lacks ${mark}`);
      assert.ok(!b.includes(mark), `OFF build has ${mark}`);
    }
  } finally {
    rmSync(on.out, { recursive: true, force: true });
    rmSync(off.out, { recursive: true, force: true });
  }
});

// CARD-DEPTH (9 Dec 2026): PREVIEW_CARD_DEPTH=1 is for PREVIEW builds only — a live build and a Vercel production build refuse it.
test('PUBLIC_SITE_LIVE=true with PREVIEW_CARD_DEPTH=1: the build FAILS, names the variable and Jithin\'s decision; no pages written', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', PREVIEW_CARD_DEPTH: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_CARD_DEPTH=1 turns the cardDepth switch on — preview builds only, never live/);
    assert.match(r.text, /cardDepth: Jithin's decision not recorded — decision-card-depth /);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('Vercel production build (VERCEL_ENV=production) with PREVIEW_CARD_DEPTH=1: refused before anything is built', () => {
  const r = build({ VERCEL_ENV: 'production', PREVIEW_CARD_DEPTH: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_CARD_DEPTH=1 on a Vercel production build/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('preview build (PREVIEW_CARD_DEPTH=1, VERCEL=1, VERCEL_ENV=preview): builds with the card marks and the stylesheet; the normal build has neither', () => {
  const on = build({ VERCEL: '1', VERCEL_ENV: 'preview', PREVIEW_CARD_DEPTH: '1' });
  const off = build({});
  try {
    assert.equal(existsSync(path.join(on.out, 'images/clinics/edappal.webp')), false, 'the placeholder copy is not shipped');
    for (const page of ['index.html', 'clinics.html', 'programmes.html', 'blog.html']) {
      const a = readFileSync(path.join(on.out, page), 'utf8');
      const b = readFileSync(path.join(off.out, page), 'utf8');
      for (const mark of ['data-card-depth', '/_astro/card-depth.']) {
        assert.ok(a.includes(mark), `ON ${page} lacks ${mark}`);
        assert.ok(!b.includes(mark), `OFF ${page} has ${mark}`);
      }
    }
  } finally {
    rmSync(on.out, { recursive: true, force: true });
    rmSync(off.out, { recursive: true, force: true });
  }
});

// CARD-DEPTH follow-up 1 (9 Dec 2026): PREVIEW_PAGE_GRADIENT=1 is for PREVIEW builds only — a live build and a Vercel production build refuse it.
test('PUBLIC_SITE_LIVE=true with PREVIEW_PAGE_GRADIENT=1: the build FAILS, names the variable and Jithin\'s decision; no pages written', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', PREVIEW_PAGE_GRADIENT: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_PAGE_GRADIENT=1 turns the pageGradient switch on — preview builds only, never live/);
    assert.match(r.text, /pageGradient: Jithin's decision not recorded — decision-page-gradient /);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('Vercel production build (VERCEL_ENV=production) with PREVIEW_PAGE_GRADIENT=1: refused before anything is built', () => {
  const r = build({ VERCEL_ENV: 'production', PREVIEW_PAGE_GRADIENT: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_PAGE_GRADIENT=1 on a Vercel production build/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('preview build (PREVIEW_PAGE_GRADIENT=1, VERCEL=1, VERCEL_ENV=preview): the background layer, the card marks and the stylesheet; no card-depth tint file; the normal build has none', () => {
  const on = build({ VERCEL: '1', VERCEL_ENV: 'preview', PREVIEW_PAGE_GRADIENT: '1' });
  const off = build({});
  try {
    assert.equal(existsSync(path.join(on.out, 'images/clinics/edappal.webp')), false, 'the placeholder copy is not shipped');
    for (const page of ['index.html', 'clinics.html', 'programmes.html', 'blog.html']) {
      const a = readFileSync(path.join(on.out, page), 'utf8');
      const b = readFileSync(path.join(off.out, page), 'utf8');
      for (const mark of ['class="page-bg"', 'data-card-depth', '/_astro/page-gradient.']) {
        assert.ok(a.includes(mark), `ON ${page} lacks ${mark}`);
        assert.ok(!b.includes(mark), `OFF ${page} has ${mark}`);
      }
      assert.ok(!a.includes('/_astro/card-depth.'), `ON ${page} links the cardDepth tint (that switch is OFF)`);
    }
  } finally {
    rmSync(on.out, { recursive: true, force: true });
    rmSync(off.out, { recursive: true, force: true });
  }
});

// UI-POLISH (10 Dec 2026): PREVIEW_UI_POLISH=1 is for PREVIEW builds only — a live build and a Vercel production build refuse it, and a live
// build with the switch ON also fails while any clinic card still shows the shared placeholder photo.
test('PUBLIC_SITE_LIVE=true with PREVIEW_UI_POLISH=1: the build FAILS, names the variable, Jithin\'s decision and every clinic still on the placeholder photo; no pages written', () => {
  const r = build({ PUBLIC_SITE_LIVE: 'true', PREVIEW_UI_POLISH: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_UI_POLISH=1 turns the uiPolish switch on — preview builds only, never live/);
    assert.match(r.text, /uiPolish: Jithin's decision not recorded — decision-ui-polish /);
    for (const s of ['areekode', 'calicut', 'chemmad', 'edappal', 'kanjirathani', 'kondotty', 'padinjarangadi', 'punnayurkulam', 'tirur']) {
      assert.match(r.text, new RegExp(`clinic photo missing: ${s}\\b`), s);
    }
    assert.doesNotMatch(r.text, /clinic photo missing: online-consultation/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('Vercel production build (VERCEL_ENV=production) with PREVIEW_UI_POLISH=1: refused before anything is built', () => {
  const r = build({ VERCEL_ENV: 'production', PREVIEW_UI_POLISH: '1' });
  try {
    assert.notEqual(r.status, 0);
    assert.match(r.text, /PREVIEW_UI_POLISH=1 on a Vercel production build/);
    assert.equal(existsSync(path.join(r.out, 'index.html')), false, 'no pages written');
  } finally {
    rmSync(r.out, { recursive: true, force: true });
  }
});

test('preview build (PREVIEW_UI_POLISH=1, VERCEL=1, VERCEL_ENV=preview): the stylesheet, the white footer logo, a real clinic photo swapped in by its file name; the normal build has none of it (no images/ folder)', () => {
  // a real photo is dropped in without code: public/images/clinics/<slug>.webp. The test never writes into public/ (a killed run would leave
  // the file behind): SC_TEST_CLINIC_PHOTOS points the build at a temp folder laid out the same way. Two "photos" there: tirur = another
  // image (counts), edappal = a byte copy of the placeholder (does not count: still the placeholder, alt="")
  const tmp = mkdtempSync(path.join(tmpdir(), 'uip-photos-'));
  mkdirSync(path.join(tmp, 'images/clinics'), { recursive: true });
  copyFileSync(path.join(ROOT, 'src/assets/home/body-figure-220.webp'), path.join(tmp, 'images/clinics/tirur.webp'));
  copyFileSync(path.join(ROOT, 'src/assets/clinics/placeholder.webp'), path.join(tmp, 'images/clinics/edappal.webp'));
  const publicBefore = readdirSync(path.join(ROOT, 'public'), { recursive: true }).sort();
  let on, off;
  try {
    on = build({ VERCEL: '1', VERCEL_ENV: 'preview', PREVIEW_UI_POLISH: '1', SC_TEST_CLINIC_PHOTOS: tmp });
    off = build({});
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  try {
    assert.equal(on.status, 0, on.text.slice(-2000));
    assert.equal(off.status, 0, off.text.slice(-2000));
    assert.deepEqual(readdirSync(path.join(ROOT, 'public'), { recursive: true }).sort(), publicBefore, 'public/ unchanged');
    const cl = readFileSync(path.join(on.out, 'clinics.html'), 'utf8');
    assert.match(cl, /<img class="cc-photo" src="\/images\/clinics\/tirur\.webp" alt="SugarCARE Tirur clinic"/, 'the real file, with an alt that names the clinic');
    assert.doesNotMatch(cl, /\/images\/clinics\/edappal\.webp/, 'a copy of the placeholder is not a photo');
    assert.equal((cl.match(/<img class="cc-photo" src="\/_astro\/placeholder\.[\w-]+\.webp" alt(="")? /g) ?? []).length, 8, 'the other 8 physical clinics keep the placeholder, alt="" (Astro writes it as a bare alt)');
    assert.ok(existsSync(path.join(on.out, 'images/clinics/tirur.webp')), 'ON ships the real photo');
    assert.equal(existsSync(path.join(on.out, 'images/clinics/edappal.webp')), false, 'the placeholder copy is not shipped');
    for (const page of ['index.html', 'clinics.html', 'in-the-news.html', 'blog.html']) {
      const a = readFileSync(path.join(on.out, page), 'utf8');
      const b = readFileSync(path.join(off.out, page), 'utf8');
      for (const mark of ['/_astro/ui-polish.', '/images/sugarcare-logo-reversed.svg']) {
        assert.ok(a.includes(mark), `ON ${page} lacks ${mark}`);
        assert.ok(!b.includes(mark), `OFF ${page} has ${mark}`);
      }
    }
    assert.ok(existsSync(path.join(on.out, 'images/sugarcare-logo-reversed.svg')), 'ON ships the white logo');
    assert.equal(existsSync(path.join(off.out, 'images')), false, 'OFF ships no images/ folder');
  } finally {
    rmSync(on.out, { recursive: true, force: true });
    rmSync(off.out, { recursive: true, force: true });
  }
});
