import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
// Brand checks on the BUILT CSS (no browser needed): no gradients, orange only in the
// signature rule and the wordmark. The logo is an image file and does not count.

const DIST = path.join(process.cwd(), 'dist');
const ORANGE = /var\(\s*--sc-orange(?:-hover|-10)?\s*\)|#e86a1a\b/i;
const ORANGE_ALLOWED_SELECTOR = /\.sc-rule|\.sc-brand/;

function builtCss(): { file: string; css: string }[] {
  const out: { file: string; css: string }[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.css')) out.push({ file: path.relative(DIST, full), css: readFileSync(full, 'utf8') });
      else if (e.name.endsWith('.html')) {
        const html = readFileSync(full, 'utf8');
        for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) out.push({ file: `${path.relative(DIST, full)} <style>`, css: m[1] });
        for (const m of html.matchAll(/\sstyle="([^"]*)"/gi)) out.push({ file: `${path.relative(DIST, full)} style=""`, css: `[inline]{${m[1]}}` });
      }
    }
  };
  walk(DIST);
  return out;
}

/** Innermost CSS rules as { selector, body } (handles @media / @supports nesting). */
export function cssRules(css: string): { selector: string; body: string }[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: { selector: string; body: string }[] = [];
  let start = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '{') {
      const close = clean.indexOf('}', i);
      const nextOpen = clean.indexOf('{', i + 1);
      if (close !== -1 && (nextOpen === -1 || close < nextOpen)) {
        rules.push({ selector: clean.slice(start, i).trim(), body: clean.slice(i + 1, close) });
        i = close;
      }
      start = i + 1;
    } else if (clean[i] === '}') start = i + 1;
  }
  return rules;
}

test('built CSS has no gradients', () => {
  const hits = builtCss().filter(({ css }) => /gradient\s*\(/i.test(css)).map(({ file }) => file);
  expect(hits).toEqual([]);
});

test('orange is used only by the signature rule and the wordmark', () => {
  const misuse: string[] = [];
  for (const { file, css } of builtCss()) {
    for (const { selector, body } of cssRules(css)) {
      for (const decl of body.split(';')) {
        if (!ORANGE.test(decl)) continue;
        // token definitions in :root are fine (--sc-orange: #E86A1A etc.), aliases are not
        if (/^\s*--sc-orange(-hover|-10)?\s*:/i.test(decl) && /:root/.test(selector)) continue;
        if (ORANGE_ALLOWED_SELECTOR.test(selector) && !/:root/.test(selector)) continue;
        misuse.push(`${file}: ${selector} { ${decl.trim()} }`);
      }
    }
  }
  expect(misuse).toEqual([]);
});
