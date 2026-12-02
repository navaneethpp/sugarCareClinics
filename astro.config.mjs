// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

// Go-live switch PUBLIC_SITE_LIVE is read in src/lib/site-live.ts (default: not live).
// Printed on every build so nobody ships indexable pages by accident (e.g. from a stray .env file).
const env = loadEnv(process.env.NODE_ENV === 'production' ? 'production' : 'development', process.cwd(), 'PUBLIC_');
const live = (process.env.PUBLIC_SITE_LIVE ?? env.PUBLIC_SITE_LIVE) === 'true';
console.log(live
  ? '\n*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***\n'
  : '[site] PUBLIC_SITE_LIVE is off — every page noindex, robots.txt Disallow: /');

export default defineConfig({
  site: 'https://sugarcareclinics.com',
  output: 'static',
  trailingSlash: 'never',
  build: {
    // name.html, matching the live addresses (e.g. /about.html)
    format: 'file',
  },
  // fail instead of silently moving to the next port if 4321/4322 is taken
  server: { port: 4321 },
  vite: { server: { strictPort: true }, preview: { strictPort: true } },
  integrations: [
    sitemap({
      // never list the error page in the sitemap
      filter: (page) => !/\/404(\.html)?$/.test(page),
      // build.format 'file' serves pages as name.html (the live addresses); list them that way
      serialize: (item) => {
        const u = new URL(item.url);
        if (u.pathname !== '/' && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += '.html';
        return { ...item, url: u.href };
      },
    }),
  ],
});
