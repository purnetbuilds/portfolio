# Portfolio v3 — Phase 2: Case-Study Template

**Date:** 2026-11-27
**Branch:** `v3-astro`
**Status:** Approved design, pending implementation plan
**Builds on:** `2026-11-26-portfolio-v3-phase1-design.md` (tokens, motion rules, test setup all carry over)
**Layout reference:** comparison page https://claude.ai/artifact/ShySLtUp3bUviTwzAe6hxo, tab "D · Hybrid"

## Goal

Replace the three legacy case-study pages with one Astro template that a recruiter can skim in under a minute. The product leads the first screen, and the story follows in a fixed, scannable outline. Copy is written separately by the owner, so the template must take new copy without code changes.

## Decisions log

| Topic | Decision |
|---|---|
| Layout | "D · Hybrid": B's product-first hero fills the whole first screen; C's index + claim-led body starts on screen 2 |
| Outline | One shared outline for every case study: Summary → Problem → Decisions → Outcome |
| Copy | Owner-written copy is final and arrived before the build: `docs/copy/2026-11-27-case-study-copy.md` (exported from the owner's Google Doc). Pages ship with it verbatim. Future copy edits change only the content files |
| Decision visuals | One visual per decision, cropped to what matters, with an optional caption and callouts |
| Hero media | Product video if supplied; until then a slow motion pan over the real screenshot |
| Hospital case study | Not built in this phase; tile 04 stays "coming soon" until copy exists |
| Homepage tiles | Entrance plays **once per session**, same as the hero (changed from once per page load) |

## Scope

**In:**
- The case-study template and its components.
- The content schema.
- The Auto QA, Employee Experience and WiseWay pages on the template, with current copy.
- The tile → hero view transition.
- The URL migration, with old `.html` links redirecting.
- Homepage tile links switched to the new URLs.
- The once-per-session tile entrance.
- Tests.

**Out:**
- Writing or rewording copy. The owner's copy is used verbatim.
- The Hospital case-study page.
- Product videos. The schema supports them, but none are supplied yet.
- About, Contact, Build Lab and 404 pages (Phase 3).
- The swap to `main` (Phase 4).

## Page structure

**Screen 1: hero** (`min-height: 100svh` minus nav; never taller than its content needs on short screens)
- Background: the project's tile colour (`--tile-butter` / `--tile-peach` / `--tile-blush` / `--tile-sand`).
- Left column:
  - eyebrow label (e.g. "Case study · Enterprise SaaS")
  - title (Instrument Sans 600, large)
  - one-line answer (problem + what I did, in one sentence)
  - chips (role, company, year), then the scope tags
- Right column: the hero media, rising from the bottom edge.
  - Video, if one is supplied: `<video muted autoplay loop playsinline>` with a poster.
  - Otherwise a screenshot in a slow GSAP pan.
- On mobile (<640px) the columns stack, with text first.
- A small "Scroll for the story ↓" cue sits at the bottom.

**Screen 2 onwards: body**
- Left: a sticky index listing Summary, Problem, each Decision (by its short label) and Outcome. It highlights the section in view.
  - On mobile it becomes a horizontal, scrollable chip row that sticks below the nav.
- Centre column (~65ch):
  1. **Summary.** An "In 20 seconds" card with three lines: Problem / What I did / Result. The overview paragraph sits below it.
  2. **Problem.** A heading, 1–3 short paragraphs and an optional visual.
  3. **Decisions.** 3–4 sections. Each has:
     - a bold claim sentence
     - a body of 2–4 sentences
     - one visual
     - an optional "Read the reasoning" fold (native `<details>`)
  4. **Outcome.** 3 cards. Each card has a label and a one-line meaning. Cards with a numeric value show it large and count up on scroll-in; text-only cards show the label large instead.
- End: a "Next project" link to the next case study, in homepage order, wrapping around.

**Decision visual types**

| Type | Use when | Render |
|---|---|---|
| `screen` (default) | The decision shows up in the UI | Cropped image on the tile colour, with optional numbered callouts overlaid as HTML |
| `motion` | The decision is an interaction | Short muted looping video, with a poster |
| `beforeAfter` | The decision replaced an old way of working | Two images side by side, stacked on mobile, labelled Before and After |
| `diagram` | The decision is structural | Image (SVG or PNG) on the paper background |

Every visual has alt text and an optional one-line caption ("what to notice").

## Content model

There is one file per project, `src/content/work/<slug>.md`, made only of frontmatter and validated by an Astro content-collection schema (zod). A missing or invalid field fails the build.

```yaml
slug: auto-qa
order: 1                      # homepage order; drives "Next project"
title: Auto QA
eyebrow: Case study · Enterprise SaaS
answer: "<one sentence>"
tile: butter                  # butter | peach | blush | sand
chips: ["UX Designer", "Kapture CX", "2025"]
scope: ["0-to-1 Product Design", "Human-in-the-Loop AI", "Enterprise SaaS"]
overview: "<Summary paragraph>"
hero:
  image: ../../assets/work/auto-qa/hero.png   # required (poster / fallback)
  imageAlt: "<alt>"
  video: null                 # optional path under public/ to an mp4
summary: { problem: "...", did: "...", result: "..." }
problem:
  body: ["<paragraph>", "..."]
  visual: null                # optional, same shape as a decision visual
decisions:
  - label: Scorecards         # short label for the index
    claim: "<bold sentence>"
    body: ["<paragraph>"]
    visual:
      type: screen            # screen | motion | beforeAfter | diagram
      src: ../../assets/work/auto-qa/scorecard.png
      alt: "<alt>"
      caption: "<optional>"
      callouts: [{ x: 32, y: 40, text: "<optional>" }]   # % positions, screen type only
      before: null            # beforeAfter only: { src, alt }
      video: null             # motion only: path under public/
    reasoning: ["<optional paragraph>"]
outcome:
  - { value: 100, prefix: "", suffix: "%", label: "workflow adoption", meaning: "<rest of bullet>" }
  - { label: "Trusted human-in-the-loop AI", meaning: "<rest of bullet>" }   # text-only card, no count-up
```

`reasoning`, `problem.visual`, `hero.video`, `callouts`, `before` and the visual `video` are all optional.

The homepage tile data (`src/data/projects.ts`) stays the source for tiles. It must agree with the content files on title, order and tile colour, and a unit test enforces that.

## Copy source and mapping

The copy source is `docs/copy/2026-11-27-case-study-copy.md`. For each project it has:
- a title line
- Role | Scope | Year
- Summary, Problem, Decisions (bold title: sentence) and Outcome bullets
- a separate section with the Hero one-liner and the "In 20 seconds" card

Use the wording **verbatim**. Don't trim, reword or add claims or numbers. Typographic fixes only: un-escape `\~` → `~`, and strip Markdown bold.

| Copy | → Field |
|---|---|
| Title line (e.g. "Auto QA — Kapture CX") | `title` = the product name before the dash. The company goes into the chips |
| Role / Year | `chips`: role, company, year |
| Scope | `scope`: list of tags shown under the chips (new field) |
| Hero one-liner | `answer` |
| "In 20 seconds" Problem / What I did / Result | `summary.problem` / `summary.did` / `summary.result` |
| Summary paragraph | `overview` (new field), shown as a lead paragraph directly under the 20-second card |
| Problem paragraph | `problem.body` (one paragraph) |
| Each Decisions bullet | `decisions[]`: the bold title becomes both `label` (index) and `claim`, and the sentence becomes `body`. No `reasoning` (none supplied), so no folds render |
| Each Outcome bullet | `outcome[]`. If the bold part starts with a number ("~25% boost in team efficiency", "100% workflow adoption", "100% WCAG AA…"), use `prefix`/`value`/`suffix` + `label`, and the rest becomes `meaning`. Otherwise it's a text-only card: the bold part becomes `label`, the rest becomes `meaning`, and there's no `value` and no count-up |
| Screenshots | Not in the copy. Assign existing screens (`public/assets/QA-opt`, `EX-opt`, `Wiseway`) to the decision each best supports, plus one hero image per project (default: the homepage tile image) |

Homepage order stays Auto QA → Employee Experience → WiseWay, even though the doc lists EX first.

## URLs

- Pages are generated from the content collection at `/work/<slug>/`. Astro builds directory-style output, so `/work/auto-qa` is served.
- The legacy `public/work/*.html` files are deleted. On Vercel, `cleanUrls: true` already 308-redirects `/work/auto-qa.html` → `/work/auto-qa`, so shared links keep working.
- Homepage tile `href`s change to `/work/<slug>` (no `.html`).
- Case-study pages use the new Base layout and Nav, which removes their dead `#about`/`#tools` anchors.
- The legacy Build Lab pages still link to `../work/*.html`. Those links keep working through the redirect.
- `scripts/check-urls.sh` already checks both forms. It is extended to assert that a `.html` request ends at a 200 on the clean URL.

## Motion

All motion follows the Phase 1 motion rules (single owner per property, `init → destroy`, transform/opacity only, visible without JS, reduced motion, coarse pointer) and the existing `src/motion` orchestrator.

| Moment | Behaviour | Reduced motion |
|---|---|---|
| Hero entrance | Title rises, chips slide in, media rises from below (~0.9s), once per page load | Instant |
| Hero media (no video) | Slow vertical pan over the screenshot, looping, about 12s each way | Static |
| Hero video | Autoplays muted; paused when off-screen | Poster only, no autoplay |
| Index | Active item follows the section in view (ScrollTrigger); click scrolls smoothly | Instant jump |
| Decision visuals | Rise 24px + fade in on scroll-in | Visible, no animation |
| Callouts | Numbered dots pop in after their visual | Visible |
| Outcome values | Count up once on scroll-in (reuses the tile count-up logic) | Final value |
| Tile → hero | Cross-document View Transition: the tile's media and the hero media share `view-transition-name: work-<slug>`, so the tile grows into the hero. Unsupported browsers get the existing fade | Fade only (already disabled under reduced motion) |

The homepage tile entrance changes to once per session (a sessionStorage key like the hero's). On later visits in the session, the tiles render in place with no entrance.

## Code structure (additions)

```
src/content.config.ts                 collection + zod schema
src/content/work/{auto-qa,employee-experience,wiseway}.md
src/assets/work/<slug>/*.png          crops (from public/assets/*-opt and Wiseway)
src/pages/work/[slug].astro           getStaticPaths from the collection
src/components/case/
  CaseHero.astro  CaseIndex.astro  CaseSummary.astro
  CaseSection.astro  DecisionVisual.astro  Callouts.astro
  OutcomeStats.astro  NextProject.astro
src/motion/case-hero.ts  case-index.ts  case-reveal.ts
```

Each component takes its data through props. Motion modules target `data-motion` attributes and are registered in `src/motion/index.ts`. The case-study modules no-op on pages without their elements.

## Testing & acceptance

- **Unit (Vitest):**
  - The schema accepts the three content files.
  - `projects.ts` and the content files agree on title, order and tile.
  - The "Next project" order wraps.
  - Copy fidelity: for each project, the one-liner, 20-second card, overview, problem, decision titles and sentences, and outcome text appear verbatim in `docs/copy/2026-11-27-case-study-copy.md` (after un-escaping).
- **E2E (Playwright), per case study:**
  - Loads with zero console errors.
  - The hero shows the title and media.
  - The index lists every section, and clicking an item scrolls to it.
  - The active index item changes on scroll.
  - Each `<details>` opens.
  - Each outcome value ends at its stated number.
  - "Next project" links correctly.
  - No-JS: all content is visible.
  - With reduced motion, no active GSAP tween remains after load.
  - Homepage tiles link to `/work/<slug>`.
  - The tile entrance does not replay on a second visit in the same session.
  - Assertions must prove the behaviour happens, not only that a static page satisfies them. The Phase 1 lesson applies: use `gsap.getProperty` or before/after comparisons for motion.
- **Deployed preview:**
  - `check-urls.sh` passes, including the `.html` → clean redirects.
  - Lighthouse (mobile) on one case study: Performance, Accessibility and Best Practices each ≥ 90, and CLS < 0.1.
- **Manual:**
  - The tile → hero transition in Chrome and Safari.
  - Mobile layout at 390px (stacked hero, chip index).
  - Keyboard: the index, the folds and "Next project" are all reachable, with a visible focus ring.

## Open items (resolved during build, not blocking)

- Exact image crops per decision. The implementer proposes them from the existing screens, and the owner can swap them later in the content files.
- Hero screenshot choice per project. Default: the screen already used on the homepage tile.
- The owner may later supply product videos. These drop into `hero.video` or a `motion` visual with no code change.
