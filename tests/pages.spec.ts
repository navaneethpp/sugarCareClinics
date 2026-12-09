import { test, expect } from '@playwright/test';
import { stripAllowedCure, stripAllowedPercent, stripAllowedGuarantee } from './helpers/allow-list';
import { distDir } from './helpers/dist';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

// Phase 2 page checks on the normal build (dist/): NAP, consent gate, banned words, images, JSON-LD, sources.
// Data is read from src/content — the same files the pages are built from.
const ROOT = process.cwd();
const DIST = distDir(); // dist/, or dist-draft/ in the SHOW_DRAFT_CLAIMS=1 review build (FIX-2)
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const clinics = readJsonDir('clinics');
const doctors = readJsonDir('doctors');
const dietitians = readJsonDir('dietitians');
const team = readJsonDir('team');
const backers = readJsonDir('backers');
const html = (file: string) => readFileSync(path.join(DIST, file), 'utf8');
function builtFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? builtFiles(path.join(dir, e.name)) : [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')]);
}
const pages = () => builtFiles().filter((f) => f.endsWith('.html'));
const BOOKING_TEL = 'tel:+917994884799';
const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const hasTimings = (c: { doctorHours?: Record<string, Record<string, unknown[]>>; consultationHours?: Record<string, unknown[]> }) =>
  [...Object.values(c.doctorHours ?? {}), c.consultationHours ?? {}].some((w) => DAY_KEYS.some((d) => (w[d] ?? []).length > 0));
const decode = (s: string) => s.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

test.describe('clinics: name, address and phone come from one entry', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only — once is enough'));

  test('every clinic with its own page is built at its slug; Kanjirathani (card only) is not', () => {
    for (const c of clinics) expect(existsSync(path.join(DIST, `${c.slug}.html`)), c.slug).toBe(c.ownPage !== false);
  });

  test('list card and clinic page show the same name, address and phone as the data entry', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics) {
      const card = page.locator(`#clinic-${c.slug}`);
      await expect(card.locator('.cc-name'), c.slug).toHaveText(c.name);
      if (c.address) await expect(card.locator('.cc-addr'), c.slug).toHaveText(c.address);
      else if (c.type === 'online') await expect(card.locator('.cc-addr'), c.slug).toHaveText(c.tagline); // demo: "Video consultation from anywhere"
      else await expect(card.locator('.cc-addr'), c.slug).toHaveCount(0);
      await expect(card.locator('a[href^="tel:"]'), c.slug).toHaveAttribute('href', c.phone ? `tel:+91${c.phone}` : BOOKING_TEL);
    }
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      await page.goto(`/${c.slug}.html`);
      await expect(page.locator('h1'), c.slug).toHaveText(c.type === 'online' ? c.name : `SugarCARE ${c.town}`);
      if (c.type === 'clinic' && c.address) await expect(page.locator('.cp-addr'), c.slug).toHaveText(c.address);
      else await expect(page.locator('.cp-addr'), c.slug).toHaveCount(0); // empty (Calicut, Tirur): no Address box at all
      await expect(page.locator('.cp-call'), c.slug).toHaveAttribute('href', c.phone ? `tel:+91${c.phone}` : BOOKING_TEL);
      const wa = await page.locator('.cp-wa').getAttribute('href');
      expect(decodeURIComponent(wa!), c.slug).toBe(
        c.type === 'online' ? 'https://wa.me/919292025379?text=Hi, I want to book an online consultation.' : `https://wa.me/919292025379?text=Hi, I want to book a visit at SugarCARE ${c.town}.`);
      if (c.mapsUrl && /^https:\/\/(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+|(www\.)?google\.[a-z.]+\/maps\/place\/[^?#\s]+)$/.test(c.mapsUrl)) await expect(page.locator('.cp-maps'), c.slug).toHaveAttribute('href', c.mapsUrl);
      else await expect(page.locator('.cp-maps'), c.slug).toHaveCount(0);
    }
  });

  test('unknown timings never read "Closed": cards and pages without doctor timings say to call', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics.filter((x) => !hasTimings(x))) await expect(page.locator(`#clinic-${c.slug}`), c.slug).not.toContainText('Closed');
    await page.goto('/online-consultation.html');
    await expect(page.locator('.cp-timings')).toHaveText('Timings: call 799 4884 799');
    await expect(page.locator('main')).not.toContainText('Closed');
  });

  test('addresses (follow-up 4 Dec): the demo English wording on card and page; Calicut and Tirur show none; no Malayalam', async ({ page }) => {
    const demo = JSON.parse(readFileSync(path.join(ROOT, 'tests/expected/demo-addresses-2026-11-30.json'), 'utf8'));
    await page.goto('/clinics.html');
    for (const [slug, en] of Object.entries(demo.clinics) as [string, string][]) {
      if (en) await expect(page.locator(`#clinic-${slug} .cc-addr`), slug).toHaveText(en);
      else await expect(page.locator(`#clinic-${slug} .cc-addr`), slug).toHaveCount(0);
    }
    await expect(page.locator('#clinic-online-consultation .cc-addr')).toHaveText(demo.online);
    await expect(page.locator('main [lang="ml"]')).toHaveCount(0);
    for (const [slug, en] of Object.entries(demo.clinics) as [string, string][]) {
      if (slug === 'kanjirathani') continue; // card only
      await page.goto(`/${slug}.html`);
      if (en) await expect(page.locator('.cp-addr'), slug).toHaveText(en);
      else await expect(page.locator('.cp-addr, .cp-facts h2:text-is("Address")'), slug).toHaveCount(0);
      await expect(page.locator('[lang="ml"]'), slug).toHaveCount(0);
    }
  });

  test('consultation hours (doctor timings, no names) — never called opening hours; call line shown apart', async ({ page }) => {
    for (const c of clinics.filter((x) => x.ownPage !== false && hasTimings(x))) {
      await page.goto(`/${c.slug}.html`);
      const main = page.locator('main');
      await expect(main.locator('h2', { hasText: /^Consultation hours$/ }), c.slug).toHaveCount(1);
      await expect(main, c.slug).not.toContainText(/Opening hours|Open now|Opens at|Closed/);
      await expect(page.locator('.cp-week > div'), c.slug).toHaveCount(7);
      await expect(page.locator('.cp-week'), c.slug).toContainText('SundayNo consultation');
      await expect(page.locator('.cp-callline'), c.slug).toHaveText('Call line: 8 am – 8 pm, all 7 days');
      const n = c.doctors.length;
      await expect(page.locator('.cp-docs'), c.slug).toHaveText(`${n === 1 ? 'One doctor sees' : `${n} doctors see`} patients here at the consultation hours above. Doctor profiles are coming soon.`);
    }
    const row = async (slug: string, day: string, text: string) => {
      await page.goto(`/${slug}.html`);
      await expect(page.locator('.cp-week > div', { hasText: day })).toHaveText(`${day}${text}`);
    };
    await row('kondotty', 'Monday', '9:30 – 11 am, 11:30 am – 6 pm'); // two doctors, gap kept
    await row('calicut', 'Saturday', '9 am – 6 pm'); // 9–3 and 3–6 join
    await row('padinjarangadi', 'Tuesday', '9 am – 2 pm, 3 – 7 pm'); // two doctors overlap
    await row('chemmad', 'Friday', '2:30 – 4:30 pm');
    await row('chemmad', 'Monday', '10 am – 12:30 pm, 2:30 – 4:30 pm'); // Jithin, 4 Dec
    await row('chemmad', 'Saturday', '10 am – 1 pm, 2:30 – 4:30 pm'); // afternoon = CONFIRM item
    await row('punnayurkulam', 'Monday', 'No consultation');
  });

  test('cards carry no hours (demo): "Timings and doctor days: call …" only; hours and the live line stay on each clinic page', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics) {
      const card = page.locator(`#clinic-${c.slug}`);
      await expect(card.locator('.cc-timings'), c.slug).toHaveText('Timings and doctor days: call 799 4884 799');
      await expect(card.locator('.cc-today, .cc-week'), c.slug).toHaveCount(0);
    }
  });

  test('the live line on a clinic page uses India time: consultation now / next / none today', async ({ page }) => {
    const at = async (iso: string, text: string) => {
      await page.clock.setFixedTime(new Date(iso));
      await page.goto('/kondotty.html');
      await expect(page.locator('.cp-hours .cc-today')).toHaveText(text);
    };
    await at('2026-12-07T10:00:00+05:30', 'Consultation now, until 11 am');
    await at('2026-12-07T11:10:00+05:30', 'Next consultation: today 11:30 am');
    await at('2026-12-07T19:00:00+05:30', 'Next consultation: Tuesday 9:30 am');
    await at('2026-12-06T11:00:00+05:30', 'No consultation today. Next consultation: Monday 9:30 am');
  });

  test('no phone number on any page except 799 4884 799 (call) and 92920 25379 (WhatsApp) — no staff numbers', () => {
    const bad: string[] = [];
    for (const f of pages()) {
      const raw = decode(html(f)).replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script(?! type="application\/ld\+json")[\s\S]*?<\/script>/g, '');
      // what a person reads or taps: text (incl. JSON-LD) and link targets — not SVG path data
      const h = `${raw.replace(/<[^>]+>/g, ' ')} ${[...raw.matchAll(/href="([^"]*)"/g)].map((m) => m[1]).join(' ')}`;
      for (const m of h.matchAll(/(?<![\d.,])(?:\+?91[\s-]?)?([6-9](?:[\s-]?\d){9})(?![\d,])/g)) {
        const digits = m[1].replace(/\D/g, '');
        if (digits !== '7994884799' && digits !== '9292025379') bad.push(`${f}: ${m[0]}`);
      }
    }
    expect(bad).toEqual([]);
  });
});

test.describe('JSON-LD on clinic pages', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('every clinic page has a MedicalClinic block with the entry\'s real values (and BreadcrumbList)', () => {
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      const blocks = [...html(`${c.slug}.html`).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      const mc = blocks.find((b) => b['@type'] === 'MedicalClinic');
      expect(mc, c.slug).toBeTruthy();
      // same name as the page's h1 (NAP: one name per clinic everywhere a search engine reads it)
      const h1 = html(`${c.slug}.html`).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)![1].replace(/<[^>]+>/g, '').trim();
      expect(mc.name, c.slug).toBe(decode(h1));
      expect(mc.name, c.slug).toBe(c.type === 'online' ? c.name : `SugarCARE ${c.town}`);
      expect(mc.url).toBe(`https://sugarcareclinics.com/${c.slug}.html`);
      expect(mc.telephone).toBe(`+91-${c.phone ?? '7994884799'}`);
      if (c.type === 'clinic') {
        expect(mc.address.addressLocality).toBe(c.town);
        if (c.address) expect(mc.address.streetAddress).toBe(c.address);
        else expect(mc.address.streetAddress).toBeUndefined();
      } else expect(mc.address).toBeUndefined();
      expect(mc.openingHoursSpecification, `${c.slug}: consultation hours are not opening hours`).toBeUndefined();
      if (c.mapsUrl) expect(mc.hasMap).toBe(c.mapsUrl);
      else expect(mc.hasMap).toBeUndefined();
      expect(blocks.some((b) => b['@type'] === 'BreadcrumbList'), c.slug).toBe(true);
    }
  });
});

test.describe('consent gate (normal build)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('no doctor or dietitian profile pages, and no name of anyone without consent on any page', () => {
    const noConsent = [...doctors, ...dietitians].filter((p) => !p.consent);
    expect(noConsent.length).toBeGreaterThan(0);
    expect(existsSync(path.join(DIST, 'doctors'))).toBe(false);
    expect(existsSync(path.join(DIST, 'dietitians'))).toBe(false);
    for (const f of pages()) {
      const h = decode(html(f));
      for (const p of noConsent) {
        const bare = p.name.replace(/^D[rt]\.\s*/, '');
        expect(h.includes(p.name) || h.includes(bare), `${f} names ${p.name}`).toBe(false);
        // "Dr. Rakesh", "Dr. Ajay" (the demo chat's style) or a bare first name
        const first = bare.split(/\s+/)[0];
        if (first.length >= 3) expect(new RegExp(`\\b${first}\\b`).test(h), `${f} names ${first} (${p.name})`).toBe(false);
      }
    }
  });

  test('no name or title of a team member or a backer without consent on any built file (pages, JSON-LD, sitemap)', () => {
    // a doctor entry is covered above; here: team members of their own, and people backers
    const people = [...team.filter((t) => !t.doctor && !t.consent), ...backers.filter((b) => b.kind === 'person' && !b.consent)];
    expect(people.length).toBeGreaterThan(0);
    // a role several people share is not a title that names anyone (decision 3, 4 Dec: "Article by our co-founder")
    const SHARED_ROLES = new Set(['Co-founder']);
    for (const f of builtFiles().filter((x) => /\.(html|xml|txt|json)$/.test(x))) {
      const h = decode(html(f));
      for (const p of people) {
        expect(h.includes(p.name), `${f} names ${p.name}`).toBe(false);
        if (!/ of /.test(p.name)) {
          const first = p.name.split(/\s+/)[0];
          if (first.length >= 3) expect(new RegExp(`\\b${first}\\b`).test(h), `${f} names ${first} (${p.name})`).toBe(false);
        }
        if (p.title && !SHARED_ROLES.has(p.title)) {
          expect(h.includes(p.title), `${f} shows the title of ${p.slug}`).toBe(false);
          const org = p.title.split(',').pop().trim(); // "…, Narayana Health" → the employer also points at the person
          if (org !== p.title) expect(h.includes(org), `${f} shows ${org} (${p.slug})`).toBe(false);
        }
      }
    }
  });

  test('a clinic page without doctor timings says "Doctor days: call 799 4884 799" instead of names', () => {
    for (const c of clinics.filter((x) => x.ownPage !== false && !hasTimings(x))) expect(html(`${c.slug}.html`).replace(/<[^>]+>/g, ''), c.slug).toContain('Doctor days: call 799 4884 799');
  });
});

test.describe('sources: facts only from src/data and src/content', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads source files only'));

  test('no phone number or ₹ price is typed into a page, component or copy file', () => {
    const files = ['src/pages', 'src/components', 'src/layouts', 'src/data/copy.ts', 'src/data/faq.ts'].flatMap((p) => {
      const full = path.join(ROOT, p);
      return p.endsWith('.ts') ? [full] : readdirSync(full, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name));
    });
    const bad: string[] = [];
    for (const f of files) {
      if (f.endsWith('_components.astro')) continue; // gallery: obviously fake sample data
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/799\s?4884|7994884799|92920\s?25379|9292025379|₹\s?\d/g)) bad.push(`${path.relative(ROOT, f)}: "${m[0]}"`);
    }
    expect(bad).toEqual([]);
  });
});

test.describe('claims list for Dr. Rakesh (docs/claims-to-review.md)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  test('every listed claim is still shown word for word on at least one page (the list is not stale)', async () => {
    const { claimPages } = await import('../scripts/claims-to-review.mjs');
    const where: Map<string, string[]> = claimPages(DIST);
    const missing = [...where].filter(([, list]) => list.length === 0);
    expect(missing.map(([t]) => t)).toEqual([]);
  });

  test('every claim has an approved flag, and the guard gets the list (a live build fails while any is not approved)', async () => {
    const { CLAIMS } = await import('../scripts/claims-to-review.mjs');
    for (const c of CLAIMS) expect(typeof c.approved, c.text).toBe('boolean');
    expect(readFileSync(path.join(ROOT, 'astro.config.mjs'), 'utf8')).toMatch(/claims:\s*CLAIMS/);
  });

  test('"remission" appears only inside a listed claim (programme name waiting for Dr. Rakesh)', async () => {
    const { CLAIMS } = await import('../scripts/claims-to-review.mjs');
    for (const f of pages()) {
      let h = decode(html(f)).replace(/’/g, '’');
      for (const c of CLAIMS) h = h.split(c.text).join(' ');
      expect(h.match(/.{0,40}remission.{0,40}/i)?.[0] ?? null, f).toBeNull();
    }
  });
});

test.describe('banned words, banned images, live clinic addresses (normal build)', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only'));

  // Words never allowed anywhere on the built site — copy, alt text, meta, JSON-LD, file names.
  const BANNED: [string, RegExp][] = [
    ['cure', /\bcur(e|es|ed|ing)\b/i],
    ['reverse / reversal', /\brevers(e|es|ed|al|ing)\b/i],
    ['diabetes-free', /diabetes[\s-]*free/i],
    ['guaranteed', /\bguarantee(d|s)?\b/i],
    ['best', /\bbest\b/i],
    ['No. 1', /\bno\.?\s?1\b|number one/i],
    ['medicine names', /\b(semaglutide|tirzepatide|liraglutide|dulaglutide|exenatide|ozempic|wegovy|mounjaro|rybelsus|saxenda|trulicity|metformin|glimepiride|gliclazide|sitagliptin|vildagliptin|empagliflozin|dapagliflozin|jardiance|januvia|insulin|orlistat)\b/i],
    ['kg / % promise', /\d+(\.\d+)?\s?(kg|kilo|%)/i],
    ['before / after', /before[\s-]*(and|&|\/)[\s-]*after/i],
    // Phase 3: "fully / completely control" reads as a cure to a lay reader (marketing compliance)
    ['fully / completely control', /\b(fully|completely)\s+control/i],
  ];

  /** what people read in an HTML file: text, alt / title / aria-label / meta content, JSON-LD (no CSS, no URLs) */
  const humanText = (h: string) => {
    const attrs = [...h.matchAll(/\s(?:alt|title|aria-label|content)="([^"]*)"/g)].map((m) => m[1]);
    const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const body = h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    return decode([body, ...attrs, ...ld].join(' \n '));
  };

  test('no banned word in any built file or file name', () => {
    const files = builtFiles().filter((f) => /\.(html|js|css|xml|txt|json)$/.test(f));
    const hits: string[] = [];
    for (const f of builtFiles()) for (const [label, re] of BANNED) if (re.test(f)) hits.push(`${f} (file name): ${label}`);
    for (const f of files) {
      const raw = readFileSync(path.join(DIST, f), 'utf8');
      const isHtml = f.endsWith('.html');
      const text = isHtml ? humanText(raw) : raw;
      for (const [label, re] of BANNED) {
        if (!isHtml && label === 'kg / % promise') continue; // CSS/JS: 50%, %20 — not words people read
        // the one exact-string exception for "cure" (tests/helpers/allow-list.ts, Jithin 6 Dec 2026): one sentence, home page only
        // …and the one for the three HbA1c readings, in blog/hba1c.html only (same file, exact lines)
        const scanned = !isHtml ? text : label === 'cure' ? stripAllowedCure(f, text) : label === 'kg / % promise' ? stripAllowedPercent(f, text) : label === 'guaranteed' ? stripAllowedGuarantee(f, text) : text;
        const m = scanned.match(re);
        if (m) hits.push(`${f}: ${label} — "…${scanned.slice(Math.max(0, m.index! - 40), m.index! + 40).replace(/\s+/g, ' ')}…"`);
      }
    }
    expect(hits).toEqual([]);
  });

  test('AI wording: AI helps; it never diagnoses, prescribes or decides (every page)', () => {
    const hits: string[] = [];
    for (const f of builtFiles().filter((x) => x.endsWith('.html'))) {
      const m = humanText(readFileSync(path.join(DIST, f), 'utf8')).match(/\b(AI|artificial intelligence)\s+(\w+\s+)?(diagnos|prescrib|decid|treat)\w*/i);
      if (m && !/never/i.test(m[2] ?? '')) hits.push(`${f}: "${m[0]}"`);
    }
    expect(hits).toEqual([]);
  });

  test('no Malayalam letters on any page (Malayalam switch OFF)', () => {
    const hits = builtFiles().filter((f) => f.endsWith('.html') && /[\u0D00-\u0D7F]/.test(humanText(readFileSync(path.join(DIST, f), 'utf8'))));
    expect(hits).toEqual([]);
  });

  // FIX-2 follow-up 6: the demo banner is the home hero by a TEMPORARY exception (Jithin in chat, 8 Dec 2026 19:16), converted to
  // AVIF/WebP/JPEG at build. The original file itself still never ships, the food photos stay banned, and the banner is on no other page.
  test('the converted demo banner is only on the home page; no demo image (banner, food, doctor photos) is copied as-is into dist/', () => {
    const htmlFiles = builtFiles().filter((f) => f.endsWith('.html'));
    const withBanner = htmlFiles.filter((f) => /\/_astro\/banner\.[\w-]+\.(avif|webp|jpe?g)/.test(readFileSync(path.join(DIST, f), 'utf8')));
    expect(withBanner).toEqual(['index.html']);
    expect(builtFiles().filter((f) => /(appam|fish-curry|kadala)/i.test(f)), 'food photos stay banned').toEqual([]);
    // re-encoded at build (so not byte-identical): a demo doctor photo or food photo imported through astro:assets keeps its file name
    expect(builtFiles().filter((f) => /^_astro\/(rakesh|ajay|mimitha|appam[\w-]*|fish-curry[\w-]*)\.[\w-]+\.(avif|webp|jpe?g|png)$/i.test(f.split(path.sep).join('/'))), 'demo doctor/food photos, converted').toEqual([]);
    const sha = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');
    const demo = path.join(ROOT, 'design-source/demo-v16/img');
    const banned = ['banner.jpg', 'food/appam-kadala-egg.jpg', 'food/fish-curry-veg.jpg', 'rakesh.jpg', 'ajay.jpg', 'mimitha.jpg'].map((f) => ({ f, h: sha(readFileSync(path.join(demo, f))) }));
    const found: string[] = [];
    for (const f of builtFiles()) {
      const h = sha(readFileSync(path.join(DIST, f)));
      for (const b of banned) if (h === b.h) found.push(`${f} = demo ${b.f}`);
    }
    expect(found).toEqual([]);
  });

  test('every live clinic address marked "keep" in docs/url-map.csv is built (strict now)', async () => {
    const { parseCsv } = await import('../scripts/lib/html-utils.mjs');
    const rows: Record<string, string>[] = parseCsv(readFileSync(path.join(ROOT, 'docs/url-map.csv'), 'utf8'));
    const clinicPaths = new Set(['/clinics.html', ...clinics.map((c) => `/${c.slug}.html`)]);
    const keep = rows.filter((r) => r.proposed_action === 'keep' && clinicPaths.has(r.path));
    expect(keep.length).toBeGreaterThanOrEqual(9);
    expect(keep.filter((r) => !existsSync(path.join(DIST, r.path.slice(1)))).map((r) => r.path)).toEqual([]);
  });
});

test.describe('clinic pages (follow-up 4 Dec): lead line, one clock icon, cards sized to content, breadcrumb gap as /clinics', () => {
  const own = clinics.filter((c) => c.ownPage !== false && c.type === 'clinic');

  test('lead line names the town', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'text only — once is enough');
    for (const c of own) {
      await page.goto(`/${c.slug}.html`);
      await expect(page.locator('.cp-lead'), c.slug).toHaveText(`Doctor-led diabetes, BP and weight care in ${c.town}. Call or WhatsApp — our team books the visit for you.`);
    }
  });

  test('exactly one clock icon in the consultation hours box', async ({ page }) => {
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      await page.goto(`/${c.slug}.html`);
      await page.waitForLoadState('networkidle'); // the live line is filled in by the script
      await expect(page.locator('.cp-hours svg.ico'), c.slug).toHaveCount(1);
    }
  });

  test('fact cards size to their content (no tall empty Address card next to the hours)', async ({ page }) => {
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      await page.goto(`/${c.slug}.html`);
      await page.waitForLoadState('networkidle');
      const extra = await page.locator('.cp-facts > li').evaluateAll((lis) => lis.map((li) => {
        const cs = getComputedStyle(li);
        const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
        const content = Math.max(...[...li.children].map((ch) => ch.getBoundingClientRect().height));
        return Math.round(li.getBoundingClientRect().height - pad - content);
      }));
      for (const e of extra) expect(e, `${c.slug}: ${extra.join('/')}`).toBeLessThanOrEqual(2);
    }
  });

  test('1440: hours in the right column, the other facts stacked on the left with no empty space between them', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'two columns from 900 px');
    for (const c of clinics.filter((x) => x.ownPage !== false)) {
      await page.goto(`/${c.slug}.html`);
      await page.waitForLoadState('networkidle');
      const lay = await page.locator('.cp-facts').evaluate((ul) => {
        const gap = parseFloat(getComputedStyle(ul).rowGap);
        const lis = [...ul.children].map((li) => ({ hours: li.classList.contains('cp-hours'), r: li.getBoundingClientRect() }));
        const hours = lis.find((l) => l.hours)!.r;
        const left = lis.filter((l) => !l.hours).map((l) => l.r);
        return {
          gap,
          hoursRight: left.every((r) => hours.left > r.right),
          hoursTop: Math.round(hours.top - ul.getBoundingClientRect().top),
          // the space between one left card and the next is exactly the row gap
          gaps: left.slice(1).map((r, i) => Math.round(r.top - left[i].bottom)),
        };
      });
      expect(lay.hoursRight, c.slug).toBe(true);
      expect(lay.hoursTop, c.slug).toBe(0);
      for (const g of lay.gaps) expect(g, `${c.slug}: ${lay.gaps.join('/')}`).toBe(lay.gap);
    }
  });

  test('gap between the header and the breadcrumb equals the one on /clinics.html (360, 390, landscape, 1440)', async ({ page }) => {
    const gap = () => page.evaluate(() => Math.round(document.querySelector('main nav')!.getBoundingClientRect().top - document.querySelector('header.site-header')!.getBoundingClientRect().bottom));
    for (const [w, h] of [[360, 780], [390, 844], [844, 390], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/clinics.html');
      const ref = await gap();
      for (const c of clinics.filter((x) => x.ownPage !== false)) {
        await page.goto(`/${c.slug}.html`);
        expect(await gap(), `${c.slug} @${w}`).toBe(ref);
      }
    }
  });
});

test.describe('Metabolic Health Check (follow-up 4 Dec): price box first on phones, two columns from 900 px', () => {
  test('phones: the price box comes before the tests, and Book on WhatsApp is on the first screen (above the action bar)', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'phone sizes');
    for (const [w, h] of [[360, 780], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/metabolic-check.html');
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(`main .pkg ${s}`)!.getBoundingClientRect();
        const bar = document.querySelector('.action-bar')!.getBoundingClientRect();
        return { buyTop: box('.pkg-buy').top, testsTop: box('.pkg-tests').top, book: box('.pkg-book').bottom, barTop: bar.top };
      });
      expect(r.buyTop, `@${w}`).toBeLessThan(r.testsTop);
      expect(r.book, `@${w}: Book on WhatsApp bottom vs the bar top`).toBeLessThanOrEqual(r.barTop);
      const buy = page.locator('main .pkg-buy').first();
      await expect(buy.locator('.pkg-name')).toHaveText('Metabolic Health Check');
      await expect(buy.locator('.pkg-price')).toHaveText('₹1,799');
      await expect(buy.locator('.pkg-was')).toHaveText('₹3,999 if booked test by test');
      await expect(buy.locator('.pkg-inc li')).toHaveCount(3);
      await expect(buy.locator('.pkg-acts a')).toHaveText(['Book on WhatsApp', 'Call 799 4884 799']);
    }
  });

  test('900 px and up: two columns, tests left and price box right', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop sizes');
    for (const w of [900, 1440]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/metabolic-check.html');
      const r = await page.evaluate(() => {
        const t = document.querySelector('main .pkg-tests')!.getBoundingClientRect();
        const b = document.querySelector('main .pkg-buy')!.getBoundingClientRect();
        return { tRight: t.right, bLeft: b.left, tTop: Math.round(t.top), bTop: Math.round(b.top) };
      });
      expect(r.tRight, `@${w}`).toBeLessThanOrEqual(r.bLeft);
      expect(r.tTop, `@${w}`).toBe(r.bTop);
    }
  });
});
