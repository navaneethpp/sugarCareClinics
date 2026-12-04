import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortNews, stripNews, newsDate } from '../src/lib/news.ts';

// Breaks caught: a list that is not newest first; a strip that is not the 6 demo items; a date shown wrongly.
const item = (slug: string, date: string, order: number, featured = false) => ({ slug, date, order, featured });

test('sortNews: newest first; same date → data order', () => {
  const list = [item('a', '2026-02-09', 3), item('b', '2026-10', 1), item('c', '2026-02-10', 7), item('d', '2026-02-10', 2), item('e', '2026-02-09', 1)];
  assert.deepEqual(sortNews(list).map((n) => n.slug), ['b', 'd', 'c', 'e', 'a']);
});

test('stripNews: only featured items, newest first, at most 6', () => {
  const list = Array.from({ length: 9 }, (_, i) => item(`n${i}`, `2026-02-${String(10 + i).padStart(2, '0')}`, i, i !== 4));
  const s = stripNews(list);
  assert.equal(s.length, 6);
  assert.ok(s.every((n) => n.featured));
  assert.deepEqual(s.map((n) => n.slug), ['n8', 'n7', 'n6', 'n5', 'n3', 'n2']);
});

test('newsDate: month only → "Oct 2026"; full date → "9 Feb 2026"; bad date throws', () => {
  assert.equal(newsDate('2026-10'), 'Oct 2026');
  assert.equal(newsDate('2026-02-09'), '9 Feb 2026');
  assert.throws(() => newsDate('Feb 2026'));
});
