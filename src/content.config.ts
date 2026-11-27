import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { workSchema } from './lib/work-schema';

// One frontmatter-only file per case study. The glob loader uses each file's `slug` field as the entry id.
const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: ({ image }) => workSchema(image),
});

export const collections = { work };
