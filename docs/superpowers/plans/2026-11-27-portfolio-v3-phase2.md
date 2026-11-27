# Portfolio v3 — Phase 2 (Case-Study Template) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the three legacy case-study pages with one Astro case-study template (product-first hero, sticky index, Summary → Problem → Decisions → Outcome, next project), driven by a validated content collection that holds the owner's copy verbatim. Move `/work/<slug>.html` to `/work/<slug>`, link the homepage tiles to it, morph tile → hero with a cross-document View Transition, and play the tile entrance once per session.

**Architecture:** One frontmatter-only Markdown file per project in `src/content/work/`, loaded by the Astro 7 content layer (`glob` loader) and validated by a zod schema. The schema lives in `src/lib/work-schema.ts` as a factory that takes the `image()` helper, so Vitest can test it without `astro:content`. `src/pages/work/[slug].astro` builds one static page per entry from presentational components in `src/components/case/`. Motion stays in `src/motion/*`: three new modules (`case-hero`, `case-index`, `case-reveal`) follow the Phase 1 `init(env) → destroy()` contract, target `data-motion` attributes and no-op on pages without their elements. Pure helpers (`src/lib/case.ts`) are unit-tested. Page behaviour is covered by Playwright against `astro preview`, using inline fixtures.

**Tech Stack:** Astro 7.4 (content layer, `astro:assets`), zod 4 via `astro/zod`, GSAP 3.15 (ScrollTrigger), Vitest 5, Playwright 1.65, Lighthouse 13, Node 24. No new dependencies: `yaml` (used by the unit tests to read frontmatter) is already installed as an Astro dependency.

**Spec:** `docs/superpowers/specs/2026-11-27-portfolio-v3-phase2-design.md`
**Copy source (verbatim):** `docs/copy/2026-11-27-case-study-copy.md`

## Global Constraints

- Branch: `v3-astro`. Never push to `main`. Never touch the remote `v3` branch. **Do not push at all in this phase**; the controller pushes and verifies the preview.
- Commit author email: keep the one already set in this repo's `git config user.email`. It's the only one Vercel accepts. Don't change it or override it with `--author`.
- Stage files by explicit path. Never `git add -A` or `git add .`. `.superpowers/` is agent scratch: never commit it.
- Every commit message ends with these two lines (after a blank line):
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU
  ```
- Versions: Astro 7.4.13, GSAP 3.15 (SplitText, ScrollTrigger, Draggable and InertiaPlugin all ship in `gsap`), zod 4.6 (re-exported by `astro/zod`), Vitest 5, Playwright 1.65, Node 24. Dependencies are installed. Add none.
- **Astro 7 content-collection API (verified in `node_modules/astro`):**
  - The config file is `src/content.config.ts` (`src/content/config.ts` is the deprecated legacy location).
  - `defineCollection` comes from `astro:content`; `glob` from `astro/loaders`; `z` from `astro/zod` (`import { z } from 'astro:content'` is deprecated and goes away in Astro 8).
  - `schema` may be a function `({ image }) => …`. `image()` validates a path relative to the entry file and outputs `{ src, width, height, format }` (compatible with `ImageMetadata`).
  - The `glob` loader uses a `slug` field in the frontmatter as the entry `id` (`generateIdDefault` in `dist/content/loaders/glob.js`).
  - Query with `getCollection('work')` from `astro:content`. Type pages with `InferGetStaticPropsType` from `astro`.
- **Test-loader limits:** Playwright's TS loader cannot import modules that import `.png` files or `astro:content`. E2E tests use inline fixtures (`tests/e2e/cases.ts`) and never import data or content modules. Vitest may import `src/data/projects.ts` (Vite handles `.png`) and reads the content `.md` files directly with `yaml`; it never imports `astro:content`.
- Playwright's `webServer` already runs `npm run build && env -u AI_AGENT -u CLAUDECODE npm run preview`. Any manual preview start needs the same `env -u AI_AGENT -u CLAUDECODE` prefix (Astro 7 preview daemonizes when it detects an agent).
- Assertions must prove the behaviour happens. A computed `transform !== 'none'` check is banned. Use `window.__motion.gsap.getProperty` (via `gsapProp` in `tests/e2e/helpers.ts`), or before/after values sampled over time. `window.__motion` exists only when `navigator.webdriver` is set.
- Colors: tokens only (`src/styles/tokens.css`). Text meets WCAG AA: 4.5:1 body, 3:1 large. `--ink-muted` text only on `--bg` or `--surface`, never on tile colors (it fails there: 3.8–4.2:1). The `.label` class is `--ink-muted`, so labels on tile colors override `color: var(--ink)`.
- Spacing: 8px grid (`--s-*`). Max width 1280px. Breakpoints: ≥1024 desktop, 640–1023 tablet, <640 mobile.
- Motion rules (unchanged from Phase 1): (1) one owner per property per element (GSAP). CSS transitions only for color, border and background. (2) Every module's `init()` returns `destroy()`, which kills its tweens, ScrollTriggers, observers and listeners. (3) Animate `transform` and `opacity` only. (Scrolling the page or the mobile chip row is scrolling, not layout.) (4) Content is fully visible without JS. (5) Under `prefers-reduced-motion: reduce`: no entrance, pan, count-up, autoplay or smooth scroll. (6) Under a coarse pointer: no cursor-driven effects.
- New modules are registered in `MODULES` in `src/motion/index.ts`. Every module must no-op on pages that lack its elements: the homepage and the case pages share `Base.astro`.
- Pending classes: the head script in `Base.astro` adds `motion-pending` (plus `hero-pending` / `tiles-pending` when that entrance has not played this session) and a 2.5s safety timer; `start()` clears them. `env.revealed` means "already revealed, skip entrances". Case-page entrances honour `env.revealed`, and CSS hides an element only under a pending class.
- Copy is verbatim from the copy doc. Typographic fixes only: un-escape `\~` → `~`, `\|` → `|`, `\.` → `.`, and strip `**`. No new claims, numbers, captions or rewording. A unit test enforces this.
- Images: the decision screens are copied into `src/assets/work/<slug>/` so `image()` can optimise them. `public/assets/*` stays intact (CV, OG image, and the source screens).

## Spec corrections and resolved ambiguities

These are facts or gaps found while planning. The plan follows them.

1. **Employee Experience title.** The spec's rule ("title = the product name before the dash") gives `Employee Experience Platform`, but the homepage tile says `Employee Experience`, and the spec also says a unit test must make them agree. Resolution: the case page uses the copy doc's full name; the agreement test accepts the tile title or the tile title as a leading short form (`Employee Experience Platform` starts with `Employee Experience `). The tile copy (approved in Phase 1) is not changed.
2. **WiseWay has no company.** Its title line is `WiseWay — Senior-Focused Mobility Platform` (a subtitle, not a company). Its chips are role and year only: `UX Designer`, `2024`. The schema allows 2–3 chips.
3. **Eyebrows are not in the copy doc.** Each eyebrow is `Case study · ` plus a phrase already in that project's copy: Auto QA `Enterprise SaaS` (the spec's own example, from its Scope), Employee Experience `Platform UX` (its first Scope tag), WiseWay `Senior-Focused Mobility Platform` (its title subtitle). No new wording.
4. **No captions, and callouts only where the screenshot labels itself.** The copy doc has no captions, and the spec forbids new copy. So no visual has a caption. One visual has callouts (Auto QA, decision 1), and their text is UI labels printed in that screenshot (`Conversation Transcript`, `Score`, `Evaluation Report`). The template supports captions and callouts everywhere.
5. **Only `screen` visuals are used.** No before/after pairs, diagrams or videos exist yet. The `motion`, `beforeAfter` and `diagram` types are built, schema-validated (unit tests) and type-checked (`astro check`), but no page exercises them in e2e until the owner adds assets.
6. **"Crops" are full screens for now.** The source screens are already 2000×1125 (QA/EX) and 524×1134 (WiseWay). The plan uses them whole; the owner can swap in tighter crops by changing files in `src/assets/work/<slug>/`. Portrait screens (WiseWay) render in a phone frame, detected from the image's dimensions, so the schema needs no extra field.
7. **Hero images reference the tile images** (`src/assets/tiles/<slug>.png`) instead of duplicating them, per the spec default "the homepage tile image".
8. **Legacy `public/work/*.html` must go in the same task as the new route (Task 3), not with the link change.** `astro preview` maps both `/work/auto-qa` and `/work/auto-qa/` to `dist/work/auto-qa.html` when that file exists, so the legacy files would shadow the new pages in every e2e run. The homepage tile links keep the `.html` form until Task 7, so they 404 locally in between; no test clicks them before Task 7.
9. **Explicit Vercel redirect.** `cleanUrls` rewrites requests for `.html` files that exist; once the files are deleted, that is no longer guaranteed. `vercel.json` gets an explicit permanent redirect for the three slugs. `scripts/check-urls.sh` proves it on the deployment.
10. **Build Lab pages do not use `/assets/`** (only the deleted work pages did). `/assets/` stays intact anyway. The legacy "case study loads its images" test moves to the new pages (`case.spec.ts` checks for failed requests).
11. **`claim` equals `label`.** The copy has one bold title per decision; the spec maps it to both fields. The unit test asserts they are equal.
12. **Index on tablet** keeps the sidebar (narrower); only mobile (<640px) becomes the chip row, as the spec says.
13. **Active-section rule.** A section is active from when its top crosses 45% of the viewport until the next section's top does; the last section stays active to the end of the page. (Measured during planning: the Outcome section is too short to reach a "bottom 45%" end line at 1440×900.)
14. **Tile entrance "played" flag** is set when the first batch of tiles enters (the entrance has visibly played), stored as `pm-tiles-played`.
15. **View transition vs. pending CSS.** The hero media is hidden under `motion-pending` until JS starts, which would make the new-page snapshot of the morph blank. The head script marks a view-transition arrival (`pagereveal` with `e.viewTransition`) with a `vt-arrival` class; the pending CSS and the hero entrance both skip the media in that case. `case-hero.ts` also handles `pagereveal` firing after init.

## Measured during planning

The full end state of this plan was built and run in a scratch copy of the repo before writing it: `npm test` 77 passed, `astro check` 0 errors, `npx playwright test` 179 passed / 19 skipped, and Lighthouse (mobile) on `/work/auto-qa/` and `/work/wiseway/` gave performance 99, accessibility 96, best practices 100, CLS 0.000. The only accessibility flag was the existing decorative footer wordmark (Phase 1, also on the homepage).

---

## File Structure

```
src/
  lib/work-schema.ts                 zod schema factory (takes image()); unit-tested
  lib/case.ts                        nextInOrder, sectionIndex, decisionId, pad2
  content.config.ts                  the `work` collection: glob loader + workSchema(image)
  content/work/auto-qa.md            frontmatter only, copy verbatim
  content/work/employee-experience.md
  content/work/wiseway.md
  assets/work/<slug>/*.png           decision screens (copied from public/assets/*)
  pages/work/[slug].astro            getStaticPaths from the collection
  components/case/
    CaseHero.astro  CaseIndex.astro  CaseSummary.astro  CaseSection.astro
    DecisionVisual.astro  Callouts.astro  OutcomeStats.astro  NextProject.astro
  motion/case-hero.ts                hero entrance, screenshot pan, hero video playback
  motion/case-index.ts               active index item, smooth/instant index scroll
  motion/case-reveal.ts              visual rise-in, callout pop, outcome count-up
  motion/count-up.ts                 shared count-up (tile chip + outcome cards)
  motion/video.ts                    play muted videos only while on screen
  motion/session.ts                  once-per-session flags (hero, tiles)
tests/
  unit/case.test.ts  unit/content.test.ts
  e2e/cases.ts                       inline fixture mirroring the content files
  e2e/case.spec.ts  e2e/case-motion.spec.ts
```

Modified: `src/styles/tokens.css`, `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/WorkTile.astro`, `src/data/projects.ts`, `src/motion/index.ts`, `src/motion/tiles.ts`, `src/motion/hero.ts`, `vercel.json`, `scripts/check-urls.sh`, `tests/unit/data.test.ts`, `tests/unit/tokens.test.ts`, `tests/e2e/helpers.ts`, `tests/e2e/home.spec.ts`, `tests/e2e/legacy.spec.ts`, `tests/e2e/motion.spec.ts`.

Deleted: `public/work/auto-qa.html`, `public/work/employee-experience.html`, `public/work/wiseway.html`.

---

### Task 0: Preflight

**Files:** none

**Interfaces:**
- Produces: confirmation that the branch, toolchain, inputs and source images match this plan.

- [ ] **Step 1: Preflight checks**

Run:
```bash
cd "/Volumes/Drive B/Claude/Portfolio v2"
git branch --show-current          # expect: v3-astro
git status --short                 # expect: no output (clean tree)
git config user.email              # expect: the address already set for this repo (do not change it)
node -v                            # expect: v24.x
node -p "require('astro/package.json').version"   # expect: 7.4.13
node -p "require('yaml/package.json').version"    # expect: 2.x (installed as an Astro dependency)
ls docs/copy/2026-11-27-case-study-copy.md src/assets/tiles
ls public/work
ls public/assets/QA-opt public/assets/EX-opt public/assets/Wiseway
```
Expected:
- `src/assets/tiles` lists `auto-qa.png employee-experience.png healthcare.png wiseway.png`.
- `public/work` lists `auto-qa.html employee-experience.html wiseway.html`.
- `QA-opt` includes `Agent view transcript.png`, `Conversations.png`, `Dashboard.png`, `Scorecard.png`; `EX-opt` includes `Home.png`, `Tasks Home.png`, `Visual builder.png`; `Wiseway` includes `WW 2.png`, `WW 7.png`, `WW 8.png`.

If the branch is wrong, the tree is dirty, or a file is missing, stop and ask before continuing.

- [ ] **Step 2: Baseline**

Run: `npm test && npx playwright test`
Expected: all PASS (the Phase 1 suite). If anything fails before you change code, stop and report it.

---

### Task 1: Schema factory and case helpers

**Files:**
- Create: `src/lib/work-schema.ts`, `src/lib/case.ts`, `tests/unit/case.test.ts`

**Interfaces:**
- Produces:
  - `workSchema<I extends z.ZodType>(image: () => I)`: zod object schema for one case study. Exports `TILE_COLORS`, `VISUAL_TYPES`.
  - `nextInOrder<T extends { slug: string; order: number }>(items: readonly T[], slug: string): T`: wraps; throws `Unknown case study: <slug>`.
  - `interface IndexItem { id: string; label: string }`, `sectionIndex(decisionLabels: readonly string[]): IndexItem[]`.
  - `decisionId(i: number): string` (`decision-${i + 1}`), `pad2(n: number): string`.
- Consumed by: Task 2 (`content.config.ts`, `content.test.ts`), Tasks 3–6 (page, `CaseIndex`).

Schema shape (matches the spec's content model; `.strict()` everywhere, so an unknown or misspelled field fails the build):
- `slug` (kebab-case), `order` (positive int), `title`, `eyebrow`, `answer`, `tile` (`butter|peach|blush|sand`), `chips` (2–3), `scope` (≥1), `overview`
- `hero: { image: image(), imageAlt (≥10 chars), video?: '/…mp4' | null }`
- `summary: { problem, did, result }`
- `problem: { body: string[1–3], visual?: Visual | null }`
- `decisions: (3–4) { label, claim, body: string[1–4], visual: Visual, reasoning?: string[] }`
- `outcome: (exactly 3) { value?: number, prefix = '', suffix = '', label, meaning }`
- `Visual: { type = 'screen', src: image(), alt (≥10), caption?, callouts?: { x 0–100, y 0–100, text }[], before?: { src: image(), alt } | null, video?: '/…mp4' | null }`, refined: `beforeAfter` needs `before`, `motion` needs `video`, callouts only on `screen`.

- [ ] **Step 1: Write the failing tests**

`tests/unit/case.test.ts`:
```ts
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { decisionId, nextInOrder, pad2, sectionIndex } from '../../src/lib/case';
import { workSchema } from '../../src/lib/work-schema';

describe('nextInOrder', () => {
  const items = [
    { slug: 'wiseway', order: 3 },
    { slug: 'auto-qa', order: 1 },
    { slug: 'employee-experience', order: 2 },
  ];

  it('returns the next project in homepage order, whatever the input order', () => {
    expect(nextInOrder(items, 'auto-qa').slug).toBe('employee-experience');
    expect(nextInOrder(items, 'employee-experience').slug).toBe('wiseway');
  });

  it('wraps from the last project to the first', () => {
    expect(nextInOrder(items, 'wiseway').slug).toBe('auto-qa');
  });

  it('throws on an unknown slug', () => {
    expect(() => nextInOrder(items, 'healthcare')).toThrow('Unknown case study: healthcare');
  });
});

describe('sectionIndex', () => {
  it('lists Summary, Problem, each decision label, then Outcome, with matching ids', () => {
    expect(sectionIndex(['Scorecards', 'Disputes', 'Scale'])).toEqual([
      { id: 'summary', label: 'Summary' },
      { id: 'problem', label: 'Problem' },
      { id: 'decision-1', label: 'Scorecards' },
      { id: 'decision-2', label: 'Disputes' },
      { id: 'decision-3', label: 'Scale' },
      { id: 'outcome', label: 'Outcome' },
    ]);
  });

  it('numbers decisions from 1 and pads labels to two digits', () => {
    expect(decisionId(0)).toBe('decision-1');
    expect(pad2(4)).toBe('04');
  });
});

describe('workSchema', () => {
  const schema = workSchema(() => z.string());
  const visual = { type: 'screen', src: 'shot.png', alt: 'A screenshot of the product' };
  const valid = () => ({
    slug: 'demo',
    order: 1,
    title: 'Demo',
    eyebrow: 'Case study · Demo',
    answer: 'One sentence.',
    tile: 'butter',
    chips: ['UX Designer', '2025'],
    scope: ['Tag'],
    overview: 'Overview.',
    hero: { image: 'hero.png', imageAlt: 'Hero screenshot of the product', video: null },
    summary: { problem: 'P', did: 'D', result: 'R' },
    problem: { body: ['Paragraph.'], visual: null },
    decisions: [1, 2, 3].map((n) => ({ label: `L${n}`, claim: `Claim ${n}`, body: ['Body.'], visual: { ...visual } })),
    outcome: [
      { value: 100, prefix: '', suffix: '%', label: 'adoption', meaning: 'Meaning.' },
      { label: 'Text card', meaning: 'Meaning.' },
      { label: 'Another text card', meaning: 'Meaning.' },
    ],
  });
  type Draft = ReturnType<typeof valid>;
  const withChange = (change: (d: Draft & Record<string, unknown>) => void) => {
    const d = structuredClone(valid()) as Draft & Record<string, unknown>;
    change(d);
    return schema.safeParse(d);
  };

  it('accepts a complete entry', () => {
    expect(schema.safeParse(valid()).success).toBe(true);
  });

  it('defaults the visual type to screen and outcome affixes to empty strings', () => {
    const r = withChange((d) => { delete (d.decisions[0].visual as { type?: string }).type; });
    expect(r.success).toBe(true);
    expect(r.data?.decisions[0].visual.type).toBe('screen');
    expect(r.data?.outcome[1]).toEqual({ prefix: '', suffix: '', label: 'Text card', meaning: 'Meaning.' });
  });

  it('accepts beforeAfter, motion and diagram visuals with their required parts', () => {
    const r = withChange((d) => {
      d.decisions[0].visual = { ...visual, type: 'beforeAfter', before: { src: 'old.png', alt: 'The old spreadsheet workflow' } } as typeof visual;
      d.decisions[1].visual = { ...visual, type: 'motion', video: '/video/demo/flow.mp4' } as typeof visual;
      d.decisions[2].visual = { ...visual, type: 'diagram' };
    });
    expect(r.success).toBe(true);
  });

  it.each([
    ['beforeAfter without before', (d: Draft) => { d.decisions[0].visual.type = 'beforeAfter'; }],
    ['motion without video', (d: Draft) => { d.decisions[0].visual.type = 'motion'; }],
    ['callouts on a diagram', (d: Draft) => { Object.assign(d.decisions[0].visual, { type: 'diagram', callouts: [{ x: 10, y: 10, text: 'Note' }] }); }],
    ['a callout outside 0–100%', (d: Draft) => { Object.assign(d.decisions[0].visual, { callouts: [{ x: 120, y: 10, text: 'Note' }] }); }],
    ['a video path outside public/', (d: Draft) => { d.hero.video = 'clip.mp4' as unknown as null; }],
    ['fewer than 3 decisions', (d: Draft) => { d.decisions.pop(); }],
    ['more than 3 outcomes', (d: Draft) => { d.outcome.push({ label: 'Fourth', meaning: 'Meaning.' }); }],
    ['an unknown tile colour', (d: Draft) => { d.tile = 'lime'; }],
    ['short alt text', (d: Draft) => { d.hero.imageAlt = 'Hero'; }],
    ['an unknown field', (d: Draft & Record<string, unknown>) => { d.subtitle = 'Not in the schema'; }],
  ])('rejects %s', (_name, change) => {
    expect(withChange(change as (d: Draft & Record<string, unknown>) => void).success).toBe(false);
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx vitest run tests/unit/case.test.ts`
Expected: FAIL with an import error for `../../src/lib/case` (the modules don't exist yet).

- [ ] **Step 3: Write `src/lib/work-schema.ts`**

```ts
import { z } from 'astro/zod';

export const TILE_COLORS = ['butter', 'peach', 'blush', 'sand'] as const;
export const VISUAL_TYPES = ['screen', 'motion', 'beforeAfter', 'diagram'] as const;

const text = z.string().trim().min(1);
const altText = z.string().trim().min(10, 'alt text must describe the image (10+ characters)');
/** A file under public/, e.g. /video/auto-qa/hero.mp4 */
const videoPath = z.string().regex(/^\/[\w/.-]+\.mp4$/, 'video must be an absolute path to an .mp4 under public/');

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
    })
    .strict();
}
```

- [ ] **Step 4: Write `src/lib/case.ts`**

```ts
export interface Ordered { slug: string; order: number }

/** The case study after `slug` in homepage order, wrapping from the last back to the first. */
export function nextInOrder<T extends Ordered>(items: readonly T[], slug: string): T {
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const i = sorted.findIndex((item) => item.slug === slug);
  if (i === -1) throw new Error(`Unknown case study: ${slug}`);
  return sorted[(i + 1) % sorted.length];
}

export interface IndexItem { id: string; label: string }

/** Element id of the nth decision section (0-based input, 1-based id). */
export const decisionId = (i: number) => `decision-${i + 1}`;

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** The sticky index: Summary, Problem, one entry per decision (by its short label), Outcome. */
export function sectionIndex(decisionLabels: readonly string[]): IndexItem[] {
  return [
    { id: 'summary', label: 'Summary' },
    { id: 'problem', label: 'Problem' },
    ...decisionLabels.map((label, i) => ({ id: decisionId(i), label })),
    { id: 'outcome', label: 'Outcome' },
  ];
}
```

- [ ] **Step 5: Run tests**

Run: `npm test`
Expected: all PASS, including 18 new tests in `tests/unit/case.test.ts`.

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/work-schema.ts src/lib/case.ts tests/unit/case.test.ts
git commit -m "feat: add case-study schema factory and index/next helpers

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 2: Content collection, content files and screens

**Files:**
- Create: `src/content.config.ts`, `src/content/work/auto-qa.md`, `src/content/work/employee-experience.md`, `src/content/work/wiseway.md`, `tests/unit/content.test.ts`
- Create (copied binaries): `src/assets/work/auto-qa/{evidence-scoring,rubric-builder,disputes,batch-scale}.png`, `src/assets/work/employee-experience/{role-adaptive-home,automation-builder,component-system}.png`, `src/assets/work/wiseway/{booking-flow,health-shortcuts,trust-signals}.png`

**Interfaces:**
- Consumes: `workSchema` (Task 1), `projects` from `src/data/projects.ts` (Phase 1).
- Produces: the `work` collection. Each entry's `data` has the schema shape above; `entry.id === data.slug`.

Screen choice (one per decision, picked for what each decision claims):

| Project | Decision | Source screen | Why |
|---|---|---|---|
| Auto QA | Legible AI & Evidence-Linked Scoring | `QA-opt/Agent view transcript.png` | score, per-dimension report and the transcript side by side |
| Auto QA | No-Code Rubric Builder & Calibration | `QA-opt/Scorecard.png` | the scorecard builder |
| Auto QA | Agent Agency & Growth Loops | `QA-opt/Conversations.png` | review statuses incl. "Rebutted" (the dispute flow) |
| Auto QA | Enterprise Batch Scale | `QA-opt/Dashboard.png` | volume, Auto vs Manual QA, channel breakdown |
| EX | Role-Adaptive IA & Progressive Disclosure | `EX-opt/Home.png` | personalised home, high-frequency tasks first |
| EX | Four Core Product Surfaces | `EX-opt/Visual builder.png` | the automation builder surface |
| EX | Design-Layer Permissions & 60+ Component System | `EX-opt/Tasks Home.png` | dense screen assembled from shared components |
| WiseWay | WCAG AA Visual System & 3-Step Booking Flow | `Wiseway/WW 2.png` | large options, one primary action (Book now) |
| WiseWay | Voice-Assisted Input & Health Shortcuts | `Wiseway/WW 8.png` | saved Home / Clinic shortcuts |
| WiseWay | Caregiver Mode & Human Trust Signals | `Wiseway/WW 7.png` | live tracking, driver identity, call button |

Hero images are the homepage tile images (`src/assets/tiles/<slug>.png` = `QA-opt/Layout 1.png`, `EX-opt/Library.png`, `Wiseway/WW 01.png`).

- [ ] **Step 1: Write the failing content test**

`tests/unit/content.test.ts`:
```ts
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { workSchema } from '../../src/lib/work-schema';
import { projects } from '../../src/data/projects';

// Vitest cannot import astro:content, so read the frontmatter directly and validate it with the same schema.
// image() is replaced by a path check; the files themselves are checked below.
const dir = new URL('../../src/content/work/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const imagePath = z.string().regex(/^\.\.\/\.\.\/assets\/(tiles|work\/[a-z-]+)\/[a-z-]+\.png$/);
const schema = workSchema(() => imagePath);

function frontmatter(file: string): unknown {
  const m = readFileSync(new URL(file, dir), 'utf8').match(/^---\n([\s\S]*?)\n---\s*$/);
  if (!m) throw new Error(`${file}: expected a frontmatter-only file`);
  return parse(m[1]);
}

const parsed = files.map((file) => ({ file, raw: frontmatter(file), result: schema.safeParse(frontmatter(file)) }));
const entries = parsed.flatMap((p) => (p.result.success ? [{ file: p.file, raw: p.raw, data: p.result.data }] : []));

/** Copy-doc text as it reads on the page: Markdown escapes removed, bold markers stripped, whitespace collapsed. */
const plain = (s: string) => s.replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const doc = plain(readFileSync(new URL('../../docs/copy/2026-11-27-case-study-copy.md', import.meta.url), 'utf8'));

describe('content files', () => {
  it('are the three case studies', () => {
    expect(files).toEqual(['auto-qa.md', 'employee-experience.md', 'wiseway.md']);
  });

  it.each(files)('%s passes the schema', (file) => {
    const r = parsed.find((p) => p.file === file)!.result;
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues, null, 2)).toBe(true);
  });

  it('name each file after its slug', () => {
    expect(entries.map((e) => `${e.data.slug}.md`)).toEqual(entries.map((e) => e.file));
  });

  it('point at image files that exist', () => {
    for (const e of entries) {
      const d = e.data;
      const paths = [
        d.hero.image,
        d.problem.visual?.src,
        d.problem.visual?.before?.src,
        ...d.decisions.flatMap((x) => [x.visual.src, x.visual.before?.src]),
      ].filter((p): p is string => typeof p === 'string');
      for (const p of paths) expect(existsSync(new URL(p, new URL(e.file, dir))), `${e.file}: ${p}`).toBe(true);
    }
  });

  it('agree with the homepage tiles on order, title and tile colour', () => {
    const linked = projects.filter((p) => p.href);
    const sorted = [...entries].sort((a, b) => a.data.order - b.data.order);
    expect(sorted.map((e) => e.data.slug)).toEqual(linked.map((p) => p.id));
    for (const [i, e] of sorted.entries()) {
      const tile = linked[i];
      expect(e.data.order).toBe(Number(tile.index));
      expect(e.data.tile).toBe(tile.tile);
      // The case page uses the full product name from the copy doc; a tile may use its leading short form.
      expect(e.data.title === tile.title || e.data.title.startsWith(`${tile.title} `), `${e.data.title} vs ${tile.title}`).toBe(true);
    }
  });

  it('contain no Markdown, escapes or ellipses', () => {
    for (const e of entries) {
      const json = JSON.stringify(e.raw);
      expect(json, e.file).not.toMatch(/\*\*|\\\\|…|\.\.\.(?!\/)/);
    }
  });
});

describe('copy fidelity (verbatim from docs/copy/2026-11-27-case-study-copy.md)', () => {
  for (const e of entries) {
    const d = e.data;
    describe(d.slug, () => {
      const expectInDoc = (s: string) => expect(doc, `not verbatim in the copy doc:\n${s}`).toContain(s);

      it('title, role, year and scope', () => {
        expectInDoc(`${d.title} — `);
        expectInDoc(`Role: ${d.chips[0]}`);
        expectInDoc(`Year: ${d.chips[d.chips.length - 1]}`);
        if (d.chips.length === 3) expectInDoc(`${d.title} — ${d.chips[1]}`);
        expectInDoc(`Scope: ${d.scope.join(', ')}`);
      });

      it('hero one-liner and 20-second card', () => {
        expectInDoc(`Hero one-liner ${d.answer}`);
        expectInDoc(`Problem: ${d.summary.problem}`);
        expectInDoc(`What I did: ${d.summary.did}`);
        expectInDoc(`Result: ${d.summary.result}`);
      });

      it('overview and problem', () => {
        expectInDoc(d.overview);
        for (const p of d.problem.body) expectInDoc(p);
      });

      it('decision titles and sentences', () => {
        for (const x of d.decisions) {
          expect(x.claim).toBe(x.label);
          expectInDoc(`${x.label}: ${x.body.join(' ')}`);
        }
      });

      it('outcome text', () => {
        for (const o of d.outcome) {
          if (o.value === undefined) {
            expectInDoc(`${o.label}: ${o.meaning}`);
          } else {
            const head = `${o.prefix}${o.value}${o.suffix} ${o.label}`;
            expect([`${head} ${o.meaning}`, `${head}: ${o.meaning}`].some((s) => doc.includes(s)), `${head} …`).toBe(true);
          }
        }
      });
    });
  }
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx vitest run tests/unit/content.test.ts`
Expected: FAIL with `ENOENT: no such file or directory, scandir '…/src/content/work/'`.

- [ ] **Step 3: Copy the decision screens**

```bash
mkdir -p src/assets/work/auto-qa src/assets/work/employee-experience src/assets/work/wiseway
cp "public/assets/QA-opt/Agent view transcript.png" src/assets/work/auto-qa/evidence-scoring.png
cp "public/assets/QA-opt/Scorecard.png"             src/assets/work/auto-qa/rubric-builder.png
cp "public/assets/QA-opt/Conversations.png"         src/assets/work/auto-qa/disputes.png
cp "public/assets/QA-opt/Dashboard.png"             src/assets/work/auto-qa/batch-scale.png
cp "public/assets/EX-opt/Home.png"                  src/assets/work/employee-experience/role-adaptive-home.png
cp "public/assets/EX-opt/Visual builder.png"        src/assets/work/employee-experience/automation-builder.png
cp "public/assets/EX-opt/Tasks Home.png"            src/assets/work/employee-experience/component-system.png
cp "public/assets/Wiseway/WW 2.png"                 src/assets/work/wiseway/booking-flow.png
cp "public/assets/Wiseway/WW 8.png"                 src/assets/work/wiseway/health-shortcuts.png
cp "public/assets/Wiseway/WW 7.png"                 src/assets/work/wiseway/trust-signals.png
find src/assets/work -type f | sort
```
Expected: the 10 files above. `public/assets/` is unchanged (`git status --short public` prints nothing).

- [ ] **Step 4: Write `src/content.config.ts`**

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { workSchema } from './lib/work-schema';

// One frontmatter-only file per case study. The glob loader uses each file's `slug` field as the entry id.
const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: ({ image }) => workSchema(image),
});

export const collections = { work };
```

- [ ] **Step 5: Write the three content files**

All copy below is verbatim from `docs/copy/2026-11-27-case-study-copy.md` (with `\~` un-escaped and `**` stripped). Strings are double-quoted YAML. `"~"` must stay quoted (bare `~` is YAML null). Keep the curly apostrophes (`’`), en dashes (`65–82`) and em dashes (`—`) exactly; the fidelity test compares character by character.

`src/content/work/auto-qa.md`:
```markdown
---
slug: auto-qa
order: 1
title: "Auto QA"
eyebrow: "Case study · Enterprise SaaS"
answer: "Replaced manual, inconsistent conversation audits with a transparent, human-in-the-loop AI quality platform built for both evaluators and support agents."
tile: butter
chips: ["UX Designer", "Kapture CX", "2025"]
scope: ["0-to-1 Product Design", "Human-in-the-Loop AI", "Enterprise SaaS"]
overview: "Owned the 0-to-1 design of Kapture CX’s AI-powered Quality Assurance platform, replacing sporadic, manual conversation audits with a continuous, transparent evaluation system built for both QA evaluators and frontline support agents."
hero:
  image: "../../assets/tiles/auto-qa.png"
  imageAlt: "Auto QA agent development hub showing strength scores, 7-day trends and recommended coaching lessons"
  video: null
summary:
  problem: "Manual QA audits were sporadic, biased, and delivered too late to coach agents, while black-box AI scores risked distrust from evaluators and frontline teams."
  did: "Owned the 0-to-1 design of transcript-linked AI scoring, a no-code rubric builder, blind reviewer calibration workflows, and an in-platform agent dispute and appeal flow."
  result: "Achieved 100% workflow adoption across QA and support teams, turning opaque AI evaluations into trusted, auditable coaching loops."
problem:
  body:
    - "Quality audits were manual, inconsistent, and delivered too late to improve agent behavior. Designing an automated replacement required solving a dual-persona tension: QA analysts needed high-volume batch evaluation tools, while support agents needed fair, specific, and contestable feedback rather than opaque AI judgments."
  visual: null
decisions:
  - label: "Legible AI & Evidence-Linked Scoring"
    claim: "Legible AI & Evidence-Linked Scoring"
    body:
      - "Partnered with ML engineers to break AI scores down by dimension (tone, resolution, compliance, empathy) with confidence indicators and direct transcript citations—so evaluators verify evidence instead of blindly trusting a number."
    visual:
      type: screen
      src: "../../assets/work/auto-qa/evidence-scoring.png"
      alt: "Ticket view with the call transcript on the left and the AI score, sentiment journey and per-dimension evaluation report on the right"
      callouts:
        - { x: 25, y: 40, text: "Conversation Transcript" }
        - { x: 55, y: 16, text: "Score" }
        - { x: 70, y: 62, text: "Evaluation Report" }
  - label: "No-Code Rubric Builder & Calibration"
    claim: "No-Code Rubric Builder & Calibration"
    body:
      - "Designed a visual framework builder (weighted criteria, versioned rubrics, isolated business-unit rules) alongside blind multi-reviewer calibration workflows to eliminate evaluator bias."
    visual:
      type: screen
      src: "../../assets/work/auto-qa/rubric-builder.png"
      alt: "WhatsApp QA scorecard settings with source type, QA type, manual QA auditors and AI response configuration"
  - label: "Agent Agency & Growth Loops"
    claim: "Agent Agency & Growth Loops"
    body:
      - "Built longitudinal agent performance timelines, opt-in coaching leaderboards, real-time drop-off alerts, and an in-platform Dispute & Appeal flow so agents can flag scores with context."
    visual:
      type: screen
      src: "../../assets/work/auto-qa/disputes.png"
      alt: "Conversation log listing tickets with agent, evaluation score and review status such as Scored, Rebutted and Accepted"
  - label: "Enterprise Batch Scale"
    claim: "Enterprise Batch Scale"
    body:
      - "Integrated CRM data directly to eliminate manual imports and built filtered bulk-evaluation queues so analysts can audit hundreds of conversations in one workflow."
    visual:
      type: screen
      src: "../../assets/work/auto-qa/batch-scale.png"
      alt: "QA dashboard with total and reviewed conversation counts, parameter scores, Auto QA versus Manual QA trend and channel breakdown"
outcome:
  - { prefix: "", value: 100, suffix: "%", label: "workflow adoption", meaning: "across QA and support teams, fully replacing fractured legacy audit tools." }
  - { label: "Trusted human-in-the-loop AI", meaning: "Transformed black-box model outputs into auditable, fair coaching moments by designing for skepticism and appealability from day one." }
  - { label: "Multi-unit enterprise scalability", meaning: "Enabled separate product lines and geographies to run custom scoring frameworks and automated alerts within a single unified system." }
---
```

`src/content/work/employee-experience.md`:
```markdown
---
slug: employee-experience
order: 2
title: "Employee Experience Platform"
eyebrow: "Case study · Platform UX"
answer: "Unified fragmented HR, messaging, and workflow tools into a single role-adaptive AI workspace built for four distinct employee personas."
tile: peach
chips: ["UX Designer", "Kapture CX", "2025"]
scope: ["Platform UX", "Multi-Persona Architecture", "Design Systems"]
overview: "Designed a unified, AI-powered internal workspace for Kapture CX that consolidated fragmented HR, communication, task management, and automation tools into one role-adaptive platform—serving frontline agents, team leads, HR, and senior leadership without cognitive overload."
hero:
  image: "../../assets/tiles/employee-experience.png"
  imageAlt: "Employee Experience workspace with a shared file library, workspace list and the Ask Kap AI assistant panel"
  video: null
summary:
  problem: "Employees lost time switching across disconnected tools for HR, messaging, and approvals, while surfacing every feature to four different roles risked severe cognitive overload."
  did: "Led multi-persona research and IA to design a role-adaptive dashboard, natural-language automation builder, HR hub, and messaging center—backed by a 60+ component Figma system."
  result: "Boosted team efficiency by ~25% and cut design-to-engineering handoff time by ~30% across all four product surfaces."
problem:
  body:
    - "Employees were switching across disconnected tools for HR requests, team messaging, approvals, and operational workflows. Designing a single replacement meant serving four distinct personas with competing daily priorities and data densities—where surfacing everything to everyone would cripple adoption."
  visual: null
decisions:
  - label: "Role-Adaptive IA & Progressive Disclosure"
    claim: "Role-Adaptive IA & Progressive Disclosure"
    body:
      - "Ran structured interviews, card sorting, and tree testing across four employee roles to separate daily actions from edge cases—defaulting views to high-frequency tasks while deferring advanced controls one layer deep."
    visual:
      type: screen
      src: "../../assets/work/employee-experience/role-adaptive-home.png"
      alt: "Personalised home screen with starred workspaces, today’s schedule, items awaiting review and assigned tasks"
  - label: "Four Core Product Surfaces"
    claim: "Four Core Product Surfaces"
    body:
      - "Unified daily work into a Role-Adaptive Dashboard, a natural-language AI Automation Panel for non-technical workflow building, an HR Workflow Hub with transparent approval tracking, and a Communication Command Centre deep-linked to tasks and docs."
    visual:
      type: screen
      src: "../../assets/work/employee-experience/automation-builder.png"
      alt: "Kap AI visual flow builder chaining an agent chat, AI actions, logic and a send-email step, with the email step settings open"
  - label: "Design-Layer Permissions & 60+ Component System"
    claim: "Design-Layer Permissions & 60+ Component System"
    body:
      - "Built a shared Figma library (60+ components, 8 layout patterns) supporting all role/density variants, and surfaced role-based permission previews directly in the UI so managers and HR could validate employee views before rollout."
    visual:
      type: screen
      src: "../../assets/work/employee-experience/component-system.png"
      alt: "Workspace task list built from shared components: task rows, due-date tags, assignee avatars, priority flags and status chips"
outcome:
  - { prefix: "~", value: 25, suffix: "%", label: "boost in team efficiency", meaning: "by replacing fragmented tool-switching with unified, AI-assisted workflows." }
  - { prefix: "~", value: 30, suffix: "%", label: "faster design-to-engineering handoff", meaning: "across all four product surfaces via the standardized 60+ component system." }
  - { label: "Scalable multi-persona foundation", meaning: "Replaced ad-hoc configuration with an insights-backed architecture that adapts automatically as teams and permissions grow." }
---
```

`src/content/work/wiseway.md`:
```markdown
---
slug: wiseway
order: 3
title: "WiseWay"
eyebrow: "Case study · Senior-Focused Mobility Platform"
answer: "Redesigned ride-hailing from the ground up for older adults—prioritizing cognitive ease, human fallback, and caregiver visibility over speed."
tile: blush
chips: ["UX Designer", "2024"]
scope: ["Mobile UX", "Accessibility (WCAG AA)", "Prototyping & User Testing"]
overview: "Designed a senior-focused ride-hailing concept and interactive Figma prototype centered on cognitive ease, safety, and recurring health journeys—enabling older adults (aged 65–82) to book and complete trips independently with integrated caregiver oversight."
hero:
  image: "../../assets/tiles/wiseway.png"
  imageAlt: "WiseWay home screen with a large map, a clear Where are you going? search and Home, Work and Favourites shortcuts"
  video: null
summary:
  problem: "Mainstream ride apps rely on dense UIs, small tap targets, and pure automation—causing high booking anxiety, low trust, and mid-flow abandonment among seniors (aged 65–82)."
  did: "Designed a WCAG AA mobile prototype featuring a linear 3-step booking flow, voice-to-destination input, one-tap medical shortcuts, live caregiver tracking, and a human dispatcher line."
  result: "Validated independent, end-to-end bookings with zero mid-flow abandonment in usability testing with senior participants (65–82) and delivered a full WCAG AA Figma component library."
problem:
  body:
    - "Mainstream ride-hailing apps optimize for speed over accessibility, creating four recurring barriers for seniors: dense UIs with small tap targets, low trust in automated apps without human fallback, fragmented coordination for recurring medical trips, and zero visibility for family caregivers—leading to frequent mid-flow abandonment."
  visual: null
decisions:
  - label: "WCAG AA Visual System & 3-Step Booking Flow"
    claim: "WCAG AA Visual System & 3-Step Booking Flow"
    body:
      - "Conducted contextual interviews and task observation with participants aged 65–82 to remove swipe- and icon-heavy defaults—enforcing high contrast, 56px+ touch targets, and a linear 3-step booking flow with one primary action per screen."
    visual:
      type: screen
      src: "../../assets/work/wiseway/booking-flow.png"
      alt: "Booking screen with the route on a map, large ride option cards, payment choices and a single Book now button"
  - label: "Voice-Assisted Input & Health Shortcuts"
    claim: "Voice-Assisted Input & Health Shortcuts"
    body:
      - "Added voice-to-destination booking with real-time transcription confirmation for low-dexterity users, alongside one-tap shortcuts for recurring clinics, pharmacies, and therapy centers."
    visual:
      type: screen
      src: "../../assets/work/wiseway/health-shortcuts.png"
      alt: "Enter address screen with pick-up and drop fields and saved favourites for Home and Clinic"
  - label: "Caregiver Mode & Human Trust Signals"
    claim: "Caregiver Mode & Human Trust Signals"
    body:
      - "Built a linked caregiver account with live ride tracking and proxy booking, paired with senior-specialist driver badges, a persistent in-ride emergency button, and a direct phone line to a human dispatcher."
    visual:
      type: screen
      src: "../../assets/work/wiseway/trust-signals.png"
      alt: "Live ride tracking screen showing the arriving car on a map, the driver’s photo and rating, and message and call buttons"
outcome:
  - { label: "Validated 3-step booking flow in usability testing", meaning: "Tested interactive Figma prototypes with senior participants (aged 65–82), confirming users could complete end-to-end bookings independently without mid-flow abandonment." }
  - { prefix: "", value: 100, suffix: "%", label: "WCAG AA accessible UI system", meaning: "Delivered a senior-first Figma component library enforcing 56px+ tap targets, high-contrast typography, and reduced-motion defaults across all core screens." }
  - { label: "End-to-end dual-sided prototype", meaning: "Translated research insights into high-fidelity wireframes and clickable flows bridging senior voice booking, human dispatcher fallback, and live caregiver monitoring." }
---
```

- [ ] **Step 6: Run tests**

Run: `npm test`
Expected: all PASS, including 23 new tests in `tests/unit/content.test.ts`. If a fidelity test fails, the message prints the string that is not in the copy doc. Fix the content file to match the doc; never edit the doc.

Run: `npm run build`
Expected: the build succeeds and logs `[content] Synced content`. This proves Astro's real `image()` resolves every path (the unit test only checks that the files exist). There is no case-study route yet, so `dist/work/` still holds only the three legacy `.html` files.

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 7: Commit**

```bash
git add src/content.config.ts src/content/work/auto-qa.md src/content/work/employee-experience.md src/content/work/wiseway.md src/assets/work tests/unit/content.test.ts
git status --short   # expect only the files above as A; nothing under public/
git commit -m "feat: add case-study content collection with owner copy and screens

Copy is verbatim from docs/copy/2026-11-27-case-study-copy.md; a unit test
checks every field against the doc and the tiles against the content.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 3: Case route, hero, and retiring the legacy work pages

**Files:**
- Create: `src/components/case/CaseHero.astro`, `src/pages/work/[slug].astro`, `tests/e2e/cases.ts`, `tests/e2e/case.spec.ts`
- Modify: `src/styles/tokens.css`, `tests/unit/tokens.test.ts`, `tests/e2e/legacy.spec.ts`
- Delete: `public/work/auto-qa.html`, `public/work/employee-experience.html`, `public/work/wiseway.html`

**Interfaces:**
- Consumes: the `work` collection (Task 2), `nextInOrder` (Task 1), `Base.astro` (Phase 1), `TileColor` from `src/data/projects.ts`.
- Produces:
  - Route `/work/<slug>/` for each entry. Page props: `{ data, next: { slug, title, tile } }`.
  - `CaseHero` props: `{ slug, title, eyebrow, answer, chips, scope, tile, image: ImageMetadata, imageAlt, video?: string | null }`.
  - `data-motion` targets: `case-hero` (section), `case-hero-text` (eyebrow, h1, one-liner), `case-hero-chip` (each chip and scope tag), `case-hero-media` (the media window), `case-hero-pan` (wrapper of the screenshot `img`), `case-hero-video` (only when `hero.video` is set).
  - Tokens: `--surface`, `--chip-line-on-tile`, `--fs-case-title`, `--fs-case-answer`, `--fs-case-heading`, `--fs-case-body`, `--fs-outcome`, `--nav-h`.
  - `tests/e2e/cases.ts` exports `CASES: CaseFixture[]` (used by every later e2e task).

- [ ] **Step 1: Write the e2e fixture**

`tests/e2e/cases.ts`:
```ts
// Inline mirror of src/content/work/*.md for the e2e tests. Playwright's loader cannot import the
// content collection (astro:content) or modules that import .png files, so these values are copied.
// tests/unit/content.test.ts checks the real content files against the copy doc.

export interface CaseFixture {
  slug: string;
  title: string;
  answer: string;
  chips: string[];
  /** Index labels in page order: Summary, Problem, each decision label, Outcome. */
  index: string[];
  /** The large text on each outcome card; `value` is set on numeric (count-up) cards. */
  outcomes: { big: string; value?: number }[];
  next: { href: string; title: string };
  /** Callout legend text on decision 1 (empty when it has none). */
  callouts: string[];
  /** Decision visuals are portrait phone screens. */
  portrait: boolean;
  /** Number of "Read the reasoning" folds. */
  folds: number;
}

export const CASES: CaseFixture[] = [
  {
    slug: 'auto-qa',
    title: 'Auto QA',
    answer: 'Replaced manual, inconsistent conversation audits with a transparent, human-in-the-loop AI quality platform built for both evaluators and support agents.',
    chips: ['UX Designer', 'Kapture CX', '2025'],
    index: [
      'Summary',
      'Problem',
      'Legible AI & Evidence-Linked Scoring',
      'No-Code Rubric Builder & Calibration',
      'Agent Agency & Growth Loops',
      'Enterprise Batch Scale',
      'Outcome',
    ],
    outcomes: [{ big: '100%', value: 100 }, { big: 'Trusted human-in-the-loop AI' }, { big: 'Multi-unit enterprise scalability' }],
    next: { href: '/work/employee-experience', title: 'Employee Experience Platform' },
    callouts: ['Conversation Transcript', 'Score', 'Evaluation Report'],
    portrait: false,
    folds: 0,
  },
  {
    slug: 'employee-experience',
    title: 'Employee Experience Platform',
    answer: 'Unified fragmented HR, messaging, and workflow tools into a single role-adaptive AI workspace built for four distinct employee personas.',
    chips: ['UX Designer', 'Kapture CX', '2025'],
    index: [
      'Summary',
      'Problem',
      'Role-Adaptive IA & Progressive Disclosure',
      'Four Core Product Surfaces',
      'Design-Layer Permissions & 60+ Component System',
      'Outcome',
    ],
    outcomes: [{ big: '~25%', value: 25 }, { big: '~30%', value: 30 }, { big: 'Scalable multi-persona foundation' }],
    next: { href: '/work/wiseway', title: 'WiseWay' },
    callouts: [],
    portrait: false,
    folds: 0,
  },
  {
    slug: 'wiseway',
    title: 'WiseWay',
    answer: 'Redesigned ride-hailing from the ground up for older adults—prioritizing cognitive ease, human fallback, and caregiver visibility over speed.',
    chips: ['UX Designer', '2024'],
    index: [
      'Summary',
      'Problem',
      'WCAG AA Visual System & 3-Step Booking Flow',
      'Voice-Assisted Input & Health Shortcuts',
      'Caregiver Mode & Human Trust Signals',
      'Outcome',
    ],
    outcomes: [{ big: 'Validated 3-step booking flow in usability testing' }, { big: '100%', value: 100 }, { big: 'End-to-end dual-sided prototype' }],
    next: { href: '/work/auto-qa', title: 'Auto QA' },
    callouts: [],
    portrait: true,
    folds: 0,
  },
];
```

- [ ] **Step 2: Write the failing hero tests**

`tests/e2e/case.spec.ts`:
```ts
import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers';
import { CASES } from './cases';

for (const c of CASES) {
  test.describe(`case hero: ${c.slug}`, () => {
    test('loads with zero console errors and no failed requests', async ({ page }) => {
      const errors = collectErrors(page);
      const failed: string[] = [];
      page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
      await page.goto(`/work/${c.slug}`);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
    });

    test('hero shows the title, one-liner, chips and loaded media', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.title);
      const hero = page.locator('[data-motion="case-hero"]');
      await expect(hero.locator('.case-hero__answer')).toHaveText(c.answer);
      await expect(hero.locator('.case-hero__chips li')).toHaveText(c.chips);
      const img = hero.locator('[data-motion="case-hero-media"] img');
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute('alt', /.{10,}/);
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    });

    test('hero stacks text above media on mobile and sits beside it on desktop', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      const text = (await page.locator('.case-hero__text').boundingBox())!;
      const media = (await page.locator('[data-motion="case-hero-media"]').boundingBox())!;
      if (info.project.name === 'mobile') expect(media.y).toBeGreaterThanOrEqual(text.y + text.height - 1);
      else expect(media.x).toBeGreaterThanOrEqual(text.x + text.width - 1);
    });
  });
}
```

Replace `tests/e2e/legacy.spec.ts` with:
```ts
import { test, expect } from '@playwright/test';

const LEGACY_PAGES = [
  '/build-lab.html',
  '/build-lab/calora.html',
  '/build-lab/pca.html',
  '/build-lab/spendsmart.html',
  '/contact.html',
  '/404.html',
];

// The legacy /work/*.html files are gone: the Astro case studies serve these paths now.
// The .html → clean redirect is a Vercel feature, checked on the deployment by scripts/check-urls.sh.
const CASE_PAGES = ['/work/auto-qa', '/work/employee-experience', '/work/wiseway'];

for (const path of LEGACY_PAGES) {
  test(`legacy page ${path} returns 200`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
  });
}

for (const path of CASE_PAGES) {
  test(`case study ${path} is the new template, with or without a trailing slash`, async ({ request }) => {
    for (const p of [path, `${path}/`]) {
      const res = await request.get(p);
      expect(res.status(), p).toBe(200);
      expect(res.headers()['content-type']).toContain('text/html');
      expect(await res.text(), p).toContain('data-motion="case-hero"');
    }
  });
}

test('CV PDF is served', async ({ request }) => {
  const res = await request.get('/assets/Purnet_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
});
```

Add to `tests/unit/tokens.test.ts`, directly above the line `  it.each(['build-sage', 'build-plum', 'build-orange', 'build-ink'])('white on %s meets AA body', (bg) => {`:
```ts
  it.each(['ink', 'ink-muted'])('%s on surface (case-study cards) meets AA body', (fg) => {
    expect(contrast(tokens[fg], tokens.surface)).toBeGreaterThanOrEqual(4.5);
  });

```

- [ ] **Step 3: Run and watch them fail**

Run: `npx vitest run tests/unit/tokens.test.ts`
Expected: the two new `on surface` tests FAIL (`tokens.surface` is undefined).

Run: `npx playwright test tests/e2e/case.spec.ts tests/e2e/legacy.spec.ts`
Expected: the case hero tests FAIL. `/work/auto-qa` still serves the legacy `public/work/auto-qa.html` (no `case-hero`, wrong `h1`). The legacy-spec `case study … is the new template` tests FAIL for the same reason.

- [ ] **Step 4: Delete the legacy case-study pages**

The new route serves the same paths, and `astro preview` would keep serving these files instead (see Spec corrections 8).
```bash
git rm -q public/work/auto-qa.html public/work/employee-experience.html public/work/wiseway.html
ls public            # expect: 404.html assets build-lab build-lab.html contact.html favicon.svg (no work/)
```

- [ ] **Step 5: Replace `src/styles/tokens.css`**

```css
:root {
  /* Color */
  --bg: #F4F3EF;
  --ink: #1B1B1A;
  --ink-muted: #6E6C66;
  --line: #E3E1DA;
  --accent: #5E7357;
  --tile-butter: #F2E7B6;
  --tile-peach: #F2D6C9;
  --tile-blush: #F0D3DD;
  --tile-sand: #F1DFC3;
  --build-sage: #5E7357;
  --build-plum: #5B3A5E;
  --build-orange: #B54E26; /* spec #C8582C fails AA with white (4.30:1) */
  --build-ink: #1B1B1A;
  --chip-on-tile: rgba(255, 255, 255, 0.72);
  --wordmark: rgba(27, 27, 26, 0.06);
  --surface: #FFFFFF;
  --chip-line-on-tile: rgba(27, 27, 26, 0.18);

  /* Type */
  --font-sans: 'Instrument Sans Variable', system-ui, -apple-system, sans-serif;
  --font-serif: 'Instrument Serif', Georgia, serif;
  --font-mono: 'Geist Mono Variable', ui-monospace, SFMono-Regular, monospace;
  --fs-name: 44px;
  --fs-pitch: 26px;
  --fs-cta: 28px;
  --fs-tile: 22px;
  --fs-body: 16px;
  --fs-label: 11px;
  --fs-case-title: 72px;
  --fs-case-answer: 22px;
  --fs-case-heading: 28px;
  --fs-case-body: 18px;
  --fs-outcome: 56px;

  /* Space (8px grid) */
  --s-1: 8px;
  --s-2: 16px;
  --s-3: 24px;
  --s-4: 32px;
  --s-5: 40px;
  --s-6: 48px;
  --s-8: 64px;
  --s-10: 80px;
  --s-12: 96px;

  /* Shape + layout */
  --radius-tile: 24px;
  --radius-card: 20px;
  --radius-pill: 999px;
  --max-w: 1280px;
  --gutter: 80px;
  --nav-h: 88px; /* keep in sync with .nav__inner in Nav.astro */
}

@media (max-width: 1023px) {
  :root { --gutter: 40px; --fs-case-title: 56px; }
}

@media (max-width: 639px) {
  :root {
    --gutter: 20px;
    --fs-name: 32px;
    --fs-pitch: 20px;
    --fs-cta: 24px;
    --fs-tile: 20px;
    --fs-case-title: 40px;
    --fs-case-answer: 18px;
    --fs-case-heading: 22px;
    --fs-case-body: 17px;
    --fs-outcome: 44px;
    --nav-h: 64px;
  }
}
```
(Only additions: `--surface`, `--chip-line-on-tile`, the five `--fs-case-*`/`--fs-outcome` sizes, `--nav-h`, and their tablet/mobile values. Every Phase 1 value is unchanged.)

- [ ] **Step 6: Write `src/components/case/CaseHero.astro`**

```astro
---
import { Image, getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import type { TileColor } from '../../data/projects';

interface Props {
  slug: string;
  title: string;
  eyebrow: string;
  answer: string;
  chips: string[];
  scope: string[];
  tile: TileColor;
  image: ImageMetadata;
  imageAlt: string;
  video?: string | null;
}
const { slug, title, eyebrow, answer, chips, scope, tile, image, imageAlt, video } = Astro.props;
// Portrait screens (WiseWay) sit in a phone frame; wide screens in a browser-style window.
const frame = image.height > image.width ? 'phone' : 'screen';
const poster = video ? await getImage({ src: image, width: 1600 }) : undefined;
---
<section class={`case-hero case-hero--${tile}`} data-motion="case-hero" aria-labelledby="case-title">
  <div class="container case-hero__grid">
    <div class="case-hero__text">
      <p class="case-hero__eyebrow label" data-motion="case-hero-text">{eyebrow}</p>
      <h1 id="case-title" class="case-hero__title" data-motion="case-hero-text">{title}</h1>
      <p class="case-hero__answer" data-motion="case-hero-text">{answer}</p>
      <ul class="case-hero__chips" aria-label="Role, company and year">
        {chips.map((c) => <li class="chip case-hero__chip" data-motion="case-hero-chip">{c}</li>)}
      </ul>
      <ul class="case-hero__scope" aria-label="Scope">
        {scope.map((s) => <li data-motion="case-hero-chip">{s}</li>)}
      </ul>
      <a class="case-hero__cue" href="#summary">Scroll for the story <span aria-hidden="true">↓</span></a>
    </div>
    <div
      class={`case-hero__media case-hero__media--${frame}`}
      data-motion="case-hero-media"
    >
      {video && poster ? (
        <video
          class="case-hero__video"
          data-motion="case-hero-video"
          src={video}
          poster={poster.src}
          muted
          loop
          playsinline
          preload="metadata"
          aria-label={imageAlt}
        ></video>
      ) : (
        <div class="case-hero__pan" data-motion="case-hero-pan">
          <Image
            src={image}
            alt={imageAlt}
            widths={frame === 'phone' ? [320, 640] : [960, 1440, 2000]}
            sizes={frame === 'phone' ? '288px' : '(min-width: 1024px) 940px, 130vw'}
            loading="eager"
            fetchpriority="high"
          />
        </div>
      )}
    </div>
  </div>
</section>

<style>
  .case-hero {
    display: flex; flex-direction: column;
    min-height: calc(100svh - var(--nav-h));
    overflow: hidden;
  }
  .case-hero--butter { background: var(--tile-butter); }
  .case-hero--peach { background: var(--tile-peach); }
  .case-hero--blush { background: var(--tile-blush); }
  .case-hero--sand { background: var(--tile-sand); }
  .case-hero__grid {
    flex: 1;
    display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: var(--s-6); align-items: end;
    padding-top: var(--s-8);
  }
  .case-hero__text { align-self: center; padding-bottom: var(--s-8); }
  /* --ink-muted fails AA on tile colours, so hero labels use --ink. */
  .case-hero__eyebrow { color: var(--ink); }
  .case-hero__title {
    margin-top: var(--s-2);
    font-size: var(--fs-case-title); font-weight: 600; line-height: 1.02; letter-spacing: -0.03em;
  }
  .case-hero__answer { margin-top: var(--s-3); max-width: 36ch; font-size: var(--fs-case-answer); line-height: 1.4; }
  .case-hero__chips { display: flex; flex-wrap: wrap; gap: var(--s-1); margin-top: var(--s-4); }
  .case-hero__chip { background: var(--chip-on-tile); border-color: var(--chip-line-on-tile); }
  .case-hero__scope {
    display: flex; flex-wrap: wrap; gap: 4px var(--s-1); margin-top: var(--s-2);
    font-family: var(--font-mono); font-size: var(--fs-label); font-weight: 500;
    letter-spacing: 0.04em; text-transform: uppercase;
  }
  .case-hero__scope li + li::before { content: '·'; margin-right: var(--s-1); }
  .case-hero__cue {
    display: inline-block; margin-top: var(--s-6);
    font-family: var(--font-mono); font-size: 12px; font-weight: 500;
    text-decoration: underline; text-underline-offset: 4px; text-decoration-color: var(--chip-line-on-tile);
  }
  .case-hero__media {
    align-self: end; overflow: hidden;
    background: var(--surface);
    box-shadow: 0 -12px 40px rgba(27, 27, 26, 0.12);
  }
  .case-hero__media--screen { aspect-ratio: 16 / 10; border-radius: 16px 16px 0 0; }
  /* 140% wide so the screenshot is taller than its window: the pan has room to travel. */
  .case-hero__media--screen .case-hero__pan :global(img) { width: 140%; max-width: none; height: auto; }
  .case-hero__media--phone {
    justify-self: center; width: min(300px, 72vw); aspect-ratio: 9 / 16;
    border: 6px solid var(--ink); border-bottom: 0; border-radius: 36px 36px 0 0;
  }
  .case-hero__media--phone .case-hero__pan :global(img) { width: 100%; height: auto; }
  .case-hero__video { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top left; }
  @media (max-width: 1023px) { .case-hero__grid { gap: var(--s-4); } }
  @media (max-width: 639px) {
    .case-hero__grid { grid-template-columns: minmax(0, 1fr); gap: var(--s-5); padding-top: var(--s-5); }
    .case-hero__text { padding-bottom: 0; }
    .case-hero__cue { margin-top: var(--s-4); }
  }
  /* Short landscape screens: never taller than the content needs. */
  @media (max-height: 600px) and (min-width: 640px) { .case-hero { min-height: 0; } }
</style>
```

- [ ] **Step 7: Write `src/pages/work/[slug].astro`**

```astro
---
import { getCollection } from 'astro:content';
import type { InferGetStaticPropsType } from 'astro';
import Base from '../../layouts/Base.astro';
import CaseHero from '../../components/case/CaseHero.astro';
import { nextInOrder } from '../../lib/case';

export async function getStaticPaths() {
  const entries = await getCollection('work');
  const all = entries.map((e) => e.data);
  return entries.map((entry) => {
    const next = nextInOrder(all, entry.data.slug);
    return {
      params: { slug: entry.data.slug },
      props: { data: entry.data, next: { slug: next.slug, title: next.title, tile: next.tile } },
    };
  });
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { data: d } = Astro.props;
---
<Base title={`${d.title} — Case study · Purnet Moirangthem`} description={d.answer}>
  <CaseHero
    slug={d.slug}
    title={d.title}
    eyebrow={d.eyebrow}
    answer={d.answer}
    chips={d.chips}
    scope={d.scope}
    tile={d.tile}
    image={d.hero.image}
    imageAlt={d.hero.imageAlt}
    video={d.hero.video}
  />
</Base>
```

- [ ] **Step 8: Run tests**

Run: `npm test`
Expected: all PASS.

Run: `npx playwright test tests/e2e/case.spec.ts tests/e2e/legacy.spec.ts`
Expected: all PASS (18 case tests across desktop and mobile, 10 legacy tests on desktop).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 9: Commit**

```bash
git add src/components/case/CaseHero.astro "src/pages/work/[slug].astro" src/styles/tokens.css tests/unit/tokens.test.ts tests/e2e/cases.ts tests/e2e/case.spec.ts tests/e2e/legacy.spec.ts
# The three deletions are already staged by git rm.
git status --short   # expect: A for the new files, M for tokens/legacy tests, D for public/work/*.html
git commit -m "feat: add case-study route and product-first hero

The Astro pages now own /work/<slug>; the legacy public/work/*.html files
are removed because they would shadow the new route.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 4: Body sections: summary, problem, decisions, outcome

**Files:**
- Create: `src/components/case/CaseSection.astro`, `src/components/case/CaseSummary.astro`, `src/components/case/OutcomeStats.astro`
- Modify: `src/pages/work/[slug].astro`, `tests/e2e/case.spec.ts`

**Interfaces:**
- Consumes: `decisionId`, `pad2` (Task 1).
- Produces:
  - `CaseSection` props `{ id, heading, eyebrow? }`, renders `<section id tabindex="-1">` with an `h2` and a slot. Ids: `summary`, `problem`, `decision-1…n`, `outcome`.
  - `CaseSummary` props `{ problem, did, result, overview }`.
  - `OutcomeStats` props `{ items: { value?, prefix, suffix, label, meaning }[], tile }`. Numeric cards expose `[data-motion="outcome-count"][data-value]` (the number only) inside a `[data-outcome-big]` span; text cards put `data-outcome-big` on the label.
  - Folds: `details.case-fold` with summary "Read the reasoning", only when `reasoning` is present (none today).

- [ ] **Step 1: Append the failing body tests**

Append to `tests/e2e/case.spec.ts`:
```ts

for (const c of CASES) {
  test.describe(`case body: ${c.slug}`, () => {
    test('body has the 20-second card, overview, problem, every decision and the outcome', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const summary = page.locator('#summary');
      await expect(summary).toContainText('In 20 seconds');
      await expect(summary.locator('dt')).toHaveText(['Problem', 'What I did', 'Result']);
      for (const dd of await summary.locator('dd').all()) await expect(dd).not.toBeEmpty();
      await expect(summary.locator('.summary__overview')).not.toBeEmpty();
      await expect(page.locator('#problem h2')).toHaveText('Problem');
      await expect(page.locator('#problem p').first()).not.toBeEmpty();
      const decisions = c.index.slice(2, -1);
      for (const [i, label] of decisions.entries()) {
        const s = page.locator(`#decision-${i + 1}`);
        await expect(s.locator('h2')).toHaveText(label);
        await expect(s).toContainText(`Decision ${String(i + 1).padStart(2, '0')}`);
        await expect(s.locator('.case-section__body > p').first()).not.toBeEmpty();
      }
      await expect(page.locator(`#decision-${decisions.length + 1}`)).toHaveCount(0);
      await expect(page.locator('#outcome h2')).toHaveText('Outcome');
    });

    test('outcome cards show their stated values and labels', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await expect(page.locator('#outcome [data-outcome-big]')).toHaveText(c.outcomes.map((o) => o.big));
      await expect(page.locator('#outcome .outcome__meaning')).toHaveCount(3);
    });

    test('every reasoning fold opens', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const folds = page.locator('details.case-fold');
      await expect(folds).toHaveCount(c.folds);
      for (const fold of await folds.all()) {
        await fold.locator('summary').click();
        await expect(fold).toHaveAttribute('open', '');
      }
    });
  });
}

test.describe('case study without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const c of CASES) {
    test(`${c.slug}: all content is visible and values are final`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const hidden = await page
        .locator('[data-motion^="case-"], [data-motion="callout"], [data-motion="next-project"]')
        .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length);
      expect(hidden).toBe(0);
      for (const id of ['summary', 'problem', 'decision-1', 'outcome']) await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator('#outcome [data-outcome-big]')).toHaveText(c.outcomes.map((o) => o.big));
    });
  }
});
```
The fold test expects `folds: 0` for every project today; it opens every fold the owner adds later. The no-JS test guards motion added in Tasks 8–10, so its opacity check may already pass now.

- [ ] **Step 2: Run and watch them fail**

Run: `npx playwright test tests/e2e/case.spec.ts -g "case body"`
Expected: FAIL (`#summary`, `#outcome` not found).

- [ ] **Step 3: Write `src/components/case/CaseSection.astro`**

```astro
---
interface Props { id: string; heading: string; eyebrow?: string }
const { id, heading, eyebrow } = Astro.props;
---
<section id={id} class="case-section" aria-labelledby={`${id}-title`} tabindex="-1">
  {eyebrow && <p class="label case-section__eyebrow">{eyebrow}</p>}
  <h2 id={`${id}-title`} class="case-section__heading">{heading}</h2>
  <div class="case-section__body"><slot /></div>
</section>

<style>
  .case-section { scroll-margin-top: calc(var(--nav-h) + var(--s-3)); }
  /* Focus lands here after an index click; the section itself needs no ring. */
  .case-section:focus { outline: none; }
  .case-section__eyebrow { margin-bottom: var(--s-1); }
  .case-section__heading {
    max-width: 30ch;
    font-size: var(--fs-case-heading); font-weight: 600; line-height: 1.2; letter-spacing: -0.015em;
  }
  .case-section__body { margin-top: var(--s-3); }
  .case-section__body > :global(p) { max-width: 65ch; font-size: var(--fs-case-body); line-height: 1.6; }
  .case-section__body > :global(p + p) { margin-top: var(--s-2); }
  @media (max-width: 639px) {
    /* The index becomes a sticky chip row below the nav, so leave room for it too. */
    .case-section { scroll-margin-top: calc(var(--nav-h) + 72px); }
  }
</style>
```

- [ ] **Step 4: Write `src/components/case/CaseSummary.astro`**

```astro
---
interface Props { problem: string; did: string; result: string; overview: string }
const { problem, did, result, overview } = Astro.props;
const rows = [
  { term: 'Problem', text: problem },
  { term: 'What I did', text: did },
  { term: 'Result', text: result },
];
---
<div class="summary">
  <aside class="summary__card" aria-labelledby="summary-card-title">
    <p id="summary-card-title" class="label">In 20 seconds</p>
    <dl class="summary__rows">
      {rows.map((r) => (
        <div class="summary__row">
          <dt class="label summary__term">{r.term}</dt>
          <dd>{r.text}</dd>
        </div>
      ))}
    </dl>
  </aside>
  <p class="summary__overview">{overview}</p>
</div>

<style>
  .summary__card {
    max-width: 760px; padding: var(--s-4);
    background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-card);
  }
  .summary__rows { display: grid; gap: var(--s-2); margin-top: var(--s-2); }
  .summary__row { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: var(--s-2); }
  .summary__term { padding-top: 4px; }
  .summary__row dd { font-size: 17px; line-height: 1.5; }
  .summary__overview { max-width: 65ch; margin-top: var(--s-4); font-size: 20px; line-height: 1.55; }
  @media (max-width: 639px) {
    .summary__card { padding: var(--s-3); }
    .summary__row { grid-template-columns: minmax(0, 1fr); gap: 4px; }
    .summary__overview { font-size: 18px; }
  }
</style>
```

- [ ] **Step 5: Write `src/components/case/OutcomeStats.astro`**

```astro
---
import type { TileColor } from '../../data/projects';

interface Outcome { value?: number; prefix: string; suffix: string; label: string; meaning: string }
interface Props { items: Outcome[]; tile: TileColor }
const { items, tile } = Astro.props;
---
<ul class={`outcome outcome--${tile}`}>
  {items.map((o) => (
    <li class="outcome__card">
      {o.value !== undefined ? (
        <Fragment>
          <p class="outcome__big">
            <span class="visually-hidden">{o.prefix}{o.value}{o.suffix}</span>
            <span aria-hidden="true" data-outcome-big>{o.prefix}<span data-motion="outcome-count" data-value={o.value}>{o.value}</span>{o.suffix}</span>
          </p>
          <p class="outcome__label">{o.label}</p>
        </Fragment>
      ) : (
        <p class="outcome__big outcome__big--text" data-outcome-big>{o.label}</p>
      )}
      <p class="outcome__meaning">{o.meaning}</p>
    </li>
  ))}
</ul>

<style>
  .outcome { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--s-2); }
  .outcome__card { display: flex; flex-direction: column; padding: var(--s-3); border-radius: var(--radius-card); }
  .outcome--butter .outcome__card { background: var(--tile-butter); }
  .outcome--peach .outcome__card { background: var(--tile-peach); }
  .outcome--blush .outcome__card { background: var(--tile-blush); }
  .outcome--sand .outcome__card { background: var(--tile-sand); }
  .outcome__big {
    font-size: var(--fs-outcome); font-weight: 600; line-height: 1; letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }
  .outcome__big--text { font-size: 22px; line-height: 1.25; letter-spacing: -0.01em; }
  .outcome__label { margin-top: var(--s-1); font-size: 17px; font-weight: 500; }
  /* Ink, not --ink-muted: muted text fails AA on tile colours. */
  .outcome__meaning { margin-top: var(--s-2); font-size: 15px; line-height: 1.5; }
  @media (max-width: 1023px) { .outcome { grid-template-columns: minmax(0, 1fr); } }
</style>
```

- [ ] **Step 6: Replace `src/pages/work/[slug].astro`**

```astro
---
import { getCollection } from 'astro:content';
import type { InferGetStaticPropsType } from 'astro';
import Base from '../../layouts/Base.astro';
import CaseHero from '../../components/case/CaseHero.astro';
import CaseSection from '../../components/case/CaseSection.astro';
import CaseSummary from '../../components/case/CaseSummary.astro';
import OutcomeStats from '../../components/case/OutcomeStats.astro';
import { decisionId, nextInOrder, pad2 } from '../../lib/case';

export async function getStaticPaths() {
  const entries = await getCollection('work');
  const all = entries.map((e) => e.data);
  return entries.map((entry) => {
    const next = nextInOrder(all, entry.data.slug);
    return {
      params: { slug: entry.data.slug },
      props: { data: entry.data, next: { slug: next.slug, title: next.title, tile: next.tile } },
    };
  });
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { data: d } = Astro.props;
---
<Base title={`${d.title} — Case study · Purnet Moirangthem`} description={d.answer}>
  <CaseHero
    slug={d.slug}
    title={d.title}
    eyebrow={d.eyebrow}
    answer={d.answer}
    chips={d.chips}
    scope={d.scope}
    tile={d.tile}
    image={d.hero.image}
    imageAlt={d.hero.imageAlt}
    video={d.hero.video}
  />
  <div class="case-body container">
    <div class="case-body__main">
      <CaseSection id="summary" heading="Summary">
        <CaseSummary problem={d.summary.problem} did={d.summary.did} result={d.summary.result} overview={d.overview} />
      </CaseSection>
      <CaseSection id="problem" heading="Problem">
        {d.problem.body.map((p) => <p>{p}</p>)}
      </CaseSection>
      {d.decisions.map((dec, i) => (
        <CaseSection id={decisionId(i)} eyebrow={`Decision ${pad2(i + 1)}`} heading={dec.claim}>
          {dec.body.map((p) => <p>{p}</p>)}
          {dec.reasoning && dec.reasoning.length > 0 && (
            <details class="case-fold">
              <summary>Read the reasoning</summary>
              {dec.reasoning.map((p) => <p>{p}</p>)}
            </details>
          )}
        </CaseSection>
      ))}
      <CaseSection id="outcome" heading="Outcome">
        <OutcomeStats items={d.outcome} tile={d.tile} />
      </CaseSection>
    </div>
  </div>
</Base>

<style>
  .case-body { padding-block: var(--s-10) var(--s-8); }
  .case-body__main { display: grid; gap: var(--s-12); min-width: 0; }
  .case-fold { max-width: 65ch; margin-top: var(--s-3); padding-top: var(--s-2); border-top: 1px solid var(--line); }
  .case-fold summary {
    cursor: pointer; width: fit-content;
    font-family: var(--font-mono); font-size: 12px; font-weight: 500;
    letter-spacing: 0.04em; text-transform: uppercase;
  }
  .case-fold p { margin-top: var(--s-2); font-size: var(--fs-case-body); line-height: 1.6; }
  @media (max-width: 639px) {
    .case-body { padding-top: var(--s-6); }
    .case-body__main { gap: var(--s-8); }
  }
</style>
```

- [ ] **Step 7: Run tests**

Run: `npx playwright test tests/e2e/case.spec.ts`
Expected: all PASS (42 tests across both projects).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 8: Commit**

```bash
git add src/components/case/CaseSection.astro src/components/case/CaseSummary.astro src/components/case/OutcomeStats.astro "src/pages/work/[slug].astro" tests/e2e/case.spec.ts
git commit -m "feat: add case-study summary, problem, decision and outcome sections

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 5: Decision visuals and callouts

**Files:**
- Create: `src/components/case/DecisionVisual.astro`, `src/components/case/Callouts.astro`
- Modify: `src/pages/work/[slug].astro`, `tests/e2e/case.spec.ts`

**Interfaces:**
- Consumes: a decision or problem `visual` (schema shape), the project `tile`.
- Produces:
  - `DecisionVisual` props `{ visual, tile }`. Renders `figure[data-motion="case-visual"]`. `screen`/`diagram`: one image in `.visual__frame` (tile colour or paper), with `.visual__frame--phone` when the image is portrait. `beforeAfter`: two labelled images. `motion`: `video[data-motion="case-video"]` with a poster from `getImage`, no `autoplay` attribute (Task 9 plays it).
  - `Callouts` props `{ items, part: 'dots' | 'legend' }`. Dots: `[data-motion="callout"]`, absolutely positioned at `x%`/`y%` inside `.visual__shot`, `aria-hidden`. Legend: `ol[data-motion="callout-legend"]`, the accessible text.

- [ ] **Step 1: Append the failing visual tests**

Append to `tests/e2e/case.spec.ts`:
```ts

for (const c of CASES) {
  test.describe(`case visuals: ${c.slug}`, () => {
    test('each decision has one visual with alt text and intrinsic size', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const count = c.index.length - 3;
      for (let i = 1; i <= count; i++) {
        const visuals = page.locator(`#decision-${i} [data-motion="case-visual"]`);
        await expect(visuals).toHaveCount(1);
        const img = visuals.locator('img');
        await expect(img).toHaveAttribute('alt', /.{10,}/);
        await expect(img).toHaveAttribute('width', /\d+/);
        await expect(img).toHaveAttribute('height', /\d+/);
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
        await expect(visuals.locator('.visual__frame--phone')).toHaveCount(c.portrait ? 1 : 0);
      }
    });

    test('callouts are numbered dots on the screenshot with a matching legend', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const visual = page.locator('#decision-1 [data-motion="case-visual"]');
      const dots = visual.locator('[data-motion="callout"]');
      await expect(dots).toHaveCount(c.callouts.length);
      if (!c.callouts.length) return;
      await expect(dots).toHaveText(c.callouts.map((_, i) => String(i + 1)));
      await expect(visual.locator('[data-motion="callout-legend"] li')).toHaveText(c.callouts.map((t, i) => `${i + 1}${t}`));
      await visual.scrollIntoViewIfNeeded();
      const shot = (await visual.locator('.visual__shot').boundingBox())!;
      for (const dot of await dots.all()) {
        const b = (await dot.boundingBox())!;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        expect(cx).toBeGreaterThan(shot.x);
        expect(cx).toBeLessThan(shot.x + shot.width);
        expect(cy).toBeGreaterThan(shot.y);
        expect(cy).toBeLessThan(shot.y + shot.height);
      }
    });
  });
}
```

- [ ] **Step 2: Run and watch them fail**

Run: `npx playwright test tests/e2e/case.spec.ts -g "case visuals"`
Expected: FAIL (`case-visual` count is 0; Auto QA has no callouts yet).

- [ ] **Step 3: Write `src/components/case/Callouts.astro`**

```astro
---
interface Callout { x: number; y: number; text: string }
interface Props { items: Callout[]; part: 'dots' | 'legend' }
const { items, part } = Astro.props;
---
{part === 'dots' ? (
  <ol class="callouts" aria-hidden="true">
    {items.map((c, i) => (
      <li class="callouts__dot" style={`left: ${c.x}%; top: ${c.y}%`} data-motion="callout">{i + 1}</li>
    ))}
  </ol>
) : (
  <ol class="callouts__legend" data-motion="callout-legend">
    {items.map((c, i) => (
      <li><span class="callouts__num" aria-hidden="true">{i + 1}</span>{c.text}</li>
    ))}
  </ol>
)}

<style>
  .callouts { position: absolute; inset: 0; pointer-events: none; }
  /* Centred with margins, not translate(): GSAP owns this element's transform (scale). */
  .callouts__dot {
    position: absolute; display: grid; place-items: center;
    width: 28px; height: 28px; margin: -14px 0 0 -14px;
    border-radius: 50%; background: var(--ink); color: var(--bg);
    font-family: var(--font-mono); font-size: 12px; font-weight: 500;
    box-shadow: 0 0 0 4px rgba(244, 243, 239, 0.75);
  }
  .callouts__legend { display: grid; gap: var(--s-1); margin-top: var(--s-2); font-size: 15px; }
  .callouts__legend li { display: flex; align-items: center; gap: var(--s-1); }
  .callouts__num {
    display: inline-grid; place-items: center; flex: none;
    width: 22px; height: 22px; border-radius: 50%;
    background: var(--ink); color: var(--bg);
    font-family: var(--font-mono); font-size: 11px; font-weight: 500;
  }
</style>
```

- [ ] **Step 4: Write `src/components/case/DecisionVisual.astro`**

```astro
---
import { Image, getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';
import Callouts from './Callouts.astro';
import type { TileColor } from '../../data/projects';

interface Visual {
  type: 'screen' | 'motion' | 'beforeAfter' | 'diagram';
  src: ImageMetadata;
  alt: string;
  caption?: string;
  callouts?: { x: number; y: number; text: string }[];
  before?: { src: ImageMetadata; alt: string } | null;
  video?: string | null;
}
interface Props { visual: Visual; tile: TileColor }
const { visual: v, tile } = Astro.props;

const isPortrait = (img: ImageMetadata) => img.height > img.width;
const widths = (img: ImageMetadata) => (isPortrait(img) ? [320, 640] : [720, 1080, 1600]);
const sizes = (img: ImageMetadata) => (isPortrait(img) ? '290px' : '(min-width: 1024px) 816px, 92vw');
const callouts = v.type === 'screen' && v.callouts?.length ? v.callouts : undefined;
const poster = v.type === 'motion' && v.video ? await getImage({ src: v.src, width: 1600 }) : undefined;
---
<figure class={`visual visual--${v.type} visual--${tile}`} data-motion="case-visual">
  {v.type === 'beforeAfter' && v.before ? (
    <div class="visual__pair">
      <div class="visual__half">
        <p class="label visual__tag">Before</p>
        <Image src={v.before.src} alt={v.before.alt} widths={widths(v.before.src)} sizes="(min-width: 1024px) 400px, 92vw" loading="lazy" />
      </div>
      <div class="visual__half">
        <p class="label visual__tag">After</p>
        <Image src={v.src} alt={v.alt} widths={widths(v.src)} sizes="(min-width: 1024px) 400px, 92vw" loading="lazy" />
      </div>
    </div>
  ) : poster && v.video ? (
    <video
      class="visual__video"
      data-motion="case-video"
      src={v.video}
      poster={poster.src}
      width={v.src.width}
      height={v.src.height}
      muted
      loop
      playsinline
      preload="none"
      aria-label={v.alt}
    ></video>
  ) : (
    <div class={`visual__frame${isPortrait(v.src) ? ' visual__frame--phone' : ''}`}>
      <div class="visual__shot">
        <Image src={v.src} alt={v.alt} widths={widths(v.src)} sizes={sizes(v.src)} loading="lazy" />
        {callouts && <Callouts items={callouts} part="dots" />}
      </div>
    </div>
  )}
  {callouts && <Callouts items={callouts} part="legend" />}
  {v.caption && <figcaption class="visual__caption">{v.caption}</figcaption>}
</figure>

<style>
  .visual { max-width: 880px; margin-top: var(--s-4); }
  .visual__frame { padding: var(--s-4); border-radius: var(--radius-tile); }
  .visual--butter .visual__frame, .visual--butter .visual__half { background: var(--tile-butter); }
  .visual--peach .visual__frame, .visual--peach .visual__half { background: var(--tile-peach); }
  .visual--blush .visual__frame, .visual--blush .visual__half { background: var(--tile-blush); }
  .visual--sand .visual__frame, .visual--sand .visual__half { background: var(--tile-sand); }
  .visual--diagram .visual__frame { background: var(--bg); border: 1px solid var(--line); }
  .visual__shot {
    position: relative; overflow: hidden;
    border-radius: 10px; box-shadow: 0 12px 32px rgba(27, 27, 26, 0.12);
  }
  .visual__shot :global(img) { width: 100%; height: auto; }
  .visual__frame--phone .visual__shot {
    width: min(290px, 100%); margin-inline: auto;
    border: 5px solid var(--ink); border-radius: 30px;
  }
  .visual__pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-2); }
  .visual__half { padding: var(--s-2); border-radius: var(--radius-card); }
  .visual__half :global(img) { width: 100%; height: auto; border-radius: 8px; }
  /* --ink-muted fails AA on tile colours. */
  .visual__tag { margin-bottom: var(--s-1); color: var(--ink); }
  .visual__video { display: block; width: 100%; height: auto; border-radius: var(--radius-tile); }
  .visual__caption { margin-top: var(--s-1); font-size: 14px; color: var(--ink-muted); }
  @media (max-width: 639px) {
    .visual__frame { padding: var(--s-2); }
    .visual__pair { grid-template-columns: minmax(0, 1fr); }
  }
</style>
```

- [ ] **Step 5: Render the visuals in `src/pages/work/[slug].astro`**

Make these three edits.

Replace:
```astro
import CaseSummary from '../../components/case/CaseSummary.astro';
```
with:
```astro
import CaseSummary from '../../components/case/CaseSummary.astro';
import DecisionVisual from '../../components/case/DecisionVisual.astro';
```

Replace:
```astro
        {d.problem.body.map((p) => <p>{p}</p>)}
```
with:
```astro
        {d.problem.body.map((p) => <p>{p}</p>)}
        {d.problem.visual && <DecisionVisual visual={d.problem.visual} tile={d.tile} />}
```

Replace:
```astro
          {dec.body.map((p) => <p>{p}</p>)}
```
with:
```astro
          {dec.body.map((p) => <p>{p}</p>)}
          <DecisionVisual visual={dec.visual} tile={d.tile} />
```

- [ ] **Step 6: Run tests**

Run: `npx playwright test tests/e2e/case.spec.ts`
Expected: all PASS (54 tests).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 7: Commit**

```bash
git add src/components/case/DecisionVisual.astro src/components/case/Callouts.astro "src/pages/work/[slug].astro" tests/e2e/case.spec.ts
git commit -m "feat: add decision visuals with numbered callouts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 6: Sticky index, next project, two-column body

**Files:**
- Create: `src/components/case/CaseIndex.astro`, `src/components/case/NextProject.astro`
- Modify: `src/pages/work/[slug].astro`, `tests/e2e/case.spec.ts`

**Interfaces:**
- Consumes: `sectionIndex` (Task 1), page prop `next` (Task 3).
- Produces:
  - `CaseIndex` props `{ items: IndexItem[] }`. `nav[aria-label="On this page"][data-motion="case-index"]` > `ol[data-motion="case-index-list"]` > `a[data-motion="case-index-link"][data-target=<id>][href="#<id>"]`. Active state is `aria-current="true"` (set by Task 9; CSS styles it). Sidebar ≥640px; sticky chip row <640px.
  - `NextProject` props `{ slug, title, tile }`. `nav[aria-label="Next project"]` > `a[href="/work/<slug>"][data-motion="next-project"]`.

- [ ] **Step 1: Append the failing index and next-project tests**

Append to `tests/e2e/case.spec.ts`:
```ts

for (const c of CASES) {
  test.describe(`case index and next project: ${c.slug}`, () => {
    test('index lists every section and each entry targets its section', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link');
      await expect(links).toHaveText(c.index);
      for (const link of await links.all()) {
        const id = (await link.getAttribute('href'))!.slice(1);
        await expect(page.locator(`section#${id}`)).toHaveCount(1);
      }
    });

    test('index stays on screen while reading (sidebar on desktop, chip row on mobile)', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      await page.locator('#outcome').scrollIntoViewIfNeeded();
      const nav = page.getByRole('navigation', { name: 'On this page' });
      const box = (await nav.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeLessThan(200);
      if (info.project.name === 'mobile') {
        const row = nav.locator('[data-motion="case-index-list"]');
        expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
        expect(box.height).toBeLessThan(80);
      }
    });

    test('next project links to the following case study', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const link = page.getByRole('navigation', { name: 'Next project' }).getByRole('link');
      await expect(link).toHaveAttribute('href', c.next.href);
      await expect(link).toContainText(c.next.title);
      await link.click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.next.title);
    });
  });
}

test.describe('case index without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('index links jump to their sections natively', async ({ page }) => {
    const c = CASES[0];
    await page.goto(`/work/${c.slug}`);
    await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Outcome' }).click();
    await expect(page).toHaveURL(/#outcome$/);
    await expect(page.locator('#outcome')).toBeInViewport();
  });
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npx playwright test tests/e2e/case.spec.ts -g "index|next project"`
Expected: FAIL (no `On this page` or `Next project` navigation).

- [ ] **Step 3: Write `src/components/case/CaseIndex.astro`**

```astro
---
import type { IndexItem } from '../../lib/case';

interface Props { items: IndexItem[] }
const { items } = Astro.props;
---
<nav class="case-index" aria-label="On this page" data-motion="case-index">
  <ol class="case-index__list" data-motion="case-index-list">
    {items.map((it) => (
      <li>
        <a class="case-index__link" href={`#${it.id}`} data-motion="case-index-link" data-target={it.id}>{it.label}</a>
      </li>
    ))}
  </ol>
</nav>

<style>
  .case-index { position: sticky; top: calc(var(--nav-h) + var(--s-3)); align-self: start; }
  .case-index__list { position: relative; display: grid; gap: 2px; border-left: 1px solid var(--line); }
  .case-index__link {
    display: block; margin-left: -1px; padding: 6px 0 6px var(--s-2);
    border-left: 2px solid transparent;
    font-size: 14px; line-height: 1.35; color: var(--ink-muted);
    transition: color 150ms ease, border-color 150ms ease;
  }
  .case-index__link:hover { color: var(--ink); }
  .case-index__link[aria-current='true'] { color: var(--ink); border-left-color: var(--accent); }
  @media (max-width: 639px) {
    .case-index {
      top: var(--nav-h); z-index: 40;
      margin-inline: calc(-1 * var(--gutter)); padding: var(--s-1) var(--gutter);
      background: var(--bg); border-bottom: 1px solid var(--line);
    }
    .case-index__list {
      display: flex; gap: var(--s-1); overflow-x: auto;
      border-left: 0; scrollbar-width: none;
    }
    .case-index__list::-webkit-scrollbar { display: none; }
    .case-index__link {
      margin: 0; padding: 7px 12px; white-space: nowrap;
      border: 1px solid var(--line); border-radius: var(--radius-pill);
      font-family: var(--font-mono); font-size: var(--fs-label); font-weight: 500; color: var(--ink);
      transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease;
    }
    .case-index__link[aria-current='true'] { border-color: var(--ink); background: var(--ink); color: var(--bg); }
  }
</style>
```

- [ ] **Step 4: Write `src/components/case/NextProject.astro`**

```astro
---
import type { TileColor } from '../../data/projects';

interface Props { slug: string; title: string; tile: TileColor }
const { slug, title, tile } = Astro.props;
---
<nav class="container next" aria-label="Next project">
  <a class={`next__link next__link--${tile}`} href={`/work/${slug}`} data-motion="next-project">
    <span class="label next__label">Next project</span>
    <span class="next__title">{title} <span class="next__arrow" aria-hidden="true">→</span></span>
  </a>
</nav>

<style>
  .next { padding-block: var(--s-8) var(--s-10); }
  .next__link {
    display: flex; flex-direction: column; gap: var(--s-1);
    padding: var(--s-5) var(--s-4); border-radius: var(--radius-tile);
  }
  .next__link--butter { background: var(--tile-butter); }
  .next__link--peach { background: var(--tile-peach); }
  .next__link--blush { background: var(--tile-blush); }
  .next__link--sand { background: var(--tile-sand); }
  .next__label { color: var(--ink); }
  .next__title { font-size: var(--fs-case-heading); font-weight: 600; letter-spacing: -0.015em; }
  .next__arrow { display: inline-block; transition: color 150ms ease; }
  .next__link:hover .next__arrow { color: var(--accent); }
</style>
```

- [ ] **Step 5: Replace `src/pages/work/[slug].astro` (final version)**

```astro
---
import { getCollection } from 'astro:content';
import type { InferGetStaticPropsType } from 'astro';
import Base from '../../layouts/Base.astro';
import CaseHero from '../../components/case/CaseHero.astro';
import CaseIndex from '../../components/case/CaseIndex.astro';
import CaseSection from '../../components/case/CaseSection.astro';
import CaseSummary from '../../components/case/CaseSummary.astro';
import DecisionVisual from '../../components/case/DecisionVisual.astro';
import OutcomeStats from '../../components/case/OutcomeStats.astro';
import NextProject from '../../components/case/NextProject.astro';
import { decisionId, nextInOrder, pad2, sectionIndex } from '../../lib/case';

export async function getStaticPaths() {
  const entries = await getCollection('work');
  const all = entries.map((e) => e.data);
  return entries.map((entry) => {
    const next = nextInOrder(all, entry.data.slug);
    return {
      params: { slug: entry.data.slug },
      props: { data: entry.data, next: { slug: next.slug, title: next.title, tile: next.tile } },
    };
  });
}

type Props = InferGetStaticPropsType<typeof getStaticPaths>;
const { data: d, next } = Astro.props;
const index = sectionIndex(d.decisions.map((x) => x.label));
---
<Base title={`${d.title} — Case study · Purnet Moirangthem`} description={d.answer}>
  <CaseHero
    slug={d.slug}
    title={d.title}
    eyebrow={d.eyebrow}
    answer={d.answer}
    chips={d.chips}
    scope={d.scope}
    tile={d.tile}
    image={d.hero.image}
    imageAlt={d.hero.imageAlt}
    video={d.hero.video}
  />
  <div class="case-body container">
    <CaseIndex items={index} />
    <div class="case-body__main">
      <CaseSection id="summary" heading="Summary">
        <CaseSummary problem={d.summary.problem} did={d.summary.did} result={d.summary.result} overview={d.overview} />
      </CaseSection>
      <CaseSection id="problem" heading="Problem">
        {d.problem.body.map((p) => <p>{p}</p>)}
        {d.problem.visual && <DecisionVisual visual={d.problem.visual} tile={d.tile} />}
      </CaseSection>
      {d.decisions.map((dec, i) => (
        <CaseSection id={decisionId(i)} eyebrow={`Decision ${pad2(i + 1)}`} heading={dec.claim}>
          {dec.body.map((p) => <p>{p}</p>)}
          <DecisionVisual visual={dec.visual} tile={d.tile} />
          {dec.reasoning && dec.reasoning.length > 0 && (
            <details class="case-fold">
              <summary>Read the reasoning</summary>
              {dec.reasoning.map((p) => <p>{p}</p>)}
            </details>
          )}
        </CaseSection>
      ))}
      <CaseSection id="outcome" heading="Outcome">
        <OutcomeStats items={d.outcome} tile={d.tile} />
      </CaseSection>
    </div>
  </div>
  <NextProject slug={next.slug} title={next.title} tile={next.tile} />
</Base>

<style>
  .case-body {
    display: grid; grid-template-columns: 200px minmax(0, 1fr);
    gap: var(--s-8); padding-block: var(--s-10) 0;
  }
  .case-body__main { display: grid; gap: var(--s-12); min-width: 0; }
  .case-fold { max-width: 65ch; margin-top: var(--s-3); padding-top: var(--s-2); border-top: 1px solid var(--line); }
  .case-fold summary {
    cursor: pointer; width: fit-content;
    font-family: var(--font-mono); font-size: 12px; font-weight: 500;
    letter-spacing: 0.04em; text-transform: uppercase;
  }
  .case-fold p { margin-top: var(--s-2); font-size: var(--fs-case-body); line-height: 1.6; }
  @media (max-width: 1023px) { .case-body { grid-template-columns: 160px minmax(0, 1fr); gap: var(--s-5); } }
  @media (max-width: 639px) {
    .case-body { grid-template-columns: minmax(0, 1fr); gap: var(--s-5); padding-top: 0; }
    .case-body__main { gap: var(--s-8); }
  }
</style>
```

- [ ] **Step 6: Run tests**

Run: `npx playwright test tests/e2e/case.spec.ts`
Expected: all PASS (74 tests).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 7: Commit**

```bash
git add src/components/case/CaseIndex.astro src/components/case/NextProject.astro "src/pages/work/[slug].astro" tests/e2e/case.spec.ts
git commit -m "feat: add sticky case-study index and next-project link

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 7: URL migration: homepage links, redirects, URL check

**Files:**
- Modify: `src/data/projects.ts`, `tests/unit/data.test.ts`, `tests/e2e/home.spec.ts`, `vercel.json`, `scripts/check-urls.sh`

**Interfaces:**
- Produces: tile `href`s `/work/auto-qa`, `/work/employee-experience`, `/work/wiseway`. On Vercel, `/work/<slug>.html` 308-redirects to `/work/<slug>`. `scripts/check-urls.sh <url>` also asserts that redirect ends at a 200 on the clean URL.

- [ ] **Step 1: Update the tests first**

In `tests/unit/data.test.ts`, replace:
```ts
  it('links to legacy case studies; tile 04 is coming soon with no link', () => {
    expect(projects.map((p) => p.href)).toEqual([
      '/work/auto-qa.html',
      '/work/employee-experience.html',
      '/work/wiseway.html',
      undefined,
    ]);
```
with:
```ts
  it('links to the case-study pages; tile 04 is coming soon with no link', () => {
    expect(projects.map((p) => p.href)).toEqual([
      '/work/auto-qa',
      '/work/employee-experience',
      '/work/wiseway',
      undefined,
    ]);
```

In `tests/e2e/home.spec.ts`, replace the three fixture lines:
```ts
  { title: 'Auto QA', href: '/work/auto-qa.html', metric: '100% WORKFLOW ADOPTION' },
  { title: 'Employee Experience', href: '/work/employee-experience.html', metric: '~25% TEAM EFFICIENCY' },
  { title: 'WiseWay', href: '/work/wiseway.html', metric: 'ACADEMIC CASE STUDY' },
```
with:
```ts
  { title: 'Auto QA', href: '/work/auto-qa', metric: '100% WORKFLOW ADOPTION' },
  { title: 'Employee Experience', href: '/work/employee-experience', metric: '~25% TEAM EFFICIENCY' },
  { title: 'WiseWay', href: '/work/wiseway', metric: 'ACADEMIC CASE STUDY' },
```

In `tests/e2e/home.spec.ts`, directly above `  test('shows the section header and counter', async ({ page }) => {`, insert:
```ts
  test('clicking a tile opens its case study', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-motion="tile"]').first().getByRole('link').click();
    await expect(page).toHaveURL(/\/work\/auto-qa\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Auto QA');
  });

```

- [ ] **Step 2: Run and watch them fail**

Run: `npx vitest run tests/unit/data.test.ts`
Expected: FAIL (hrefs still end in `.html`).

Run: `npx playwright test tests/e2e/home.spec.ts -g "work grid"`
Expected: FAIL (`href` mismatch, and the tile click lands on a 404 `/work/auto-qa.html`).

- [ ] **Step 3: Switch the tile links**

In `src/data/projects.ts`, replace `href: '/work/auto-qa.html',` with `href: '/work/auto-qa',`, `href: '/work/employee-experience.html',` with `href: '/work/employee-experience',`, and `href: '/work/wiseway.html',` with `href: '/work/wiseway',`.

Run: `grep -rn "work/[a-z-]*\.html" src tests` → expect no output.

- [ ] **Step 4: Add the explicit redirect to `vercel.json`**

Replace the whole file with:
```json
{
  "framework": "astro",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "cleanUrls": true,
  "redirects": [
    { "source": "/work/:slug(auto-qa|employee-experience|wiseway).html", "destination": "/work/:slug", "permanent": true }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://formspree.io; frame-src 'self' https://calora-ten.vercel.app https://spendsmart-pink.vercel.app https://pca-phi.vercel.app; frame-ancestors 'self'; base-uri 'self'; form-action 'self' https://formspree.io" }
      ]
    },
    {
      "source": "/assets/(.*)\\.pdf",
      "headers": [
        { "key": "Content-Type", "value": "application/pdf" },
        { "key": "Content-Disposition", "value": "attachment" }
      ]
    }
  ]
}
```

- [ ] **Step 5: Extend `scripts/check-urls.sh`**

Replace the whole file with:
```bash
#!/usr/bin/env bash
# Usage: scripts/check-urls.sh https://<deployment-url>
set -euo pipefail
BASE="${1:?usage: scripts/check-urls.sh https://<deployment-url>}"
BASE="${BASE%/}"
fail=0

check() {
  local code
  code=$(curl -s -o /dev/null -L -w '%{http_code}' "$BASE$1")
  if [ "$code" = "200" ]; then echo "ok   $code $1"; else echo "FAIL $code $1"; fail=1; fi
}

# A legacy .html link must redirect and end at a 200 on the clean URL (a trailing slash is accepted).
check_redirect() {
  local out code final
  out=$(curl -s -o /dev/null -L -w '%{http_code} %{url_effective}' "$BASE$1")
  code="${out%% *}"
  final="${out#* }"
  final="${final%/}"
  if [ "$code" = "200" ] && [ "$final" = "$BASE$2" ]; then
    echo "ok   $code $1 -> $2"
  else
    echo "FAIL $code $1 -> ${final#"$BASE"} (want $2)"; fail=1
  fi
}

for p in / \
  /work/auto-qa /work/auto-qa/ \
  /work/employee-experience /work/employee-experience/ \
  /work/wiseway /work/wiseway/ \
  /build-lab /build-lab.html \
  /build-lab/calora /build-lab/calora.html /build-lab/pca /build-lab/pca.html /build-lab/spendsmart /build-lab/spendsmart.html \
  /contact /contact.html \
  /assets/Purnet_resume.pdf; do
  check "$p"
done

for slug in auto-qa employee-experience wiseway; do
  check_redirect "/work/$slug.html" "/work/$slug"
done

if curl -sI "$BASE/assets/Purnet_resume.pdf" | tr -d '\r' | grep -qi '^content-disposition:.*attachment'; then
  echo "ok   CV Content-Disposition: attachment"
else
  echo "FAIL CV Content-Disposition missing"; fail=1
fi
if curl -sI "$BASE/" | tr -d '\r' | grep -qi '^content-security-policy:'; then
  echo "ok   CSP header present"
else
  echo "FAIL CSP header missing"; fail=1
fi
exit $fail
```
Run: `bash -n scripts/check-urls.sh && test -x scripts/check-urls.sh && echo ok` → expect `ok` (the file keeps its executable bit).

This script runs against the deployed preview (the controller does that). Locally, `astro preview` has no redirects or Vercel headers, so a local run prints `FAIL 404` for the three `.html` redirects and for the two header checks. That is expected and not a gate here.

- [ ] **Step 6: Run tests**

Run: `npm test`
Expected: all PASS.

Run: `npx playwright test tests/e2e/home.spec.ts tests/e2e/legacy.spec.ts tests/e2e/case.spec.ts`
Expected: all PASS.

- [ ] **Step 7: Commit**

```bash
git add src/data/projects.ts tests/unit/data.test.ts tests/e2e/home.spec.ts vercel.json scripts/check-urls.sh
git commit -m "feat: link homepage tiles to /work/<slug> and redirect old .html URLs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 8: Case hero motion: entrance, screenshot pan, video playback

**Files:**
- Create: `src/motion/video.ts`, `src/motion/case-hero.ts`, `tests/e2e/case-motion.spec.ts`
- Modify: `src/motion/index.ts`, `src/styles/global.css`, `tests/e2e/helpers.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: hero `data-motion` targets (Task 3), `MotionInit`/`MotionEnv`/`Destroy` (Phase 1).
- Produces:
  - `playInView(videos: HTMLVideoElement[]): Destroy`.
  - `initCaseHero: MotionInit`, `PAN_TAG = 'case-hero-pan'` (tween `data` of the pan).
  - Test helpers `motionReady(page)`, `gsapProp(page, selector, prop, nth?)`, and `activeTweens(page, exclude?)` (moved from `motion.spec.ts`).

Ownership (motion rule 1): `case-hero-text` and `case-hero-chip` own entrance `y`/`x` and `opacity`. `case-hero-media` owns entrance `y` and `opacity`. The screenshot `img` inside `case-hero-pan` owns the pan `y`. The video's playback is its own (not a GSAP property).

- [ ] **Step 1: Move the tween helper into `tests/e2e/helpers.ts`**

Replace `tests/e2e/helpers.ts` with:
```ts
import type { Page } from '@playwright/test';

/** Collects console errors and uncaught page errors. Call before page.goto. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

/** Waits until motion has booted (the test hook exists only under automation). */
export async function motionReady(page: Page): Promise<void> {
  await page.waitForFunction(() => 'gsap' in ((window as unknown as { __motion?: object }).__motion ?? {}));
}

/** GSAP's current value of `prop` on the nth element matching `selector`. */
export async function gsapProp(page: Page, selector: string, prop: string, nth = 0): Promise<number> {
  return page.evaluate(([s, p, n]) => {
    const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
    return Number(g.getProperty(document.querySelectorAll(s)[Number(n)], p));
  }, [selector, prop, String(nth)] as const);
}

/** Active GSAP tweens. With `excludeSelector`, ignores the tile module's own tweens (see motion.spec). */
export async function activeTweens(page: Page, excludeSelector?: string): Promise<number> {
  return page.evaluate((exclude) => {
    const m = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion;
    return m.gsap.globalTimeline.getChildren(true, true, false).filter((t) => {
      if (!t.isActive()) return false;
      if (!exclude) return true;
      const targets = ((t as unknown as { targets?: () => unknown[] }).targets?.() ?? []);
      // Ignore only the tile module's own tweens: tagged count-up proxy / hover-leave timers, or tweens whose Element targets all sit inside the excluded selector.
      const data = (t as unknown as { data?: unknown }).data;
      if (data === 'tile-count' || data === 'tile-hover-leave') return false;
      const els = targets.filter((x): x is Element => x instanceof Element);
      return !(els.length > 0 && els.length === targets.length && els.every((x) => x.closest(exclude)));
    }).length;
  }, excludeSelector);
}
```

In `tests/e2e/motion.spec.ts`, replace everything from the first line down to (not including) the line `test('motion boots without console errors and clears pending classes', async ({ page }) => {` with:
```ts
import { test, expect } from '@playwright/test';
import { activeTweens, collectErrors, motionReady } from './helpers';

```
That removes the old `import { test, expect, type Page }`, the old `collectErrors` import and the local `activeTweens` function (now identical in `helpers.ts`).

Run: `npx playwright test tests/e2e/motion.spec.ts`
Expected: all PASS (a pure refactor).

- [ ] **Step 2: Write the failing hero motion tests**

`tests/e2e/case-motion.spec.ts`:
```ts
import { test, expect, type Page } from '@playwright/test';
import { activeTweens, collectErrors, gsapProp, motionReady } from './helpers';
import { CASES } from './cases';

const AUTO_QA = CASES[0];

test.describe('case hero motion', () => {
  test('entrance runs once on load and ends fully visible', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/work/${AUTO_QA.slug}`);
    // Proof the entrance ran: the title is mid-fade and the media is below its resting place at some point.
    await expect.poll(
      () => page.locator('[data-motion="case-hero-text"]').evaluateAll((els) => els.some((el) => parseFloat(getComputedStyle(el).opacity) < 1)),
      { timeout: 2000, intervals: [16, 16, 32, 50] },
    ).toBe(true);
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 2000, intervals: [16, 32, 50] }).toBeGreaterThan(1);
    await expect.poll(
      () => page.locator('[data-motion="case-hero-text"], [data-motion="case-hero-chip"], [data-motion="case-hero-media"]')
        .evaluateAll((els) => els.every((el) => getComputedStyle(el).opacity === '1')),
      { timeout: 3000 },
    ).toBe(true);
    expect(await gsapProp(page, '[data-motion="case-hero-media"]', 'y')).toBe(0);
    expect(errors).toEqual([]);
  });

  for (const c of CASES) {
    test(`${c.slug}: the hero screenshot pans slowly`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await motionReady(page);
      const sel = '[data-motion="case-hero-pan"] img';
      expect(await gsapProp(page, sel, 'y')).toBe(0);
      // The pan starts after a 1s delay and moves upward (negative y) through the screenshot's overflow.
      await expect.poll(() => gsapProp(page, sel, 'y'), { timeout: 4000 }).toBeLessThan(-1);
      const a = await gsapProp(page, sel, 'y');
      await page.waitForTimeout(500);
      expect(await gsapProp(page, sel, 'y')).toBeLessThan(a);
    });
  }

  test('late bundle after the safety timeout does not hide and replay the hero', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 3500));
      await route.continue();
    });
    await page.goto(`/work/${AUTO_QA.slug}`, { waitUntil: 'commit' });
    await page.waitForTimeout(3000);
    const samples = await page.evaluate(async () => {
      const out: number[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 2500) {
        const els = document.querySelectorAll('[data-motion="case-hero-text"], [data-motion="case-hero-media"]');
        if (els.length) out.push(Math.min(...Array.from(els, (el) => parseFloat(getComputedStyle(el).opacity))));
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    expect(samples.length).toBeGreaterThan(20);
    expect(Math.min(...samples)).toBe(1);
  });
});

test.describe('case study with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const c of CASES) {
    test(`${c.slug}: no GSAP tween is running after load`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await page.waitForLoadState('networkidle');
      await motionReady(page);
      await page.waitForTimeout(800);
      expect(await activeTweens(page)).toBe(0);
      expect(await gsapProp(page, '[data-motion="case-hero-pan"] img', 'y')).toBe(0);
    });
  }
});
```

- [ ] **Step 3: Run and watch them fail**

Run: `npx playwright test tests/e2e/case-motion.spec.ts`
Expected: the entrance and pan tests FAIL (nothing animates). The late-bundle and reduced-motion tests may already pass; they guard regressions.

- [ ] **Step 4: Write `src/motion/video.ts`**

```ts
import type { Destroy } from './types';

/** Plays muted videos while they are on screen and pauses them off screen. Callers skip this under reduced motion. */
export function playInView(videos: HTMLVideoElement[]): Destroy {
  if (!videos.length || !('IntersectionObserver' in window)) return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => { /* autoplay refused: the poster stays */ });
        else v.pause();
      }
    },
    { threshold: 0.25 },
  );
  for (const v of videos) {
    v.muted = true;
    io.observe(v);
  }
  return () => {
    io.disconnect();
    videos.forEach((v) => v.pause());
  };
}
```

- [ ] **Step 5: Write `src/motion/case-hero.ts`**

```ts
import { gsap } from 'gsap';
import { playInView } from './video';
import type { Destroy, MotionInit } from './types';

export const PAN_TAG = 'case-hero-pan';

export const initCaseHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="case-hero"]');
  if (!root || env.reduced) return () => {};

  const text = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-text"]');
  const chips = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-chip"]');
  const media = root.querySelector<HTMLElement>('[data-motion="case-hero-media"]');
  const img = root.querySelector<HTMLElement>('[data-motion="case-hero-pan"] img');
  const video = root.querySelector<HTMLVideoElement>('[data-motion="case-hero-video"]');
  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {}, root);

  if (!env.revealed) {
    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(text, { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 })
        .from(chips, { x: -16, opacity: 0, duration: 0.4, stagger: 0.04 }, '-=0.35');
      if (media) tl.from(media, { y: 80, opacity: 0, duration: 0.9 }, 0.05);
    });
  }

  if (video) {
    cleanups.push(playInView([video]));
  } else if (img && media) {
    // The screenshot is taller than its window; travel the overflow, slowly, back and forth.
    const travel = () => -Math.max(0, img.offsetHeight - media.clientHeight);
    let pan: gsap.core.Tween | undefined;
    ctx.add(() => {
      pan = gsap.to(img, { y: travel, duration: 12, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1, data: PAN_TAG });
    });
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        gsap.set(img, { y: 0 });
        pan?.invalidate().restart(true);
      });
    };
    window.addEventListener('resize', onResize);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    });
  }

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
```

- [ ] **Step 6: Register the module**

In `src/motion/index.ts`, replace:
```ts
import { initFooter } from './footer';
```
with:
```ts
import { initFooter } from './footer';
import { initCaseHero } from './case-hero';
```
and replace:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles, initBuilds, initMagnetic, initFooter];
```
with:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles, initBuilds, initMagnetic, initFooter, initCaseHero];
```

- [ ] **Step 7: Hide the hero entrance targets while motion boots**

In `src/styles/global.css`, replace:
```css
.hero-pending [data-motion="hero-pill"],
.motion-pending [data-motion="tile"] { opacity: 0; }
```
with:
```css
.hero-pending [data-motion="hero-pill"],
.motion-pending [data-motion="tile"],
.motion-pending [data-motion="case-hero-text"],
.motion-pending [data-motion="case-hero-chip"],
.motion-pending [data-motion="case-hero-media"] { opacity: 0; }
```
Without JS these classes never apply; under reduced motion the head script never adds them; the 2.5s safety timer removes them.

- [ ] **Step 8: Run tests**

Run: `npx playwright test tests/e2e/case-motion.spec.ts tests/e2e/case.spec.ts tests/e2e/motion.spec.ts`
Expected: all PASS (`case-motion.spec.ts`: 15 passed, 1 skipped on mobile).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 9: Commit**

```bash
git add src/motion/video.ts src/motion/case-hero.ts src/motion/index.ts src/styles/global.css tests/e2e/helpers.ts tests/e2e/motion.spec.ts tests/e2e/case-motion.spec.ts
git commit -m "feat: add case hero entrance, slow screenshot pan and in-view video playback

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 9: Index scrollspy, visual reveals, callout pop and outcome count-up

**Files:**
- Create: `src/motion/count-up.ts`, `src/motion/case-index.ts`, `src/motion/case-reveal.ts`
- Modify: `src/motion/tiles.ts`, `src/motion/index.ts`, `src/styles/global.css`, `tests/e2e/case-motion.spec.ts`

**Interfaces:**
- Consumes: index targets (Task 6), `case-visual`/`callout`/`outcome-count`/`case-video` targets (Tasks 4–5), `playInView` (Task 8).
- Produces:
  - `countUp(el, target, { duration, tag }): gsap.core.Tween` (whole numbers; ends exactly on `target`). The tile hover chip now uses it with tag `tile-count` (unchanged tag, so the Phase 1 tests' tween filter still applies).
  - `initCaseIndex: MotionInit`: sets `aria-current="true"` on the active link; click → `scrollIntoView` (`smooth`, or `instant` under reduced motion), focus the section, `history.replaceState` the hash.
  - `initCaseReveal: MotionInit`, `OUTCOME_COUNT_TAG = 'case-count'`.

Ownership: `case-visual` owns reveal `y`/`opacity`; each `callout` dot owns `scale` (it is centred with margins, so no other transform). The count-up writes text only. The index sets an attribute and scrolls; it animates no property.

- [ ] **Step 1: Append the failing tests**

Append to `tests/e2e/case-motion.spec.ts`:
```ts

/** Records window.scrollY on every frame for `ms` after clicking the index link `label` (clicked in-page). */
async function scrollTrace(page: Page, label: string, ms = 1000): Promise<number[]> {
  return page.evaluate(async ([text, duration]) => {
    const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]'))
      .find((a) => a.textContent === text)!;
    const ys: number[] = [window.scrollY];
    link.click();
    const t0 = performance.now();
    while (performance.now() - t0 < Number(duration)) {
      await new Promise((r) => requestAnimationFrame(r));
      ys.push(window.scrollY);
    }
    return ys;
  }, [label, String(ms)] as const);
}

test.describe('case index', () => {
  test('active item follows the section in view', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    expect(await current()).toEqual([]); // hero in view: nothing active yet
    await page.locator('#summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual(['Summary']);
    await page.locator('#decision-2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual([AUTO_QA.index[3]]);
    await page.locator('#outcome').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual(['Outcome']);
  });

  test('clicking an item scrolls smoothly to its section and marks it active', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const target = page.locator('#decision-4');
    expect((await target.boundingBox())!.y).toBeGreaterThan(900);
    const ys = await scrollTrace(page, AUTO_QA.index[5]);
    // Smooth: several distinct intermediate positions, not a single jump.
    expect(new Set(ys).size).toBeGreaterThan(5);
    await expect.poll(async () => (await target.boundingBox())!.y).toBeLessThan(200);
    expect((await target.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await expect(page).toHaveURL(/#decision-4$/);
    await expect(page.locator('[data-motion="case-index-link"][aria-current="true"]')).toHaveText(AUTO_QA.index[5]);
  });

  test('keyboard: Enter on an index link moves to the section', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const link = page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Outcome' });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#outcome')).toBeFocused();
    await expect.poll(async () => (await page.locator('#outcome').boundingBox())!.y).toBeLessThan(200);
  });
});

test.describe('case reveal', () => {
  test('decision visuals rise in on scroll and callouts pop in after them', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const visual = '#decision-1 [data-motion="case-visual"]';
    const dot = '#decision-1 [data-motion="callout"]';
    expect(await gsapProp(page, visual, 'opacity')).toBe(0);
    expect(await gsapProp(page, visual, 'y')).toBe(24);
    expect(await gsapProp(page, dot, 'scale')).toBe(0);
    await page.locator(visual).scrollIntoViewIfNeeded();
    await expect.poll(() => gsapProp(page, visual, 'opacity')).toBe(1);
    expect(await gsapProp(page, visual, 'y')).toBe(0);
    for (let i = 0; i < AUTO_QA.callouts.length; i++) {
      await expect.poll(() => gsapProp(page, dot, 'scale', i)).toBe(1);
    }
  });

  test('outcome values count up once on scroll-in and end at the stated number', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const count = page.locator('#outcome [data-motion="outcome-count"]').first();
    expect(await count.textContent()).toBe('100');
    await count.scrollIntoViewIfNeeded();
    await expect.poll(async () => Number(await count.textContent()), { intervals: [16, 16, 32, 50], timeout: 2000 }).toBeLessThan(100);
    await expect.poll(() => count.textContent(), { timeout: 3000 }).toBe('100');
    await page.locator('#summary').scrollIntoViewIfNeeded();
    await count.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await count.textContent()).toBe('100'); // once: no second count
  });

  for (const c of CASES) {
    test(`${c.slug}: every outcome value ends at its stated number`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await page.locator('#outcome').scrollIntoViewIfNeeded();
      await expect.poll(() => page.locator('#outcome [data-outcome-big]').allTextContents(), { timeout: 3000 })
        .toEqual(c.outcomes.map((o) => o.big));
    });
  }
});

test.describe('case reveal and index with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visuals are visible and values final without scrolling animation', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    await page.locator('#outcome').scrollIntoViewIfNeeded();
    expect(await page.locator('#outcome [data-outcome-big]').allTextContents()).toEqual(AUTO_QA.outcomes.map((o) => o.big));
    expect(await activeTweens(page)).toBe(0);
    const hidden = await page.locator('[data-motion="case-visual"], [data-motion="callout"]').evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length);
    expect(hidden).toBe(0);
  });

  test('index click jumps instantly', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const ys = await scrollTrace(page, 'Outcome', 300);
    expect(new Set(ys).size).toBeLessThanOrEqual(2);
    expect((await page.locator('#outcome').boundingBox())!.y).toBeLessThan(200);
  });
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npx playwright test tests/e2e/case-motion.spec.ts -g "case index|case reveal"`
Expected: FAIL. Nothing gets `aria-current`, the index click jumps (native anchor) instead of scrolling smoothly, visuals start at opacity 1, and the outcome number never drops below 100.

- [ ] **Step 3: Write `src/motion/count-up.ts`**

```ts
import { gsap } from 'gsap';

/**
 * Counts an element's text from 0 to `target` (whole numbers). Shared by the tile hover chip and the
 * case-study outcome cards. `tag` is stored as the tween's data so tests can tell these tweens apart.
 */
export function countUp(el: HTMLElement, target: number, opts: { duration: number; tag: string }): gsap.core.Tween {
  const o = { v: 0 };
  el.textContent = '0';
  return gsap.to(o, {
    v: target,
    duration: opts.duration,
    data: opts.tag,
    ease: 'power2.out',
    onUpdate: () => { el.textContent = String(Math.round(o.v)); },
    onComplete: () => { el.textContent = String(target); },
  });
}
```

- [ ] **Step 4: Use it for the tile chip**

In `src/motion/tiles.ts`, replace:
```ts
import { tiltFromPointer } from './math';
```
with:
```ts
import { countUp } from './count-up';
import { tiltFromPointer } from './math';
```
and replace:
```ts
        countTween?.kill();
        const o = { v: 0 };
        countTween = gsap.to(o, {
          v: target, duration: 0.7, data: COUNT_TAG, ease: 'power2.out',
          onUpdate: () => { count.textContent = String(Math.round(o.v)); },
        });
```
with:
```ts
        countTween?.kill();
        countTween = countUp(count, target, { duration: 0.7, tag: COUNT_TAG });
```

- [ ] **Step 5: Write `src/motion/case-index.ts`**

```ts
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

interface Pair { link: HTMLAnchorElement; section: HTMLElement }

export const initCaseIndex: MotionInit = (env) => {
  const nav = document.querySelector<HTMLElement>('[data-motion="case-index"]');
  if (!nav) return () => {};
  const list = nav.querySelector<HTMLElement>('[data-motion="case-index-list"]');
  const pairs: Pair[] = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]'))
    .map((link) => ({ link, section: document.getElementById(link.dataset.target ?? '') }))
    .filter((p): p is Pair => p.section !== null);
  if (!pairs.length) return () => {};
  const behavior: ScrollBehavior = env.reduced ? 'instant' : 'smooth';

  const setActive = (active: HTMLAnchorElement) => {
    for (const { link } of pairs) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    // Mobile chip row: keep the active chip in view (this scrolls the row; it is not layout animation).
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2, behavior });
    }
  };

  // A section is active from when its top crosses 45% of the viewport until the next one's does.
  // The last one stays active to the end of the page (it may be too short to reach the line otherwise).
  const triggers = pairs.map(({ link, section }, i) => {
    const next = pairs[i + 1]?.section;
    return ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      ...(next ? { endTrigger: next, end: 'top 45%' } : { end: 'max' }),
      onToggle: (self) => { if (self.isActive) setActive(link); },
    });
  });

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('[data-motion="case-index-link"]');
    const pair = link && pairs.find((p) => p.link === link);
    if (!pair) return;
    e.preventDefault();
    pair.section.scrollIntoView({ behavior, block: 'start' });
    pair.section.focus({ preventScroll: true });
    history.replaceState(null, '', `#${pair.section.id}`);
    setActive(pair.link);
  };
  nav.addEventListener('click', onClick);

  return () => {
    nav.removeEventListener('click', onClick);
    triggers.forEach((t) => t.kill());
    pairs.forEach(({ link }) => link.removeAttribute('aria-current'));
  };
};
```

- [ ] **Step 6: Write `src/motion/case-reveal.ts`**

```ts
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { countUp } from './count-up';
import { playInView } from './video';
import type { Destroy, MotionInit } from './types';

export const OUTCOME_COUNT_TAG = 'case-count';

export const initCaseReveal: MotionInit = (env) => {
  const visuals = gsap.utils.toArray<HTMLElement>('[data-motion="case-visual"]');
  const counts = gsap.utils.toArray<HTMLElement>('[data-motion="outcome-count"]');
  if ((!visuals.length && !counts.length) || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  // Create the context first: ScrollTrigger may fire onEnter during create(), and those callbacks add to ctx.
  const ctx = gsap.context(() => {});
  ctx.add(() => {
    // Already revealed (late bundle after the safety timeout): leave visuals and callouts where they are.
    if (!env.revealed) {
      for (const visual of visuals) {
        const dots = visual.querySelectorAll<HTMLElement>('[data-motion="callout"]');
        gsap.set(visual, { y: 24, opacity: 0 });
        if (dots.length) gsap.set(dots, { scale: 0 });
        ScrollTrigger.create({
          trigger: visual,
          start: 'top 85%',
          once: true,
          onEnter: () => ctx.add(() => {
            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } }).to(visual, { y: 0, opacity: 1, duration: 0.7 });
            if (dots.length) tl.to(dots, { scale: 1, duration: 0.4, ease: 'back.out(2.5)', stagger: 0.12 }, '-=0.15');
          }),
        });
      }
    }

    for (const el of counts) {
      const target = Number(el.dataset.value);
      if (!Number.isFinite(target)) continue;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () => ctx.add(() => { countUp(el, target, { duration: 1.2, tag: OUTCOME_COUNT_TAG }); }),
      });
    }
  });

  cleanups.push(playInView(gsap.utils.toArray<HTMLVideoElement>('[data-motion="case-video"]')));

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
    for (const el of counts) el.textContent = el.dataset.value ?? el.textContent;
  };
};
```

- [ ] **Step 7: Register both modules**

In `src/motion/index.ts`, replace:
```ts
import { initCaseHero } from './case-hero';
```
with:
```ts
import { initCaseHero } from './case-hero';
import { initCaseIndex } from './case-index';
import { initCaseReveal } from './case-reveal';
```
and replace:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles, initBuilds, initMagnetic, initFooter, initCaseHero];
```
with:
```ts
const MODULES: MotionInit[] = [
  initNav, initHero, initTiles, initBuilds, initMagnetic, initFooter,
  initCaseHero, initCaseIndex, initCaseReveal,
];
```

- [ ] **Step 8: Hide visuals while motion boots**

In `src/styles/global.css`, replace:
```css
.motion-pending [data-motion="case-hero-media"] { opacity: 0; }
```
with:
```css
.motion-pending [data-motion="case-hero-media"],
.motion-pending [data-motion="case-visual"] { opacity: 0; }
```

- [ ] **Step 9: Run tests**

Run: `npx playwright test tests/e2e/case-motion.spec.ts tests/e2e/case.spec.ts tests/e2e/motion.spec.ts`
Expected: all PASS (`case-motion.spec.ts`: 34 passed, 2 skipped on mobile; the Phase 1 tile hover count-up test still passes).

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 10: Commit**

```bash
git add src/motion/count-up.ts src/motion/case-index.ts src/motion/case-reveal.ts src/motion/tiles.ts src/motion/index.ts src/styles/global.css tests/e2e/case-motion.spec.ts
git commit -m "feat: add case index scrollspy, visual reveals, callout pop and outcome count-up

The tile chip and the outcome cards now share one count-up helper.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 10: Tile entrance once per session and the tile → hero view transition

**Files:**
- Create: `src/motion/session.ts`
- Modify: `src/motion/tiles.ts`, `src/motion/hero.ts`, `src/motion/index.ts`, `src/motion/case-hero.ts`, `src/layouts/Base.astro`, `src/styles/global.css`, `src/components/WorkTile.astro`, `src/components/case/CaseHero.astro`, `tests/e2e/motion.spec.ts`, `tests/e2e/case-motion.spec.ts`

**Interfaces:**
- Produces:
  - `readFlag(key): boolean`, `markFlag(key): void` (sessionStorage, storage-blocked safe). Keys: `pm-hero-played` (existing), `pm-tiles-played` (new).
  - Root class `tiles-pending` (head script, only when `pm-tiles-played` is unset) replaces the `motion-pending` tile rule. `start()` and the safety timer remove it.
  - Root class `vt-arrival` (head script, on `pagereveal` with a view transition).
  - `view-transition-name: work-<slug>` on each linked tile's `[data-motion="tile-media"]` and on the case hero's `[data-motion="case-hero-media"]`.

- [ ] **Step 1: Update the tile tests and add the transition tests**

In `tests/e2e/motion.spec.ts`, replace the test:
```ts
  test('tiles fade in on scroll and end fully visible', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-motion="tile"]').last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).join(','))).toBe('1,1,1,1');
  });
```
with:
```ts
  test('entrance plays on the first visit and ends fully visible', async ({ page }) => {
    await page.goto('/');
    // Proof the entrance ran: some tile is mid-fade at some point.
    await expect.poll(
      () => page.locator('[data-motion="tile"]').evaluateAll((els) => els.some((el) => parseFloat(getComputedStyle(el).opacity) < 1)),
      { timeout: 2000, intervals: [16, 16, 32, 50] },
    ).toBe(true);
    await page.locator('[data-motion="tile"]').last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).join(','))).toBe('1,1,1,1');
    expect(await page.evaluate(() => sessionStorage.getItem('pm-tiles-played'))).toBe('1');
  });

  test('entrance does not replay on a second visit in the same session', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-tiles-played') === '1', null, { timeout: 4000 });
    await page.goto('/');
    expect(await page.evaluate(() => document.documentElement.classList.contains('tiles-pending'))).toBe(false);
    await motionReady(page);
    // Sample every frame while scrolling through the grid: no tile may dip below full opacity or move.
    const samples = await page.evaluate(async () => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      const tiles = Array.from(document.querySelectorAll('[data-motion="tile"]'));
      const out: { opacity: number; y: number }[] = [];
      const t0 = performance.now();
      tiles[tiles.length - 1].scrollIntoView({ block: 'end' });
      while (performance.now() - t0 < 1200) {
        for (const t of tiles) out.push({ opacity: parseFloat(getComputedStyle(t).opacity), y: Number(g.getProperty(t, 'y')) });
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    expect(samples.length).toBeGreaterThan(40);
    expect(Math.min(...samples.map((s) => s.opacity))).toBe(1);
    expect(Math.max(...samples.map((s) => Math.abs(s.y)))).toBe(0);
  });
```

Append to `tests/e2e/case-motion.spec.ts`:
```ts

test.describe('tile → hero view transition', () => {
  test('tile media and case hero media share a view-transition name', async ({ page }) => {
    await page.goto('/');
    for (const c of CASES) {
      await expect(page.locator(`[data-motion="tile"] a[href="/work/${c.slug}"] [data-motion="tile-media"]`))
        .toHaveCSS('view-transition-name', `work-${c.slug}`);
    }
    for (const c of CASES) {
      await page.goto(`/work/${c.slug}`);
      await expect(page.locator('[data-motion="case-hero-media"]')).toHaveCSS('view-transition-name', `work-${c.slug}`);
    }
  });

  test('arriving from a tile keeps the hero media in place (no entrance under the morph)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    await motionReady(page);
    await page.locator('[data-motion="tile"]').first().getByRole('link').click();
    await page.waitForURL(/\/work\/auto-qa\/?$/);
    await motionReady(page);
    // Chromium supports cross-document view transitions: the head script marks the arrival on pagereveal.
    expect(await page.evaluate(() => document.documentElement.classList.contains('vt-arrival'))).toBe(true);
    // No media entrance ran under the morph: at rest straight away, while the text entrance still plays.
    expect(await gsapProp(page, '[data-motion="case-hero-media"]', 'opacity')).toBe(1);
    expect(await gsapProp(page, '[data-motion="case-hero-media"]', 'y')).toBe(0);
    await expect(page.locator('[data-motion="case-hero-media"]')).toHaveCSS('opacity', '1');
  });
});
```

- [ ] **Step 2: Run and watch them fail**

Run: `npx playwright test tests/e2e/motion.spec.ts tests/e2e/case-motion.spec.ts -g "tile motion|view transition"`
Expected: FAIL. `pm-tiles-played` is never set; on the second visit the tiles start at opacity 0 again; no element has a `view-transition-name`; `vt-arrival` is never set.

- [ ] **Step 3: Write `src/motion/session.ts`**

```ts
/** Once-per-session flags (hero and tile entrances). Storage can be blocked; then the entrance simply replays. */
export function readFlag(key: string): boolean {
  try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
}
export function markFlag(key: string): void {
  try { sessionStorage.setItem(key, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}
```

- [ ] **Step 4: Use it in `src/motion/hero.ts`**

Replace:
```ts
import { iconDrift } from './math';
import type { Destroy, MotionInit } from './types';

const PLAYED_KEY = 'pm-hero-played';

function readPlayed(): boolean {
  try { return sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { return false; }
}
function markPlayed() {
  try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}
```
with:
```ts
import { iconDrift } from './math';
import { markFlag, readFlag } from './session';
import type { Destroy, MotionInit } from './types';

const PLAYED_KEY = 'pm-hero-played';
const readPlayed = () => readFlag(PLAYED_KEY);
const markPlayed = () => markFlag(PLAYED_KEY);
```

- [ ] **Step 5: Play the tile entrance once per session in `src/motion/tiles.ts`**

Replace:
```ts
import { tiltFromPointer } from './math';
```
with:
```ts
import { tiltFromPointer } from './math';
import { markFlag, readFlag } from './session';
```

Replace:
```ts
const LEAVE_TAG = 'tile-hover-leave';
```
with:
```ts
const LEAVE_TAG = 'tile-hover-leave';
const PLAYED_KEY = 'pm-tiles-played';
```

Replace:
```ts
    // Already revealed (late bundle after the safety timeout): don't re-hide and replay.
    if (!env.revealed) {
      gsap.set(tiles, { y: 24, opacity: 0 });
      ScrollTrigger.batch(tiles, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
      });
    }
```
with:
```ts
    // Entrance plays once per session. Skip it when already revealed (late bundle after the safety timeout)
    // or already played this session: the tiles then render in place.
    if (!env.revealed && !readFlag(PLAYED_KEY)) {
      gsap.set(tiles, { y: 24, opacity: 0 });
      ScrollTrigger.batch(tiles, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => {
          markFlag(PLAYED_KEY);
          gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 });
        },
      });
    }
```

- [ ] **Step 6: Head script: `tiles-pending` and `vt-arrival`**

In `src/layouts/Base.astro`, replace:
```js
          d.classList.add('motion-pending');
          window.__motionRevealTimer = setTimeout(function () {
            d.dataset.motionTimedOut = '1';
            d.classList.remove('motion-pending', 'hero-pending');
          }, 2500);
          try {
            if (!sessionStorage.getItem('pm-hero-played')) d.classList.add('hero-pending');
          } catch (e) {}
```
with:
```js
          d.classList.add('motion-pending');
          // Tile → case hero view transition: keep the hero media visible for the new page's snapshot.
          addEventListener('pagereveal', function (e) { if (e.viewTransition) d.classList.add('vt-arrival'); });
          window.__motionRevealTimer = setTimeout(function () {
            d.dataset.motionTimedOut = '1';
            d.classList.remove('motion-pending', 'hero-pending', 'tiles-pending');
          }, 2500);
          try {
            if (!sessionStorage.getItem('pm-hero-played')) d.classList.add('hero-pending');
            if (!sessionStorage.getItem('pm-tiles-played')) d.classList.add('tiles-pending');
          } catch (e) {}
```

In `src/motion/index.ts`, replace:
```ts
  document.documentElement.classList.remove('motion-pending', 'hero-pending');
```
with:
```ts
  document.documentElement.classList.remove('motion-pending', 'hero-pending', 'tiles-pending');
```

- [ ] **Step 7: Pending CSS**

In `src/styles/global.css`, replace:
```css
.motion-pending [data-motion="tile"],
```
with:
```css
.tiles-pending [data-motion="tile"],
```
and replace:
```css
.motion-pending [data-motion="case-hero-media"],
```
with:
```css
.motion-pending:not(.vt-arrival) [data-motion="case-hero-media"],
```

The pending block now reads:
```css
.hero-pending [data-motion="hero-letter"],
.hero-pending [data-motion="hero-underline"],
.hero-pending [data-motion="hero-pitch"],
.hero-pending [data-motion="hero-pill"],
.tiles-pending [data-motion="tile"],
.motion-pending [data-motion="case-hero-text"],
.motion-pending [data-motion="case-hero-chip"],
.motion-pending:not(.vt-arrival) [data-motion="case-hero-media"],
.motion-pending [data-motion="case-visual"] { opacity: 0; }
```

- [ ] **Step 8: Shared view-transition names**

In `src/components/WorkTile.astro`, replace:
```astro
    <div class="tile__media" data-motion="tile-media">
```
with:
```astro
    <div
      class="tile__media"
      data-motion="tile-media"
      style={p.href ? `view-transition-name: work-${p.id}` : undefined}
    >
```

In `src/components/case/CaseHero.astro`, replace:
```astro
      data-motion="case-hero-media"
    >
```
with:
```astro
      data-motion="case-hero-media"
      style={`view-transition-name: work-${slug}`}
    >
```
`@view-transition { navigation: auto; }` (and its reduced-motion `none`) is already in `global.css` from Phase 1. Browsers without cross-document view transitions keep the plain navigation.

- [ ] **Step 9: Skip the hero media entrance on a view-transition arrival**

Replace `src/motion/case-hero.ts` with:
```ts
import { gsap } from 'gsap';
import { playInView } from './video';
import type { Destroy, MotionInit } from './types';

export const PAN_TAG = 'case-hero-pan';

export const initCaseHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="case-hero"]');
  if (!root || env.reduced) return () => {};

  const text = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-text"]');
  const chips = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-chip"]');
  const media = root.querySelector<HTMLElement>('[data-motion="case-hero-media"]');
  const img = root.querySelector<HTMLElement>('[data-motion="case-hero-pan"] img');
  const video = root.querySelector<HTMLVideoElement>('[data-motion="case-hero-video"]');
  const doc = document.documentElement;
  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {}, root);

  // Arriving through the tile → hero view transition: the media must stay in place for the new-page snapshot.
  const viaTransition = () => doc.classList.contains('vt-arrival');

  if (!env.revealed) {
    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(text, { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 })
        .from(chips, { x: -16, opacity: 0, duration: 0.4, stagger: 0.04 }, '-=0.35');
      if (media && !viaTransition()) tl.from(media, { y: 80, opacity: 0, duration: 0.9 }, 0.05);
    });
  }

  // pagereveal can fire after init (deferred module scripts). If it brings a view transition, undo the media entrance.
  const onReveal = (e: Event) => {
    if (!media || !(e as Event & { viewTransition?: unknown }).viewTransition) return;
    gsap.killTweensOf(media);
    gsap.set(media, { clearProps: 'transform,opacity' });
  };
  window.addEventListener('pagereveal', onReveal);
  cleanups.push(() => window.removeEventListener('pagereveal', onReveal));

  if (video) {
    cleanups.push(playInView([video]));
  } else if (img && media) {
    // The screenshot is taller than its window; travel the overflow, slowly, back and forth.
    const travel = () => -Math.max(0, img.offsetHeight - media.clientHeight);
    let pan: gsap.core.Tween | undefined;
    ctx.add(() => {
      pan = gsap.to(img, { y: travel, duration: 12, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1, data: PAN_TAG });
    });
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        gsap.set(img, { y: 0 });
        pan?.invalidate().restart(true);
      });
    };
    window.addEventListener('resize', onResize);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    });
  }

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
```
(Changes from Task 8: `viaTransition()` skips the media entrance when `vt-arrival` is already set, and a `pagereveal` listener clears it if the transition is revealed after init.)

- [ ] **Step 10: Run tests**

Run: `npm test`
Expected: all PASS.

Run: `npx playwright test`
Expected: all PASS (179 passed, 19 skipped: the desktop-only and mobile-only tests). This includes the Phase 1 hero, slow-JS and hover tests with the new `tiles-pending` class.

Run: `npm run check`
Expected: `0 errors`.

- [ ] **Step 11: Commit**

```bash
git add src/motion/session.ts src/motion/tiles.ts src/motion/hero.ts src/motion/index.ts src/motion/case-hero.ts src/layouts/Base.astro src/styles/global.css src/components/WorkTile.astro src/components/case/CaseHero.astro tests/e2e/motion.spec.ts tests/e2e/case-motion.spec.ts
git commit -m "feat: play tile entrance once per session and morph tile into case hero

Tiles and the case hero share view-transition-name work-<slug>. A
pagereveal hook keeps the hero media visible for the new-page snapshot.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01F6uJnTq3naFz6ugL9CkvmU"
```

---

### Task 11: Acceptance gates

**Files:** none (verification only; commit only if a gate forces a fix)

**Interfaces:**
- Consumes: the whole site.
- Produces: gate results for the controller, who pushes and verifies the Vercel preview (`scripts/check-urls.sh` and Lighthouse on the deployed URL).

- [ ] **Step 1: Local gates**

```bash
cd "/Volumes/Drive B/Claude/Portfolio v2"
npm test
npm run check
npx playwright test
```
Expected: `npm test` all PASS (77 tests); `astro check` 0 errors; Playwright 179 passed, 19 skipped, 0 failed.

- [ ] **Step 2: Lighthouse on a local case page**

```bash
mkdir -p .superpowers
npm run build
env -u AI_AGENT -u CLAUDECODE npm run preview > .superpowers/preview.log 2>&1 &
until curl -sf http://localhost:4321/ > /dev/null; do sleep 1; done
npm run lighthouse -- http://localhost:4321/work/auto-qa/
npm run lighthouse -- http://localhost:4321/work/wiseway/
pkill -f "astro preview" || true
```
Expected for each run: `performance`, `accessibility` and `best-practices` each ≥ 90, and `CLS` < 0.1 (planning measured 99 / 96 / 100 / 0.000). The script exits non-zero if any gate fails. If performance drops below 90, read `largest-contentful-paint-element` in `.lighthouse/home.json`. If it is the hero screenshot held back by `motion-pending`, remove the `case-hero-media` line from the pending CSS and the media `from()` in `case-hero.ts` (keep the text entrance), then re-run every gate.

- [ ] **Step 3: Source hygiene**

```bash
git status --short                                  # expect: no output
grep -rn "TODO\|TBD\|FIXME" src tests scripts       # expect: no output
grep -rn "work/[a-z-]*\.html" src tests             # expect: no output
ls public                                           # expect: no work/ directory
git log --oneline -11                               # expect: the commits from Tasks 1–10 on top of the Phase 2 spec commits
```

- [ ] **Step 4: Manual checks to hand to the controller (on the deployed preview)**

List these for the controller; they need real browsers:
- `scripts/check-urls.sh https://<preview-url>`: every line `ok`, including `/work/<slug>.html -> /work/<slug>`.
- `npm run lighthouse -- https://<preview-url>/work/auto-qa`: each ≥ 90, CLS < 0.1.
- Tile → hero transition in Chrome and Safari: the tile media grows into the hero window; nothing flashes.
- 390px width: stacked hero (text first), sticky chip-row index under the nav that follows the section in view.
- Keyboard only: index links, any `Read the reasoning` folds, `Next project`, all reachable with the visible sage focus ring.
- macOS Reduce Motion on: no entrance, no pan, no count-up; index clicks jump instantly.

- [ ] **Step 5: Do not push**

Report the gate output (test counts, `astro check`, both Lighthouse runs) to the controller. The controller pushes `v3-astro` and verifies the preview.

---

## Self-review (done while writing)

- **Spec coverage:**
  - Content model and zod schema, with a build failure on missing or invalid fields (T1, T2; `.strict()` and refinements).
  - Three content files with verbatim copy (T2), unit-tested for schema, tile agreement, image existence and copy fidelity (T2).
  - `[slug]` route from the collection (T3).
  - Hero: tile-colour background, eyebrow, title, one-liner, chips then scope, media rising from the bottom edge, video-or-pan, mobile stacking, scroll cue (T3, T8).
  - Sticky index (sidebar, mobile chip row) with active state and smooth/instant click (T6, T9).
  - Summary card and overview (T4); problem (T4); decisions with claim, body, one visual and optional folds (T4, T5).
  - Visual types `screen`/`motion`/`beforeAfter`/`diagram`, with alt text, optional caption and callouts (T5).
  - Outcome cards with count-up or text-only (T4, T9); next project with wrap-around (T1, T6).
  - URL migration: legacy files deleted, tile links switched, `.html` redirect, `check-urls.sh` extended (T3, T7).
  - Tile → hero view transition (T10); tile entrance once per session (T10).
  - Motion rules, reduced motion, no-JS and `env.revealed` (T8–T10 tests).
  - Unit tests: schema, agreement, next-project wrap, copy fidelity (T1, T2).
  - E2E: console errors, hero, index list/click/active, folds, outcome values, next project, no-JS, reduced-motion zero tweens, homepage hrefs, no tile replay (T3–T10).
  - Lighthouse (T11). Manual checks handed to the controller (T11).
- **Out of scope, as the spec says:** the Hospital page (tile 04 stays "coming soon"), product videos (schema-ready), About/Contact/Build Lab/404, the swap to `main`.
- **Placeholder scan:** no TBD/TODO. Every code step has the complete file or an exact old → new edit. Every command has its expected result.
- **Type and name consistency:**
  - `workSchema`, `nextInOrder`, `sectionIndex`, `decisionId`, `pad2` and `IndexItem` are defined in T1 and used by T2, T3, T4 and T6.
  - Every `data-motion` name used by T8–T10 (`case-hero*`, `case-index*`, `case-visual`, `callout`, `callout-legend`, `outcome-count`, `case-video`, `next-project`) is produced in T3–T6.
  - `data-outcome-big` (T4) is used by `case.spec` and `case-motion.spec`.
  - Tween tags `tile-count` (unchanged), `case-count` and `case-hero-pan` are distinct.
  - `activeTweens`, `gsapProp` and `motionReady` live in `helpers.ts` from T8 on.
  - `CASES` (T3) mirrors the content files of T2; the unit test checks the content, and `case.spec` checks the rendered pages against `CASES`.
