// Helpers for the live-URL crawler. Pure functions, no network.

export const SITE_HOSTS = new Set(['sugarcareclinics.com', 'www.sugarcareclinics.com']);

const IGNORED_SCHEMES = new Set(['mailto:', 'tel:', 'sms:', 'javascript:', 'whatsapp:', 'data:']);
const WHATSAPP_HOSTS = new Set(['wa.me', 'api.whatsapp.com', 'web.whatsapp.com', 'chat.whatsapp.com']);

/** True when the URL is http(s) on sugarcareclinics.com or www.sugarcareclinics.com. */
export function isSameSite(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  if (u.port !== '') return false; // only the default ports (URL drops :80 / :443)
  return SITE_HOSTS.has(u.hostname.toLowerCase());
}

/**
 * Turn an href found on `baseUrl` into a site path.
 * Returns null for links we do not follow (other hosts, mailto/tel/WhatsApp, junk).
 * Otherwise { path, query, url }:
 *   - fragment dropped
 *   - query noted in `query`, then stripped from `path`
 *   - trailing slash removed (root stays "/")
 *   - host (www/apex) and scheme ignored
 */
export function normalizeLink(href, baseUrl) {
  if (typeof href !== 'string') return null;
  const raw = href.trim();
  if (!raw) return null;
  let u;
  try {
    u = new URL(raw, baseUrl);
  } catch {
    return null;
  }
  if (IGNORED_SCHEMES.has(u.protocol)) return null;
  if (WHATSAPP_HOSTS.has(u.hostname.toLowerCase())) return null;
  if (!isSameSite(u.href)) return null;

  const query = u.search;
  let path = u.pathname || '/';
  if (path.length > 1 && path.endsWith('/')) path = path.replace(/\/+$/, '') || '/';
  return { path, query, url: u.href };
}

const SKIP_EXT = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|tiff?|css|js|mjs|map|json|xml|txt|woff2?|ttf|otf|eot|mp4|webm|mov|mp3|wav|ogg|zip|gz|rar|csv|xlsx?|docx?|pptx?)$/i;

/** 'html' for pages, 'pdf' for PDFs, 'skip' for assets (images, CSS, JS, fonts, media, data). */
export function classifyPath(path) {
  if (/\.pdf$/i.test(path)) return 'pdf';
  if (SKIP_EXT.test(path)) return 'skip';
  return 'html';
}
