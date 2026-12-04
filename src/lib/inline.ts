// The only formatting a post's text may use: **bold**. Everything else is escaped (no HTML from data files).
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ESC[c]);

export function inlineHtml(text: string): string {
  const parts = text.split('**');
  if (parts.length % 2 === 0) throw new Error(`unclosed ** in: ${text}`);
  return parts.map((p, i) => (i % 2 ? `<strong>${escape(p)}</strong>` : escape(p))).join('');
}
