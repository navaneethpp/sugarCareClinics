#!/usr/bin/env node
// Writes docs/data-to-confirm.md: every clinic / doctor / dietitian / price field that is still unverified
// or empty, and who can confirm it. Runs on every build (data-check integration in astro.config.mjs) and on
// its own: node scripts/to-confirm.mjs. Output has no dates, so it only changes when the data changes.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDir, validateData } from '../src/lib/schemas.ts';
import { formatPrice, placeMapUrl } from '../src/lib/format.ts';
import { clinicConsultation, summariseWeek } from '../src/lib/hours.ts';
import { nameWarnings } from '../src/lib/go-live.ts';

const WHO = { google: 'Google profile / DM Pro', dmpro: 'DM Pro', jithin: 'Jithin' };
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
  for (const p of data.packages) {
    const s = `Price: ${p.name} (${p.slug})`;
    add(s, p.verified, 'Price', formatPrice(p.price.rupees), WHO.jithin, { verified: p.verified && p.price.verified });
    if (p.separatePrice) add(s, p.verified, 'Price if booked test by test', formatPrice(p.separatePrice.rupees), WHO.jithin, { verified: p.verified && p.separatePrice.verified });
    add(s, p.verified, 'Prices as on', p.pricesAsOn, WHO.jithin);
  }
  return rows;
}

/** Company facts (src/data/site.ts) that are still empty. */
export function siteRows(site) {
  const fields = [['cin', 'CIN'], ['gstin', 'GSTIN'], ['registeredOffice', 'Registered office'], ['pharmacyLicence', 'Pharmacy drug licence'], ['grievanceOfficer', 'Grievance officer']];
  const section = 'Company facts (src/data/site.ts)';
  const rows = fields.filter(([k]) => !site?.[k]).map(([, label]) => ({ section, field: label, value: '—', status: 'empty', who: WHO.jithin }));
  if (site?.callHours?.text && !site.callHours.verified) rows.push({ section, field: 'Call-line hours', value: site.callHours.text, status: 'unverified', who: WHO.jithin });
  return rows;
}

export function toConfirmMarkdown(data, site) {
  const rows = [...toConfirmRows(data), ...(site ? siteRows(site) : [])];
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
    'Names are kept as they are (Jithin, 3 Dec 2026). A live build prints this list as a WARNING; it does not fail.',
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
    '## Details',
  ];
  for (const s of sections) {
    out.push('', `### ${s}`, '', '| Field | Now | Status | Who can confirm |', '|---|---|---|---|');
    for (const r of rows.filter((x) => x.section === s)) out.push(`| ${r.field} | ${r.value.replace(/\|/g, '\\|')} | ${r.status} | ${r.who} |`);
  }
  return out.join('\n') + '\n';
}

/** Write docs/data-to-confirm.md from src/content (+ company facts). Returns the file path. */
export function writeToConfirm(root, site) {
  const { data } = validateData(loadDir(path.join(root, 'src/content')));
  const file = path.join(root, 'docs/data-to-confirm.md');
  writeFileSync(file, toConfirmMarkdown(data, site));
  return file;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const { site } = await import('../src/data/site.ts');
  console.log(`wrote ${path.relative(root, writeToConfirm(root, site))}`);
}
