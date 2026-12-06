// Unit tests for the two exact-string allow-lists (Jithin, 6 Dec 2026). They prove the exceptions are narrow:
//   - the word "cure" is allowed in ONE sentence, on the home page only, and only when every letter matches;
//   - the same word in any other sentence, or on another page, is still a hit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CURE_SENTENCE, stripAllowedCure, isAllowedCureSentence } from './helpers/allow-list.ts';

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
