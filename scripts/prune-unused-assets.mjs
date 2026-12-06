// Phase 5 A7. Every page loads its CSS and JS as files (inlineStylesheets 'never', assetsInlineLimit 0), so the CSP needs no
// 'unsafe-inline'. Side effect: Astro also writes the CSS / script of a page or component that THIS build does not use (the GLP-1
// page while its switch is OFF; the consent banner script while tracking is OFF). Nothing loads those files, but a switch that is
// OFF must not ship its code. This deletes every file in <dist>/_astro that no page, script or stylesheet names, following chains
// (a page names a script, the script imports a chunk, the chunk names a font ...). Run by the build (astro.config.mjs).
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';

const TEXT = /\.(html|css|js|mjs|json|xml|txt|svg|webmanifest)$/i;
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

/** @returns {string[]} the names (inside _astro/) that were removed */
export function pruneUnusedAssets(dist) {
  const assetsDir = path.join(dist, '_astro');
  if (!existsSync(assetsDir)) return [];
  const assets = new Map(readdirSync(assetsDir).map((n) => [n, path.join(assetsDir, n)]));
  const names = [...assets.keys()];
  const keep = new Set();
  // roots: every file outside _astro; then whatever the kept files name, again and again
  const queue = walk(dist).filter((f) => !f.startsWith(assetsDir + path.sep) && TEXT.test(f));
  while (queue.length) {
    const text = readFileSync(queue.pop(), 'utf8');
    for (const n of names) {
      if (keep.has(n) || !text.includes(n)) continue;
      keep.add(n);
      if (TEXT.test(n)) queue.push(assets.get(n));
    }
  }
  const removed = names.filter((n) => !keep.has(n));
  for (const n of removed) rmSync(assets.get(n), { recursive: true, force: true });
  return removed;
}
