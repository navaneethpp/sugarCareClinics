/**
 * Go-live switch (PUBLIC_SITE_LIVE). Default: false.
 * Only the exact string "true" turns the site live; anything else (unset,
 * "1", "TRUE", "yes") keeps it hidden from search engines.
 * Never set it to true before Jithin says the site goes live.
 */
export const SITE_LIVE: boolean = import.meta.env.PUBLIC_SITE_LIVE === 'true';

export const ROBOTS_META = 'noindex, nofollow';
