import { z } from 'astro/zod';

export const TILE_COLORS = ['butter', 'peach', 'blush', 'sand'] as const;
export const VISUAL_TYPES = ['screen', 'motion', 'beforeAfter', 'diagram'] as const;

const text = z.string().trim().min(1);
const altText = z.string().trim().min(10, 'alt text must describe the image (10+ characters)');
/** A file under public/, e.g. /video/auto-qa/hero.mp4 */
const videoPath = z.string().regex(/^\/(?!\/)(?!.*\.\.)[\w/.-]+\.mp4$/, 'video must be an absolute path to an .mp4 under public/');

/**
 * Case-study frontmatter schema. `image` is Astro's image() helper (src/content.config.ts).
 * Unit tests pass a plain string schema instead, so this module never imports astro:content.
 */
export function workSchema<I extends z.ZodType>(image: () => I) {
  const visual = z
    .object({
      type: z.enum(VISUAL_TYPES).default('screen'),
      src: image(),
      alt: altText,
      caption: text.optional(),
      callouts: z
        .array(z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100), text }).strict())
        .optional(),
      before: z.object({ src: image(), alt: altText }).strict().nullish(),
      video: videoPath.nullish(),
    })
    .strict()
    .superRefine((v, ctx) => {
      if (v.type === 'beforeAfter' && !v.before) {
        ctx.addIssue({ code: 'custom', path: ['before'], message: 'beforeAfter visuals need a `before` image' });
      }
      if (v.type === 'motion' && !v.video) {
        ctx.addIssue({ code: 'custom', path: ['video'], message: 'motion visuals need a `video`' });
      }
      if (v.before && v.type !== 'beforeAfter') {
        ctx.addIssue({ code: 'custom', path: ['before'], message: '`before` is for beforeAfter visuals only' });
      }
      if (v.video && v.type !== 'motion') {
        ctx.addIssue({ code: 'custom', path: ['video'], message: '`video` is for motion visuals only' });
      }
      if (v.callouts?.length && v.type !== 'screen') {
        ctx.addIssue({ code: 'custom', path: ['callouts'], message: 'callouts are for screen visuals only' });
      }
    });

  const decision = z
    .object({
      label: text,
      claim: text,
      body: z.array(text).min(1).max(4),
      visual,
      reasoning: z.array(text).optional(),
    })
    .strict();

  const outcome = z
    .object({
      value: z.number().nonnegative().optional(),
      prefix: z.string().default(''),
      suffix: z.string().default(''),
      label: text,
      meaning: text,
    })
    .strict();

  return z
    .object({
      slug: z.string().regex(/^[a-z0-9-]+$/),
      order: z.number().int().positive(),
      title: text,
      eyebrow: text,
      answer: text,
      tile: z.enum(TILE_COLORS),
      chips: z.array(text).min(2).max(3),
      scope: z.array(text).min(1),
      overview: text,
      hero: z.object({ image: image(), imageAlt: altText, video: videoPath.nullish() }).strict(),
      summary: z.object({ problem: text, did: text, result: text }).strict(),
      problem: z.object({ body: z.array(text).min(1).max(3), visual: visual.nullish() }).strict(),
      decisions: z.array(decision).min(3).max(4),
      outcome: z.array(outcome).length(3),
      // A live build to try, linked once at the end of the story.
      tryIt: z.object({ href: z.string().url(), label: text }).strict().optional(),
    })
    .strict();
}
