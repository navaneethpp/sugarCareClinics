// "REMOVE FROM SITE" (Jithin's answer in docs/confirm/facts-to-confirm.csv, applied by `npm run facts:apply`).
// A removed item is left out of the built site cleanly (no card, no link, no gap) and no longer blocks a live build.
// The data stays in its file with `removed: ["entry"]` (or "address" / "map" / "separatePrice") so it can come back by deleting that one line.
// Pure helpers: used by the go-live guard, the page loaders (src/lib/content.ts) and docs/data-to-confirm.md.
type WithRemoved = { removed?: readonly string[] };

/** is this item (or this one field of it) removed? */
export const gone = (e: WithRemoved | undefined, key: 'entry' | 'address' | 'map' | 'separatePrice' = 'entry'): boolean => !!e?.removed?.includes(key);

/** the items that stay on the site: a removed "entry" is dropped */
export const kept = <T extends WithRemoved>(list: readonly T[]): T[] => list.filter((e) => !gone(e));

/** a clinic as the site shows it: a removed address / map link is blank */
export function clinicKept<T extends WithRemoved & { address?: string; mapsUrl?: string }>(c: T): T {
  return { ...c, ...(gone(c, 'address') ? { address: '' } : {}), ...(gone(c, 'map') ? { mapsUrl: undefined } : {}) };
}

/** a package as the site shows it: a removed "price if booked test by test" is dropped */
export function packageKept<T extends WithRemoved & { separatePrice?: unknown }>(p: T): T {
  return gone(p, 'separatePrice') ? { ...p, separatePrice: undefined } : p;
}

/** every collection as the site shows it (used by docs/data-to-confirm.md so it never lists a removed item) */
export function visibleData<D extends { clinics: any[]; programmes: any[]; packages: any[]; news: any[]; backers?: any[]; posts?: any[]; doctors?: any[]; dietitians?: any[] }>(data: D): D {
  return {
    ...data,
    clinics: kept(data.clinics).map(clinicKept),
    programmes: kept(data.programmes),
    packages: kept(data.packages).map(packageKept),
    news: kept(data.news),
    ...(data.backers ? { backers: kept(data.backers) } : {}),
    ...(data.posts ? { posts: kept(data.posts) } : {}),
    ...(data.doctors ? { doctors: kept(data.doctors) } : {}),
    ...(data.dietitians ? { dietitians: kept(data.dietitians) } : {}),
  };
}
