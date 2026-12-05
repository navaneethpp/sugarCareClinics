import { test, expect, type Page } from '@playwright/test';
import { videoSets, videos } from '../src/data/videos';
import { tooSmall, seriousAxe } from './helpers/checks';

// Phase 4, task 4.4: videos play only after a tap. A self-hosted poster and a play button until then; after the tap an
// iframe from youtube-nocookie.com. Nothing from YouTube / Google is requested before the tap.
test.skip(process.env.INCLUDE_GALLERY === '1' || process.env.PREVIEW_ALL_PEOPLE === '1', 'normal or tracking build only');

const BAD_HOST = /(^|\.)(youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com|google\.com|google-analytics\.com|googletagmanager\.com|gstatic\.com|doubleclick\.net)$/;
/** every request that goes anywhere but this site; the YouTube embed is answered locally (the laptop never reaches it) */
async function watch(page: Page, base: string) {
  const away: string[] = [];
  await page.route(/^https:\/\/www\.youtube-nocookie\.com\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));
  page.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== new URL(base).origin) away.push(r.url()); });
  return away;
}
const byId = (id: string) => videos.find((v) => v.id === id)!;

test.describe('videos: click to play', () => {
  test('home: every demo video is a poster + play button (44px+, "Play video: <title>"), nothing from YouTube or Google is requested before a tap', async ({ page, baseURL }) => {
    const away = await watch(page, baseURL!);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.locator('#home-videos').scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    const ids = [...videoSets.home.main, ...videoSets.home.shorts];
    const btns = page.locator('#home-videos button.yt');
    await expect(btns).toHaveCount(ids.length);
    for (const [i, id] of ids.entries()) {
      const b = btns.nth(i);
      await expect(b).toHaveAttribute('aria-label', `Play video: ${byId(id).title}`);
      const box = (await b.boundingBox())!;
      expect(box.width, id).toBeGreaterThanOrEqual(44);
      expect(box.height, id).toBeGreaterThanOrEqual(44);
      const img = b.locator('img');
      await expect(img).toHaveAttribute('src', byId(id).poster);
      await expect(img).toHaveAttribute('alt', '');
    }
    await expect(page.locator('main iframe')).toHaveCount(0);
    expect(away, 'requests to other hosts before any tap').toEqual([]);
    expect(await page.content()).not.toMatch(/ytimg\.com|googlevideo\.com|<iframe/);
  });

  test('one tap: the poster becomes a youtube-nocookie.com iframe with a title and autoplay; the other videos stay posters', async ({ page, baseURL }) => {
    const away = await watch(page, baseURL!);
    await page.goto('/');
    const first = byId(videoSets.home.main[0]);
    await page.getByRole('button', { name: `Play video: ${first.title}` }).click();
    const frame = page.locator('#home-videos iframe');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/${first.youtubeId}?autoplay=1`);
    await expect(frame).toHaveAttribute('title', `Video: ${first.title}`);
    await expect(page.locator('#home-videos button.yt')).toHaveCount(videoSets.home.main.length + videoSets.home.shorts.length - 1);
    expect(away.length).toBe(1); // only the embed
    expect(new URL(away[0]).host).toBe('www.youtube-nocookie.com');
    expect(away.some((u) => BAD_HOST.test(new URL(u).host) && new URL(u).host !== 'www.youtube-nocookie.com')).toBe(false);
  });

  test('keyboard: Enter on the play button plays, and focus moves to the video', async ({ page, baseURL }) => {
    await watch(page, baseURL!);
    await page.goto('/');
    const s = byId(videoSets.home.shorts[0]);
    const b = page.getByRole('button', { name: `Play video: ${s.title}` });
    await b.focus();
    await page.keyboard.press('Enter');
    const frame = page.locator('#home-videos iframe');
    await expect(frame).toHaveAttribute('src', `https://www.youtube-nocookie.com/embed/${s.youtubeId}?autoplay=1`);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('IFRAME');
  });

  test('a video with a bad id does nothing when tapped (no iframe, no error)', async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const away = await watch(page, baseURL!);
    await page.goto('/');
    await page.evaluate(() => { const b = document.querySelector<HTMLElement>('#home-videos button.yt')!; b.dataset.yt = 'no id'; });
    await page.locator('#home-videos button.yt').first().click();
    await expect(page.locator('main iframe')).toHaveCount(0);
    expect(away).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('Metabolic Health Check shows its 3 demo videos the same way', async ({ page, baseURL }) => {
    const away = await watch(page, baseURL!);
    await page.goto('/metabolic-check.html');
    await page.waitForLoadState('networkidle');
    const btns = page.locator('main button.yt');
    await expect(btns).toHaveCount(3);
    for (const [i, id] of videoSets.metabolicCheck.entries()) await expect(btns.nth(i)).toHaveAttribute('aria-label', `Play video: ${byId(id).title}`);
    await expect(page.locator('main iframe')).toHaveCount(0);
    expect(away).toEqual([]);
  });

  test('Back after playing: the page you left shows posters again, nothing plays on its own', async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await watch(page, baseURL!);
    await page.goto('/');
    await page.getByRole('button', { name: `Play video: ${byId(videoSets.home.main[0]).title}` }).click();
    await expect(page.locator('#home-videos iframe')).toHaveCount(1);
    await page.goto('/clinics.html');
    await page.goBack();
    await expect(page.locator('#home-videos')).toBeVisible();
    const frames = await page.locator('#home-videos iframe').count();
    const posters = await page.locator('#home-videos button.yt').count();
    expect(frames + posters).toBe(videoSets.home.main.length + videoSets.home.shorts.length); // each video is a poster or a player, none twice
    expect(errors).toEqual([]);
  });

  test('the demo\'s sentence says videos play only when tapped; no gradients over posters; text 14px+; axe', async ({ page, baseURL }) => {
    await watch(page, baseURL!);
    await page.goto('/');
    await expect(page.locator('#home-videos')).toContainText('Videos play from YouTube only when you tap them.');
    expect(await seriousAxe(page)).toEqual([]);
    expect(await tooSmall(page)).toEqual([]);
    const bg = await page.locator('#home-videos button.yt').first().evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(bg).not.toMatch(/gradient/);
  });
});
