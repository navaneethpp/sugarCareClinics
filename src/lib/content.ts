// Reads src/content for pages (Astro only). Lists come back in the demo's order.
// People: cards and profile pages ONLY for consent=true. PREVIEW_ALL_PEOPLE=1 (local review builds into
// dist-preview/, refused by the go-live guard) builds every profile with a preview bar.
import { getCollection } from 'astro:content';
import type { Clinic, Doctor, Dietitian, Programme, Package, News, TeamMember, Backer, Post } from './schemas';
import { sortNews } from './news';
import { teamShown, backersShown, type TeamView } from './trust';
import { clinicConsultation, type Week } from './hours';
import { kept, clinicKept, packageKept } from './removed';

/** a clinic as pages show it: `hours` = its consultation hours (all doctors' timings merged, plus any hours given for the clinic itself; no names) */
export type ClinicView = Clinic & { hours?: Week };

export const PREVIEW_ALL_PEOPLE = process.env.PREVIEW_ALL_PEOPLE === '1';

const byOrder = <T extends { order: number; name: string }>(a: T, b: T) => a.order - b.order || a.name.localeCompare(b.name);

export async function getClinics(): Promise<ClinicView[]> {
  return kept((await getCollection('clinics')).map((e) => e.data as Clinic)).map(clinicKept).map((c) => ({ ...c, hours: clinicConsultation(c) })).sort(byOrder);
}
export async function getDoctors(): Promise<Doctor[]> {
  return kept((await getCollection('doctors')).map((e) => e.data as Doctor)).sort(byOrder);
}
export async function getDietitians(): Promise<Dietitian[]> {
  return kept((await getCollection('dietitians')).map((e) => e.data as Dietitian)).sort(byOrder);
}
export async function getProgrammes(): Promise<Programme[]> {
  return kept((await getCollection('programmes')).map((e) => e.data as Programme)).sort((a, b) => a.pricePerMonth.rupees - b.pricePerMonth.rupees);
}
export async function getPackage(slug: string): Promise<Package> {
  const p = (await getCollection('packages')).find((e) => e.data.slug === slug);
  if (!p) throw new Error(`package "${slug}" is missing from src/content/packages`);
  return packageKept(p.data as Package);
}

/** all news, newest first */
export async function getNews(): Promise<News[]> {
  return sortNews(kept((await getCollection('news')).map((e) => e.data as News)));
}
/** team members this build may show (consent, or everyone with PREVIEW_ALL_PEOPLE=1) */
export async function getTeam(): Promise<TeamView[]> {
  return teamShown((await getCollection('team')).map((e) => e.data as TeamMember), await getDoctors(), PREVIEW_ALL_PEOPLE);
}
/** backers shown on the page: organisations, and people with consent */
export async function getBackers(): Promise<Backer[]> {
  return backersShown(kept((await getCollection('backers')).map((e) => e.data as Backer)));
}

/** blog posts in data order */
export async function getPosts(): Promise<Post[]> {
  return kept((await getCollection('posts')).map((e) => e.data as Post)).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/** people whose card may be shown (consent ON) */
export const consented = <T extends { consent: boolean }>(list: T[]) => list.filter((p) => p.consent);
/** people who get a profile page in this build */
export const withProfile = <T extends { consent: boolean }>(list: T[]) => (PREVIEW_ALL_PEOPLE ? list : consented(list));
