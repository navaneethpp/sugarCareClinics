// Pages with no live version (Task 9b, Jithin 8 Dec 2026). They are built in preview builds so they can be reviewed, but a live build
// (PUBLIC_SITE_LIVE=true) deletes them, and nothing on the site links to them (src/data/nav.ts, legal-text, blog, contact, sitemap).
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { legalPages } from '../data/legal.ts';

/** slugs of the legal / information pages that have no live version */
export const offLiveSlugs = (): string[] => legalPages.filter((l) => !l.onLive).map((l) => l.slug);
export const isOffLivePath = (href: string): boolean => {
  const m = href.match(/^\/([a-z-]+)\.html(#.*)?$/);
  return !!m && offLiveSlugs().includes(m[1]);
};

/** delete <slug>.html from the build folder; returns the file names removed */
export function pruneOffLivePages(dir: string, slugs: readonly string[] = offLiveSlugs()): string[] {
  const removed: string[] = [];
  for (const s of slugs) {
    const f = path.join(dir, `${s}.html`);
    if (existsSync(f)) { rmSync(f); removed.push(`${s}.html`); }
  }
  return removed;
}
