// /sitemap.xml: a copy of the index @astrojs/sitemap writes as sitemap-index.xml (Jithin, 8 Dec 2026: "sitemap at /sitemap.xml").
// Copy, not redirect: the file exists in dist/, so any host serves it and a test can read it.
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';

/** copy dir/sitemap-index.xml to dir/sitemap.xml; false (nothing written) when there is no index */
export function aliasSitemap(dir) {
  const from = path.join(dir, 'sitemap-index.xml');
  if (!existsSync(from)) return false;
  copyFileSync(from, path.join(dir, 'sitemap.xml'));
  return true;
}
