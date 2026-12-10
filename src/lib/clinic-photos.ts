// UI-POLISH item 5 (10 Dec 2026): the clinic photo on each clinic card. A real photo goes in public/images/clinics/<clinic-slug>.webp —
// no code change: when that file exists the card shows it (alt "SugarCARE <Clinic> clinic"); otherwise the shared placeholder photo
// (src/assets/clinics/placeholder.webp, alt="": decorative, never claims to be that clinic). The online consultation has no photo.
// A live build with the uiPolish switch ON fails while any physical clinic still shows the placeholder (src/lib/go-live.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** slug → its public address when <publicDir>/images/clinics/<slug>.webp exists (exact name, case included), else null. A file that is
 *  byte-for-byte the shared placeholder (`placeholder`) is not a photo: the card keeps alt="" and a live build stays blocked. */
export function clinicPhotos(publicDir: string, slugs: readonly string[], placeholder?: Uint8Array): Record<string, string | null> {
  const dir = path.join(publicDir, 'images/clinics');
  const names = new Set(existsSync(dir) ? readdirSync(dir) : []);
  const real = (s: string) => names.has(`${s}.webp`) && !(placeholder && Buffer.compare(readFileSync(path.join(dir, `${s}.webp`)), placeholder) === 0);
  return Object.fromEntries(slugs.map((s) => [s, real(s) ? `/images/clinics/${s}.webp` : null]));
}

/** where the photos are read from: public/ — or, for a TEST build only, the folder in SC_TEST_CLINIC_PHOTOS (laid out like public/:
 *  <dir>/images/clinics/<slug>.webp; the build copies them into its output), so a test never writes a file into public/. A live build
 *  refuses the variable (src/lib/go-live.ts). */
export function clinicPhotoDir(env: Record<string, string | undefined>, publicDir: string): { publicDir: string; test: boolean } {
  const t = env.SC_TEST_CLINIC_PHOTOS ?? '';
  return t ? { publicDir: t, test: true } : { publicDir, test: false };
}
