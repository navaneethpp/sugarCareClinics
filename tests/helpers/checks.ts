import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/** the only classes allowed below 14px text */
export const SMALL_TEXT_CLASSES = ['eyebrow', 'chip-count', 'badge'];

/** Visible links/buttons under 44×44 and visible text under 14px (outside the allowed small classes). */
export function tooSmall(page: Page): Promise<string[]> {
  return page.evaluate((smallClasses) => {
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' &&
        (el as HTMLElement).checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) !== false;
    };
    const label = (el: Element) => ((el as HTMLElement).innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40);
    // every line box counts: a link that wraps onto two 27px lines is two small targets, not one 54px one
    const taps = [...document.querySelectorAll('a[href], button, summary, [role="button"], input, select, textarea, label, [tabindex]:not([tabindex="-1"])')]
      .filter(visible)
      .flatMap((el) => [...el.getClientRects()].filter((r) => r.width > 1 && r.height > 1).map((r) => ({ el, r })))
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) => `tap ${Math.round(r.width)}×${Math.round(r.height)}: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}"> ${label(el)}`);
    const allowed = (el: Element | null): boolean => {
      for (let e = el; e; e = e.parentElement) if (smallClasses.some((c) => e!.classList?.contains(c))) return true;
      return false;
    };
    const text: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || !visible(el) || allowed(el)) continue;
      const size = parseFloat(getComputedStyle(el).fontSize);
      if (size < 14) text.push(`text ${size}px: <${el.tagName.toLowerCase()} class="${el.getAttribute('class') ?? ''}"> ${n.textContent.trim().slice(0, 40)}`);
    }
    return [...taps, ...new Set(text)];
  }, SMALL_TEXT_CLASSES);
}

/** axe (WCAG 2.0/2.1/2.2 A+AA + best practice): serious and critical issues only. */
export async function seriousAxe(page: Page): Promise<string[]> {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return r.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.impact}: ${v.id} — ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
}
