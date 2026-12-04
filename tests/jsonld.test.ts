// Unit tests for the JSON-LD helpers (node:test, Node type stripping).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  organization, medicalClinic, physician, faqPage, article, breadcrumbList, clean, assertNoEmptyOrRatings,
} from '../src/lib/jsonld.ts';

const SITE = {
  brand: 'SugarCARE Clinics',
  legalName: 'HomoRx Healthtech Private Limited',
  alternateNames: ['Preventify', 'SugarCARE Clinics by Preventify'],
  url: 'https://sugarcareclinics.com',
  logo: '/sugarcare-logo.svg',
  call: { digits: '7994884799' },
  social: [{ name: 'YouTube', url: 'https://www.youtube.com/@SugarCAREClinics' }],
};

test('organization: MedicalOrganization with the known facts', () => {
  const o = organization(SITE);
  assert.equal(o['@context'], 'https://schema.org');
  assert.equal(o['@type'], 'MedicalOrganization');
  assert.equal(o.name, 'SugarCARE Clinics');
  assert.equal(o.legalName, 'HomoRx Healthtech Private Limited');
  assert.deepEqual(o.alternateName, ['Preventify', 'SugarCARE Clinics by Preventify']);
  assert.equal(o.url, 'https://sugarcareclinics.com/');
  assert.equal(o.logo, 'https://sugarcareclinics.com/sugarcare-logo.svg');
  assert.equal(o.telephone, '+91-7994884799');
  assert.deepEqual(o.sameAs, ['https://www.youtube.com/@SugarCAREClinics']);
});

test('clean drops empty strings, empty arrays, null/undefined — recursively', () => {
  assert.deepEqual(clean({ a: '', b: 'x', c: [], d: [''], e: { f: '', g: undefined }, h: null, i: 0 }), { b: 'x', i: 0 });
});

test('assertNoEmptyOrRatings rejects rating/review fields anywhere', () => {
  assert.throws(() => assertNoEmptyOrRatings({ '@type': 'MedicalClinic', aggregateRating: { ratingValue: 5 } }), /rating|review/i);
  assert.throws(() => assertNoEmptyOrRatings({ '@type': 'Physician', review: [] }), /rating|review/i);
  assert.throws(() => assertNoEmptyOrRatings({ '@type': 'X', nested: { reviewRating: 1 } }), /rating|review/i);
});

test('medicalClinic: only filled fields; clinic OPENING hours become openingHoursSpecification', () => {
  const c = medicalClinic({
    name: 'Sample Clinic', town: 'Sample Town', slug: 'sample-town', type: 'clinic',
    address: '1 Sample Road', mapsUrl: 'https://maps.app.goo.gl/MadeUpSample', phone: '',
    openingHours: { mon: [{ open: '09:00', close: '13:00' }], tue: [], wed: [], thu: [], fri: [], sat: [], sun: [] },
  }, SITE);
  assert.equal(c['@type'], 'MedicalClinic');
  assert.equal(c.url, 'https://sugarcareclinics.com/sample-town.html');
  assert.equal(c.address.addressLocality, 'Sample Town');
  assert.equal(c.telephone, '+91-7994884799'); // falls back to the booking line
  assert.deepEqual(c.openingHoursSpecification, [{ '@type': 'OpeningHoursSpecification', dayOfWeek: 'https://schema.org/Monday', opens: '09:00', closes: '13:00' }]);
  assert.equal('hasMap' in c, true);
});

test('medicalClinic: doctor consultation hours are NOT opening hours — no openingHoursSpecification from them', () => {
  const c = medicalClinic({
    name: 'Sample Clinic', town: 'Sample Town', slug: 'sample-town', type: 'clinic', address: '1 Sample Road',
    hours: { mon: [{ open: '09:00', close: '13:00' }] },
    doctorHours: { 'sample-name': { mon: [{ open: '09:00', close: '13:00' }] } },
  } as any, SITE);
  assert.equal('openingHoursSpecification' in c, false);
});

test('physician, faqPage, article, breadcrumbList have @context and @type', () => {
  const p = physician({ name: 'Dr. Sample Name', slug: 'sample-name', role: 'Physician', qualifications: '' }, SITE);
  assert.equal(p['@type'], 'Physician');
  assert.equal('description' in p, false);
  const f = faqPage([{ q: 'Q?', a: 'A.' }]);
  assert.equal(f.mainEntity[0]['@type'], 'Question');
  assert.equal(f.mainEntity[0].acceptedAnswer.text, 'A.');
  const a = article({ headline: 'H', description: 'D', url: '/x.html', datePublished: '' }, SITE);
  assert.equal(a['@type'], 'Article');
  // Phase 3: the author is always the organisation's care team, never a person; no empty date
  assert.deepEqual(a.author, { '@type': 'Organization', name: 'SugarCARE care team' });
  assert.equal('datePublished' in a, false);
  assert.equal(article({ headline: 'H', description: 'D', url: '/x.html', datePublished: '2026-12-01' }, SITE).datePublished, '2026-12-01');
  const b = breadcrumbList([{ name: 'Home', path: '/' }, { name: 'Clinics', path: '/clinics.html' }], SITE);
  assert.equal(b.itemListElement[1].position, 2);
  assert.equal(b.itemListElement[1].item, 'https://sugarcareclinics.com/clinics.html');
  for (const x of [p, f, a, b]) assert.equal(x['@context'], 'https://schema.org');
});

test('rating/review guard looks at @type too, and allows medical review fields', () => {
  assert.throws(() => assertNoEmptyOrRatings({ '@type': 'MedicalClinic', subjectOf: { '@type': 'AggregateRating', ratingValue: 5 } }), /rating|review/i);
  assert.throws(() => assertNoEmptyOrRatings({ '@type': 'WebPage', about: { '@type': 'Review', name: 'x' } }), /rating|review/i);
  assert.doesNotThrow(() => assertNoEmptyOrRatings({ '@type': 'MedicalWebPage', lastReviewed: '2026-12-01', reviewedBy: { '@type': 'Person', name: 'Dr. Sample Name' } }));
});
