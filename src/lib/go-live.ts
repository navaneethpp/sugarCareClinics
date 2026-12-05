// Go-live guard. With PUBLIC_SITE_LIVE=true the data-check integration (astro.config.mjs) calls this and
// FAILS the build if anything shown on the site is unverified or a required public field is empty.
// People without consent are never shown, so they never block go-live. Normal (hidden) builds don't call it.
import type { Clinic, Doctor, Dietitian, Programme, Package, News, TeamMember, Backer, Post } from './schemas.ts';
import { placeMapUrl } from './format.ts';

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

/** claims: the health claims and business terms the site shows (scripts/claims-to-review.mjs) — each must be approved */
export function goLiveProblems(
  data: GoLiveData,
  site: CompanyFacts,
  opts: {
    previewAllPeople?: boolean;
    /** TEST_TRACKING=1: the tracking switch forced on for a test build */
    testTracking?: boolean;
    /** the `tracking` switch (src/data/flags.ts): ON needs the analytics tool named in the cookie policy */
    tracking?: boolean;
    claims?: readonly { text: string; approved: boolean }[];
    /** legal pages (src/data/legal.ts): each needs the lawyer's review */
    legal?: readonly { slug: string; title: string; legalReviewed: boolean }[];
  } = {},
): string[] {
  const out: string[] = [];
  if (opts.previewAllPeople) out.push('PREVIEW_ALL_PEOPLE=1 builds profiles without consent — local review only, never live');
  if (opts.testTracking) out.push('TEST_TRACKING=1 forces the tracking switch on — test builds only, never live');

  for (const c of data.clinics) {
    const at = `clinics/${c.slug}`;
    if (!c.verified) out.push(`${at}: not verified`);
    if (c.type === 'clinic') {
      if (!c.address) out.push(`${at}: address is empty`);
      else if (c.addressVerified === false) out.push(`${at}: address not verified (${c.addressSource || 'no source'})`);
      if (!c.mapsUrl) out.push(`${at}: map link is empty`);
      else if (!placeMapUrl(c.mapsUrl)) out.push(`${at}: map link is a search, not a place (no Directions button)`);
      else if (!c.mapsVerified) out.push(`${at}: map link not verified (tap it)`);
      // clinic OPENING hours are not shown (not known), so they do not block go-live; consultation hours are shown
      if (!hasTimings(c)) out.push(`${at}: consultation hours are empty`);
    } else if (!c.tagline) {
      out.push(`${at}: tagline is empty`);
    }
    for (const note of c.confirm ?? []) out.push(`${at}: to confirm — ${note}`);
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
    if (!p.verified) out.push(`programmes/${p.slug}: not verified`);
    if (!p.pricePerMonth.verified) out.push(`programmes/${p.slug}: price a month not verified`);
  }
  for (const p of data.packages) {
    if (!p.verified) out.push(`packages/${p.slug}: not verified`);
    if (!p.price.verified) out.push(`packages/${p.slug}: price not verified`);
    if (p.separatePrice && !p.separatePrice.verified) out.push(`packages/${p.slug}: price if booked test by test not verified`);
  }
  for (const n of data.news) if (!n.verified) out.push(`news/${n.slug}: not verified`);
  // Phase 3: posts (every one is built), backers and team members that are shown
  for (const p of data.posts ?? []) {
    if (!p.verified) out.push(`posts/${p.slug}: not verified`);
    if (!p.signedOff) out.push(`posts/${p.slug}: not signed off by Dr. Rakesh`);
  }
  for (const b of (data.backers ?? []).filter((x) => x.kind === 'organisation' || x.consent)) {
    if (!b.verified) out.push(`backers/${b.slug}: not verified`);
    for (const note of b.confirm ?? []) out.push(`backers/${b.slug}: to confirm — ${note}`);
  }
  const doctorConsent = new Map(data.doctors.map((d) => [d.slug, d.consent]));
  for (const t of (data.team ?? []).filter((x) => (x.doctor ? doctorConsent.get(x.doctor) : x.consent))) {
    if (!t.verified) out.push(`team/${t.slug}: name or title not verified`);
    for (const note of t.confirm ?? []) out.push(`team/${t.slug}: to confirm — ${note}`);
  }
  for (const l of opts.legal ?? []) if (!l.legalReviewed) out.push(`legal/${l.slug}: ${l.title} not reviewed by the lawyer (legalReviewed false)`);

  const company: [Exclude<keyof CompanyFacts, 'callHours' | 'grievance' | 'patients' | 'courtsCity' | 'analyticsTool' | 'refunds' | 'delivery'>, string][] = [['cin', 'CIN'], ['gstin', 'GSTIN'], ['registeredOffice', 'registered office'], ['pharmacyLicence', 'pharmacy drug licence']];
  for (const [k, label] of company) if (!site[k]) out.push(`site: ${label} is empty`);
  if (!site.grievance.name) out.push('site: grievance officer name is empty');
  if (!site.grievance.email && !site.grievance.phone) out.push('site: grievance officer email or phone is empty');
  if (!site.courtsCity) out.push("site: courts' city (terms) is empty");
  if (opts.tracking && !site.analyticsTool) out.push('site: analytics tool (cookie policy) is empty while the tracking switch is ON');
  const refunds: [keyof CompanyFacts['refunds'], string][] = [['appointmentNoticeHours', 'appointment notice hours'], ['medicineReturnDays', 'medicine return days'], ['refundWorkingDays', 'refund working days']];
  for (const [k, label] of refunds) if (!site.refunds[k]) out.push(`site: refunds — ${label} is empty`);
  const delivery: [keyof CompanyFacts['delivery'], string][] = [['areas', 'areas'], ['time', 'time'], ['charges', 'charges']];
  for (const [k, label] of delivery) if (!site.delivery[k]) out.push(`site: delivery — ${label} is empty`);
  if (site.callHours.text && !site.callHours.verified) out.push('site: call-line hours not verified');
  if (site.patients.text && !site.patients.verified) out.push(`site: patient count "${site.patients.text}" not verified`);
  for (const c of opts.claims ?? []) if (!c.approved) out.push(`claims: not approved — "${c.text}"`);
  return out;
}
