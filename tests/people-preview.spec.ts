import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { tooSmall, seriousAxe } from './helpers/checks';

// PREVIEW_ALL_PEOPLE=1 build (dist-preview/): every doctor and dietitian profile, for local review of the
// template before consent arrives. Each page carries a red "Preview — not published" bar and noindex.
// Run: npm run test:people
test.skip(process.env.PREVIEW_ALL_PEOPLE !== '1', 'people preview is only built with PREVIEW_ALL_PEOPLE=1');

const ROOT = process.cwd();
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const clinics = readJsonDir('clinics');
// retired records (`removed: ["entry"]`, FIX-2 follow-up 5) are never built, not even here: tests/retired-people.spec.ts
const notRetired = (p: { removed?: string[] }) => !(p.removed ?? []).includes('entry');
const doctors = readJsonDir('doctors').filter(notRetired);
const dietitians = readJsonDir('dietitians').filter(notRetired);
const people = [
  ...doctors.map((p) => ({ ...p, kind: 'doctors' as const, field: 'doctors' })),
  ...dietitians.map((p) => ({ ...p, kind: 'dietitians' as const, field: 'dietitians' })),
];
const clinicsOf = (p: (typeof people)[number]) =>
  clinics.filter((c) => (c[p.field] ?? []).includes(p.slug)).sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

test('listing pages show every person as a card in the preview build', async ({ page }) => {
  await page.goto('/doctors.html');
  await expect(page.locator('.doctor-card')).toHaveCount(doctors.length);
  await page.goto('/dietitians.html');
  await expect(page.locator('.doctor-card')).toHaveCount(dietitians.length);
});

test('every profile: preview bar, noindex, name, only facts that are filled, Book → their clinic', async ({ page }) => {
  for (const p of people) {
    const res = await page.goto(`/${p.kind}/${p.slug}.html`);
    expect(res?.status(), p.slug).toBe(200);
    await expect(page.locator('.preview-bar'), p.slug).toHaveText('Preview — not published (no consent yet)');
    await expect(page.locator('meta[name="robots"]'), p.slug).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.locator('h1'), p.slug).toHaveText(p.name);
    await expect(page.locator('.pp-role'), p.slug).toHaveText(`${p.role} at SugarCARE Clinics`);

    const facts = page.locator('.pp-facts');
    const row = (label: string) => facts.locator('dt', { hasText: new RegExp(`^${label}$`) });
    if (p.qualifications) await expect(facts, p.slug).toContainText(p.qualifications);
    else await expect(row('Qualifications'), p.slug).toHaveCount(0);
    if (p.registrationNo) await expect(facts, p.slug).toContainText(p.registrationNo);
    else await expect(row('Registration no.'), p.slug).toHaveCount(0);
    if (p.days) await expect(facts, p.slug).toContainText(p.days);
    else await expect(row('Days'), p.slug).toHaveCount(0);
    if (p.languages?.length) await expect(facts, p.slug).toContainText(p.languages.join(', '));
    else await expect(row('Languages'), p.slug).toHaveCount(0);

    // no photo without consent: initials only
    await expect(page.locator('.pp-photo img'), p.slug).toHaveCount(0);
    await expect(page.locator('.pp-photo .dc-initials'), p.slug).toHaveCount(1);

    const at = clinicsOf(p);
    const book = page.locator('.pp-book');
    if (at.length) {
      await expect(row('Sees patients at'), p.slug).toHaveCount(1);
      for (const c of at) {
        if (c.ownPage !== false) await expect(book.locator(`a[href="/${c.slug}.html"]`), `${p.slug} → ${c.slug}`).toHaveCount(1);
        await expect(facts, p.slug).toContainText(c.type === 'online' ? c.name : c.town);
      }
    } else {
      await expect(row('Sees patients at'), p.slug).toHaveCount(0);
      await expect(book.locator('a[href="/clinics.html"]'), p.slug).toHaveCount(1);
    }
    if (p.about) await expect(page.locator('.pp-about'), p.slug).toHaveText(p.about);
  }
});

test('doctor profiles carry a Physician block with real values only; dietitians have none', async ({ page }) => {
  for (const p of people) {
    await page.goto(`/${p.kind}/${p.slug}.html`);
    const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
    const ph = blocks.find((b) => b['@type'] === 'Physician');
    if (p.kind === 'dietitians') { expect(ph, p.slug).toBeUndefined(); continue; }
    expect(ph, p.slug).toBeTruthy();
    expect(ph.name).toBe(p.name);
    expect(ph.url).toBe(`https://sugarcareclinics.com/doctors/${p.slug}.html`);
    expect(ph.jobTitle).toBe(p.role);
    if (p.qualifications) expect(ph.hasCredential).toBe(p.qualifications);
    else expect(ph.hasCredential).toBeUndefined();
    expect(JSON.stringify(ph)).not.toMatch(/"(aggregateRating|review|reviewRating)"|""|\[\]/);
    expect(blocks.some((b) => b['@type'] === 'BreadcrumbList'), p.slug).toBe(true);
  }
});

test('a doctor profile shows the timings at each clinic, one line per place, from the clinic entries (sheet)', async ({ page }) => {
  const lines = () => page.locator('.pp-facts .pp-timings > li');
  await page.goto('/doctors/krishnendu-uk.html');
  // clinics in site order, as "Sees patients at"; online consultation has no timings → call
  await expect(lines()).toHaveText(['Punnayurkulam: Tue, Thu, Sat 3 – 7 pm', 'Padinjarangadi: Mon, Wed, Fri 9 am – 1 pm, 3 – 7 pm; Tue, Thu, Sat 9 am – 1 pm', 'Online consultation: call 799 4884 799']);
  await page.goto('/doctors/ajmal.html');
  await expect(lines()).toHaveText(['Kondotty: Mon–Sat 9:30 – 11 am']);
});

test('Dr. Rakesh (follow-up 4 Dec): Timings = Padinjarangadi Mon–Fri 4 – 6 pm and online by call — no other times', async ({ page }) => {
  await page.goto('/doctors/rakesh-kr.html');
  await expect(page.locator('.pp-facts .pp-timings > li')).toHaveText(['Padinjarangadi: Mon–Fri 4 – 6 pm', 'Online consultation: call 799 4884 799']);
  const dd = page.locator('.pp-facts div', { has: page.locator('dt', { hasText: /^Timings$/ }) }).locator('dd');
  await expect(dd).toHaveText('Padinjarangadi: Mon–Fri 4 – 6 pmOnline consultation: call 799 4884 799');
});

test('WhatsApp on a doctor profile names the doctor', async ({ page }) => {
  const d = doctors.find((x) => x.slug === 'rakesh-kr')!;
  await page.goto(`/doctors/${d.slug}.html`);
  const href = await page.locator('.pp-wa').getAttribute('href');
  expect(decodeURIComponent(href!)).toBe(`https://wa.me/919292025379?text=Hi, I want to book a visit with ${d.name} at SugarCARE.`);
});

test('a profile passes axe and the 14px / 44px checks', async ({ page }) => {
  await page.goto('/doctors/rakesh-kr.html');
  expect(await seriousAxe(page)).toEqual([]);
  expect(await tooSmall(page)).toEqual([]);
});

test('listing pages with cards pass axe and the 14px / 44px checks', async ({ page }) => {
  for (const url of ['/doctors.html', '/dietitians.html']) {
    await page.goto(url);
    expect(await seriousAxe(page), url).toEqual([]);
    expect(await tooSmall(page), url).toEqual([]);
  }
});

test('the preview build\'s sitemap lists no profile (people without consent are never offered to crawlers)', () => {
  const dir = path.join(ROOT, 'dist-preview');
  const maps = readdirSync(dir).filter((f) => /^sitemap.*\.xml$/.test(f));
  expect(maps.length).toBeGreaterThan(0);
  for (const f of maps) expect(readFileSync(path.join(dir, f), 'utf8'), f).not.toMatch(/\/(doctors|dietitians)\//);
  expect(existsSync(path.join(dir, 'doctors'))).toBe(true); // the profiles themselves are still built for review
});

test('our story (preview build): team section with initials, names and titles from data, the preview bar, no photos', async ({ page }) => {
  const team = readJsonDir('team').sort((a, b) => a.order - b.order);
  const nameOf = (t: { doctor?: string; name?: string }) => (t.doctor ? doctors.find((d) => d.slug === t.doctor).name : t.name);
  await page.goto('/our-story.html');
  const sec = page.locator('#team');
  await expect(sec.locator('.preview-bar')).toHaveText('Preview — not published (no consent yet)');
  await expect(sec.locator('h3')).toHaveText(team.map(nameOf));
  await expect(sec.locator('.team-card p')).toHaveText(team.map((t) => t.title));
  await expect(sec.locator('.team-initials')).toHaveCount(team.length);
  await expect(sec.locator('img')).toHaveCount(0);
  expect(await seriousAxe(page)).toEqual([]);
  expect(await tooSmall(page)).toEqual([]);
});

// FIX-2 Task 6 (Jithin's sheet, 8 Dec 2026): the six confirmed full names, typed here on purpose (not read from src/).
test('the confirmed full names are on the profile pages and the listing cards of the preview build', async ({ page }) => {
  const names: [string, string][] = [
    ['doctors/sameena-mn', 'Dr. Sameena M N'], ['doctors/mimitha-am', 'Dr. Mimitha A.M'], ['doctors/krishnendu-uk', 'Dr. Krishnendu U.K'],
    ['doctors/liminu-p', 'Dr. Liminu P'], ['doctors/neelima-p', 'Dr. Neelima P'], ['dietitians/anjana-sakthidharan', 'Dt. Anjana Sakthidharan'],
  ];
  for (const [url, name] of names) {
    await page.goto(`/${url}.html`);
    await expect(page.locator('h1'), name).toHaveText(name);
    await expect(page, name).toHaveTitle(new RegExp(name.replace(/[.]/g, '\\.')));
  }
  await page.goto('/doctors.html');
  const doctorCards = await page.locator('.doctor-card').allInnerTexts();
  for (const n of ['Dr. Sameena M N', 'Dr. Mimitha A.M', 'Dr. Krishnendu U.K', 'Dr. Liminu P', 'Dr. Neelima P']) expect(doctorCards.join('\n'), n).toContain(n);
  await page.goto('/dietitians.html');
  expect((await page.locator('.doctor-card').allInnerTexts()).join('\n')).toContain('Dt. Anjana Sakthidharan');
  // no double space and no ALL-CAPS name anywhere in the listing
  expect(doctorCards.join('\n')).not.toMatch(/SAMEENA|MIMITHA|KRISHNENDU|LIMINU|NEELIMA/);
});

// FIX-2 follow-up 4 (Jithin, 8 Dec 2026 17:29): the last four names, typed here on purpose. Same URLs as before (ids kept).
test('follow-up 4/5: the four confirmed names are on their profile pages and listing cards of the preview build, each person once', async ({ page }) => {
  // follow-up 5 (Task 16): mariyam and shabna are retired; the same people are shown once, from maryam-husna and fathima-sabna
  const names: [string, string][] = [
    ['dietitians/maryam-husna', 'Dt. Maryam Husna'], ['dietitians/fathima-sabna', 'Dt. Fathima Sabna'],
    ['doctors/ameena-ok', 'Dr. Ameena O K'], ['doctors/fiyas-jasim-pk', 'Dr. Fiyas Jasim P K'],
  ];
  for (const [url, name] of names) {
    await page.goto(`/${url}.html`);
    await expect(page.locator('h1'), name).toHaveText(name);
    await expect(page, name).toHaveTitle(new RegExp(name.replace(/[.]/g, '\\.')));
  }
  for (const old of ['dietitians/mariyam', 'dietitians/shabna']) expect((await page.goto(`/${old}.html`))?.status(), old).toBe(404);
  await page.goto('/dietitians.html');
  const dietitianNames = await page.locator('.doctor-card .dc-name').allInnerTexts();
  for (const n of ['Dt. Maryam Husna', 'Dt. Fathima Sabna']) expect(dietitianNames.filter((x) => x === n), n).toHaveLength(1);
  expect(dietitianNames.join('\n')).not.toMatch(/Mariyam|\bShabna\b/);
  await page.goto('/doctors.html');
  const doctorCards = (await page.locator('.doctor-card').allInnerTexts()).join('\n');
  for (const n of ['Dr. Ameena O K', 'Dr. Fiyas Jasim P K']) expect(doctorCards, n).toContain(n);
});
