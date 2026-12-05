// Who may appear on Our story and About. Consent false → no name, photo or title anywhere.
// PREVIEW_ALL_PEOPLE=1 (local review only, refused by the go-live guard) shows everyone, marked as a preview.

interface Person { slug: string; name: string; consent: boolean }
interface TeamEntry { slug: string; doctor?: string; name: string; title: string; consent: boolean; order: number }
export interface TeamView { slug: string; name: string; title: string; consent: boolean }

export function teamShown(team: TeamEntry[], doctors: Person[], preview: boolean): TeamView[] {
  return [...team]
    .sort((a, b) => a.order - b.order)
    .map((t) => {
      if (!t.doctor) return { slug: t.slug, name: t.name, title: t.title, consent: t.consent };
      const d = doctors.find((x) => x.slug === t.doctor);
      if (!d) throw new Error(`team/${t.slug}: doctor "${t.doctor}" is not in src/content/doctors`);
      return { slug: t.slug, name: d.name, title: t.title, consent: d.consent };
    })
    .filter((t) => preview || t.consent);
}

/** organisations are shown; a person only with consent */
export const backersShown = <T extends { kind: 'organisation' | 'person'; consent: boolean; order: number }>(list: T[]): T[] =>
  list.filter((b) => b.kind === 'organisation' || b.consent).sort((a, b) => a.order - b.order);

/** "Dr. Sample Name" → "SN" (initials on a tile, never a photo without consent) */
export const initials = (name: string) =>
  name.replace(/^D[rt]\.\s*/, '').split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase()).slice(0, 2).join('');

/** Backed by subtitle: the demo's "People and partners…" only when a person backer is shown (Phase 3 design review) */
export const backersLead = (shown: { kind: 'organisation' | 'person' }[], words: { people: string; partners: string }) =>
  shown.some((b) => b.kind === 'person') ? words.people : words.partners;
