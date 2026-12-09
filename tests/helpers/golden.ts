import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** CARD-DEPTH: "<sha256>  ./<path>" for every file in a built folder, sorted by path. The footer's copyright year (Footer.astro:
 *  `new Date().getFullYear()`) is replaced by YYYY in .html files before hashing, so the golden file does not break on 1 January.
 *  Regenerate: tests/expected/README.md. */
export function distManifest(dir: string): string[] {
  const files: string[] = [];
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push(f); } };
  walk(dir);
  return files.map((f) => {
    const rel = path.relative(dir, f).split(path.sep).join('/');
    const raw = readFileSync(f);
    const body = rel.endsWith('.html') ? Buffer.from(raw.toString('utf8').replace(/© \d{4} /g, '© YYYY ')) : raw;
    return `${createHash('sha256').update(body).digest('hex')}  ./${rel}`;
  }).sort((a, b) => a.slice(66).localeCompare(b.slice(66)));
}
