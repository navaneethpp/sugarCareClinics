import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Clinic card = the demo's #home-clinics card (Jithin's Phase 2 follow-up, 4 Dec 2026; demo-v16 .clin2 / .cc /
// clinicList()). ONE card component on home and on /clinics.html. Action row: equal columns in ONE row at every width,
// grid repeat(N, minmax(0, 1fr)) so content can't stretch a column; icons only from 400 px (labels only below);
// below 360 px the card side padding is 14 px and the gap 6 px (label stays 14 px, buttons ≥ 44 px).
// Data is read from src/content — the same files the pages are built from.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');

const ROOT = process.cwd();
const clinics = readdirSync(path.join(ROOT, 'src/content/clinics')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(path.join(ROOT, 'src/content/clinics', f), 'utf8')))
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
// a map link that opens the place: Google Maps short link or a /maps/place/ link (allow-list; anything else is a search)
const PLACE = /^https:\/\/(maps\.app\.goo\.gl\/[A-Za-z0-9_-]+|(www\.)?google\.[a-z.]+\/maps\/place\/[^?#\s]+)$/;
const isPlace = (u?: string) => !!u && PLACE.test(u);
const WA = 'https://wa.me/919292025379?text=';
const TEL = 'tel:+917994884799';

test.describe('one card, every clinic, demo content', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'markup only — once is enough'));

  test('home lists every clinic in the demo order (Online first), with the same card markup as /clinics.html', async ({ page }) => {
    const cards = async (url: string) => {
      await page.goto(url);
      return page.locator('main article.clinic-card').evaluateAll((els) => els.map((el) => ({
        id: el.id,
        cls: el.className,
        // the heading level differs (home h3 under the section h2; /clinics h2 under the page h1), and the tap hook's
        // page type (home / clinics, Phase 4 task 4.2) — nothing else may
        html: el.innerHTML.replace(/<(\/?)h[23]\b/g, '<$1h').replace(/ data-page-type="[a-z-]+"/g, ''),
      })));
    };
    const home = await cards('/');
    const list = await cards('/clinics.html');
    expect(home.map((c) => c.id)).toEqual(clinics.map((c) => `clinic-${c.slug}`));
    // the demo's order as a fixed list (demo-v16 clinicList()), so a data change can't move it unnoticed
    expect(home.map((c) => c.id.replace('clinic-', ''))).toEqual(['online-consultation', 'calicut', 'kondotty', 'areekode', 'chemmad', 'tirur', 'edappal', 'punnayurkulam', 'padinjarangadi', 'kanjirathani']);
    expect(home[0].id).toBe('clinic-online-consultation');
    expect(home).toEqual(list);
  });

  test('card content top to bottom: icon + name (link to its page), address only if filled, timings line, action row — no hours or "open now"', async ({ page }) => {
    for (const url of ['/', '/clinics.html']) {
      await page.goto(url);
      for (const c of clinics) {
        const card = page.locator(`#clinic-${c.slug}`);
        const online = c.type === 'online';
        await expect(card.locator('.cc-name .ico').first(), c.slug).toHaveAttribute('data-icon', online ? 'video' : 'pin');
        if (c.ownPage === false) await expect(card.locator('.cc-name a'), c.slug).toHaveCount(0);
        else await expect(card.locator('.cc-name a'), c.slug).toHaveAttribute('href', `/${c.slug}.html`);
        const addr = online ? c.tagline : c.address;
        if (addr) await expect(card.locator('.cc-addr'), c.slug).toHaveText(addr);
        else await expect(card.locator('.cc-addr'), c.slug).toHaveCount(0);
        await expect(card.locator('.cc-timings'), c.slug).toHaveText('Timings and doctor days: call 799 4884 799');
        await expect(card.locator('.cc-today, details, .cc-week, .cc-docs'), c.slug).toHaveCount(0);
        await expect(card, c.slug).not.toContainText(/Open now|Opening hours|Consultation now|Next consultation|Closed/);
        // order: name, address, timings, actions
        const order = await card.evaluate((el) => [...el.children].map((ch) => ch.className.split(' ')[0]));
        expect(order, c.slug).toEqual(['cc-name', ...(addr ? ['cc-addr'] : []), 'cc-timings', 'cc-acts']);
      }
    }
  });

  test('action buttons: Call (filled), WhatsApp, Directions / Book — links and labels from the brief; no Google search links', async ({ page }) => {
    await page.goto('/clinics.html');
    for (const c of clinics) {
      const card = page.locator(`#clinic-${c.slug}`);
      const online = c.type === 'online';
      const btns = card.locator('.cc-acts > a');
      const expected = online ? ['Call', 'WhatsApp', 'Book'] : isPlace(c.mapsUrl) ? ['Call', 'WhatsApp', 'Directions'] : ['Call', 'WhatsApp'];
      await expect(card.locator('.cc-acts > a .cc-label'), c.slug).toHaveText(expected);
      const call = btns.nth(0);
      await expect(call, c.slug).toHaveAttribute('href', TEL);
      await expect(call, c.slug).toHaveAttribute('aria-label', `Call to book at SugarCARE ${c.name}`);
      await expect(call, c.slug).toHaveClass(/\bcc-p\b/);
      const msg = online ? 'Hi, I want to book an online consultation.' : `Hi, I want to book a visit at SugarCARE ${c.town}.`;
      const wa = btns.nth(1);
      expect(decodeURIComponent((await wa.getAttribute('href'))!), c.slug).toBe(WA + msg);
      await expect(wa, c.slug).toHaveAttribute('aria-label', `WhatsApp — SugarCARE ${c.name}`);
      if (online) {
        // UI-FIXES-1 A (Navaneeth, 10 Dec 2026): "Video" became "Book". No page takes a preselected "Online consultation" (no query, hash or
        // form field in src/), so Book opens WhatsApp 929 with the online booking message. Outline like WhatsApp, calendar icon, the name
        // starts with the visible "Book" and adds the WhatsApp hint for screen readers.
        const book = btns.nth(2);
        expect(decodeURIComponent((await book.getAttribute('href'))!)).toBe(WA + 'Hi, I want to book an online consultation.');
        await expect(book).toHaveAttribute('href', 'https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20an%20online%20consultation.');
        await expect(book).toHaveAttribute('rel', /noopener/);
        await expect(book).not.toHaveAttribute('aria-label', /.*/);
        await expect(book).toHaveAccessibleName('Book (opens WhatsApp)');
        await expect(book).not.toHaveClass(/\bcc-p\b/);
        await expect(book.locator('.ico')).toHaveAttribute('data-icon', 'calendar');
        await expect(card.locator('.cc-acts [data-icon="video"]')).toHaveCount(0);
        const [w, k] = await Promise.all([btns.nth(1), book].map((b) => b.evaluate((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return { h: Math.round(r.height), bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor, color: s.color, radius: s.borderTopLeftRadius, font: s.fontSize + ' ' + s.fontWeight }; })));
        expect(k, 'Book looks like the WhatsApp button (outline)').toEqual(w);
        expect(k.h).toBeGreaterThanOrEqual(44);
      } else if (isPlace(c.mapsUrl)) {
        await expect(btns.nth(2), c.slug).toHaveAttribute('href', c.mapsUrl);
        await expect(btns.nth(2), c.slug).toHaveAttribute('aria-label', `Directions to SugarCARE ${c.name}`);
      }
    }
    // Kanjirathani's stored link is the demo's Google search link (data left as it is until Phase 6): no button
    await expect(page.locator('#clinic-kanjirathani .cc-acts > a')).toHaveText(['Call', 'WhatsApp']);
  });

  test('no Google search map links in any built page; every map link in dist is a place link (allow-list)', () => {
    const DIST = path.join(ROOT, 'dist');
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
    let seen = 0;
    for (const f of files(DIST)) {
      const html = readFileSync(f, 'utf8');
      const at = path.relative(DIST, f);
      expect(html, at).not.toMatch(/google\.[a-z.]+\/(maps\/)?search/);
      // every link to Google Maps anywhere (Directions buttons, .cp-maps, BookEnd, JSON-LD hasMap) must open a place
      for (const m of html.matchAll(/https:\/\/(?:[a-z0-9-]+\.)*(?:goo\.gl|google\.[a-z.]+)\/[^"'\s<>\\]*/g)) {
        seen++;
        expect(PLACE.test(m[0].replace(/&amp;/g, '&')), `${at}: ${m[0]}`).toBe(true);
      }
    }
    expect(seen, 'map links found in dist').toBeGreaterThan(0);
  });
});

/** every card's action row, measured */
async function measure(page: Page) {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main article.clinic-card')].map((card) => {
    const row = card.querySelector<HTMLElement>('.cc-acts')!;
    const cs = getComputedStyle(card);
    const inner = card.getBoundingClientRect();
    const left = inner.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
    const right = inner.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    const btns = [...row.querySelectorAll<HTMLElement>(':scope > a')].map((b) => {
      const r = b.getBoundingClientRect();
      const bs = getComputedStyle(b);
      const label = b.querySelector<HTMLElement>('.cc-label')!;
      // spare room = content box width − (label text + shown icon + gap)
      const icon = [...b.querySelectorAll<SVGElement>('.ico')].find((i) => getComputedStyle(i).display !== 'none');
      const range = document.createRange(); range.selectNodeContents(label);
      const textW = range.getBoundingClientRect().width;
      const content = r.width - parseFloat(bs.borderLeftWidth) - parseFloat(bs.borderRightWidth) - parseFloat(bs.paddingLeft) - parseFloat(bs.paddingRight);
      const used = textW + (icon ? icon.getBoundingClientRect().width + parseFloat(bs.columnGap || '0') : 0);
      return {
        text: label.textContent!.trim(), top: Math.round(r.top), left: r.left, right: r.right, w: r.width, h: r.height,
        cut: b.scrollWidth > b.clientWidth || label.scrollWidth > label.clientWidth,
        lines: Math.round(label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)),
        icon: !!icon, font: parseFloat(bs.fontSize), radius: bs.borderTopLeftRadius, spare: content - used,
      };
    });
    return { id: card.id, left, right, padL: cs.paddingLeft, padR: cs.paddingRight, gap: getComputedStyle(row).columnGap, cols: getComputedStyle(row).gridTemplateColumns.split(' ').length, btns };
  }));
}

function problems(cards: Awaited<ReturnType<typeof measure>>, width: number): string[] {
  const out: string[] = [];
  for (const c of cards) {
    const ws = c.btns.map((b) => b.w);
    if (new Set(c.btns.map((b) => b.top)).size !== 1) out.push(`${c.id}: buttons on more than one line`);
    if (Math.max(...ws) - Math.min(...ws) > 1) out.push(`${c.id}: widths ${ws.map((w) => w.toFixed(1)).join('/')}`);
    if (c.cols !== c.btns.length) out.push(`${c.id}: ${c.cols} columns for ${c.btns.length} buttons`);
    for (const b of c.btns) {
      if (b.h < 44) out.push(`${c.id} ${b.text}: ${b.h}px tall`);
      if (b.cut) out.push(`${c.id} ${b.text}: label cut`);
      if (b.lines !== 1) out.push(`${c.id} ${b.text}: label on ${b.lines} lines`);
      if (b.font < 14) out.push(`${c.id} ${b.text}: ${b.font}px label`);
      if (b.radius !== '12px') out.push(`${c.id} ${b.text}: radius ${b.radius}`);
      if (b.left < c.left - 0.5 || b.right > c.right + 0.5) out.push(`${c.id} ${b.text}: past the card edge (${b.left.toFixed(1)}…${b.right.toFixed(1)} of ${c.left.toFixed(1)}…${c.right.toFixed(1)})`);
      if (b.spare < 0) out.push(`${c.id} ${b.text}: overflows by ${(-b.spare).toFixed(1)}px`);
      // icons from 400 px, at every width (each card is then at least 360 px wide)
      const wantIcon = width >= 400;
      if (b.icon !== wantIcon) out.push(`${c.id} ${b.text}: icon ${b.icon ? 'shown' : 'missing'} at ${width}`);
    }
    const narrow = width < 360;
    if (c.padL !== (narrow ? '14px' : '18px') || c.padR !== c.padL) out.push(`${c.id}: side padding ${c.padL}/${c.padR}`);
    if (c.gap !== (narrow ? '6px' : '8px')) out.push(`${c.id}: gap ${c.gap}`);
  }
  return out;
}

const WIDTHS = [320, 360, 390, 400, 1440];
test.describe('action row geometry', () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'sizes are set per test'));

  for (const width of WIDTHS) {
    test(`${width}px: one row, equal widths (±1), ≥44px, 12px radius, 14px label not cut, inside the card, icons only from 400`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const url of ['/', '/clinics.html']) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.fonts.check('700 14px "Plus Jakarta Sans"'))).toBe(true);
        const cards = await measure(page);
        expect(cards.length).toBe(clinics.length);
        expect(problems(cards, width), `${url} @${width}`).toEqual([]);
        const min = Math.min(...cards.flatMap((c) => c.btns.map((b) => b.spare)));
        test.info().annotations.push({ type: `spare px @${width} webfont ${url}`, description: min.toFixed(1) });
      }
    });
  }

  // icons from 400 px at EVERY width (Jithin: "From 400px up: icons back") — so a card is never narrower than 360 px
  // (grid minimum 360 px). 773/774 and 1147/1148: the widths where a 2nd / 3rd column starts (narrowest cards, 360 px)
  test('in-between widths (two cards a row, tablets, phones on their side): still one row, icons, nothing cut or past the edge', async ({ page }) => {
    for (const width of [540, 640, 654, 660, 768, 773, 774, 844, 968, 1024, 1147, 1148, 1200]) {
      await page.setViewportSize({ width, height: 800 });
      for (const url of ['/', '/clinics.html']) {
        await page.goto(url);
        await page.evaluate(() => document.fonts.ready);
        const cards = await measure(page);
        expect(problems(cards, width), `${url} @${width}`).toEqual([]);
        for (const c of cards) expect(c.right - c.left, `${url} @${width} ${c.id}: card content width`).toBeGreaterThanOrEqual(321.5);
      }
    }
  });

  for (const width of [320, 400, 774, 1148]) {
    test(`${width}px with the webfont blocked (fallback font): still one row, nothing cut or past the edge`, async ({ page }) => {
      await page.route(/\.woff2?(\?|$)/, (r) => r.abort());
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/clinics.html');
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.fonts.check('700 14px "Plus Jakarta Sans"')), 'webfont must really be blocked').toBe(false);
      const cards = await measure(page);
      expect(problems(cards, width), `fallback @${width}`).toEqual([]);
      const min = Math.min(...cards.flatMap((c) => c.btns.map((b) => b.spare)));
      test.info().annotations.push({ type: `spare px @${width} fallback`, description: min.toFixed(1) });
    });
  }
});

test('1440: the cards follow the demo grid (.clin2: 14px gap, 3 columns — at least 360px each, so icons fit) and the Online card is lavender', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'desktop size');
  await page.goto('/');
  const g = await page.locator('#home-clinics .clinic-grid').evaluate((el) => {
    const cs = getComputedStyle(el);
    return { gap: cs.columnGap, rowGap: cs.rowGap, cols: cs.gridTemplateColumns.split(' ').map(parseFloat) };
  });
  expect(g.gap).toBe('14px');
  expect(g.rowGap).toBe('14px');
  expect(g.cols.length).toBe(3);
  for (const w of g.cols) expect(w).toBeGreaterThanOrEqual(360);
  const online = await page.locator('#clinic-online-consultation').evaluate((el) => getComputedStyle(el).backgroundColor);
  const lav = await page.locator('.blk-lav').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  const other = await page.locator('#clinic-kondotty').evaluate((el) => {
    const cs = getComputedStyle(el); return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, pad: cs.padding, border: cs.borderTopWidth };
  });
  expect(online).toBe(lav); // demo .cc.online = the lavender band (--lav, from the brand tint)
  expect(other).toEqual({ bg: 'rgb(255, 255, 255)', radius: '22px', pad: '18px 18px 14px', border: '1px' });
});
