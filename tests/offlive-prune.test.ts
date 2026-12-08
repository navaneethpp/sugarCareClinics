// FIX-2 follow-up 2, Task 9b: a LIVE build deletes the pages that have no live version (they exist in preview builds only).
// Pure function on a temp folder; the real hook in astro.config.mjs calls it only when PUBLIC_SITE_LIVE=true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pruneOffLivePages, offLiveSlugs } from '../src/lib/offlive.ts';
import { legalPages } from '../src/data/legal.ts';

test('the pages without a live version are exactly the seven; Privacy and Terms are the two that have one', () => {
  assert.deepEqual([...offLiveSlugs()].sort(), ['accessibility', 'ai-use', 'cookies', 'disclaimer', 'grievance', 'refunds', 'shipping']);
  assert.deepEqual(legalPages.filter((l) => l.onLive).map((l) => l.slug).sort(), ['privacy', 'terms']);
});

test('pruneOffLivePages: removes those html files, keeps everything else', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'sc-prune-'));
  try {
    mkdirSync(path.join(dir, 'blog'));
    for (const n of ['index.html', 'privacy.html', 'terms.html', 'cookies.html', 'refunds.html', 'blog/cookies.html', 'sitemap.html']) writeFileSync(path.join(dir, n), 'x');
    const gone = pruneOffLivePages(dir, ['cookies', 'refunds']);
    assert.deepEqual(gone.sort(), ['cookies.html', 'refunds.html']);
    assert.equal(existsSync(path.join(dir, 'cookies.html')), false);
    assert.equal(existsSync(path.join(dir, 'refunds.html')), false);
    for (const n of ['index.html', 'privacy.html', 'terms.html', 'sitemap.html', 'blog/cookies.html']) assert.equal(readFileSync(path.join(dir, n), 'utf8'), 'x', n);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
