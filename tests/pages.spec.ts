import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

// Phase 2 page checks on the normal build (dist/): NAP, consent gate, banned words, images, JSON-LD, sources.
// Data is read from src/content — the same files the pages are built from.
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const readJsonDir = (dir: string) =>
  readdirSync(path.join(ROOT, 'src/content', dir)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content', dir, f), 'utf8')));
const clinics = readJsonDir('clinics');
const doctors = readJsonDir('doctors');
const dietitians = readJsonDir('dietitians');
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
      if (c.type === 'clinic' && c.address) await expect(page.locator('.cp-addr'), c.slug).toHaveText(c.address); // no English town added to a Malayalam address
      await expect(page.locator('.cp-call'), c.slug).toHaveAttribute('href', c.phone ? `tel:+91${c.phone}` : BOOKING_TEL);
      const wa = await page.locator('.cp-wa').getAttribute('href');
      expect(decodeURIComponent(wa!), c.slug).toBe(
        c.type === 'online' ? 'https://wa.me/919292025379?text=Hi, I want to book an online consultation.' : `https://wa.me/919292025379?text=Hi, I want to book a visit at SugarCARE ${c.town}.`);
      if (c.mapsUrl) await expect(page.locator('.cp-maps'), c.slug).toHaveAttribute('href', c.mapsUrl);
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

  test('addresses: Malayalam exactly as in the data, lang="ml", Noto Sans Malayalam (self-hosted, loaded); English town as heading', async ({ page }) => {
    const ml = clinics.filter((c) => /[\u0D00-\u0D7F]/.test(c.address ?? ''));
    expect(ml.length).toBe(8);
    const check = async (loc: ReturnType<typeof page.locator>, c: (typeof clinics)[number]) => {
      await expect(loc, c.slug).toHaveText(c.address);
      await expect(loc, c.slug).toHaveAttribute('lang', 'ml');
      const st = await loc.evaluate((el) => { const cs = getComputedStyle(el); return { font: cs.fontFamily, lh: parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) }; });
      expect(st.font, c.slug).toContain('Noto Sans Malayalam');
      expect(st.lh, c.slug).toBeGreaterThanOrEqual(1.6);
    };
    await page.goto('/clinics.html');
    for (const c of ml) {
      await check(page.locator(`#clinic-${c.slug} .cc-addr`), c);
      await expect(page.locator(`#clinic-${c.slug} .cc-name`), c.slug).toHaveText(c.name); // English town name
    }
    expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Noto Sans Malayalam"', 'അ'); })).toBe(true);
    for (const c of ml) {
      await page.goto(`/${c.slug}.html`);
      await check(page.locator('.cp-addr'), c);
    }
    // an English address (Kanjirathani, demo) is not marked as Malayalam
    await page.goto('/clinics.html');
    await expect(page.locator('#clinic-kanjirathani .cc-addr')).not.toHaveAttribute('lang', 'ml');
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

  test('clinic cards with timings: consultation wording, never opening hours / open / closed', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics.filter(hasTimings)) {
      const card = page.locator(`#clinic-${c.slug}`);
      await expect(card.locator('.cc-week summary'), c.slug).toHaveText('See all consultation hours');
      await expect(card, c.slug).not.toContainText(/Opening hours|Open now|Opens at|Closed/);
      await expect(card.locator('.cc-today'), c.slug).toHaveText(/^(Consultation now, until .+|Next consultation: .+|No consultation today\. Next consultation: .+)$/);
    }
  });

  test('Kanjirathani card (card only): consultation 9 am – 6 pm Mon–Sat (Jithin, 4 Dec), no consultation Sunday', async ({ page }) => {
    await page.goto('/clinics.html');
    const card = page.locator('#clinic-kanjirathani');
    await expect(card.locator('.cc-week dl > div', { hasText: 'Monday' })).toHaveText('Monday9 am – 6 pm');
    await expect(card.locator('.cc-week dl > div', { hasText: 'Saturday' })).toHaveText('Saturday9 am – 6 pm');
    await expect(card.locator('.cc-week dl > div', { hasText: 'Sunday' })).toHaveText('SundayNo consultation');
    await expect(card.locator('.cc-timings')).toHaveCount(0);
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
        const m = text.match(re);
        if (m) hits.push(`${f}: ${label} — "…${text.slice(Math.max(0, m.index! - 40), m.index! + 40).replace(/\s+/g, ' ')}…"`);
      }
    }
    expect(hits).toEqual([]);
  });

  test('the demo banner (AI faces), the two food photos and the demo doctor photos are not in dist/', () => {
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
