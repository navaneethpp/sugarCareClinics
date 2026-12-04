// Unit tests for the phone and price helpers (node:test, Node type stripping).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPhone, telHref, waHref, formatPrice, formatDate, formatMonths, placeMapUrl } from '../src/lib/format.ts';

test('formatPhone: default 5-5 grouping for a 10-digit number', () => {
  assert.equal(formatPhone('9292025379'), '92920 25379');
});

test('formatPhone: custom grouping (the call line is shown 3-4-3)', () => {
  assert.equal(formatPhone('7994884799', [3, 4, 3]), '799 4884 799');
});

test('formatPhone: rejects anything that is not 10 digits, digits only', () => {
  for (const bad of ['799488479', '79948847990', '799 4884 799', '+917994884799', '0994884799', '', 'abcdefghij']) {
    assert.throws(() => formatPhone(bad), /10 digits/, bad);
  }
});

test('formatPhone: grouping must add up to 10', () => {
  assert.throws(() => formatPhone('7994884799', [3, 3, 3]), /group/);
});

test('telHref and waHref build +91 links', () => {
  assert.equal(telHref('7994884799'), 'tel:+917994884799');
  assert.equal(waHref('9292025379'), 'https://wa.me/919292025379');
  assert.equal(
    waHref('9292025379', 'Hi, I want to book a visit at SugarCARE.'),
    'https://wa.me/919292025379?text=Hi%2C%20I%20want%20to%20book%20a%20visit%20at%20SugarCARE.',
  );
});

test('formatPrice: whole rupees with Indian grouping', () => {
  assert.equal(formatPrice(300), '₹300');
  assert.equal(formatPrice(1799), '₹1,799');
  assert.equal(formatPrice(100000), '₹1,00,000');
  assert.equal(formatPrice(0), '₹0');
});

test('formatPrice: rejects non-integers and negatives', () => {
  for (const bad of [17.5, -1, Number.NaN, Infinity]) assert.throws(() => formatPrice(bad), /whole rupees/, String(bad));
});

test('formatDate: ISO date → "28 November 2026" (no time zone shift)', () => {
  assert.equal(formatDate('2026-11-28'), '28 November 2026');
  assert.equal(formatDate('2027-01-01'), '1 January 2027');
  assert.throws(() => formatDate('28/11/2026'));
  assert.throws(() => formatDate('2026-13-01'));
});

test('formatMonths: 6 → "6 months", 12 → "1 year", 24 → "2 years"', () => {
  assert.equal(formatMonths(6), '6 months');
  assert.equal(formatMonths(1), '1 month');
  assert.equal(formatMonths(12), '1 year');
  assert.equal(formatMonths(24), '2 years');
  assert.equal(formatMonths(18), '18 months');
});

// follow-up 4 Dec: a Directions button only for a real place link — never the demo's Google search link
// (Kanjirathani's stored link is that search link and stays in the data until Phase 6)
test('placeMapUrl: place links pass; Google search links, empty and non-https become empty', () => {
  assert.equal(placeMapUrl('https://maps.app.goo.gl/uWGz5YpoVFoQKjW98'), 'https://maps.app.goo.gl/uWGz5YpoVFoQKjW98');
  assert.equal(placeMapUrl('https://www.google.com/maps/search/?api=1&query=SugarCARE%20Clinics%20Sample'), '');
  assert.equal(placeMapUrl('https://google.com/maps/search/Sample'), '');
  assert.equal(placeMapUrl('https://www.google.co.in/search?q=SugarCARE+Sample'), '');
  // allow-list (review, 4 Dec): only a short place link or a /maps/place/ link — every other Google form is a search
  assert.equal(placeMapUrl('https://www.google.com/maps/place/Sample+Clinic/@11.1,75.9,17z'), 'https://www.google.com/maps/place/Sample+Clinic/@11.1,75.9,17z');
  assert.equal(placeMapUrl('https://maps.google.com/maps/search/Sample'), '');
  assert.equal(placeMapUrl('https://www.google.com/maps?q=Sample'), '');
  assert.equal(placeMapUrl('https://maps.google.com/?q=Sample'), '');
  assert.equal(placeMapUrl('https://www.google.com/maps/dir/?api=1&destination=Sample'), '');
  assert.equal(placeMapUrl('https://maps.app.goo.gl.example.com/abc'), '');
  assert.equal(placeMapUrl('http://maps.app.goo.gl/uWGz5YpoVFoQKjW98'), '');
  assert.equal(placeMapUrl(''), '');
  assert.equal(placeMapUrl(undefined), '');
});
