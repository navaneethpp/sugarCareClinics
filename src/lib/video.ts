// Videos (Phase 4, task 4.4): click to play. The page holds a self-hosted poster and a play button; only a tap loads the
// player, from youtube-nocookie.com. This file is the one place that makes the embed address (used by the page's
// script and by tests): a YouTube id is 11 letters, digits, "-" or "_" — anything else gives no address, so a missing
// or odd id does nothing instead of loading something unexpected.

const ID = /^[A-Za-z0-9_-]{11}$/;

export const isYoutubeId = (id: unknown): id is string => typeof id === 'string' && ID.test(id);

/** https://www.youtube-nocookie.com/embed/<id>?autoplay=1, or null when the id is not a YouTube id */
export const embedUrl = (id: unknown): string | null => (isYoutubeId(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : null);

/** the page's "Open on YouTube" link shown after a tap */
export const watchUrl = (id: unknown): string | null => (isYoutubeId(id) ? `https://www.youtube.com/watch?v=${id}` : null);
