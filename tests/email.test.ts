// Unit tests for the visible-email helper (node:test, Node type stripping). Phase 4 FIX-1, task 1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailBreaks } from '../src/lib/format.ts';

const plain = (html: string) => html.replace(/<[^>]*>/g, '');

test('emailBreaks: a break point before "@" and before each "." — nowhere else', () => {
  const html = emailBreaks('marketing@sugarcareclinics.com');
  assert.equal((html.match(/<wbr>/g) ?? []).length, 2);
  assert.match(html, /marketing<\/span><wbr><span class="em">@sugarcareclinics<\/span><wbr><span class="em">\.com<\/span>/);
  assert.equal(plain(html), 'marketing@sugarcareclinics.com');
});

test('emailBreaks: one break before every dot of a longer address', () => {
  const html = emailBreaks('a.b@mail.example.co.in');
  assert.equal((html.match(/<wbr>/g) ?? []).length, 5); // one before "@" and one before each of the four dots
  assert.equal(plain(html), 'a.b@mail.example.co.in');
});

test('emailBreaks: the words around an address are untouched, and HTML in the text is escaped', () => {
  assert.equal(plain(emailBreaks('Write to marketing@sugarcareclinics.com today.')), 'Write to marketing@sugarcareclinics.com today.');
  assert.ok(emailBreaks('Write to marketing@sugarcareclinics.com').startsWith('<span class="em-text">Write to <span class="em">marketing</span>'));
  assert.equal(plain(emailBreaks('a < b & c')), 'a &lt; b &amp; c');
});

test('emailBreaks: the whole text sits in ONE wrapper (a link that is a flex row would otherwise split it into items); text without an address gets no break point', () => {
  assert.equal(emailBreaks('Call 799 4884 799. Then write.'), '<span class="em-text">Call 799 4884 799. Then write.</span>');
});
