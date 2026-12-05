import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENTS, FIELDS, PAGE_TYPES, isExcluded, HEALTH_TOPIC_PATHS, isHealthTopic, pageTypeFor, buildEvent, readChoice, choiceRecord, CONSENT,
} from '../src/lib/track-events.ts';

// Phase 4, task 4.2. Breaks caught: an event or field outside the allow-list reaching an adapter; a page view sent
// on a health-topic page; a query string (which can carry anything) sent; a stale or foreign choice treated as consent.
const clinics = ['calicut', 'edappal', 'online-consultation'];

test('allow-list: three events, three fields — nothing else', () => {
  assert.deepEqual([...EVENTS], ['page_view', 'call_tap', 'whatsapp_tap']);
  assert.deepEqual([...FIELDS], ['path', 'clinic', 'pageType']);
});

test('health-topic pages: what we treat, weight care, programmes, Metabolic Health Check, GLP-1, every blog post', () => {
  for (const p of ['/what-we-treat.html', '/weight-care.html', '/programmes.html', '/metabolic-check.html', '/glp1-care.html', '/blog/gulf-parents.html']) {
    assert.equal(isHealthTopic(p), true, p);
  }
  for (const p of ['/', '/calicut.html', '/blog.html', '/contact.html', '/pricing.html']) assert.equal(isHealthTopic(p), false, p);
  assert.ok(HEALTH_TOPIC_PATHS.includes('/glp1-care.html'));
});

test('pageTypeFor: generic types only, never a condition', () => {
  assert.equal(pageTypeFor('/', clinics), 'home');
  assert.equal(pageTypeFor('/calicut.html', clinics), 'clinic');
  assert.equal(pageTypeFor('/online-consultation.html', clinics), 'clinic');
  assert.equal(pageTypeFor('/clinics.html', clinics), 'clinics');
  assert.equal(pageTypeFor('/weight-care.html', clinics), 'health-info');
  assert.equal(pageTypeFor('/blog/gulf-parents.html', clinics), 'health-info');
  assert.equal(pageTypeFor('/blog.html', clinics), 'blog');
  assert.equal(pageTypeFor('/doctors/sample.html', clinics), 'people');
  assert.equal(pageTypeFor('/privacy.html', clinics), 'legal');
  assert.equal(pageTypeFor('/cookies.html', clinics), 'legal');
  assert.equal(pageTypeFor('/our-story.html', clinics), 'company');
  assert.equal(pageTypeFor('/pricing.html', clinics), 'pricing');
  assert.equal(pageTypeFor('/404.html', clinics), 'other');
});

test('buildEvent: only allowed events and fields; path without query or hash', () => {
  assert.deepEqual(buildEvent('call_tap', { path: '/calicut.html?utm=x#top', clinic: 'calicut', pageType: 'clinic' }),
    { event: 'call_tap', path: '/calicut.html', clinic: 'calicut', pageType: 'clinic' });
  assert.equal(buildEvent('form_submit', { path: '/', clinic: 'site', pageType: 'home' }), null);
  // extra fields are dropped, never passed on
  const e = buildEvent('whatsapp_tap', { path: '/', clinic: 'site', pageType: 'home', condition: 'diabetes' } as never);
  assert.deepEqual(Object.keys(e!).sort(), ['clinic', 'event', 'pageType', 'path']);
  // a clinic or page type that is not a plain slug / known type is refused
  assert.equal(buildEvent('call_tap', { path: '/', clinic: 'Diabetes care!', pageType: 'home' }), null);
  assert.equal(buildEvent('call_tap', { path: '/', clinic: 'site', pageType: 'diabetes' }), null);
});

test('buildEvent: no page_view on a health-topic page; a tap there carries no path', () => {
  assert.equal(buildEvent('page_view', { path: '/weight-care.html', clinic: 'site', pageType: 'health-info' }), null);
  assert.equal(buildEvent('page_view', { path: '/blog/gulf-parents.html?x=1', clinic: 'site', pageType: 'health-info' }), null);
  assert.deepEqual(buildEvent('call_tap', { path: '/weight-care.html', clinic: 'site', pageType: 'health-info' }),
    { event: 'call_tap', clinic: 'site', pageType: 'health-info' });
  assert.deepEqual(buildEvent('page_view', { path: '/clinics.html', clinic: 'site', pageType: 'clinics' }),
    { event: 'page_view', path: '/clinics.html', clinic: 'site', pageType: 'clinics' });
});

test('health-topic path: the page type is always "health-info", whatever type is passed, and never the topic', () => {
  for (const p of ['/what-we-treat.html', '/weight-care.html', '/programmes.html', '/metabolic-check.html', '/blog/gulf-parents.html']) { // GLP-1 and /ml/: excluded altogether (next test)
    for (const t of ['home', 'other', 'blog', 'health-info']) {
      const e = buildEvent('whatsapp_tap', { path: p, clinic: 'site', pageType: t });
      assert.deepEqual(e, { event: 'whatsapp_tap', clinic: 'site', pageType: 'health-info' }, `${p} as ${t}`);
    }
  }
  // no page type is named after a condition, a test, a programme or a medicine
  assert.deepEqual([...PAGE_TYPES], ['home', 'clinic', 'clinics', 'health-info', 'blog', 'people', 'company', 'legal', 'pricing', 'other']);
});

test('excluded pages (GLP-1, every /ml/ page): no event of any kind, a tap included; /ml/ pages also count as health-info', () => {
  for (const p of ['/glp1-care.html', '/glp1-care.html?x=1', '/ml.html', '/ml/our-story.html', '/ml/metabolic-check.html']) {
    assert.equal(isExcluded(p), true, p);
    for (const ev of ['page_view', 'call_tap', 'whatsapp_tap']) assert.equal(buildEvent(ev, { path: p, clinic: 'site', pageType: 'health-info' }), null, `${ev} ${p}`);
  }
  for (const p of ['/', '/weight-care.html', '/calicut.html', '/blog/gulf-parents.html']) assert.equal(isExcluded(p), false, p);
  assert.equal(pageTypeFor('/ml/metabolic-check.html', clinics), 'health-info');
  assert.equal(pageTypeFor('/ml.html', clinics), 'health-info');
});

test('stored choice: kept 6 months and for one policy version; anything else = no choice', () => {
  const t0 = Date.UTC(2026, 11, 5);
  const rec = choiceRecord('accepted', t0, 'v1');
  assert.equal(readChoice(rec, t0, 'v1'), 'accepted');
  assert.equal(readChoice(choiceRecord('rejected', t0, 'v1'), t0, 'v1'), 'rejected');
  assert.equal(readChoice(rec, Date.UTC(2027, 5, 4), 'v1'), 'accepted'); // 4 Jun 2027: still inside 6 months
  assert.equal(readChoice(rec, Date.UTC(2027, 5, 6), 'v1'), null); // 6 Jun 2027: asked again
  assert.equal(readChoice(rec, t0, 'v2'), null); // policy changed
  for (const bad of [null, '', 'yes', '{"choice":"accepted"}', '{"choice":"maybe","date":"2026-12-05","version":"v1"}', '{"choice":"accepted","date":"nope","version":"v1"}']) {
    assert.equal(readChoice(bad, t0, 'v1'), null, String(bad));
  }
  assert.deepEqual(JSON.parse(rec), { choice: 'accepted', date: '2026-12-05T00:00:00.000Z', version: 'v1' });
  assert.equal(CONSENT.months, 6);
});
