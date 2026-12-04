// Reads src/content for pages (Astro only). Lists come back in the demo's order.
// People: cards and profile pages ONLY for consent=true. PREVIEW_ALL_PEOPLE=1 (local review builds into
// dist-preview/, refused by the go-live guard) builds every profile with a preview bar.
import { getCollection } from 'astro:content';
import type { Clinic, Doctor, Dietitian, Programme, Package } from './schemas';
import { clinicConsultation, type Week } from './hours';

/** a clinic as pages show it: `hours` = its consultation hours (all doctors' timings merged, plus any hours given for the clinic itself; no names) */
export type ClinicView = Clinic & { hours?: Week };

export const PREVIEW_ALL_PEOPLE = process.env.PREVIEW_ALL_PEOPLE === '1';

const byOrder = <T extends { order: number; name: string }>(a: T, b: T) => a.order - b.order || a.name.localeCompare(b.name);

export async function getClinics(): Promise<ClinicView[]> {
  return (await getCollection('clinics')).map((e) => e.data as Clinic).map((c) => ({ ...c, hours: clinicConsultation(c) })).sort(byOrder);
}
export async function getDoctors(): Promise<Doctor[]> {
  return (await getCollection('doctors')).map((e) => e.data as Doctor).sort(byOrder);
}
export async function getDietitians(): Promise<Dietitian[]> {
  return (await getCollection('dietitians')).map((e) => e.data as Dietitian).sort(byOrder);
}
export async function getProgrammes(): Promise<Programme[]> {
  return (await getCollection('programmes')).map((e) => e.data as Programme).sort((a, b) => a.pricePerMonth.rupees - b.pricePerMonth.rupees);
}
export async function getPackage(slug: string): Promise<Package> {
  const p = (await getCollection('packages')).find((e) => e.data.slug === slug);
  if (!p) throw new Error(`package "${slug}" is missing from src/content/packages`);
  return p.data as Package;
}

/** people whose card may be shown (consent ON) */
export const consented = <T extends { consent: boolean }>(list: T[]) => list.filter((p) => p.consent);
/** people who get a profile page in this build */
export const withProfile = <T extends { consent: boolean }>(list: T[]) => (PREVIEW_ALL_PEOPLE ? list : consented(list));
