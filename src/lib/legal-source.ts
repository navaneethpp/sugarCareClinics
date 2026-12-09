// FIX-2 follow-up 3, Task 12 (Jithin's pick A, 8 Dec 2026): Privacy and Terms are the CURRENT LIVE text, word for word.
// The pasted text lives in docs/legal-source/<slug>.txt (header lines, a dashed line, then the page text; "* " = a list item).
// src/data/legal-live.ts holds the same words as blocks for the page; the go-live guard compares the two, so one changed word blocks a live build.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type LiveBlock = { p: string } | { ul: string[] } | { note: string };
export interface LiveSection { h2?: string; blocks: LiveBlock[] }
export interface LivePage { title: string; sections: LiveSection[] }

const DASHES = /^-{20,}$/;
const NOTE = /^Note for legal review:/;

/** the page text of a source file as title + sections (blocks in file order) */
export function parseLegalSource(text: string): LivePage {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => DASHES.test(l));
  if (start < 0) throw new Error('legal source: the dashed line between the header and the page text is missing');
  const body = lines.slice(start + 1).filter((l) => l.trim() !== '');
  const [title, ...rest] = body;
  const sections: LiveSection[] = [{ blocks: [] }];
  let cur = sections[0];
  for (const line of rest) {
    if (/^\d+\. /.test(line)) { cur = { h2: line, blocks: [] }; sections.push(cur); continue; }
    if (line.startsWith('* ')) {
      const last = cur.blocks[cur.blocks.length - 1];
      if (last && 'ul' in last) last.ul.push(line.slice(2)); else cur.blocks.push({ ul: [line.slice(2)] });
    } else if (NOTE.test(line)) cur.blocks.push({ note: line });
    else cur.blocks.push({ p: line });
  }
  return { title, sections: sections.filter((s) => s.h2 || s.blocks.length) };
}

/** one string per heading / paragraph / list item / note, in order — what must match, nothing else */
export function tokens(page: { title: string; sections: LiveSection[] }): string[] {
  const out = [`title: ${page.title}`];
  for (const s of page.sections) {
    if (s.h2) out.push(`h2: ${s.h2}`);
    for (const b of s.blocks) {
      if ('p' in b) out.push(`p: ${b.p}`);
      else if ('ul' in b) for (const l of b.ul) out.push(`li: ${l}`);
      else out.push(`note: ${b.note}`);
    }
  }
  return out;
}

/** why the page's words differ from the source ('' = identical) */
export function diffAgainstSource(page: LivePage, sourceText: string): string {
  const a = tokens(page), b = tokens(parseLegalSource(sourceText));
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) return `at item ${i + 1}: page has ${JSON.stringify((a[i] ?? '(nothing)').slice(0, 70))}, source has ${JSON.stringify((b[i] ?? '(nothing)').slice(0, 70))}`;
  }
  return '';
}

/** guard lines for every legal page that says it is the live text (`source` set): its words must equal docs/legal-source/<slug>.txt */
export function legalSourceProblems(pages: readonly { slug: string; source?: string; legalReviewed?: boolean; reviewNote?: string }[], live: Record<string, LivePage>, root = process.cwd()): string[] {
  const out: string[] = [];
  for (const p of pages) {
    if (!p.source) { if (p.legalReviewed && !p.reviewNote) out.push(`legal/${p.slug}: marked as reviewed but has neither a source file (docs/legal-source/) nor a review note`); continue; }
    if (p.legalReviewed && !p.reviewNote) out.push(`legal/${p.slug}: marked as reviewed but has no review note (who, when, on what basis)`);
    const file = path.join(root, p.source);
    if (!existsSync(file)) { out.push(`legal/${p.slug}: marked as the live text but ${p.source} is missing`); continue; }
    const page = live[p.slug];
    if (!page) { out.push(`legal/${p.slug}: marked as the live text but src/data/legal-live.ts has no words for it`); continue; }
    const d = diffAgainstSource(page, readFileSync(file, 'utf8'));
    if (d) out.push(`legal/${p.slug}: the page text differs from ${p.source} (${d})`);
  }
  return out;
}
