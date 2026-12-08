/** robots.txt body. Not live: keep every crawler out. Live: allow, and point at /sitemap.xml on the site address that is
 *  set once in src/data/site.ts (passed in — never typed here). */
export function robotsTxt(live: boolean, siteUrl: string): string {
  return live
    ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`).href}\n`
    : `User-agent: *\nDisallow: /\n`;
}
