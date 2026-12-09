// Unit tests for the two exact-string allow-lists (Jithin, 6 Dec 2026). They prove the exceptions are narrow:
//   - the word "cure" is allowed in ONE sentence, on the home page only, and only when every letter matches;
//   - the same word in any other sentence, or on another page, is still a hit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GUARANTEE_SENTENCE, stripAllowedGuarantee, isAllowedGuaranteeSentence, CURE_SENTENCE, stripAllowedCure, isAllowedCureSentence, HBA1C_LINES, stripAllowedPercent } from './helpers/allow-list.ts';

const CURE = /\bcur(e|es|ed|ing)\b/i;

test('the allowed sentence is exactly the demo sentence', () => {
  assert.equal(CURE_SENTENCE, 'Be careful of any product that promises to cure diabetes or lets you stop medicines on your own.');
});

test('home page: the allowed sentence no longer shows up as a "cure" hit', () => {
  const text = `Tiles. ${CURE_SENTENCE} Ask your doctor first.`;
  assert.match(text, CURE, 'precondition: the raw text has the word');
  assert.doesNotMatch(stripAllowedCure('index.html', text), CURE);
  assert.equal(isAllowedCureSentence('/index.html', CURE_SENTENCE), true);
});

test('BREAK-ONCE (a): the same word in any other sentence still hits, even next to the allowed sentence', () => {
  const text = `${CURE_SENTENCE} Our plan can cure you. Ask your doctor first.`;
  assert.match(stripAllowedCure('index.html', text), CURE);
  assert.equal(isAllowedCureSentence('/index.html', 'Our plan can cure you.'), false);
  assert.equal(isAllowedCureSentence('/index.html', 'We never promise to cure diabetes.'), false);
});

test('BREAK-ONCE (b): the allowed sentence with ONE letter changed still hits', () => {
  for (const changed of [
    CURE_SENTENCE.replace('Be careful', 'Be careless'),
    CURE_SENTENCE.replace('any product', 'any products'),
    CURE_SENTENCE.replace('stop medicines', 'stop medicine'),
    CURE_SENTENCE.replace('on your own.', 'on your own!'),
    CURE_SENTENCE.replace('cure diabetes', 'cures diabetes'),
    CURE_SENTENCE.toLowerCase(),
  ]) {
    assert.notEqual(changed, CURE_SENTENCE);
    assert.match(stripAllowedCure('index.html', changed), CURE, changed);
    assert.equal(isAllowedCureSentence('/index.html', changed), false, changed);
  }
});

test('BREAK-ONCE (c): the allowed sentence on any other page still hits', () => {
  for (const f of ['blog/hba1c.html', 'our-story.html', 'ml/index.html', 'doctors.html']) {
    assert.match(stripAllowedCure(f, CURE_SENTENCE), CURE, f);
    assert.equal(isAllowedCureSentence('/' + f, CURE_SENTENCE), false, f);
  }
});

test('the allowance is not a word-level exception: "cure" alone, "cures", "curing", "incurable" rules are untouched', () => {
  for (const t of ['cure', 'This can cure it', 'it cures', 'curing', 'a cure for sugar']) assert.match(stripAllowedCure('index.html', t), CURE, t);
});

// ---- the three HbA1c readings (demo row 115): "no % figures" is relaxed for these exact lines, in blog/hba1c.html only ----
const PERCENT = /\d+(\.\d+)?\s?(kg|kilo|%)/i; // the "kg / % promise" rule of tests/pages.spec.ts
const READINGS = ['Below 5.7% — usual range', '5.7% to 6.4% — higher than usual (prediabetes range)', '6.5% or above — in the diabetes range'];

test('the three allowed readings are exactly the demo lines', () => {
  assert.deepEqual(HBA1C_LINES, READINGS);
});

test('hba1c post: the three readings no longer show up as % hits; the rest of the page is still checked', () => {
  const text = `How it is usually read ${READINGS.join(' \n ')} If you already have diabetes, your doctor sets a target.`;
  assert.match(text, PERCENT, 'precondition');
  assert.doesNotMatch(stripAllowedPercent('blog/hba1c.html', text), PERCENT);
});

test('BREAK-ONCE: the same % figures on another page or post still hit', () => {
  for (const f of ['index.html', 'blog/matta-rice.html', 'blog/diabetes-bp-kidneys.html', 'metabolic-check.html', 'blog.html']) {
    for (const l of READINGS) {
      assert.match(stripAllowedPercent(f, l), PERCENT, `${f}: ${l}`);
    }
  }
});

test('BREAK-ONCE: another % figure on the hba1c page itself, or a reading with one character changed, still hits', () => {
  for (const t of [
    'Your sugar will drop by 30% in a month',
    'Below 5.8% — usual range',
    'Below 5.7% — usual range!',
    '6.5% or above — in the diabetes range, and 50% of people improve',
    'Above 5.7% — usual range',
    'below 5.7% — usual range',
  ]) {
    assert.match(stripAllowedPercent('blog/hba1c.html', t), PERCENT, t);
  }
});

// ---- the Terms "not a guarantee of results" sentence (legal live text, 8 Dec 2026): one exact sentence, terms.html only ----
const GUARANTEE = /\bguarant(?:ee|eed|ees|y)\b/i;
test('the Terms guarantee sentence is allowed on terms.html only, as a whole sentence', () => {
  assert.doesNotMatch(stripAllowedGuarantee('terms.html', `Before. ${GUARANTEE_SENTENCE} After.`), GUARANTEE);
  assert.equal(isAllowedGuaranteeSentence('/terms.html', GUARANTEE_SENTENCE), true);
});
test('BREAK-ONCE: another page, a changed letter, a longer sentence or the word elsewhere still hits', () => {
  for (const f of ['privacy.html', 'index.html', 'programmes.html']) {
    assert.match(stripAllowedGuarantee(f, GUARANTEE_SENTENCE), GUARANTEE, f);
    assert.equal(isAllowedGuaranteeSentence('/' + f, GUARANTEE_SENTENCE), false, f);
  }
  assert.match(stripAllowedGuarantee('terms.html', GUARANTEE_SENTENCE.replace('not a guarantee', 'a guarantee')), GUARANTEE);
  assert.match(stripAllowedGuarantee('terms.html', GUARANTEE_SENTENCE.replace(/\.$/, ' for all.')), GUARANTEE);
  assert.equal(isAllowedGuaranteeSentence('/terms.html', 'We guarantee results.'), false);
  assert.match(stripAllowedGuarantee('terms.html', 'We guarantee results.'), GUARANTEE);
});
