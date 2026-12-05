// Is measuring on in THIS build? The `tracking` switch (src/data/flags.ts, OFF), or TEST_TRACKING=1 — a test build
// into dist-tracking/ (astro.config.mjs) that the go-live guard refuses. Build time only (never shipped to the browser).
import { flags } from '../data/flags';

export const TEST_TRACKING = process.env.TEST_TRACKING === '1';
export const trackingOn: boolean = flags.tracking || TEST_TRACKING;

/** the cookie policy's version: a new version asks every visitor again */
export { cookiePolicy } from '../data/legal';
