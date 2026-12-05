import { test, expect, type Page } from '@playwright/test';

// Phase 4, task 4.1: fixes from Jithin's Phase 3 design review (5 Dec 2026). One test (or more) per review item.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1', 'normal build only');
const phoneOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'phone sizes are set in the test'));
const desktopOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'desktop only'));
const px = (page: Page, sel: string) => page.locator(sel).evaluateAll((els) =>
  els.filter((e) => (e as HTMLElement).checkVisibility()).map((e) => parseFloat(getComputedStyle(e).fontSize)));

test.describe('4.1.1 phone headings: h2 clearly smaller than h1', () => {
  phoneOnly();
  for (const url of ['/contact.html', '/privacy.html', '/blog/diabetes-bp-kidneys.html', '/our-story.html']) {
    test(`${url}: at 390 and 600, h1 34–36px, every section h2 26–28px`, async ({ page }) => {
      for (const width of [390, 600]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(url);
        const [h1] = await px(page, 'main h1');
        expect(h1, `${url} @${width} h1`).toBeGreaterThanOrEqual(34);
        expect(h1, `${url} @${width} h1`).toBeLessThanOrEqual(36);
        const h2 = await px(page, 'main h2');
        expect(h2.length).toBeGreaterThan(0);
        for (const s of h2) {
          expect(s, `${url} @${width} h2`).toBeGreaterThanOrEqual(26);
          expect(s, `${url} @${width} h2`).toBeLessThanOrEqual(28);
        }
      }
    });
  }
});

test.describe('4.1.2 dated news note: shorter, normal weight, amber, the word NOTE', () => {
  const NOTE = 'Each article shows us as we were on its date. February 2026 numbers (three clinics, 40,000 patients) were correct then.';
  for (const url of ['/', '/our-story.html', '/in-the-news.html']) {
    test(`${url}: one note, new words, weight 400, amber box labelled NOTE`, async ({ page }) => {
      await page.goto(url);
      const note = page.locator('main .news-note');
      await expect(note).toHaveCount(1);
      await expect(note).toHaveAttribute('role', 'note');
      await expect(note.locator('.notice-body')).toHaveText(NOTE);
      await expect(note.locator('.notice-label')).toHaveText('Note');
      expect(await note.locator('.notice-label').evaluate((e) => getComputedStyle(e).textTransform)).toBe('uppercase');
      expect(await note.locator('.notice-body').evaluate((e) => getComputedStyle(e).fontWeight)).toBe('400');
      // amber, never orange: the warn tokens
      const [bg, warn] = await note.evaluate((e) => [getComputedStyle(e).backgroundColor,
        (() => { const d = document.createElement('div'); d.style.background = 'var(--sc-warn-bg)'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; })()]);
      expect(bg).toBe(warn);
      // the February 2026 figures appear nowhere else on the page
      const rest = await page.locator('main').evaluate((m) => { const c = m.cloneNode(true) as HTMLElement; c.querySelectorAll('.news-note').forEach((n) => n.remove()); return c.innerText; });
      expect(rest).not.toMatch(/40,000|three clinics/i);
    });
  }
});

test('4.1.3 home news strip: 3 items on a phone (390), 6 on desktop (1440), always "See all news coverage"', async ({ page }, info) => {
  const phone = info.project.name === 'mobile-390';
  await page.goto('/');
  const sec = page.locator('main section', { has: page.locator('h2', { hasText: /^In the news$/ }) });
  const visible = await sec.locator('.news-card').evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).length);
  expect(visible).toBe(phone ? 3 : 6);
  await expect(sec.locator('a[href="/in-the-news.html"]')).toBeVisible();
  await expect(sec.locator('a[href="/in-the-news.html"]')).toHaveText('See all news coverage');
  // the breakpoint: 3 up to 600px, 6 from 601px
  if (phone) {
    for (const [w, n] of [[600, 3], [601, 6]] as const) {
      await page.setViewportSize({ width: w, height: 900 });
      expect(await sec.locator('.news-card').evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).length), `@${w}`).toBe(n);
    }
  }
  // Our story keeps all 6 on a phone (the review named the home strip only)
  await page.goto('/our-story.html');
  const story = await page.locator('main .news-card').evaluateAll((els) => els.filter((e) => (e as HTMLElement).checkVisibility()).length);
  expect(story).toBe(6);
});

test.describe('4.1.4 1440: hero starts on the logo\'s left edge; one container width', () => {
  desktopOnly();
  test('every page with a hero (breadcrumb): breadcrumb, h1, intro and every main container line up with the header logo', async ({ page }) => {
    const { readdirSync } = await import('node:fs');
    const pathMod = await import('node:path');
    const DIST = pathMod.join(process.cwd(), 'dist');
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(pathMod.join(dir, e.name)) : e.name.endsWith('.html') ? [pathMod.relative(DIST, pathMod.join(dir, e.name)).split(pathMod.sep).join('/')] : []);
    const pages = walk(DIST).filter((f) => f !== 'index.html' && f !== '404.html').map((f) => `/${f}`).sort();
    expect(pages.length).toBeGreaterThan(25);
    const bad: string[] = [];
    let heroes = 0;
    for (const url of pages) {
      await page.goto(url);
      const r = await page.evaluate(() => {
        const left = (el: Element | null) => (el ? Math.round(el.getBoundingClientRect().left) : null);
        const logo = left(document.querySelector('header.site-header .logo-link'));
        const crumb = document.querySelector('main nav[aria-label="Breadcrumb"]');
        if (!crumb) return null;
        const h1 = document.querySelector('main h1');
        let intro = h1?.nextElementSibling ?? null;
        while (intro && intro.tagName !== 'P') intro = intro.nextElementSibling;
        // content edge of every container in main (box left + its left padding), and its width
        const wraps = [...document.querySelectorAll('main .wrap')].filter((w) => (w as HTMLElement).checkVisibility()).map((w) => {
          const cs = getComputedStyle(w); const b = w.getBoundingClientRect();
          return { cls: w.className, left: Math.round(b.left + parseFloat(cs.paddingLeft)), width: Math.round(b.width) };
        });
        return { logo, crumb: left(crumb), h1: left(h1), intro: left(intro), wraps };
      });
      if (!r) continue;
      heroes++;
      for (const k of ['crumb', 'h1', 'intro'] as const) if (r[k] !== null && Math.abs(r[k]! - r.logo!) > 1) bad.push(`${url}: ${k} at ${r[k]}, logo at ${r.logo}`);
      for (const w of r.wraps) if (Math.abs(w.left - r.logo!) > 1) bad.push(`${url}: .${w.cls} starts at ${w.left}, logo at ${r.logo}`);
      if (new Set(r.wraps.map((w) => w.width)).size > 1) bad.push(`${url}: containers of different widths ${[...new Set(r.wraps.map((w) => w.width))].join('/')}`);
    }
    expect(heroes).toBeGreaterThan(25);
    expect(bad).toEqual([]);
  });

  // review finding: the 820px column cap must not widen paragraphs past their 60ch reading width
  test('paragraphs on text pages keep their 60ch reading width (legal, About, Contact, Pricing)', async ({ page }) => {
    for (const url of ['/privacy.html', '/about.html', '/contact.html', '/pricing.html']) {
      await page.goto(url);
      const wide = await page.locator('main .wrap.narrow > p').evaluateAll((ps) => ps.map((p) => {
        const ch = (() => { const s = document.createElement('span'); s.textContent = '0'; p.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w; })();
        return { text: p.textContent!.trim().slice(0, 30), width: p.getBoundingClientRect().width, max: 60 * ch };
      }).filter((x) => x.width > x.max + 1));
      expect(wide, url).toEqual([]);
    }
  });
});

test('4.1.5 Backed by: PedalStart tile 320–400px, left-aligned; subtitle for partners only (no person backer shown)', async ({ page }, info) => {
  await page.goto('/our-story.html');
  const sec = page.locator('#backers');
  await expect(sec.locator('h2 + p')).toHaveText('Partners who believe small-town Kerala deserves better diabetes care.');
  await expect(sec).not.toContainText('People and partners');
  const tile = await sec.locator('.bk-logo').boundingBox();
  const h2 = await sec.locator('h2').boundingBox();
  expect(Math.abs(tile!.x - h2!.x)).toBeLessThanOrEqual(1); // left edge = the heading's
  if (info.project.name === 'desktop-1440') {
    expect(tile!.width).toBeGreaterThanOrEqual(320);
    expect(tile!.width).toBeLessThanOrEqual(400);
  } else {
    expect(tile!.width).toBeLessThanOrEqual(400);
  }
});

test('4.1.6 home blog cards: a visible "Read article" line with an arrow inside each card link; the whole card taps through', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('main .post-card');
  const n = await cards.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const a = cards.nth(i).locator('a');
    await expect(a).toHaveCount(1);
    const title = (await cards.nth(i).locator('h3').innerText()).trim();
    await expect(a).toBeVisible();
    // visible words only (the full name, with the title, is the aria-label)
    expect(await a.evaluate((el) => { const c = el.cloneNode(true) as HTMLElement; c.querySelectorAll('.sr-only').forEach((x) => x.remove()); return c.textContent!.trim(); })).toBe('Read article');
    await expect(a.locator('svg')).toHaveCount(1);
    await expect(a).toHaveAccessibleName(`Read article: ${title}`);
    await expect(a).toHaveAttribute('href', /^\/blog\/[a-z0-9-]+\.html$/);
  }
  // the same card on /blog.html (h2 titles there)
  await page.goto('/blog.html');
  for (const c of await page.locator('main .post-card').all()) {
    const title = (await c.locator('h2').innerText()).trim();
    await expect(c.locator('a')).toHaveAccessibleName(`Read article: ${title}`);
  }
  await page.goto('/');
  // a tap on the card's title (not the link line) still opens the post
  const href = await cards.first().locator('a').getAttribute('href');
  // (the link's ::after covers the card, so tap the spot on screen where the title is)
  await cards.first().scrollIntoViewIfNeeded();
  const t = (await cards.first().locator('h3').boundingBox())!;
  await page.mouse.click(t.x + 10, t.y + t.height / 2);
  await expect(page).toHaveURL(new RegExp(href!.replace(/\./g, '\\.') + '$'));
});

test.describe('4.1.7 phone menu: a short secondary list under Book a visit / Call', () => {
  phoneOnly();
  test('Our doctors, Pricing, Blog, Our story, Contact us — 44px rows, lighter than the main items, built pages only', async ({ page }) => {
    await page.goto('/');
    await page.locator('.menu-btn').click();
    const panel = page.locator('#menu-panel');
    await expect(panel).toBeVisible();
    const more = panel.locator('.menu-more a');
    await expect(more).toHaveText(['Our doctors', 'Pricing', 'Blog', 'Our story', 'Contact us']); // footer order (Jithin, 5 Dec)
    await expect(more.nth(0)).toHaveAttribute('href', '/doctors.html');
    await expect(more.nth(4)).toHaveAttribute('href', '/contact.html');
    const actions = (await panel.locator('.menu-actions').boundingBox())!;
    const first = (await more.first().boundingBox())!;
    expect(first.y).toBeGreaterThanOrEqual(actions.y + actions.height); // under Book a visit / Call
    const style = (sel: string) => panel.locator(sel).first().evaluate((e) => ({ size: parseFloat(getComputedStyle(e).fontSize), weight: +getComputedStyle(e).fontWeight }));
    const main = await style('.menu-nav a');
    for (let i = 0; i < 5; i++) {
      const b = (await more.nth(i).boundingBox())!;
      expect(b.height).toBeGreaterThanOrEqual(44);
      const s = await more.nth(i).evaluate((e) => ({ size: parseFloat(getComputedStyle(e).fontSize), weight: +getComputedStyle(e).fontWeight }));
      expect(s.size).toBeGreaterThanOrEqual(14);
      expect(s.size).toBeLessThan(main.size);
      expect(s.weight).toBeLessThan(main.weight);
    }
    // built pages only: none of them is on the pending list
    const { readFileSync } = await import('node:fs');
    const pending = readFileSync('tests/pending-links.txt', 'utf8').split('\n').filter((l) => l.startsWith('/'));
    for (const h of await more.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) expect(pending).not.toContain(h);
    // its own labelled list, not part of the main nav
    await expect(panel.locator('nav.menu-more')).toHaveAttribute('aria-label', 'More pages');
  });
});

test.describe('4.1.8 icon-only links: 44×44 and a name', () => {
  phoneOnly();
  test('footer social icons (390, 1440) and the icon-only header call button (phone held sideways 844×390, and 320)', async ({ page }) => {
    for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const icons = page.locator('.site-footer .social a');
      const names = ['YouTube', 'Instagram', 'LinkedIn', 'Facebook'];
      for (const [i, n] of names.entries()) await expect(icons.nth(i)).toHaveAccessibleName(new RegExp(`^SugarCARE on ${n}\\b`));
      await expect(icons.nth(4)).toHaveAccessibleName(/^Chat with SugarCARE on WhatsApp\b/);
      for (const b of await icons.evaluateAll((as) => as.map((a) => a.getBoundingClientRect()).map((r) => [r.width, r.height]))) {
        expect(b[0]).toBeGreaterThanOrEqual(44); expect(b[1]).toBeGreaterThanOrEqual(44);
      }
    }
    for (const vp of [{ width: 844, height: 390 }, { width: 320, height: 640 }]) {
      await page.setViewportSize(vp);
      await page.goto('/');
      const call = page.locator('.site-header .hcall');
      await expect(call).toBeVisible();
      // icon only: no visible number or word
      await expect(call.locator('.hcall-num')).toBeHidden();
      await expect(call.locator('.hcall-word')).toBeHidden();
      await expect(call).toHaveAccessibleName('Call 799 4884 799');
      await expect(call).toHaveAttribute('href', 'tel:+917994884799');
      const r = (await call.boundingBox())!;
      expect(r.width, `${vp.width}`).toBeGreaterThanOrEqual(44);
      expect(r.height, `${vp.width}`).toBeGreaterThanOrEqual(44);
    }
  });
});

test('4.1.9 footer: "Online consultation" sits in Care (it opens the clinic page), not in Legal', async ({ page }) => {
  await page.goto('/');
  const col = (title: string) => page.locator('.site-footer .fgrid > div', { has: page.locator('h2.fhead', { hasText: new RegExp(`^${title}$`) }) });
  await expect(col('Care').locator('a[href="/online-consultation.html"]')).toHaveText('Online consultation');
  await expect(col('Legal').locator('a[href="/online-consultation.html"]')).toHaveCount(0);
  await expect(page.locator('.site-footer a[href="/online-consultation.html"]')).toHaveCount(1);
});

test('4.1.10 data: Nirmal\'s title is "Co-founder and CEO" (still hidden: consent false)', async ({}, info) => {
  test.skip(info.project.name !== 'mobile-390', 'reads files — once is enough');
  const { readFileSync } = await import('node:fs');
  const t = JSON.parse(readFileSync('src/content/team/nirmal-n-r.json', 'utf8'));
  expect(t.title).toBe('Co-founder and CEO');
  expect(t.consent).toBe(false); // the name and title stay off every page (tests/pages.spec.ts checks the build)
});

test('4.1.10 casing: "Co-founder", never "Co-Founder", in any source or built file', async ({}, info) => {
  test.skip(info.project.name !== 'mobile-390', 'reads files — once is enough');
  const { readdirSync, readFileSync } = await import('node:fs');
  const pathMod = await import('node:path');
  const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(pathMod.join(dir, e.name)) : [pathMod.join(dir, e.name)]);
  const files = [...walk('src'), ...walk('dist')].filter((f) => /\.(astro|ts|json|css|html|xml|txt|md|mjs)$/.test(f));
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((f) => readFileSync(f, 'utf8').includes('Co-Founder'))).toEqual([]);
});

test('4.1.11 blog post breadcrumb: Home › Blog only, both links (the post title is the h1); JSON-LD keeps the full trail', async ({ page }) => {
  await page.goto('/blog/gulf-parents.html');
  const crumbs = page.locator('main nav[aria-label="Breadcrumb"] li');
  await expect(crumbs).toHaveText(['Home', 'Blog']);
  await expect(crumbs.locator('a')).toHaveCount(2);
  await expect(crumbs.nth(1).locator('a')).toHaveAttribute('href', '/blog.html');
  await expect(page.locator('main nav[aria-label="Breadcrumb"] [aria-current]')).toHaveCount(0);
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  const trail = ld.flatMap((t) => { const j = JSON.parse(t); return Array.isArray(j) ? j : [j]; }).find((b) => b['@type'] === 'BreadcrumbList');
  expect(trail.itemListElement).toHaveLength(3);
});

test('4.1.12 post kicker: same colour (--brand-fg), size and weight on the card and on the post page', async ({ page }) => {
  const look = () => page.locator('main .pc-kicker').first().evaluate((e) => {
    const d = document.createElement('div'); d.style.color = 'var(--brand-fg)'; document.body.append(d);
    const brand = getComputedStyle(d).color; d.remove();
    const cs = getComputedStyle(e);
    return { color: cs.color, brand, size: cs.fontSize, weight: cs.fontWeight };
  });
  await page.goto('/blog.html');
  const card = await look();
  await page.goto('/blog/diabetes-bp-kidneys.html');
  const post = await look();
  expect(card.color).toBe(card.brand);
  expect(post).toEqual(card);
});

test('4.1.13 Our story: headings never skip a level (h1 → h2 → h3)', async ({ page }) => {
  await page.goto('/our-story.html');
  const levels = await page.locator('main :is(h1, h2, h3, h4, h5, h6)').evaluateAll((hs) => hs.map((h) => +h.tagName[1]));
  expect(levels[0]).toBe(1);
  const jumps = levels.flatMap((l, i) => (i > 0 && l > levels[i - 1] + 1 ? [`h${levels[i - 1]} → h${l}`] : []));
  expect(jumps).toEqual([]);
});

test('4.1.14 home blog card titles: no forced line break — a line breaks only when the next word does not fit', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const early = await page.locator('main .post-card h3').evaluateAll((hs) => hs.flatMap((h) => {
      const text = h.firstChild as Text;
      const words: { top: number; left: number; right: number }[] = [];
      for (const m of text.data.matchAll(/\S+/g)) {
        const r = document.createRange(); r.setStart(text, m.index!); r.setEnd(text, m.index! + m[0].length);
        const b = r.getBoundingClientRect(); words.push({ top: Math.round(b.top), left: b.left, right: b.right });
      }
      const box = h.getBoundingClientRect();
      const out: string[] = [];
      for (let i = 1; i < words.length; i++) {
        if (words[i].top === words[i - 1].top) continue;
        // word i starts a new line: it must not have fitted after word i-1 (a space ≈ 6px)
        const need = words[i - 1].right + 6 + (words[i].right - words[i].left);
        if (need <= box.right) out.push(`${text.data.slice(0, 40)}… breaks early (${Math.round(need)} ≤ ${Math.round(box.right)})`);
      }
      return out;
    }));
    expect(early, `@${width}`).toEqual([]);
  }
});

test.describe('4.1.15 1440: the dated news note is as wide as the card grid', () => {
  desktopOnly();
  for (const url of ['/', '/our-story.html', '/in-the-news.html']) {
    test(url, async ({ page }) => {
      await page.goto(url);
      const note = (await page.locator('main .news-note').boundingBox())!;
      const grid = (await page.locator('main .news-grid').first().boundingBox())!;
      expect(Math.abs(note.x - grid.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(note.width - grid.width)).toBeLessThanOrEqual(1);
    });
  }
});
