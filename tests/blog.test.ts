import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blogHeading, blogLead, reviewerShown, AUTHOR } from '../src/lib/blog.ts';
import { inlineHtml } from '../src/lib/inline.ts';

// Breaks caught: "From our doctors and dietitians" shown before every post is signed off by a consented
// reviewer; a reviewer named without consent; raw HTML from a post file reaching the page.
const fixture = JSON.parse(readFileSync(new URL('./fixtures/valid/posts/sample-post.json', import.meta.url), 'utf8'));
const people = [{ slug: 'sample-name', name: 'Dr. Sample Name', consent: true }, { slug: 'sample-dt', name: 'Dt. Sample', consent: false }];
const post = (over: object) => ({ ...fixture, signedOff: false, reviewedBy: '', ...over });

test('author is the care team', () => assert.equal(AUTHOR, 'SugarCARE care team'));

test('heading: doctors and dietitians only when EVERY post is signed off with a consented reviewer', () => {
  const ok = post({ signedOff: true, reviewedBy: 'sample-name' });
  assert.equal(blogHeading([ok, ok], people), 'From our doctors and dietitians');
  assert.equal(blogHeading([ok, post({ signedOff: false, reviewedBy: 'sample-name' })], people), 'From the SugarCARE care team');
  assert.equal(blogHeading([ok, post({ signedOff: true, reviewedBy: 'sample-dt' })], people), 'From the SugarCARE care team');
  assert.equal(blogHeading([ok, post({ signedOff: true, reviewedBy: '' })], people), 'From the SugarCARE care team');
  assert.equal(blogHeading([], people), 'From the SugarCARE care team');
});

test('lead: the demo words only in the signed-off state', () => {
  const ok = post({ signedOff: true, reviewedBy: 'sample-name' });
  assert.equal(blogLead([ok], people), 'Written in plain words by our doctors and dietitians. Each article is reviewed by a doctor before it goes live.');
  assert.equal(blogLead([post({})], people), 'Health articles in plain words from the SugarCARE care team.');
});

test('reviewer: shown only with consent', () => {
  assert.equal(reviewerShown(post({ reviewedBy: 'sample-name' }), people)?.name, 'Dr. Sample Name');
  assert.equal(reviewerShown(post({ reviewedBy: 'sample-dt' }), people), undefined);
  assert.equal(reviewerShown(post({ reviewedBy: '' }), people), undefined);
});

test('inlineHtml: escapes HTML, turns **x** into <strong>', () => {
  assert.equal(inlineHtml('**Book for them:** tap <b>this</b> & "that"'), '<strong>Book for them:</strong> tap &lt;b&gt;this&lt;/b&gt; &amp; &quot;that&quot;');
  assert.equal(inlineHtml('no bold'), 'no bold');
  assert.throws(() => inlineHtml('**unclosed bold'), /\*\*/);
});
