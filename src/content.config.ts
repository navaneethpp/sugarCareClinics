// Content collections. Entries are JSON files in src/content/<collection>/ — EMPTY in Phase 1.
// The rules live in src/lib/schemas.ts; scripts/validate-data.ts also checks slugs and references
// before every build.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { SCHEMAS, type CollectionName } from './lib/schemas.ts';

const collection = (name: CollectionName) =>
  defineCollection({
    loader: glob({ pattern: '*.json', base: `./src/content/${name}` }),
    schema: SCHEMAS[name],
  });

export const collections = {
  clinics: collection('clinics'),
  doctors: collection('doctors'),
  dietitians: collection('dietitians'),
  programmes: collection('programmes'),
  packages: collection('packages'),
  news: collection('news'),
};
