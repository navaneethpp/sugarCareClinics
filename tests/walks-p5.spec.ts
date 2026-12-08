import { test, expect, type Page, type Locator } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { site } from '../src/data/site';

const clinicSlugs = readdirSync('src/content/clinics').map((f) => f.replace(/\.json$/, ''));

// Phase 5 B3: tap-only walks at 390 and 1440. The FIRST page is the only typed URL: a `Walker` counts every navigation that was
// not started by one of its taps (a page.goto in the middle, a typed address) and the walk FAILS if there is one.
//   normal build   (dist/)      npx playwright test tests/walks-p5.spec.ts
//   every switch ON (dist-all/)  npm run test:walks-all   — the doctor walk and the consent walk need a test build (people with
//                                consent / the measuring switch are OFF in the real build)
// wa.me and YouTube are answered locally (route): nothing leaves the machine. A tel: link is checked by its href and by being tapped
// (a phone hands it to the dialer; there is no page to land on).
const ALL = process.env.WALKS_ALL === '1';
const waRoute = (page: Page) => page.context().route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>wa stub</title>' }));
const ytRoute = (page: Page) => page.context().route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>player stub</title>' }));

interface Row { walk: string; size: string; steps: string[]; typed: number; taps: number; tapOnly: boolean; pass: boolean; note: string }
const rows: Row[] = [];

class Walker {
  steps: string[] = [];
  typed = 0;
  taps = 0;
  private tapping = false;
  private strayNavigations: string[] = [];
  constructor(readonly page: Page) {
    page.on('framenavigated', (f) => { if (f === page.mainFrame() && !this.tapping && this.typed > 0 && !this.initial) this.strayNavigations.push(f.url()); });
  }
  private initial = true;
  /** the one typed address */
  async start(url: string) {
    this.typed++;
    this.initial = true;
    await this.page.goto(url);
    this.initial = false;
    this.steps.push(`open ${url} (typed)`);
  }
  /** a tap that may change the page; waits for the new address when `navigates` */
  async tap(what: string, target: Locator, { navigates = true }: { navigates?: boolean } = {}) {
    await target.scrollIntoViewIfNeeded();
    await expect(target, `${what}: visible`).toBeVisible();
    const box = await target.boundingBox();
    expect(box && box.width >= 44 && box.height >= 44, `${what}: a tap target of 44px`).toBeTruthy();
    this.tapping = true;
    try {
      const before = this.page.url();
      await target.click();
      if (navigates) await this.page.waitForURL((u) => u.href !== before, { waitUntil: 'domcontentloaded' });
    } finally { this.tapping = false; }
    this.taps++;
    const u = new URL(this.page.url());
    const own = u.hostname === new URL(this.page.context().pages()[0].url()).hostname && u.protocol === 'http:';
    this.steps.push(`tap ${what} → ${own ? u.pathname : `${u.hostname}${u.pathname} (left the site; stubbed)`}`);
  }
  /** a header / phone-menu / footer link by its address */
  async tapLink(what: string, href: string, where: 'any' | 'footer' = 'any') {
    const p = this.page;
    if (where === 'any') {
      const header = p.locator(`.site-header a[href="${href}"]:visible`).first();
      if (await header.count()) return this.tap(what, header);
      const menu = p.locator('.menu-btn');
      if (await menu.isVisible()) {
        this.tapping = true; await menu.click(); this.tapping = false; this.taps++; this.steps.push('tap Menu');
        return this.tap(what, p.locator(`.menu-nav a[href="${href}"], .menu-more a[href="${href}"]`).first());
      }
    }
    return this.tap(what, p.locator(`footer a[href="${href}"]:visible`).first());
  }
  verdict(): { tapOnly: boolean } { return { tapOnly: this.typed === 1 && this.strayNavigations.length === 0 }; }
  stray() { return this.strayNavigations; }
}

/** run a walk, record its row (steps, typed addresses, pass/fail) whatever happens */
async function walk(page: Page, name: string, size: string, body: (w: Walker) => Promise<void>) {
  const w = new Walker(page);
  let pass = false, note = '';
  try { await body(w); pass = true; } catch (e) { note = String((e as Error).message).split('\n')[0]; throw e; }
  finally {
    const v = w.verdict();
    if (pass && !v.tapOnly) { pass = false; note = `typed ${w.typed} addresses; stray navigations: ${w.stray().join(', ')}`; }
    rows.push({ walk: name, size, steps: w.steps, typed: w.typed, taps: w.taps, tapOnly: v.tapOnly, pass, note });
  }
  expect(w.verdict().tapOnly, `tap-only: ${w.stray().join(', ')}`).toBe(true);
  expect(w.typed, 'typed addresses').toBe(1);
}

test.afterAll(() => {
  mkdirSync('test-results', { recursive: true });
  writeFileSync(`test-results/b3-walks-${ALL ? 'all' : 'normal'}-${Date.now()}.json`, JSON.stringify(rows, null, 1));
  for (const r of rows) console.log(`B3 | ${r.walk} | ${r.size} | ${r.steps.length} steps (${r.taps} taps, ${r.typed} typed) | tap-only: ${r.tapOnly ? 'yes' : 'NO'} | ${r.pass ? 'pass' : `FAIL ${r.note}`} | ${r.steps.join(' ; ')}`);
});

const size = (page: Page) => `${page.viewportSize()!.width}`;
const waText = (u: string) => decodeURIComponent(new URL(u).searchParams.get('text') ?? '');

// ------------------------------------------------------------------ normal build
if (!ALL) {
  test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1' || !!process.env.TEST_TRACKING || !!process.env.TEST_SWITCHES, 'normal build only');

  test('Home → clinic → WhatsApp: a 929… link with the clinic named', async ({ page }) => {
    await waRoute(page);
    await walk(page, 'Home → clinic → WhatsApp', size(page), async (w) => {
      await w.start('/');
      await w.tap('clinic Kondotty (home)', page.locator('main a[href="/kondotty.html"]:visible').first());
      await expect(page.locator('h1')).toHaveText('SugarCARE Kondotty');
      await w.tap('WhatsApp (clinic page)', page.locator('.cp-wa'));
      await expect(page).toHaveURL(new RegExp(`^https://wa\\.me/91${site.whatsapp.digits}\\?text=`));
      expect(site.whatsapp.digits).toMatch(/^929/); // the 929… number is the WhatsApp one
      expect(waText(page.url())).toBe('Hi, I want to book a visit at SugarCARE Kondotty.');
    });
  });

  test('Home → clinic → Call: a tel:+91799… link', async ({ page }) => {
    await walk(page, 'Home → clinic → Call', size(page), async (w) => {
      await w.start('/');
      await w.tap('clinic Calicut (home)', page.locator('main a[href="/calicut.html"]:visible').first());
      await expect(page.locator('h1')).toHaveText('SugarCARE Calicut');
      const call = page.locator('.cp-call');
      await expect(call).toHaveAttribute('href', `tel:+91${site.call.digits}`);
      expect(site.call.digits).toMatch(/^799/); // the 799… number is the call one
      await w.tap('Call (clinic page)', call, { navigates: false });
      await expect(page).toHaveURL(/\/calicut\.html$/); // the dialer takes over; the page stays
    });
  });

  test('Home → programme → Book', async ({ page }) => {
    await waRoute(page);
    await walk(page, 'Home → programme → Book', size(page), async (w) => {
      await w.start('/');
      await w.tapLink('Programmes', '/programmes.html');
      await expect(page.locator('h1')).toBeVisible();
      await w.tap('Book this programme', page.locator('main a[href="/clinics.html"]', { hasText: 'Book this programme' }).first());
      await expect(page).toHaveURL(/\/clinics\.html$/);
      await w.tap('WhatsApp — a clinic (clinics list)', page.locator('#clinic-tirur').getByRole('link', { name: /^WhatsApp/ }));
      await expect(page).toHaveURL(new RegExp(`^https://wa\\.me/91${site.whatsapp.digits}\\?text=`));
      expect(waText(page.url())).toMatch(/SugarCARE Tirur/);
    });
  });

  test('Home → programmes → Metabolic Health Check → Book (WhatsApp with the package named)', async ({ page }) => {
    await waRoute(page);
    await walk(page, 'Home → programmes → Metabolic Health Check → Book', size(page), async (w) => {
      await w.start('/');
      await w.tapLink('Programmes', '/programmes.html');
      await w.tap('Metabolic Health Check', page.locator('main a[href="/metabolic-check.html"]').first());
      await w.tap('Book', page.locator('.pkg-book'));
      expect(waText(page.url())).toMatch(/^Hi, I want to book the Metabolic Health Check \(₹[\d,]+\)\.$/);
    });
  });

  test('Home → blog → post → clinic + WhatsApp', async ({ page }) => {
    await waRoute(page);
    await walk(page, 'Home → blog → post → clinic + WhatsApp', size(page), async (w) => {
      await w.start('/');
      await w.tap('first blog card', page.locator('main .post-card a.pc-link').first());
      await expect(page).toHaveURL(/\/blog\/[a-z-]+\.html$/);
      await w.tap('Book a visit (end of the post)', page.locator('.book-end a[href="/clinics.html"]').first());
      await w.tap('clinic Edappal (clinics list)', page.locator('#clinic-edappal .cc-name a'));
      await expect(page.locator('h1')).toHaveText('SugarCARE Edappal');
      await w.tap('WhatsApp (clinic page)', page.locator('.cp-wa'));
      expect(waText(page.url())).toBe('Hi, I want to book a visit at SugarCARE Edappal.');
    });
  });

  test('Any page → footer → every legal page → back home', async ({ page }) => {
    await walk(page, 'Any page → footer → every legal page → back home', size(page), async (w) => {
      await w.start('/clinics.html');
      const legal = await page.locator('footer a[href]:visible').evaluateAll((as) => {
        const col = as.map((a) => a.closest('ul')?.previousElementSibling?.textContent?.trim() === 'Legal' ? a.getAttribute('href')! : '').filter(Boolean);
        return [...new Set(col)];
      });
      expect(legal.length, 'legal links in the footer').toBeGreaterThanOrEqual(3) // Terms, Privacy, Sitemap (the 7 pages with no live version are not linked);
      for (const href of legal) {
        await w.tap(`footer ${href}`, page.locator(`footer a[href="${href}"]:visible`).first());
        await expect(page.locator('h1'), href).toHaveCount(1);
        await w.tap('logo → home', page.locator('.site-header .logo-link').first());
        await expect(page).toHaveURL(/\/$/);
        await w.tap('Clinics (back to where we were)', page.locator('footer a[href="/clinics.html"]:visible, .site-header a[href="/clinics.html"]:visible').first());
      }
    });
  });

  test('Video: tap → plays; "Open on YouTube" shows only after the tap', async ({ page }) => {
    await ytRoute(page);
    await walk(page, 'Video: tap → plays; Open on YouTube after the tap', size(page), async (w) => {
      await w.start('/');
      const first = page.locator('#home-videos button.yt').first();
      await first.scrollIntoViewIfNeeded();
      await expect(page.locator('.yt-open')).toHaveCount(0);
      await expect(page.locator('iframe')).toHaveCount(0);
      await w.tap('play the first video', first, { navigates: false });
      await expect(page.locator('#home-videos iframe')).toHaveCount(1);
      await expect(page.locator('#home-videos iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
      await expect(page.locator('#home-videos .yt-open')).toBeVisible();
    });
  });
}

// ------------------------------------------------------------------ every switch ON (dist-all/)
if (ALL) {
  test('Home → doctor → their clinic (test build: every person shown)', async ({ page }) => {
    await walk(page, 'Home → doctor → their clinic', size(page), async (w) => {
      await w.start('/');
      await page.locator('#cookie-banner').getByRole('button', { name: 'Reject' }).click(); // not a step: the banner covers the page on a phone
      await w.tapLink('Doctors', '/doctors.html');
      await w.tap('first doctor', page.locator('main a.doctor-card').first());
      await expect(page).toHaveURL(/\/doctors\/[a-z-]+\.html$/);
      const doctor = new URL(page.url()).pathname;
      await w.tap('the clinic the doctor sees patients at', page.locator('.pp-facts a[href$=".html"], main dd a[href$=".html"]').first());
      await expect(page).not.toHaveURL(new RegExp(`${doctor}$`));
      // a clinic page: one of the clinic files in src/content/clinics (the online clinic's h1 reads "Online consultation")
      expect(new URL(page.url()).pathname.slice(1, -5)).toMatch(new RegExp(`^(${clinicSlugs.join('|')})$`));
      await expect(page.locator('h1')).not.toHaveText('');
    });
  });

  test('Consent: Reject, then Accept, then change the choice again from the footer', async ({ page }) => {
    const choice = () => page.evaluate(() => { const v = Object.entries(localStorage).find(([k]) => /consent/i.test(k))?.[1]; return v ? JSON.parse(v).choice : null; });
    await walk(page, 'Consent: Reject → Accept → change again from the footer', size(page), async (w) => {
      await w.start('/');
      const banner = page.locator('#cookie-banner');
      await expect(banner).toBeVisible();
      await w.tap('Reject', banner.getByRole('button', { name: 'Reject' }), { navigates: false });
      await expect(banner).toBeHidden();
      expect(await choice()).toBe('rejected');
      await w.tap('footer Cookie settings', page.locator('footer button[data-cookie-open]'), { navigates: false });
      await expect(banner).toBeVisible();
      await w.tap('Accept', banner.getByRole('button', { name: 'Accept' }), { navigates: false });
      await expect(banner).toBeHidden();
      expect(await choice()).toBe('accepted');
      await w.tap('footer Privacy policy', page.locator('footer a[href="/privacy.html"]:visible').first());
      await expect(banner).toBeHidden(); // the choice is remembered on the next page
      await w.tap('footer Cookie settings (privacy page)', page.locator('footer button[data-cookie-open]'), { navigates: false });
      await expect(banner).toBeVisible();
      await w.tap('Reject (changed again)', banner.getByRole('button', { name: 'Reject' }), { navigates: false });
      expect(await choice()).toBe('rejected');
    });
  });
}
