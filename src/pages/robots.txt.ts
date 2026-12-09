import type { APIRoute } from 'astro';
import { SITE_LIVE } from '../lib/site-live';
import { robotsTxt } from '../lib/robots';

// the address comes from `site` in astro.config.mjs, which reads src/data/site.ts (one place)
export const GET: APIRoute = ({ site }) =>
  new Response(robotsTxt(SITE_LIVE, site!.href), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
