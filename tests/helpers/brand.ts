import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

// Brand checks on BUILT CSS (no browser): no gradients; orange only in the signature rule and the wordmark.
const ORANGE = /var\(\s*--sc-orange(?:-hover|-10)?\s*\)|#e86a1a(?:[0-9a-f]{2})?\b|rgba?\(\s*232[\s,]+106[\s,]+26\b/i;  // also #e86a1a with an alpha (#e86a1a40) and rgb(232 106 26 / …) — CARD-DEPTH follow-up 1: the old \b missed them
const ORANGE_ALLOWED_SELECTOR = /\.sc-rule|\.sc-brand/;

export function builtCss(dir: string): { file: string; css: string }[] {
  const out: { file: string; css: string }[] = [];
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.css')) out.push({ file: path.relative(dir, full), css: readFileSync(full, 'utf8') });
      else if (e.name.endsWith('.html')) {
        const html = readFileSync(full, 'utf8');
        for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) out.push({ file: `${path.relative(dir, full)} <style>`, css: m[1] });
        for (const m of html.matchAll(/\sstyle="([^"]*)"/gi)) out.push({ file: `${path.relative(dir, full)} style=""`, css: `[inline]{${m[1]}}` });
      }
    }
  };
  walk(dir);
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

export const gradientFiles = (dir: string) => builtCss(dir).filter(({ css }) => /gradient\s*\(/i.test(css)).map(({ file }) => file);

export function orangeMisuse(dir: string): string[] {
  const misuse: string[] = [];
  for (const { file, css } of builtCss(dir)) {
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
  return misuse;
}
