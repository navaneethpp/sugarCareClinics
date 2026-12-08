#!/usr/bin/env node
// Writes docs/data-to-confirm.md: every clinic / doctor / dietitian / price / news / team / backer / post / company /
// legal-page fact that is still unverified
// or empty, and who can confirm it. Runs on every build (data-check integration in astro.config.mjs) and on
// its own: node scripts/to-confirm.mjs. Output has no dates, so it only changes when the data changes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { visibleData } from '../src/lib/removed.ts';
import { formatPrice, placeMapUrl } from '../src/lib/format.ts';
import { clinicConsultation, summariseWeek } from '../src/lib/hours.ts';
import { nameWarnings, patientCountApproved } from '../src/lib/go-live.ts';
import { CLAIMS } from './claims-to-review.mjs';

const WHO = { google: 'Google profile / DM Pro', dmpro: 'DM Pro', jithin: 'Jithin', nirmal: 'Nirmal (wording: lawyer)', rakesh: 'Dr. Rakesh' };
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const hasHours = (h) => !!h && DAYS.some((d) => (h[d] ?? []).length > 0);
const UNKNOWN_OPENING = 'unknown (the sheet gives doctor timings only)';
const show = (v) => (v === '' || v == null || (Array.isArray(v) && !v.length) ? '—' : Array.isArray(v) ? v.join(', ') : String(v));

/** One row per field that still needs someone: { section, field, value, status, who }. */
export function toConfirmRows(data) {
  const rows = [];
  const add = (section, entryVerified, field, value, who, opts = {}) => {
    const empty = opts.empty ?? (value === '' || value == null || (Array.isArray(value) && value.length === 0));
    const verified = opts.verified ?? entryVerified;
    if (!empty && verified) return;
    rows.push({ section, field, value: opts.shown ?? show(value), status: empty ? 'empty' : 'unverified', who });
  };
  const clinicName = new Map(data.clinics.map((c) => [c.slug, c.name]));
  const clinicsOf = (kind, slug) => data.clinics.filter((c) => c[kind].includes(slug)).map((c) => clinicName.get(c.slug));

  for (const c of [...data.clinics].sort((a, b) => a.order - b.order)) {
    const s = `Clinic: ${c.name} (${c.slug})`;
    add(s, c.verified, 'Name', c.name, WHO.jithin);
    if (c.type === 'clinic') {
      add(s, c.verified, c.addressSource ? `Address (from ${c.addressSource})` : 'Address', c.address, WHO.google, { verified: c.verified && c.addressVerified !== false });
      if (!c.mapsUrl) add(s, c.verified, 'Map link (Get directions)', '', WHO.google);
      else if (!placeMapUrl(c.mapsUrl)) rows.push({ section: s, field: 'Map link (Get directions)', value: c.mapsUrl, status: 'unverified — a search, not a place: no button shown; send the place link', who: WHO.jithin });
      else if (!(c.verified && c.mapsVerified)) rows.push({ section: s, field: 'Map link (Get directions)', value: c.mapsUrl, status: 'unverified — tap it', who: WHO.jithin });
      if (!hasHours(c.openingHours)) rows.push({ section: s, field: 'Clinic opening hours', value: UNKNOWN_OPENING, status: 'empty', who: WHO.jithin });
      else add(s, c.verified, 'Clinic opening hours', 'in data', WHO.google);
    } else {
      add(s, c.verified, 'Line shown instead of an address', c.tagline, WHO.jithin);
    }
    const consult = clinicConsultation(c);
    // hours given for the clinic itself (Kanjirathani: Jithin) vs merged doctor timings (DM Pro)
    if (c.consultationHours) add(s, c.verified, 'Consultation hours (given for the clinic)', consult ? summariseWeek(consult) : '', WHO.jithin, { verified: c.verified || c.hoursVerified });
    else add(s, c.verified, 'Consultation hours (doctor timings)', consult ? summariseWeek(consult) : '', WHO.dmpro);
    add(s, c.verified, 'Doctors seen here', c.doctors, WHO.dmpro);
    add(s, c.verified, 'Dietitians here', c.dietitians, WHO.dmpro);
    if (!c.ownPage) rows.push({ section: s, field: 'Own page', value: 'none (card only)', status: 'decide', who: WHO.jithin });
    for (const note of c.confirm ?? []) rows.push({ section: s, field: 'To confirm', value: note, status: 'confirm', who: WHO.jithin });
    for (const note of c.notes ?? []) rows.push({ section: s, field: 'Note', value: note, status: 'note', who: WHO.jithin });
  }
  const people = (list, kind, label) => {
    for (const p of [...list].sort((a, b) => a.order - b.order)) {
      const s = `${label}: ${p.name} (${p.slug})`;
      add(s, p.verified, 'Name', p.name, WHO.dmpro);
      add(s, p.verified, 'Role', p.role, WHO.dmpro);
      add(s, p.verified, 'Qualifications', p.qualifications, WHO.dmpro);
      add(s, p.verified, 'Registration no.', p.registrationNo, WHO.dmpro);
      add(s, p.verified, 'Clinics', clinicsOf(kind, p.slug), WHO.dmpro);
      const timings = data.clinics.filter((c) => c.doctorHours?.[p.slug]).map((c) => `${c.name}: ${summariseWeek(c.doctorHours[p.slug])}`);
      add(s, p.verified, 'Timings', p.days ? [p.days, ...timings] : timings, WHO.dmpro);
      add(s, p.verified, 'Languages', p.languages, WHO.dmpro);
      add(s, p.verified, 'About', p.about ? 'in data' : '', WHO.jithin);
      add(s, p.verified, 'Photo', p.photo ?? '', WHO.jithin);
      add(s, p.verified, 'Consent (card and page)', p.consent ? 'yes' : '', WHO.jithin, { shown: p.consent ? 'yes' : 'no' });
      for (const note of p.confirm ?? []) rows.push({ section: s, field: 'To confirm', value: note, status: 'confirm', who: WHO.jithin });
      for (const note of p.notes ?? []) rows.push({ section: s, field: 'Note', value: note, status: 'note', who: WHO.jithin });
    }
  };
  people(data.doctors, 'doctors', 'Doctor');
  people(data.dietitians, 'dietitians', 'Dietitian');
  for (const p of [...data.programmes].sort((a, b) => a.pricePerMonth.rupees - b.pricePerMonth.rupees)) {
    const s = `Price: ${p.name} (${p.slug})`;
    add(s, p.verified, 'Price a month', formatPrice(p.pricePerMonth.rupees), WHO.jithin, { verified: p.verified && p.pricePerMonth.verified });
    add(s, p.verified, 'Recommended length (months)', p.recommendedMonths ?? '', WHO.jithin);
    if (p.badge) add(s, p.verified, 'Tag on the card', p.badge, WHO.jithin);
  }
  // Phase 3: news, team, backers, posts (from demo v16, all unverified until someone checks them)
  for (const n of [...data.news].sort((a, b) => a.order - b.order)) {
    const s = `News: ${n.outlet} (${n.slug})`;
    add(s, n.verified, 'Outlet, date, type and link', `${n.outlet} · ${n.date} · ${n.kind} · ${n.url}`, WHO.jithin);
    add(s, n.verified, 'Summary (ours)', n.summary, WHO.jithin);
    for (const note of n.notes ?? []) rows.push({ section: s, field: 'Note', value: note, status: 'note', who: WHO.jithin });
  }
  const doctorsBySlug = new Map(data.doctors.map((d) => [d.slug, d]));
  for (const t of [...(data.team ?? [])].sort((a, b) => a.order - b.order)) {
    const doc = t.doctor ? doctorsBySlug.get(t.doctor) : undefined;
    const name = doc ? doc.name : t.name;
    const s = `Team: ${name} (${t.slug})`;
    add(s, t.verified, 'Name and title', `${name} — ${t.title}`, WHO.jithin);
    const consent = doc ? doc.consent : t.consent;
    add(s, t.verified, doc ? 'Consent (from the doctor entry)' : 'Consent (name and title on Our Story)', consent ? 'yes' : '', WHO.jithin, { shown: consent ? 'yes' : 'no' });
    for (const note of t.confirm ?? []) rows.push({ section: s, field: 'To confirm', value: note, status: 'confirm', who: WHO.jithin });
  }
  for (const b of [...(data.backers ?? [])].sort((a, b) => a.order - b.order)) {
    const s = `Backer: ${b.name} (${b.slug})`;
    add(s, b.verified, b.kind === 'organisation' ? 'Name, logo and link' : 'Name and title', b.kind === 'organisation' ? `${b.name} · ${b.logo ?? '—'} · ${b.url ?? '—'}` : [b.name, b.title].filter(Boolean).join(' — '), WHO.jithin);
    if (b.kind === 'person') add(s, b.verified, 'Consent (shown on Our Story and About)', b.consent ? 'yes' : '', WHO.jithin, { shown: b.consent ? 'yes' : 'no' });
    for (const note of b.confirm ?? []) rows.push({ section: s, field: 'To confirm', value: note, status: 'confirm', who: WHO.jithin });
  }
  for (const p of [...(data.posts ?? [])].sort((a, b) => a.order - b.order)) {
    const s = `Blog post: ${p.title} (${p.slug})`;
    add(s, p.verified, 'Text (from demo v16)', 'in data', WHO.rakesh);
    rows.push(...(p.signedOff ? [] : [{ section: s, field: 'Signed off (whole post)', value: 'no', status: 'empty', who: WHO.rakesh }]));
    add(s, p.verified, 'Reviewed by (doctor or dietitian, shown only with consent)', p.reviewedBy, WHO.rakesh);
    add(s, p.verified, 'Reviewed on', p.reviewedOn, WHO.rakesh);
    add(s, p.verified, 'Date published', p.datePublished, WHO.rakesh);
  }
  for (const p of data.packages) {
    const s = `Price: ${p.name} (${p.slug})`;
    add(s, p.verified, 'Price', formatPrice(p.price.rupees), WHO.jithin, { verified: p.verified && p.price.verified });
    if (p.separatePrice) add(s, p.verified, 'Price if booked test by test', formatPrice(p.separatePrice.rupees), WHO.jithin, { verified: p.verified && p.separatePrice.verified });
    add(s, p.verified, 'Prices as on', p.pricesAsOn, WHO.jithin);
  }
  return rows;
}

/** Company facts (src/data/site.ts) that are still empty or unverified. Every empty one hides its line on the site. */
export function siteRows(site, patientsApproved = false) {
  const section = 'Company facts (src/data/site.ts)';
  const get = (k) => k.split('.').reduce((o, x) => o?.[x], site);
  const fields = [
    ['cin', 'CIN (footer, legal pages, contact)', WHO.nirmal],
    ['gstin', 'GSTIN (footer, legal pages, contact)', WHO.nirmal],
    ['registeredOffice', 'Registered address (footer, contact, grievance)', WHO.nirmal],
    ['pharmacyLicence', 'Pharmacy drug licence number (footer, shipping)', WHO.nirmal],
    ['grievance.name', 'Grievance officer name', WHO.nirmal],
    ['grievance.email', 'Grievance officer email', WHO.nirmal],
    ['grievance.phone', 'Grievance officer phone', WHO.nirmal],
    ['investorEmail', 'Investor and partner email (Our Story; empty → link to Contact)', WHO.jithin],
    ['analyticsTool', 'Analytics tool (cookie policy; shown only when the tracking switch is ON)', WHO.jithin],
    ['courtsCity', 'Courts’ city for disputes (terms of use)', WHO.nirmal],
    ['refunds.appointmentNoticeHours', 'Refunds: free cancellation up to … hours before an appointment', WHO.nirmal],
    ['refunds.medicineReturnDays', 'Refunds: wrong or damaged medicines reported within … days', WHO.nirmal],
    ['refunds.refundWorkingDays', 'Refunds: paid back within … working days', WHO.nirmal],
    ['delivery.areas', 'Delivery areas (Kerala)', WHO.nirmal],
    ['delivery.time', 'Delivery time (working days)', WHO.nirmal],
    ['delivery.charges', 'Delivery charges', WHO.nirmal],
  ];
  const rows = site ? fields.filter(([k]) => !get(k)).map(([, label, who]) => ({ section, field: label, value: '—', status: 'empty', who })) : [];
  if (site?.callHours?.text && !site.callHours.verified) rows.push({ section, field: 'Call-line hours', value: site.callHours.text, status: 'unverified', who: WHO.jithin });
  if (site?.patients?.text && !site.patients.verified && !patientsApproved) rows.push({ section, field: 'Patients (Our Story)', value: site.patients.text, status: 'unverified', who: WHO.jithin });
  return rows;
}

/** Legal pages (src/data/legal.ts): each one waits for the lawyer. */
export function legalRows(legal) {
  return (legal ?? []).filter((l) => !l.legalReviewed).map((l) => ({ section: 'Legal pages (src/data/legal.ts)', field: `${l.title} (/${l.slug}.html)`, value: 'DRAFT', status: 'unverified — lawyer to review', who: 'lawyer (business terms: Nirmal)' }));
}

/** The caption line shown under a video: "<series / episode> · <language> · <length>" (e.g. "SugarCARE Podcast Ep. 1 · Malayalam · 28 min").
 *  The series / episode is what follows "<title> — " in the caption (a short's caption is its title, even when the title has a dash
 *  in it); language and length are the tag. '' when the video shows no such line. */
export function captionLine(v) {
  const lead = `${v.title} — `;
  const series = typeof v.caption === 'string' && typeof v.title === 'string' && v.caption.startsWith(lead) ? v.caption.slice(lead.length).trim() : '';
  return [series, typeof v.tag === 'string' ? v.tag.trim() : ''].filter(Boolean).join(' · ');
}

/** Videos (src/data/videos.ts): the id must be checked on the channel (Jithin) and the sound watched (Jithin + Dr. Rakesh);
 *  the caption line under a video (series / episode, language, length) is a fact for Jithin too. A video with no such line adds no row. */
export function videoRows(videos) {
  const section = 'Videos (src/data/videos.ts)';
  return (videos ?? []).flatMap((v) => [
    ...(captionLine(v) ? [{ section, field: `${v.title} — caption line under the video: "${captionLine(v)}" matches the real video (series / episode, language, length)`, value: 'from demo v16', status: 'unverified', who: WHO.jithin }] : []),
    ...(v.verified ? [] : [{ section, field: `${v.title} — YouTube id ${v.youtubeId} opens this video on the SugarCARE channel`, value: 'from demo v16', status: 'unverified', who: WHO.jithin }]),
    ...(v.audioChecked ? [] : [{ section, field: `${v.title} — watched with sound: no cure / reversal claim, nobody shown without consent`, value: 'not watched', status: 'unverified', who: 'Jithin / Dr. Rakesh' }]),
  ]);
}

/** Malayalam pages (src/data/ml.ts, switch `malayalam`): rows are notes while the switch is OFF; the go-live guard blocks when it is ON. */
export function mlRows(pages) {
  const section = 'Malayalam pages (src/data/ml.ts, switch OFF)';
  return [
    ...(pages ?? []).filter((p) => !p.nativeReaderSignedOff).map((p) => ({ section, field: `/ml/${p.slug === 'index' ? '' : p.slug} — a native Malayalam reader reads the whole page (nativeReaderSignedOff)`, value: 'demo v16 text, not read', status: 'note', who: 'Jithin (names the reader)' })),
    { section, field: 'Malayalam for the "not a substitute for a doctor’s advice" line, the legal links and the cookie banner — the demo has none, so /ml/ pages leave them out', value: '—', status: 'note', who: 'Nirmal (wording: lawyer) + native reader' },
  ];
}

/** GLP-1 page (src/data/glp1.ts, switch `glp1`): notes while the switch is OFF; the go-live guard blocks when it is ON. */
export function glp1Rows(g) {
  const section = 'GLP-1 care page (src/data/glp1.ts, switch OFF)';
  return [
    ...(g.lawyerReviewed ? [] : [{ section, field: 'The lawyer reads the WHOLE /glp1-care.html (advertising a prescription-only medicine class; lawyerReviewed)', value: 'DRAFT, demo v16 text', status: 'note', who: 'lawyer' }]),
    ...(g.signedOff ? [] : [{ section, field: 'Dr. Rakesh signs off every clinical line: conditions, safety list, side effects, tests, year table, FAQs (signedOff)', value: 'demo v16 text, not read', status: 'note', who: WHO.rakesh }]),
    { section, field: `Programme prices ${formatPrice(g.prices.detailedTests)} (detailed tests) and ${formatPrice(g.prices.programme)} (one year), "prices as on ${g.pricesAsOn}", and the counts (7 doctor visits, 12 weekly calls, 13 dietitian sessions, 23 pharmacist contacts, 7 exercise reviews)`, value: 'from demo v16', status: 'note', who: WHO.jithin },
  ];
}

/** Phase 5: decisions and reviews that came out of the QA pass (redirect decisions, claims review, go-live steps). Read at build time, so a
 *  row disappears when its cause is fixed (tests/pending-redirects.txt) — the rest are fixed facts until someone signs. */
/** Demo parity (6 Dec 2026): what the audit found that needs a decision (docs/demo-parity.md "Needs decision"). */
export function parityRows() {
  const section = 'Demo parity — decisions (docs/reports/DEMO_PARITY_REPORT.md)';
  const d = (field, value, who = WHO.jithin) => ({ section, field, value, status: 'decide', who });
  return [
    d('Home, hero trust row: "60,000+ patients in Kerala" (Jithin, 6 Dec 2026) is a DRAFT claim: hidden on the public build (the item is left out; Our Story\'s patient card too) until approved:true in src/data/gated-claims.ts. The number in src/data/site.ts has no record behind it (verified: false)', 'hidden; needs a record, then approved', WHO.nirmal),
    d('Home, "Modern medicine, backed by evidence": the demo\'s amber warning, with the word "cure" in that one exact sentence (Jithin, 6 Dec 2026), is a DRAFT claim: hidden on the public build until approved:true in src/data/gated-claims.ts. Until then the public build shows the fallback: "Be careful of any product that promises to make diabetes go away, or tells you to stop medicines on your own. Ask your doctor first."', 'fallback shown; sign-off needed to show the demo sentence', 'Dr. Rakesh + lawyer'),
    d('Home, chats: the demo\'s meal-photo chat (photo cleared?) is not built; the Malayalam-reply (visit-confirm) chat comes when the Malayalam switch goes ON (Jithin, 6 Dec 2026)', '4 chats of the demo\'s 6'),
    d('Home, "Why we started": the demo\'s patient quote "HbA1c from 11 to 6 in one year" (a patient from Vadakara, shared with consent) is not built — patient story needs consent on record', 'quote not shown', 'Nirmal (consent) + lawyer'),
    d('Blog, "What your HbA1c number means": the three readings (5.7%, 6.4%, 6.5%) as the demo has them, as exact strings (Jithin, 6 Dec 2026), are DRAFT claims: the heading "How it is usually read" and the list are hidden on the public build until all three are approved:true in src/data/gated-claims.ts', 'hidden; Dr. Rakesh signs off', 'Dr. Rakesh'),
    d('Blog, "Is matta rice okay if you have diabetes?": the demo\'s fish-curry photo ("Photo: Athul Santhosh, Pexels") is under food/*, not allowed until the licence is confirmed', 'article without a photo'),
    d('Online consultation terms (demo page "online-consult"): Navaneeth said on 4 Dec that /online-consult.html is not a page; the demo has the terms text (Telemedicine Practice Guidelines, 2020). Build it as a page, or keep it out?', 'no page, no footer link', 'Jithin + lawyer'),
    d('Home, "Meet your care team": the whole section is hidden until at least one doctor or dietitian has consent ON in src/content (Jithin, 6 Dec 2026)', 'section absent', WHO.nirmal),
    d('Home, "Why we started": "Kerala\'s diabetes rate is about twice India\'s average" — which source? (claims-to-review)', 'demo wording, unsourced', 'Dr. Rakesh'),
  ];
}

export function p5Rows(root) {
  const section = 'Phase 5 — QA decisions (docs/reports/PHASE_5_REPORT.md)';
  const file = path.join(root, 'tests/pending-redirects.txt');
  const pending = existsSync(file) ? readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [];
  return [
    ...pending.map((a) => ({ section, field: `Old address ${a}: no new page and no 301 yet — keep at the same path, or 301 to which page? (docs/url-map.csv)`, value: 'neither built nor redirected', status: 'decide', who: WHO.jithin })),
    { section, field: 'GO-LIVE BLOCKER — the programme name "Remission and Early Management Programme" and the line "Diabetes Remission and Early Management Programme" (claims-to-review C1)', value: 'on /, /programmes.html, /pricing.html', status: 'decide', who: 'lawyer + Dr. Rakesh (name: Jithin)' },
    { section, field: 'The coordinator name "Anjali" on the home page chat card (claims-to-review C9): a real employee? consent?', value: 'SC Anjali · your coordinator', status: 'confirm', who: WHO.nirmal },
    { section, field: 'The chat example on the home page: add "An example conversation — not a real patient." (claims-to-review C8)', value: 'not labelled', status: 'decide', who: WHO.jithin },
    { section, field: 'Disclaimer "Individual results may vary" on /programmes.html and /pricing.html (claims-to-review C21)', value: 'missing', status: 'decide', who: 'lawyer + Jithin' },
    { section, field: 'Hosting: connect the repository to Vercel, point the domain, set PUBLIC_SITE_LIVE=true — only when the site goes live (never done by Claude)', value: 'not done', status: 'decide', who: WHO.jithin },
    { section, field: 'Cache headers for /_astro/* (Lighthouse "use efficient cache lifetimes"; not in vercel.json, performance is already 100)', value: 'none', status: 'note', who: WHO.jithin },
  ];
}

/** which of the four sign-off people a "who" cell belongs to (the first one named); everything else is data that DM Pro / the Google profile holds */
export function whoBucket(who) {
  if (/lawyer/i.test(who) && !/^Nirmal \(wording: lawyer\)$/.test(who)) return 'Lawyer';
  if (/Rakesh/.test(who)) return 'Dr. Rakesh';
  if (/Nirmal/.test(who)) return 'Nirmal';
  if (/Jithin/.test(who)) return 'Jithin';
  return 'Jithin (data held in DM Pro or the Google profile)';
}

export function toConfirmMarkdown(data, site, legal, extraRows = []) {
  const rows = [...toConfirmRows(data), ...(site ? siteRows(site, patientCountApproved(CLAIMS)) : []), ...legalRows(legal), ...extraRows];
  const sections = [...new Set(rows.map((r) => r.section))];
  // same list as the go-live warning, as "- Name (doctors/slug): why"
  const names = nameWarnings(data).map((w) => `- ${w.name} (${w.ref}): ${w.why}`);
  const out = [
    '# Data to confirm',
    '',
    'Generated by `scripts/to-confirm.mjs` on every build — do not edit by hand. Each row is a fact that is still',
    '**unverified** (copied from the demo, not yet checked), **empty** (not known: the page shows nothing for it) or',
    '**to confirm** (a note on data that is otherwise checked, e.g. a timing the sheet writes two ways).',
    'A live build (`PUBLIC_SITE_LIVE=true`) fails until every shown fact is verified, every required field is filled and',
    'every CONFIRM note is cleared. "Clinic opening hours" rows do not block it: they are not shown (the site shows',
    'doctor consultation hours), so they are listed only so someone can fill them in. "Note" rows do not block it either.',
    '',
    '## Names not confirmed (go-live warning)',
    '',
    ...(names.length ? names : ['None.']),
    '',
    'Names are kept as they are (Jithin, 3 Dec 2026). Six full names were confirmed on 8 Dec 2026 (Jithin\'s sheet, and Jithin for Dt. Anjana Sakthidharan) and are no longer listed: Dr. Sameena M N, Dr. Mimitha A.M, Dr. Krishnendu U.K, Dr. Liminu P, Dr. Neelima P, Dt. Anjana Sakthidharan. The last four followed later on 8 Dec 2026 (Jithin, 17:29): Dt. Maryam Husna and Dt. Fathima Sabna (the old records dietitians/mariyam and dietitians/shabna were the same people as dietitians/maryam-husna, Tirur, and dietitians/fathima-sabna, Chemmad; Jithin retired the two old records the same day, 18:11 — they are never built or listed), Dr. Ameena O K and Dr. Fiyas Jasim P K (kept as they were). Any name listed above has no confirmed full name. A live build prints this list as a WARNING; it does not fail.',
    '',
    '## Summary',
    '',
    `Rows: **${rows.length}** (unverified ${rows.filter((x) => x.status.startsWith('unverified')).length}, empty ${rows.filter((x) => x.status === 'empty').length}, to confirm ${rows.filter((x) => x.status === 'confirm').length}, to decide ${rows.filter((x) => x.status === 'decide').length}, notes ${rows.filter((x) => x.status === 'note').length}).`,
    '',
    '| Entry | Unverified | Empty | To confirm |',
    '|---|---|---|---|',
    ...sections.map((s) => {
      const r = rows.filter((x) => x.section === s);
      return `| ${s.replace(/ \([^)]*\)$/, '')} | ${r.filter((x) => x.status.startsWith('unverified')).length} | ${r.filter((x) => x.status === 'empty').length} | ${r.filter((x) => x.status === 'confirm').length} |`;
    }),
    '',
    '## Who signs off (grouped by the first person named in "Who can confirm")',
    '',
    '| Who | Rows |',
    '|---|---|',
    ...['Nirmal', 'Dr. Rakesh', 'Lawyer', 'Jithin', 'Jithin (data held in DM Pro or the Google profile)'].map((w) => `| ${w} | ${rows.filter((x) => whoBucket(x.who) === w).length} |`),
    '',
    '## Details',
  ];
  for (const s of sections) {
    out.push('', `### ${s}`, '', '| Field | Now | Status | Who can confirm |', '|---|---|---|---|');
    for (const r of rows.filter((x) => x.section === s)) out.push(`| ${r.field} | ${r.value.replace(/\|/g, '\\|')} | ${r.status} | ${r.who} |`);
  }
  return out.join('\n') + '\n';
}

/** Write docs/data-to-confirm.md from src/content (+ company facts). Returns the file path. */
export function writeToConfirm(root, site, legal, extraRows = []) {
  const data = visibleData(validateData(loadDir(path.join(root, 'src/content'))).data);
  const file = path.join(root, 'docs/data-to-confirm.md');
  writeFileSync(file, toConfirmMarkdown(data, site, legal, extraRows));
  return file;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { site } = await import('../src/data/site.ts');
  const { legalPages } = await import('../src/data/legal.ts');
  const { shownVideos } = await import('../src/data/videos.ts');
  const { mlPages } = await import('../src/data/ml.ts');
  const { glp1 } = await import('../src/data/glp1.ts');
  console.log(`wrote ${path.relative(root, writeToConfirm(root, site, legalPages, [...videoRows(shownVideos()), ...mlRows(mlPages), ...glp1Rows(glp1), ...p5Rows(root), ...parityRows()]))}`);
}
