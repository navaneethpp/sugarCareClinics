import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pruneUnusedAssets } from '../scripts/prune-unused-assets.mjs';

// Phase 5 A7: with inlineStylesheets 'never', Astro also writes the CSS / script of a page or component the build does not use
// (the GLP-1 page while its switch is OFF, the consent banner script while tracking is OFF). Nothing loads them, but a switch
// that is OFF must not ship its code. pruneUnusedAssets() deletes every file in _astro/ that no page, script or stylesheet names.
const make = (files) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'prune-'));
  for (const [f, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), text); }
  return dir;
};
const left = (dir) => readdirSync(path.join(dir, '_astro')).sort();

test('keeps what a page names, what a stylesheet or script names (chains), and removes the rest', () => {
  const dir = make({
    'index.html': '<link rel="stylesheet" href="/_astro/page.AAA.css"><script type="module" src="/_astro/entry.BBB.js"></script>',
    '_astro/page.AAA.css': '@font-face{src:url(/_astro/font.CCC.woff2)} .x{background:url("/_astro/pic.DDD.svg")}',
    '_astro/font.CCC.woff2': 'f', '_astro/pic.DDD.svg': '<svg/>',
    '_astro/entry.BBB.js': 'import"./chunk.EEE.js";',
    '_astro/chunk.EEE.js': 'export default 1',
    '_astro/_glp1page_.FFF.css': '.glp1-draft{}',
    '_astro/CookieBanner.GGG.js': 'scAdapters',
    '_astro/orphan-chain.HHH.js': 'import"./orphan-chain2.III.js"', '_astro/orphan-chain2.III.js': 'x',
  });
  const removed = pruneUnusedAssets(dir);
  assert.deepEqual(left(dir), ['chunk.EEE.js', 'entry.BBB.js', 'font.CCC.woff2', 'page.AAA.css', 'pic.DDD.svg']);
  assert.deepEqual(removed.sort(), ['CookieBanner.GGG.js', '_glp1page_.FFF.css', 'orphan-chain.HHH.js', 'orphan-chain2.III.js'].sort());
  rmSync(dir, { recursive: true });
});

test('a file named only by a page in a sub-folder (ml/, blog/) is kept', () => {
  const dir = make({ 'blog/post.html': '<script type="module" src="/_astro/video.JJJ.js"></script>', '_astro/video.JJJ.js': 'x' });
  assert.deepEqual(pruneUnusedAssets(dir), []);
  assert.deepEqual(left(dir), ['video.JJJ.js']);
  rmSync(dir, { recursive: true });
});

test('no _astro folder: nothing happens', () => {
  const dir = make({ 'index.html': '<p>hi</p>' });
  assert.deepEqual(pruneUnusedAssets(dir), []);
  rmSync(dir, { recursive: true });
});
