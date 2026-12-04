// Screenshot output folder (Phase 3: shots live on their own branch shots/<build>, never under docs/shots).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { shotsDir } from '../scripts/lib/shots-dir.mjs';

const ROOT = '/repo';

test('default is unchanged: docs/shots/<build> inside the repo', () => {
  assert.equal(shotsDir({}, ROOT, 'phase-2'), path.join(ROOT, 'docs/shots', 'phase-2'));
  assert.equal(shotsDir({ SHOTS_DIR: '' }, ROOT, 'phase-2'), path.join(ROOT, 'docs/shots', 'phase-2'));
});

test('SHOTS_DIR wins, resolved from the repo root when relative', () => {
  assert.equal(shotsDir({ SHOTS_DIR: '../shots-phase-3' }, ROOT, 'phase-3'), path.resolve(ROOT, '../shots-phase-3'));
  assert.equal(shotsDir({ SHOTS_DIR: '/tmp/x' }, ROOT, 'phase-3'), '/tmp/x');
});
