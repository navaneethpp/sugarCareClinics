import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Phase 3 checks on the normal build (dist/): trust, content and legal pages.
const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
function builtHtml(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? builtHtml(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.relative(DIST, path.join(dir, e.name)).split(path.sep).join('/')] : []);
}
const html = (file: string) => readFileSync(path.join(DIST, file), 'utf8');
const distOnly = () => test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile-390', 'reads dist/ only — once is enough'));

test.describe('links (task 3.0)', () => {
  distOnly();
  test('no page links to /online-consult.html (not a page, not a live address); the footer link opens /online-consultation.html', () => {
    const bad = builtHtml().filter((f) => /href="\/online-consult\.html/.test(html(f)));
    expect(bad).toEqual([]);
    expect(html('index.html')).toMatch(/<a href="\/online-consultation\.html"[^>]*>Online consultation<\/a>/);
  });
});
