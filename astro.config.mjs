// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Go-live switch PUBLIC_SITE_LIVE is read in src/lib/site-live.ts (default: not live).

export default defineConfig({
  site: 'https://sugarcareclinics.com',
  output: 'static',
  trailingSlash: 'never',
  build: {
    // name.html, matching the live addresses (e.g. /about.html)
    format: 'file',
  },
  integrations: [
    sitemap({
      // never list the error page in the sitemap
      filter: (page) => !/\/404(\.html)?$/.test(page),
    }),
  ],
});
