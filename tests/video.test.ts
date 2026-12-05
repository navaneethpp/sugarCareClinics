import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { embedUrl, isYoutubeId } from '../src/lib/video.ts';
import { videos, videoSets, type Video } from '../src/data/videos.ts';

// Phase 4, task 4.4. Breaks caught: a video with a bad id reaching the page; a hotlinked poster; a video marked
// checked without anyone checking; the embed leaving youtube-nocookie.com.
test('embed address: youtube-nocookie.com only, autoplay, and nothing for a missing or odd id', () => {
  assert.equal(embedUrl('6S_UKGg2bIk'), 'https://www.youtube-nocookie.com/embed/6S_UKGg2bIk?autoplay=1');
  assert.equal(embedUrl('-IKvcmZqM5g'), 'https://www.youtube-nocookie.com/embed/-IKvcmZqM5g?autoplay=1');
  for (const bad of ['', undefined, null, 'short', '6S_UKGg2bIk"onload=x', '6S_UKGg2bIk/../x', 'https://evil.test/a', '6S_UKGg2bI k']) {
    assert.equal(embedUrl(bad as string), null, String(bad));
    assert.equal(isYoutubeId(bad as string), false, String(bad));
  }
});

test('video data: demo videos only, each with a valid id, a self-hosted poster, and "not checked yet" flags', () => {
  assert.equal(videos.length, 10); // home 8 (1 podcast + 7 shorts), metabolic check 3, one short on both
  assert.equal(new Set(videos.map((v) => v.id)).size, videos.length);
  assert.equal(new Set(videos.map((v) => v.youtubeId)).size, videos.length);
  for (const v of videos as Video[]) {
    assert.ok(isYoutubeId(v.youtubeId), v.id);
    assert.ok(v.title.trim() && v.caption.trim(), v.id);
    assert.match(v.poster, /^\/[a-z0-9\-/.]+\.(svg|jpg|png)$/, v.id);
    assert.ok(existsSync(path.join(import.meta.dirname, '../public', v.poster)), `${v.id}: ${v.poster} is in public/`);
    assert.equal(v.verified, false, v.id);
    assert.equal(v.audioChecked, false, v.id);
    assert.doesNotMatch(JSON.stringify(v), /ytimg|googlevideo|youtube\.com\/vi|hqdefault/i, v.id);
    assert.doesNotMatch(JSON.stringify(v), /\bcure|revers|diabetes-free|remission/i, v.id);
  }
});

test('video sets: the places the demo shows videos (home, Metabolic Health Check)', () => {
  assert.equal(videoSets.home.main.length, 1);
  assert.equal(videoSets.home.shorts.length, 7);
  assert.equal(videoSets.metabolicCheck.length, 3);
  const ids = new Set(videos.map((v) => v.id));
  for (const id of [...videoSets.home.main, ...videoSets.home.shorts, ...videoSets.metabolicCheck]) assert.ok(ids.has(id), id);
});
