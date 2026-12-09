import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../src/data/site';
import { distDir } from './helpers/dist';
import { DRAFT, WARNING } from './helpers/draft';

// PREVIEW_ALL_PEOPLE=1 (npm run test:people) builds as if every doctor and dietitian had consent; the normal build shows only people with consent (nobody yet).
const PREVIEW = process.env.PREVIEW_ALL_PEOPLE === '1';

// Demo parity (demo v16 vs the built site): what the demo shows and the site now shows too. One block per page or home section,
// written before the page was changed (docs/demo-parity.md has the row for each). Content parts only — layout and tap sizes are
// covered by layout.spec.ts and the axe checks in home.spec.ts. Wording is copied from design-source/demo-v16/index.html.

test.describe('home › Modern medicine, backed by evidence (demo #home-evidence)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('heading, lead and the 3 tiles, in the demo order and words', async ({ page }) => {
    const sec = page.locator('#home-evidence');
    await expect(sec.locator('h2')).toHaveText('Modern medicine, backed by evidence.');
    await expect(sec.locator('p.muted.big').first()).toHaveText('Every treatment we use has been tested in proper research and is prescribed by a registered doctor. We track your progress with lab tests, not promises.');
    await expect(sec.locator('.tile h3')).toHaveText(['Tested in research', 'Registered doctors', 'Measured, not guessed']);
    await expect(sec.locator('.tile p')).toHaveText([
      'Medicines and advice follow national and international diabetes guidelines.',
      'Every prescription comes from a doctor registered with the medical council.',
      'HbA1c, kidney and other tests show whether your plan is working.',
    ]);
  });

  test('it sits between "Not one visit" and the WhatsApp chats', async ({ page }) => {
    const ids = await page.locator('main section[id]').evaluateAll((els) => els.map((e) => e.id));
    expect(ids.indexOf('home-care')).toBeLessThan(ids.indexOf('home-evidence'));
    expect(ids.indexOf('home-evidence')).toBeLessThan(ids.indexOf('home-how'));
  });

  test('the demo\'s amber warning is built (demo row 41, Jithin 6 Dec 2026): exact words, amber, a note, after the tiles, 14px or more', async ({ page }) => {
    const note = page.locator('#home-evidence [role="note"]');
    await expect(note).toHaveCount(1);
    await expect(note).toHaveText(WARNING); // the demo's sentence in the draft build; the fallback wording (docs/claims-to-review.md) in the default build
    await expect(page.locator('#home-evidence').getByRole('note')).toHaveCount(1);
    // reading order: heading, lead, the 3 tiles, THEN the warning (as in the demo)
    const order = await page.locator('#home-evidence').evaluate((sec) => {
      const pos = (sel: string) => sec.querySelector(sel)!;
      const after = (a: Element, b: Element) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return { tilesThenNote: after(pos('.tile:last-child'), pos('[role="note"]')), leadThenTiles: after(pos('p.muted.big'), pos('.tile')) };
    });
    expect(order).toEqual({ tilesThenNote: true, leadThenTiles: true });
    // the icon is decoration: hidden from the reading order
    await expect(note.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    const look = await note.evaluate((el) => {
      const cs = getComputedStyle(el), p = el.querySelector('p, .notice-body')!;
      return { bg: cs.backgroundColor, size: parseFloat(getComputedStyle(p).fontSize), inline: el.hasAttribute('style') };
    });
    expect(look.bg, 'amber tint (--st-pending-bg), never orange').toBe('rgb(254, 243, 199)');
    expect(look.size).toBeGreaterThanOrEqual(14);
    expect(look.inline, 'no inline style (the site\'s CSP)').toBe(false);
  });
});

test.describe('home › hero trust row (demo row 19, Jithin 6 Dec 2026)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('the items in the demo order: patients in Kerala (number from src/data/site.ts; draft build only), Doctor-led, Evidence-based modern medicine', async ({ page }) => {
    await expect(page.locator('.hero .trust li')).toHaveText(DRAFT ? [`${site.patients.text} patients in Kerala`, 'Doctor-led', 'Evidence-based modern medicine'] : ['Doctor-led', 'Evidence-based modern medicine']);
  });

  test('the number is read from site.ts: it is "60,000+" and no other count is typed on the page', async ({ page }) => {
    expect(site.patients.text).toBe('60,000+');
    if (DRAFT) await expect(page.locator('.hero .trust li').first()).toContainText(site.patients.text);
    else await expect(page.locator('.hero')).not.toContainText('60,000'); // a draft claim: hidden until approved
  });
});

test.describe('home › What we treat: the 3-circle diagram (demo #home-treat .ckm)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('one labelled picture: Heart, Kidneys, Sugar & weight and "One plan" in the middle', async ({ page }) => {
    const svg = page.locator('#home-treat svg[role="img"]');
    await expect(svg).toHaveCount(1);
    await expect(svg).toHaveAttribute('aria-label', 'Three overlapping circles: heart, kidneys, and sugar and weight, joined by one care plan in the middle');
    await expect(svg.locator('circle')).toHaveCount(3);
    await expect(svg.locator('text')).toHaveText(['Heart', 'Kidneys', 'Sugar & weight', 'One plan']);
  });

  test('it sits next to the heading and text, above the 8 tiles; no inline style (the site\'s CSP)', async ({ page }) => {
    const sec = page.locator('#home-treat');
    await expect(sec.locator('.ckm h2')).toHaveText('Diabetes is rarely just about sugar.');
    await expect(sec.locator('.ckm svg')).toHaveCount(1);
    await expect(sec.locator('.tile')).toHaveCount(8);
    expect(await sec.locator('svg [style], svg[style]').count()).toBe(0);
  });

  test('fits a phone: no sideways scroll', async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('home › Keep eating Kerala food (demo plate section)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('plate picture, heading, lead, 3 legend lines and the fine line, in the demo words', async ({ page }) => {
    const sec = page.locator('#home-plate');
    const svg = sec.locator('svg[role="img"]');
    await expect(svg).toHaveCount(1);
    await expect(svg).toHaveAttribute('aria-label', 'Illustrated Kerala plate: half vegetables, a quarter rice, a quarter fish curry');
    await expect(sec.locator('h2')).toHaveText('Keep eating Kerala food. Just plate it smarter.');
    await expect(sec.locator('p.muted')).toHaveText("Your dietitian builds a plan around what you already cook — rice, thoran, curry — not a diet you can't keep.");
    await expect(sec.locator('.legend li')).toHaveText([
      'Half the plate: vegetables and thoran',
      'A quarter: red rice or chapati',
      'A quarter: fish, egg, dal or chicken',
    ]);
    await expect(sec.locator('p.fine')).toHaveText('General guide. Your dietitian adjusts it for you.');
  });

  test('sits between weight care and the programmes; no inline style (CSP); no sideways scroll', async ({ page }) => {
    const ids = await page.locator('main section[id^="home-"]').evaluateAll((els) => els.map((e) => e.id));
    const i = ids.indexOf('home-plate');
    expect(ids[i - 1]).toBe('home-weight');
    expect(ids[i + 1]).toBe('home-plans');
    expect(await page.locator('#home-plate [style]').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});

test.describe('home › Meet your care team and Why we started (demo order: after programmes)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('care team, normal build (nobody has consent): the whole section is absent: no heading, no buttons, no "coming soon" line', async ({ page }) => {
    test.skip(PREVIEW, 'the normal build only');
    await expect(page.locator('#home-team')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Meet your care team' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See all doctors' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See all dietitians' })).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('profiles are coming soon');
  });

  test('care team, build with consent (PREVIEW_ALL_PEOPLE=1): heading, Doctors / Our dietitians, both buttons, cards', async ({ page }) => {
    test.skip(!PREVIEW, 'the PREVIEW_ALL_PEOPLE=1 build only (npm run test:people)');
    const sec = page.locator('#home-team');
    await expect(sec.locator('h2')).toHaveText('Meet your care team');
    await expect(sec.locator('h3')).toHaveText(['Doctors', 'Our dietitians']);
    await expect(sec.getByRole('link', { name: 'See all doctors' })).toHaveAttribute('href', '/doctors.html');
    await expect(sec.getByRole('link', { name: 'See all dietitians' })).toHaveAttribute('href', '/dietitians.html');
    expect(await sec.locator('.doctor-card').count()).toBeGreaterThan(0);
    await expect(sec).not.toContainText('profiles are coming soon');
  });

  test('nothing links to #home-team, and no built page has that id when nobody has consent', async () => {
    const dir = distDir();
    const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []));
    const linking = files(dir).filter((f) => /href="[^"]*#home-team"/.test(readFileSync(f, 'utf8')));
    expect(linking, 'a link to a section that may be absent would be a dead link').toEqual([]);
    if (!PREVIEW) expect(files(dir).filter((f) => /id="home-team"/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });

  test('why we started: demo words and "Read our story" → /our-story.html; the patient quote is not built', async ({ page }) => {
    const sec = page.locator('#home-why');
    await expect(sec.locator('h2')).toHaveText('Why we started SugarCARE');
    await expect(sec.locator('p.muted')).toHaveText("Kerala's diabetes rate is about twice India's average, and in smaller towns care is often one visit and then nothing. We run clinics inside trusted local hospitals so steady care is close to home.");
    await expect(sec.getByRole('link', { name: 'Read our story' })).toHaveAttribute('href', '/our-story.html');
    await expect(sec).not.toContainText('HbA1c from 11 to 6');
  });

  test('order: programmes → care team (only with consent) → why we started → news', async ({ page }) => {
    const ids = await page.locator('main section[id^="home-"]').evaluateAll((els) => els.map((e) => e.id));
    const i = ids.indexOf('home-plans');
    // the care team is built only when someone has consent; when it is, it sits in the same place (demo order)
    expect(ids.slice(i, i + (PREVIEW ? 4 : 3))).toEqual(PREVIEW ? ['home-plans', 'home-team', 'home-why', 'home-news'] : ['home-plans', 'home-why', 'home-news']);
  });
});

test.describe('home › ‹ › buttons on the chat row and the video row (demo)', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  const rows = [
    { name: 'chats', row: '.chats', prev: 'Previous chat', next: 'Next chat' },
    { name: 'videos', row: '.shorts', prev: 'Previous videos', next: 'Next videos' },
  ];
  for (const r of rows) {
    test(`${r.name}: the demo's two buttons, ≥44px, previous off at the start`, async ({ page }) => {
      const prev = page.getByRole('button', { name: r.prev });
      const next = page.getByRole('button', { name: r.next });
      await expect(prev).toBeVisible();
      await expect(next).toBeVisible();
      for (const b of [prev, next]) {
        const box = (await b.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await expect(prev).toBeDisabled();
    });

    test(`${r.name}: next scrolls the row, previous brings it back; arrow keys do the same; the last step turns next off (phone)`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile-390', 'on a wide screen the row may fit without scrolling');
      const row = page.locator(r.row).first();
      const prev = page.getByRole('button', { name: r.prev });
      const next = page.getByRole('button', { name: r.next });
      await row.scrollIntoViewIfNeeded();
      expect(await row.evaluate((e) => e.scrollLeft)).toBeLessThan(12);
      await next.click();
      await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
      await expect(prev).toBeEnabled();
      await prev.click();
      await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeLessThan(12);
      await row.focus();
      // RowNav's own key handler runs (it stops the browser's default scroll and steps by itself)
      expect(await row.evaluate((e) => new Promise<boolean>((res) => { e.addEventListener('keydown', (ev) => setTimeout(() => res(ev.defaultPrevented)), { once: true }); e.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); }))).toBe(true);
      await prev.click(); await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeLessThan(12);
      await row.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
      for (let i = 0; i < 12 && (await next.isEnabled()); i++) await next.click({ trial: false }).then(() => page.waitForTimeout(350));
      await expect(next).toBeDisabled();
    });
  }
});

test.describe('home › the ‹ › buttons need script, so without it they are not shown', () => {
  test.use({ javaScriptEnabled: false });
  test('no script: no dead buttons; both rows stay focusable scroll regions', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Next chat' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Next videos' })).toBeHidden();
    for (const sel of ['.chats', '.shorts']) {
      await expect(page.locator(sel)).toHaveAttribute('tabindex', '0');
      await expect(page.locator(sel)).toHaveAttribute('role', 'region');
    }
  });
});

test.describe('blog › the four demo articles (matta rice, HbA1c) and the order of the cards', () => {
  test('home strip and /blog.html: 4 articles in the demo order', async ({ page }) => {
    const titles = [
      'Diabetes, BP and kidneys: why we check them together',
      'Is matta rice okay if you have diabetes?',
      'What your HbA1c number means',
      'Looking after a parent’s diabetes from the Gulf',
    ];
    await page.goto('/');
    await expect(page.locator('main .post-card h3')).toHaveText(titles);
    await page.goto('/blog.html');
    await expect(page.locator('main .post-card h2')).toHaveText(titles);
  });

  test('matta rice: demo words, no photo (licence not confirmed), no cure wording', async ({ page }) => {
    await page.goto('/blog/matta-rice.html');
    await expect(page.locator('h1')).toHaveText('Is matta rice okay if you have diabetes?');
    const body = page.locator('.post-body');
    await expect(body.locator('p').first()).toHaveText('Matta (red) rice keeps more of its outer layer than white rice, so it has a little more fibre. But it is still rice, and the amount on your plate matters more than the colour.');
    await expect(body.locator('h2')).toHaveText('What our dietitians suggest');
    await expect(body.locator('li')).toHaveText([
      'Keep rice to about a quarter of the plate — roughly one cup cooked at a meal.',
      'Fill half the plate with thoran, avial or other vegetables first.',
      'Add a protein: fish, egg, dal, chicken or curd.',
      'Prefer rice at one main meal rather than three times a day.',
    ]);
    await expect(body).toContainText('Your dietitian will adjust this to your readings, your medicines and how active you are.');
    await expect(page.locator('article img')).toHaveCount(0);
  });

  test('HbA1c: intro, the target sentence, and the click-to-play video (nothing loads before a tap)', async ({ page }) => {
    const requests: string[] = [];
    page.on('request', (r) => requests.push(r.url()));
    await page.goto('/blog/hba1c.html');
    await expect(page.locator('h1')).toHaveText('What your HbA1c number means');
    const body = page.locator('.post-body');
    // the demo's three readings (demo row 115, Jithin 6 Dec 2026): heading and 3 lines, character for character, between the intro and the target sentence
    // (draft claims, FIX-2: the heading and the 3 lines are in the SHOW_DRAFT_CLAIMS=1 build only; the default build closes up: intro, target sentence, video)
    const kinds = await body.locator(':scope > *').evaluateAll((els) => els.map((e) => e.tagName.toLowerCase()));
    if (DRAFT) {
      await expect(body.locator('h2')).toHaveText(['How it is usually read']);
      await expect(body.locator('li')).toHaveText(['Below 5.7% — usual range', '5.7% to 6.4% — higher than usual (prediabetes range)', '6.5% or above — in the diabetes range']);
      expect(kinds.slice(0, 4)).toEqual(['p', 'h2', 'ul', 'p']);
      // the % figures are these three lines and nothing else on the page
      expect((await body.innerText()).match(/\d+(\.\d+)?\s?%/g)).toEqual(['5.7%', '5.7%', '6.4%', '6.5%']);
    } else {
      await expect(body.locator('h2')).toHaveCount(0);
      await expect(body.locator('li')).toHaveCount(0);
      expect(kinds.slice(0, 2)).toEqual(['p', 'p']);
      expect((await body.innerText()).match(/\d+(\.\d+)?\s?%/g)).toBeNull();
    }
    await expect(body.locator('p').first()).toHaveText('HbA1c shows your average blood sugar over the last two to three months. Unlike a fasting test, one sweet or one skipped meal does not change it much — which is why doctors use it to see the bigger picture.');
    await expect(body).toContainText('If you already have diabetes, your doctor will set a target that fits you; it is not the same for everyone.');
    await expect(body.getByRole('button', { name: 'Play video: What is the HbA1c test?' })).toBeVisible();
    await expect(body.locator('iframe')).toHaveCount(0);
    expect(requests.filter((u) => /youtube|ytimg|google/.test(u))).toEqual([]);
    await expect(body).not.toContainText('Upload your report'); // DD3: no report check
  });
});

test.describe('Metabolic Health Check › Why these tests matter: ‹ › buttons', () => {
  test('previous / next under the video row; next scrolls the row on a phone', async ({ page }, info) => {
    await page.goto('/metabolic-check.html');
    const prev = page.getByRole('button', { name: 'Previous videos' });
    const next = page.getByRole('button', { name: 'Next videos' });
    await expect(prev).toBeVisible();
    await expect(next).toBeVisible();
    await expect(prev).toBeDisabled();
    if (info.project.name !== 'mobile-390') return;
    const row = page.locator('.shorts');
    await next.click();
    await expect.poll(() => row.evaluate((e) => e.scrollLeft)).toBeGreaterThan(50);
  });
});

// ---------- order and counts for the whole home page (demo v16 vs the built site) ----------
test.describe('home › section order and counts', () => {
  test('sections in the demo order (report check and GLP-1 left out on purpose: DD3, DD6; care team only with consent)', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('main section[id^="home-"]').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual([
      'home-clinics', 'home-treat', 'home-check', 'home-care', 'home-evidence', 'home-how', 'home-tests', 'home-weight',
      'home-plate', 'home-plans', ...(PREVIEW ? ['home-team'] : []), 'home-why', 'home-news', 'home-videos',
    ]);
  });

  test('counts: 10 clinics, 8 treat tiles, 4 programmes, chats, 6 news, 4 articles, 8 videos, 10 questions', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#home-clinics .clinic-card')).toHaveCount(10);
    await expect(page.locator('#home-treat .tile')).toHaveCount(8);
    await expect(page.locator('#home-plans .plan')).toHaveCount(4);
    // the demo has 6 chats; the site builds 3: the meal-photo chat (picture licence), the Malayalam-reply chat (DD5) and the
    // home blood-sample chat (Task 10a: we do not collect samples at home) are left out — docs/demo-parity.md "Needs decision"
    await expect(page.locator('#home-how .chat')).toHaveCount(3);
    await expect(page.locator('.news-card')).toHaveCount(6); // all 6 are in the page; phones show the first 3 (Phase 3 design review)
    await expect(page.locator('main .post-card')).toHaveCount(4);
    await expect(page.locator('#home-videos .yt-box')).toHaveCount(8);
    await expect(page.locator('main details')).toHaveCount(10);
  });

  test('In the news page: 11 items', async ({ page }) => {
    await page.goto('/in-the-news.html');
    await expect(page.locator('main .news-card')).toHaveCount(11);
  });
});

test.describe('every footer link resolves', () => {
  test('internal footer links return 200 (or a page that exists); external ones are https; none is empty', async ({ page, request, baseURL }) => {
    await page.goto('/');
    const links = await page.locator('footer a[href]').evaluateAll((as) => as.map((a) => ({ href: (a as HTMLAnchorElement).getAttribute('href')!, text: ((a.textContent ?? '').trim() || a.getAttribute('aria-label') || '') })));
    expect(links.length).toBeGreaterThan(15);
    for (const l of links) {
      expect(l.text.length, l.href).toBeGreaterThan(0);
      if (/^(tel:|mailto:)/.test(l.href)) continue;
      if (/^https?:\/\//.test(l.href)) { expect(l.href, l.text).toMatch(/^https:\/\//); continue; }
      const res = await request.get(new URL(l.href.split('#')[0], baseURL).toString());
      expect(res.status(), `${l.text} → ${l.href}`).toBe(200);
    }
  });
});

// ---------- tap-only walk: every new link and button, reached by taps from the home page (one typed address) ----------
test.describe('tap-only walk over the new parts', () => {
  test('home → care team buttons, Read our story, both new articles, ‹ › buttons, a video — no typed address after the first', async ({ page }) => {
    await page.context().route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>player stub</title>' }));
    let typed = 0;
    const stray: string[] = [];
    let tapping = false;
    page.on('framenavigated', (f) => { if (f === page.mainFrame() && typed > 0 && !tapping) stray.push(f.url()); });
    typed++;
    tapping = true; // the one typed address is not a stray navigation
    await page.goto('/');
    tapping = false;
    const tap = async (what: string, loc: ReturnType<typeof page.locator>, navigates = true) => {
      await loc.scrollIntoViewIfNeeded();
      const box = (await loc.boundingBox())!;
      expect(box.width >= 44 && box.height >= 44, `${what}: 44px tap target`).toBeTruthy();
      const before = page.url();
      tapping = true;
      try { await loc.click(); if (navigates) await page.waitForURL((u) => u.href !== before, { waitUntil: 'domcontentloaded' }); } finally { tapping = false; }
    };
    const home = () => tap('logo', page.locator('.site-header a.logo, .site-header a[href="/"]').first());

    // on the home page, buttons that do not leave it
    // 3 chats (Task 10a) fit side by side at 1440: nothing to scroll there, so the button is correctly off; on the phone it is a tap
    if (await page.getByRole('button', { name: 'Next chat' }).isEnabled()) await tap('Next chat', page.getByRole('button', { name: 'Next chat' }), false);
    else await expect(page.locator('.chats').first()).toBeVisible();
    await tap('Next videos', page.getByRole('button', { name: 'Next videos' }), false);

    if (PREVIEW) {
      await tap('See all doctors', page.locator('#home-team').getByRole('link', { name: 'See all doctors' }));
      await expect(page).toHaveURL(/\/doctors\.html$/);
      await home();
      await tap('See all dietitians', page.locator('#home-team').getByRole('link', { name: 'See all dietitians' }));
      await expect(page).toHaveURL(/\/dietitians\.html$/);
      await home();
    } else {
      await expect(page.locator('#home-team')).toHaveCount(0); // no consent: the section, and its buttons, are not there
    }
    await tap('Read our story', page.locator('#home-why').getByRole('link', { name: 'Read our story' }));
    await expect(page).toHaveURL(/\/our-story\.html$/);
    await home();
    await tap('matta rice card', page.getByRole('link', { name: 'Read article: Is matta rice okay if you have diabetes?' }));
    await expect(page.locator('h1')).toHaveText('Is matta rice okay if you have diabetes?');
    await home();
    await tap('HbA1c card', page.getByRole('link', { name: 'Read article: What your HbA1c number means' }));
    await expect(page.locator('h1')).toHaveText('What your HbA1c number means');
    await tap('Play the HbA1c video', page.getByRole('button', { name: 'Play video: What is the HbA1c test?' }), false);
    await expect(page.locator('.post-body iframe')).toHaveCount(1);
    expect(typed).toBe(1);
    expect(stray).toEqual([]);
  });
});

// ---------- fix 1 (6 Dec 2026): tap-only walk — one typed address (the home page), everything else by taps ----------
test.describe('fix 1 › tap-only walk', () => {
  test('home → HbA1c article (readings) → back to home by the logo; hero call and WhatsApp are real links', async ({ page }, info) => {
    let typed = 0;
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) typed++; });
    await page.goto('/'); // the only typed address
    const typedAtStart = typed;
    const call = page.locator('.hero a.callline');
    await expect(call).toHaveAttribute('href', /^tel:\+91\d{10}$/);
    await expect(call).toContainText('799 4884 799');
    const wa = page.locator(info.project.name === 'mobile-390' ? 'a.ab-wa' : 'a.wa-float').first();
    await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/91\d{10}/);
    const card = page.getByRole('link', { name: 'Read article: What your HbA1c number means' });
    await card.scrollIntoViewIfNeeded();
    await card.click();
    await page.waitForURL(/\/blog\/hba1c\.html$/);
    await expect(page.locator('.post-body li')).toHaveCount(DRAFT ? 3 : 0); // the 3 readings are draft claims: in the SHOW_DRAFT_CLAIMS=1 build only
    await page.locator('.site-header a.logo, .site-header a[href="/"]').first().click();
    await page.waitForURL((u) => u.pathname === '/');
    await expect(page.locator('h1')).toHaveText('Diabetes, BP and weight, cared for together.');
    expect(typed - typedAtStart, 'two navigations, both by taps').toBe(2);
  });
});
