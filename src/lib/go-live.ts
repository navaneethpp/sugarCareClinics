// Go-live guard. With PUBLIC_SITE_LIVE=true the data-check integration (astro.config.mjs) calls this and
// FAILS the build if anything shown on the site is unverified or a required public field is empty.
// People without consent are never shown, so they never block go-live. Normal (hidden) builds don't call it.
import type { Clinic, Doctor, Dietitian, Programme, Package, News, TeamMember, Backer, Post } from './schemas.ts';
import { placeMapUrl } from './format.ts';
import { gone } from './removed.ts';
import { CARD_DEPTH_DECISION } from '../data/card-depth-decision.ts';
import { PAGE_GRADIENT_DECISION } from '../data/page-gradient-decision.ts';
import { UI_POLISH_DECISION } from '../data/ui-polish-decision.ts';

export interface GoLiveData {
  clinics: Clinic[];
  doctors: Doctor[];
  dietitians: Dietitian[];
  programmes: Programme[];
  packages: Package[];
  news: News[];
  team?: TeamMember[];
  backers?: Backer[];
  posts?: Post[];
}
interface CompanyFacts {
  cin: string;
  gstin: string;
  registeredOffice: string;
  pharmacyLicence: string;
  grievance: { name: string; email: string; phone: string };
  callHours: { text: string; verified: boolean };
  /** "60,000+" patients (Our Story); empty = not shown */
  patients: { text: string; verified: boolean };
  /** legal-page facts: each line is hidden while empty, so a live build needs them filled */
  courtsCity: string;
  /** cookie policy: the analytics tool's name (needed only while the tracking switch is ON) */
  analyticsTool: string;
  refunds: { appointmentNoticeHours: string; medicineReturnDays: string; refundWorkingDays: string };
  delivery: { areas: string; time: string; charges: string };
  /** company facts Jithin answered "REMOVE FROM SITE" (src/data/site.ts): the line stays hidden and does not block a live build */
  removed?: readonly string[];
}

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
/** doctor timings known for at least one day (shown as the clinic's consultation hours) */
const hasTimings = (c: Clinic) => [...Object.values(c.doctorHours ?? {}), c.consultationHours ?? {}].some((w) => DAYS.some((d) => (w[d] ?? []).length > 0));

/** the mode Vite loads .env files for: `astro dev` = development, build/preview = production, unless --mode is given */
export function astroMode(argv: readonly string[]): string {
  const i = argv.indexOf('--mode');
  if (i >= 0 && argv[i + 1]) return argv[i + 1];
  const eq = argv.find((a) => a.startsWith('--mode='));
  if (eq) return eq.slice('--mode='.length);
  return argv.includes('dev') ? 'development' : 'production';
}

/** People whose full name is not confirmed (nameCheck): printed as a WARNING by a live build — never a failure.
 *  Everyone counts (consent or not), so Jithin sees the whole list before going live. */
export function nameWarnings(data: Pick<GoLiveData, 'doctors' | 'dietitians'>): { ref: string; name: string; why: string }[] {
  const list = (people: (Doctor | Dietitian)[], kind: string) =>
    people.filter((p) => p.nameCheck).map((p) => ({ ref: `${kind}/${p.slug}`, name: p.name, why: p.nameCheck }));
  return [...list(data.doctors, 'doctors'), ...list(data.dietitians, 'dietitians')];
}

/** the same list as printed lines: "doctors/slug: Name — why" */
export function goLiveWarnings(data: Pick<GoLiveData, 'doctors' | 'dietitians'>): string[] {
  return nameWarnings(data).map((w) => `${w.ref}: ${w.name} — ${w.why}`);
}

/** FIX-2 follow-up 3 (Task 11): the "60,000+" count is verified when BOTH claims that show it (hero + Our Story) carry a complete approval record
 *  (Task 9). One source of truth: the claim rows, not a hand-set flag. Without claim rows the old rule stands. */
export const PATIENT_CLAIM_IDS = ['heroPatients', 'ourStoryPatients'] as const;
export function patientCountApproved(claims?: { id?: string; approved: boolean }[]): boolean {
  if (!claims) return false;
  return PATIENT_CLAIM_IDS.every((id) => claims.some((c) => c.id === id && c.approved));
}

/** claims: the health claims and business terms the site shows (scripts/claims-to-review.mjs) — each must be approved */
export function goLiveProblems(
  data: GoLiveData,
  site: CompanyFacts,
  opts: {
    previewAllPeople?: boolean;
    /** TEST_TRACKING=1: the tracking switch forced on for a test build */
    testTracking?: boolean;
    /** SC_TEST_CLINIC_PHOTOS set: clinic photos read from a test folder (src/lib/clinic-photos.ts) */
    testClinicPhotos?: boolean;
    /** TEST_SWITCHES=…: switches forced on for a test build */
    testSwitches?: readonly string[];
    /** HOME-INTERACTIVE: the `homeInteractive` switch (on) and whether PREVIEW_HOME_INTERACTIVE=1 turned it on (preview) */
    homeInteractive?: { on: boolean; preview: boolean; decisions?: readonly { id: string; owner: string; en: string; approved: boolean }[] };
    /** CARD-DEPTH: the `cardDepth` switch (on), whether PREVIEW_CARD_DEPTH=1 turned it on (preview), and Jithin's decision (src/data/card-depth-decision.ts) */
    cardDepth?: { on: boolean; preview: boolean; decision?: { id: string; owner: string; en: string; approved: boolean } };
    /** CARD-DEPTH follow-up 1: the `pageGradient` switch (on), whether PREVIEW_PAGE_GRADIENT=1 turned it on (preview), and Jithin's decision */
    pageGradient?: { on: boolean; preview: boolean; decision?: { id: string; owner: string; en: string; approved: boolean } };
    /** UI-POLISH: the `uiPolish` switch (on), whether PREVIEW_UI_POLISH=1 turned it on (preview), Jithin's decision, and the slugs of the
     *  clinics that have a real photo (public/images/clinics/<slug>.webp; src/lib/clinic-photos.ts) */
    uiPolish?: { on: boolean; preview: boolean; decision?: { id: string; owner: string; en: string; approved: boolean }; photos?: readonly string[] };
    /** the `tracking` switch (src/data/flags.ts): ON needs the analytics tool named in the cookie policy */
    tracking?: boolean;
    /** src/lib/track-events.ts exists (the event allow-list); checked only while tracking is ON */
    allowListPresent?: boolean;
    /** the `malayalam` switch and the /ml/ pages the build makes (src/data/ml.ts) */
    malayalam?: { on: boolean; pages: readonly { slug: string; nativeReaderSignedOff: boolean }[] };
    /** the `glp1` switch and the page's two sign-offs */
    glp1?: { on: boolean; lawyerReviewed: boolean; signedOff: boolean };
    /** the videos the site shows (src/data/videos.ts) */
    videos?: readonly { id: string; title: string; verified: boolean; audioChecked: boolean }[];
    claims?: readonly { id?: string; text: string; approved: boolean; when?: string }[];
    /** legal pages (src/data/legal.ts): each needs the lawyer's review */
    legal?: readonly { slug: string; title: string; legalReviewed: boolean }[];
    /** Task 12: lines from legalSourceProblems() — a page marked as the live text whose words differ from docs/legal-source */
    legalSource?: readonly string[];
  } = {},
): string[] {
  const out: string[] = [];
  if (opts.previewAllPeople) out.push('PREVIEW_ALL_PEOPLE=1 builds profiles without consent — local review only, never live');
  if (opts.testSwitches?.length) out.push(`TEST_SWITCHES=${opts.testSwitches.join(',')} forces switches on — test builds only, never live`);
  if (opts.testTracking) out.push('TEST_TRACKING=1 forces the tracking switch on — test builds only, never live');
  if (opts.testClinicPhotos) out.push('SC_TEST_CLINIC_PHOTOS is for test builds only, never live');
  if (opts.homeInteractive?.preview) out.push('PREVIEW_HOME_INTERACTIVE=1 turns the homeInteractive switch on — preview builds only, never live');
  // the decisions for the switch (src/data/home-interactive-decisions.ts; Jithin, Dr. Rakesh): count only while it is ON, like its draft rows
  if (opts.homeInteractive?.on) for (const d of opts.homeInteractive.decisions ?? []) if (!d.approved) out.push(`homeInteractive: ${d.owner}'s decision not recorded — ${d.id} ("${d.en}")`);
  // CARD-DEPTH: the preview variable is never live; the switch ON (even committed ON) needs Jithin's recorded exception to the brand rule
  if (opts.cardDepth?.preview) out.push('PREVIEW_CARD_DEPTH=1 turns the cardDepth switch on — preview builds only, never live');
  if (opts.cardDepth?.on) {
    const d = opts.cardDepth.decision ?? CARD_DEPTH_DECISION;
    if (!d.approved) out.push(`cardDepth: ${d.owner}'s decision not recorded — ${d.id} ("${d.en}")`);
  }
  // PAGE-GRADIENT (follow-up 1): the same two lines for the pageGradient switch
  if (opts.pageGradient?.preview) out.push('PREVIEW_PAGE_GRADIENT=1 turns the pageGradient switch on — preview builds only, never live');
  if (opts.pageGradient?.on) {
    const d = opts.pageGradient.decision ?? PAGE_GRADIENT_DECISION;
    if (!d.approved) out.push(`pageGradient: ${d.owner}'s decision not recorded — ${d.id} ("${d.en}")`);
  }
  // UI-POLISH: the same two lines, and (item 5) a clinic card must never go live with the shared placeholder photo
  if (opts.uiPolish?.preview) out.push('PREVIEW_UI_POLISH=1 turns the uiPolish switch on — preview builds only, never live');
  if (opts.uiPolish?.on) {
    const d = opts.uiPolish.decision ?? UI_POLISH_DECISION;
    if (!d.approved) out.push(`uiPolish: ${d.owner}'s decision not recorded — ${d.id} ("${d.en}")`);
    const has = new Set(opts.uiPolish.photos ?? []);
    for (const c of data.clinics) if (!gone(c) && c.type !== 'online' && !has.has(c.slug)) out.push(`clinic photo missing: ${c.slug}`);
  }

  for (const c of data.clinics) {
    if (gone(c)) continue; // removed from the site (REMOVE FROM SITE): nothing of it is shown
    const at = `clinics/${c.slug}`;
    if (!c.verified) out.push(`${at}: not verified`);
    if (c.type === 'clinic') {
      if (gone(c, 'address')) { /* address removed: the clinic shows none */ }
      else if (!c.address) out.push(`${at}: address is empty`);
      else if (c.addressVerified === false) out.push(`${at}: address not verified (${c.addressSource || 'no source'})`);
      if (gone(c, 'map')) { /* map link removed: no Directions button */ }
      else if (!c.mapsUrl) out.push(`${at}: map link is empty`);
      else if (!placeMapUrl(c.mapsUrl)) out.push(`${at}: map link is a search, not a place (no Directions button)`);
      else if (!c.mapsVerified) out.push(`${at}: map link not verified (tap it)`);
      // clinic OPENING hours are not shown (not known), so they do not block go-live; consultation hours are shown
      if (!hasTimings(c)) out.push(`${at}: consultation hours are empty`);
    } else if (!c.tagline) {
      out.push(`${at}: tagline is empty`);
    }
    for (const note of c.confirm ?? []) if (!gone(c, 'address') || !/address/i.test(note)) out.push(`${at}: to confirm — ${note}`);
  }
  const people = (list: (Doctor | Dietitian)[], kind: 'doctors' | 'dietitians') => {
    for (const p of list.filter((x) => x.consent)) {
      const at = `${kind}/${p.slug}`;
      if (!p.verified) out.push(`${at}: not verified`);
      if (!p.qualifications) out.push(`${at}: qualifications is empty`);
      if (kind === 'doctors' && !p.registrationNo) out.push(`${at}: registration no. is empty`);
      for (const note of p.confirm ?? []) out.push(`${at}: to confirm — ${note}`);
    }
  };
  people(data.doctors, 'doctors');
  people(data.dietitians, 'dietitians');
  for (const p of data.programmes) {
    if (gone(p)) continue;
    if (!p.verified) out.push(`programmes/${p.slug}: not verified`);
    if (!p.pricePerMonth.verified) out.push(`programmes/${p.slug}: price a month not verified`);
  }
  for (const p of data.packages) {
    if (gone(p)) continue;
    if (!p.verified) out.push(`packages/${p.slug}: not verified`);
    if (!p.price.verified) out.push(`packages/${p.slug}: price not verified`);
    if (p.separatePrice && !gone(p, 'separatePrice') && !p.separatePrice.verified) out.push(`packages/${p.slug}: price if booked test by test not verified`);
  }
  for (const n of data.news) if (!gone(n) && !n.verified) out.push(`news/${n.slug}: not verified`);
  // Phase 3: posts (every one is built), backers and team members that are shown
  for (const p of data.posts ?? []) {
    if (gone(p)) continue;
    if (!p.verified) out.push(`posts/${p.slug}: not verified`);
    if (!p.signedOff) out.push(`posts/${p.slug}: not signed off by Dr. Rakesh`);
  }
  for (const b of (data.backers ?? []).filter((x) => !gone(x) && (x.kind === 'organisation' || x.consent))) {
    if (!b.verified) out.push(`backers/${b.slug}: not verified`);
    for (const note of b.confirm ?? []) out.push(`backers/${b.slug}: to confirm — ${note}`);
  }
  const doctorConsent = new Map(data.doctors.map((d) => [d.slug, d.consent]));
  for (const t of (data.team ?? []).filter((x) => (x.doctor ? doctorConsent.get(x.doctor) : x.consent))) {
    if (!t.verified) out.push(`team/${t.slug}: name or title not verified`);
    for (const note of t.confirm ?? []) out.push(`team/${t.slug}: to confirm — ${note}`);
  }
  for (const p of opts.legalSource ?? []) out.push(p);
  for (const l of opts.legal ?? []) if (!l.legalReviewed) out.push(`legal/${l.slug}: ${l.title} not reviewed by the lawyer (legalReviewed false)`);

  const company: [Exclude<keyof CompanyFacts, 'callHours' | 'grievance' | 'patients' | 'courtsCity' | 'analyticsTool' | 'refunds' | 'delivery'>, string][] = [['cin', 'CIN'], ['gstin', 'GSTIN'], ['registeredOffice', 'registered office'], ['pharmacyLicence', 'pharmacy drug licence']];
  const siteGone = (k: string) => !!site.removed?.includes(k);
  for (const [k, label] of company) if (!site[k] && !siteGone(k)) out.push(`site: ${label} is empty`);
  if (!site.grievance.name && !siteGone('grievanceName')) out.push('site: grievance officer name is empty');
  if (!site.grievance.email && !site.grievance.phone && !siteGone('grievanceContact')) out.push('site: grievance officer email or phone is empty');
  if (!site.courtsCity && !siteGone('courtsCity')) out.push("site: courts' city (terms) is empty");
  if (opts.tracking && !site.analyticsTool) out.push('site: analytics tool (cookie policy) is empty while the tracking switch is ON');
  if (opts.tracking) {
    const cookies = (opts.legal ?? []).find((l) => l.slug === 'cookies');
    if (!cookies || !cookies.legalReviewed) out.push('tracking is ON but the cookie policy is not reviewed by the lawyer');
    if (opts.allowListPresent === false) out.push('tracking is ON but the event allow-list file (src/lib/track-events.ts) is missing');
  }
  if (opts.malayalam?.on) {
    for (const p of opts.malayalam.pages) if (!p.nativeReaderSignedOff) out.push(`ml/${p.slug}: Malayalam text not signed off by a native reader (nativeReaderSignedOff false)`);
  }
  if (opts.glp1?.on) {
    if (!opts.glp1.lawyerReviewed) out.push('glp1: the GLP-1 page is not reviewed by the lawyer (lawyerReviewed false)');
    if (!opts.glp1.signedOff) out.push('glp1: the GLP-1 page is not signed off by Dr. Rakesh (signedOff false)');
  }
  for (const v of opts.videos ?? []) {
    if (!v.verified) out.push(`videos/${v.id}: ${v.title} — YouTube id not verified (verified false)`);
    if (!v.audioChecked) out.push(`videos/${v.id}: ${v.title} — sound not checked (audioChecked false)`);
  }
  const refunds: [keyof CompanyFacts['refunds'], string][] = [['appointmentNoticeHours', 'appointment notice hours'], ['medicineReturnDays', 'medicine return days'], ['refundWorkingDays', 'refund working days']];
  for (const [k, label] of refunds) if (!site.refunds[k] && !siteGone(`refunds.${k}`)) out.push(`site: refunds — ${label} is empty`);
  const delivery: [keyof CompanyFacts['delivery'], string][] = [['areas', 'areas'], ['time', 'time'], ['charges', 'charges']];
  for (const [k, label] of delivery) if (!site.delivery[k] && !siteGone(`delivery.${k}`)) out.push(`site: delivery — ${label} is empty`);
  if (site.callHours.text && !site.callHours.verified) out.push('site: call-line hours not verified');
  if (site.patients.text && !site.patients.verified && !patientCountApproved(opts.claims)) out.push(`site: patient count "${site.patients.text}" not verified`);
  // A claim counts when the live site SHOWS it: GLP-1 rows only while the glp1 switch is ON, tracking-only rows only while tracking is ON.
  // (Jithin 8 Dec: "a live build fails if any shown claim lacks an approval record"; the GLP-1 page has its own two sign-offs above.)
  for (const c of opts.claims ?? []) {
    if (c.when === 'glp1' && opts.glp1 && !opts.glp1.on) continue;
    if (c.when === 'homeInteractive' && !opts.homeInteractive?.on) continue;
    if (c.when === 'on' && opts.tracking === false && !opts.testTracking) continue;
    if (!c.approved) out.push(`claims: not approved — "${c.text}"${c.id ? ` (id ${c.id})` : ''}`);
  }
  return out;
}
