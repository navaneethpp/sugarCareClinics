// UI-POLISH item 5 (10 Dec 2026): the clinic photo on each clinic card. A real photo goes in public/images/clinics/<clinic-slug>.webp —
// no code change: when that file exists the card shows it (alt "SugarCARE <Clinic> clinic"); otherwise the shared placeholder photo
// (src/assets/clinics/placeholder.webp, alt="": decorative, never claims to be that clinic). The online consultation has no photo.
// A live build with the uiPolish switch ON fails while any physical clinic still shows the placeholder (src/lib/go-live.ts).
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/** slug → its public address when public/images/clinics/<slug>.webp exists (exact name, case included), else null */
export function clinicPhotos(publicDir: string, slugs: readonly string[]): Record<string, string | null> {
  const dir = path.join(publicDir, 'images/clinics');
  const names = new Set(existsSync(dir) ? readdirSync(dir) : []);
  return Object.fromEntries(slugs.map((s) => [s, names.has(`${s}.webp`) ? `/images/clinics/${s}.webp` : null]));
}
