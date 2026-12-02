import { test, expect } from '@playwright/test';
import path from 'node:path';
import { gradientFiles, orangeMisuse } from './helpers/brand';
// Brand checks on the normal build's CSS. gallery.spec.ts runs the same checks on dist-gallery/
// (components used only in the gallery are compiled there).
const DIST = path.join(process.cwd(), 'dist');

test('built CSS has no gradients', () => {
  expect(gradientFiles(DIST)).toEqual([]);
});

test('orange is used only by the signature rule and the wordmark', () => {
  expect(orangeMisuse(DIST)).toEqual([]);
});
