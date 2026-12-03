// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';
import { loadDir, validateData } from './src/lib/schemas.ts';
import { site as siteFacts } from './src/data/site.ts';
import { writeToConfirm } from './scripts/to-confirm.mjs';

// Go-live switch PUBLIC_SITE_LIVE is read in src/lib/site-live.ts (default: not live).
// Printed on every build so nobody ships indexable pages by accident (e.g. from a stray .env file).
// same mode Vite uses: `astro dev` = development, everything else (build, preview) = production
const mode = process.argv.includes('dev') ? 'development' : 'production';
const env = loadEnv(mode, process.cwd(), 'PUBLIC_');
const live = (process.env.PUBLIC_SITE_LIVE ?? env.PUBLIC_SITE_LIVE) === 'true';
console.log(live
  ? '\n*** PUBLIC_SITE_LIVE=true — pages are INDEXABLE and robots.txt allows crawling ***\n'
  : '[site] PUBLIC_SITE_LIVE is off — every page noindex, robots.txt Disallow: /');

// Component gallery (src/pages/_components.astro → /components.html): built ONLY with
// INCLUDE_GALLERY=1, into dist-gallery/ so it can never end up in dist/. Always noindex.
const GALLERY = process.env.INCLUDE_GALLERY === '1';
const gallery = {
  name: 'sugarcare-gallery',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      injectRoute({ pattern: '/components', entrypoint: './src/pages/_components.astro' });
    },
  },
};
// Data check (schemas, slug = file name, unique and reserved slugs, references) on EVERY astro build/dev,
// whatever command starts it (also run on its own: node scripts/validate-data.ts).
const dataCheck = {
  name: 'sugarcare-data-check',
  hooks: {
    'astro:config:setup': ({ logger }) => {
      const { errors, data } = validateData(loadDir('./src/content'));
      if (errors.length) throw new Error(`data check FAILED:\n  ${errors.join('\n  ')}`);
      logger.info(`data check passed: ${Object.entries(data).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
      // docs/data-to-confirm.md: every unverified / empty fact and who can confirm it (no dates: changes only with the data)
      writeToConfirm(process.cwd(), siteFacts);
    },
  },
};
if (GALLERY) console.log('[site] INCLUDE_GALLERY=1 — building the component gallery into dist-gallery/');

export default defineConfig({
  outDir: GALLERY ? './dist-gallery' : './dist',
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
    dataCheck,
    ...(GALLERY ? [gallery] : []),
    sitemap({
      // never list the error page in the sitemap
      filter: (page) => !/\/404(\.html)?$/.test(page) && !/\/components(\.html)?$/.test(page),
      // build.format 'file' serves pages as name.html (the live addresses); list them that way
      serialize: (item) => {
        const u = new URL(item.url);
        if (u.pathname !== '/' && !/\.[a-z0-9]+$/i.test(u.pathname)) u.pathname += '.html';
        return { ...item, url: u.href };
      },
    }),
  ],
});
