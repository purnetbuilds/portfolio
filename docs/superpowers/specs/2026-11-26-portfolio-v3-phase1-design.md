# Portfolio v3 — Phase 1: Foundation & Homepage

**Date:** 2026-11-26
**Branch:** `v3-astro`
**Status:** Approved 2026-11-27. Plan: `docs/superpowers/plans/2026-11-27-portfolio-v3-phase1.md`

## Goal

Rebuild the portfolio so recruiters and hiring managers grasp who Purnet is and see the work within ~5 seconds. The current site is text-heavy, shows one project per viewport, and its motion is minimal. v3 is visual-first, warm, and expressively interactive.

**Positioning:** Senior product designer who ships — systems thinking and craft, backed by code-literate prototyping (Claude Code, Framer, GitHub, Vercel). Niche: agentic AI platforms and enterprise SaaS. Not positioned as a design lead.

**Design source of truth:** Figma file `Portfolio-v3` (key `2OXvMQoGyQwuQHhU1CAQo7`), page *Wireframes*, frame `231:2` "Portfolio — Product design". Reference boards on page *Reference*.

## Decisions log

| Topic | Decision |
|---|---|
| Target role | Senior PD (IC) + design-engineer blend |
| Case-study format | Skim-first, depth on demand (Phase 2) |
| Homepage first fold | Work-first, 2×2 bento grid |
| Aesthetic | Light + warm, per Figma wireframe. Dark/lime rejected as generic |
| Grid | Equal 2×2 (per wireframe), not asymmetric 60/40 |
| Motion | Expressive |
| Stack | Astro + GSAP, static output on Vercel |
| 4th tile | Healthcare website redesign as a non-link "case study coming soon" card, no metric chip (Behance page is UI-only; rebuild as a case study in Phase 2) |
| Build Lab | Becomes "Between the Builds" horizontal strip on homepage |

## Phase plan (context)

1. **Foundation + homepage** — this spec.
2. Case-study template + rewrite of Auto QA, Employee Experience, WiseWay, plus a new Hospital Website Redesign case study (activates tile 04).
3. About, Contact, Build Lab pages, 404.
4. Launch: performance/a11y pass, OG images, swap `v3-astro` → `main`.

Each phase gets its own spec → plan → build cycle.

## Scope

**In:** Astro project scaffold, design tokens, base layout, nav, hero, work grid, Between the Builds strip, contact CTA, footer, full homepage motion system, carried-over legacy pages, tests.

**Out:** New case-study pages, About page, restyled Contact/Build Lab pages, tile→case-study morph transition (needs Phase 2 pages), OG image regeneration, swap to `main`.

## Rollout

- Astro project lives in the existing repo on branch `v3-astro`. Current static site stays live on `main` until Phase 4.
- Every push to `v3-astro` produces a Vercel preview URL for review.
- URLs are preserved: `/work/auto-qa`, `/work/employee-experience`, `/work/wiseway`, `/build-lab/*`, `/contact`, `/assets/Purnet_Resume.pdf`. Shared LinkedIn/CV links must keep working.
- Legacy pages (case studies, Build Lab pages, contact, 404) are copied into `public/` unchanged so every link resolves from day one. Phases 2–3 replace them.
- Existing `vercel.json` headers (incl. CV `Content-Disposition`) are carried over and verified.
- Commits use author email `subs.purnet@gmail.com` (other emails get blocked by Vercel).

## Visual system

### Color tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F4F3EF` | Page background (warm off-white) |
| `--ink` | `#1B1B1A` | Primary text |
| `--ink-muted` | `#6E6C66` | Secondary text, labels |
| `--line` | `#E3E1DA` | Dividers, chip borders |
| `--accent` | `#5E7357` | Deep sage: links, focus rings, name underline |
| `--tile-butter` | `#F2E7B6` | Auto QA tile |
| `--tile-peach` | `#F2D6C9` | Employee Experience tile |
| `--tile-blush` | `#F0D3DD` | WiseWay tile |
| `--tile-sand` | `#F1DFC3` | Healthcare tile |
| `--build-sage` | `#5E7357` | Between the Builds card |
| `--build-plum` | `#5B3A5E` | Between the Builds card |
| `--build-orange` | `#C8582C` | Between the Builds card |

No lime. Text on every tile and build card must meet WCAG AA contrast (4.5:1 body, 3:1 large text); white text on build cards.

### Typography

| Role | Font | Size (desktop) |
|---|---|---|
| Hero name | Instrument Sans, 600 | 44px |
| Hero pitch | Instrument Sans, 400 | 26px, line-height 1.35 |
| Impact word(s) | Instrument Serif Italic | inherits pitch size; 1–2 words max, hero only |
| Tile title | Instrument Sans, 500 | 22px |
| Body | Instrument Sans, 400 | 16px |
| Labels, chips, tags, counters | Geist Mono, 500, uppercase where wireframe shows it | 11px |

Fonts self-hosted (woff2, `font-display: swap`), subset to Latin.

### Shape & spacing

- 8px spacing grid. Content max width 1280px, 80px side gutters on desktop, 20px on mobile.
- Tiles: 24px radius, no border, colored fill.
- Chips/pills: fully rounded, 1px `--line` border.
- Breakpoints: ≥1024 desktop (2×2), 640–1023 tablet (2×2, tighter), <640 mobile (1 column).

## Homepage structure

1. **Nav** — `PM.` wordmark left; Work, About, Resume ↗, Contact right. Hides on scroll down, shows on scroll up. Mobile: menu button → full-screen menu. About is hidden until Phase 3 ships the About page (the legacy about section lives inside the old homepage, which v3 replaces).
2. **Hero**
   - "Purnet Moirangthem" with sage underline.
   - Pitch: "a product designer, systems architect, and orchestrator passionate about building intuitive AI platforms that make complex work feel *effortless*" — inline icons as in wireframe; *effortless* in Instrument Serif Italic.
   - Pills: "UI/UX Designer @ Kapture CX", "Systems Prototyper".
3. **Selected work** — header row "SELECTED WORK" left, "01 — 04" right. 2×2 grid:

   | # | Title | Chip | Media | Tags | Link |
   |---|---|---|---|---|---|
   | 01 | Auto QA | 100% WORKFLOW ADOPTION | Dashboard screen (`assets/QA-opt`) | Enterprise SaaS · Human-in-the-loop | `/work/auto-qa` |
   | 02 | Employee Experience | ~25% TEAM EFFICIENCY | Workspace screen (`assets/EX-opt`) | Autonomous Workflows · LLM Architecture · Multi-persona | `/work/employee-experience` |
   | 03 | WiseWay | ACADEMIC CASE STUDY | Phone mockup (`assets/Wiseway`) | Mobile UX · Senior-focused · Cognitive ease | `/work/wiseway` |
   | 04 | Website Redesign | — (no chip; 18% figure dropped until a case study backs it) | Hospital site screen (from Figma) | Complex IA · Cross-Platform UX | No link: "Case study coming soon" card (decided 2026-11-27; full case study moves to Phase 2) |

   Tile anatomy: colored media panel (chip top-left, screen centered) → title + ↗ arrow → tag row.
4. **Between the Builds** — section label + one-line intro. Horizontal strip of cards: Calora, PCA, SpendSmart (app visual, one-line description, "Live ↗" label, links to `/build-lab/<app>`), plus a "How I build" card (Claude Code → Figma → GitHub → Vercel) that is informational and not a link. Cards use the bold build colors.
5. **Contact CTA** — "Good design starts with a good conversation." / "Have a thoughtful problem in mind? I'd love to hear about it." / "Let's talk ↗" → `/contact`.
6. **Footer** — © 2026 Purnet Moirangthem · "Made with care. Always a work in progress." · Email ↗ · LinkedIn ↗. Oversized faint "Purnet" wordmark behind.

All tile and card content is defined in `src/data/projects.ts` and `src/data/builds.ts`, not hard-coded in markup.

## Motion system

All motion uses GSAP (core + ScrollTrigger + Draggable + InertiaPlugin). Values below are starting points to tune in review.

| Moment | Behavior |
|---|---|
| Hero entrance (once per session, ~1.2s) | Name letters rise with stagger → underline draws left→right → pitch lines fade up → icons pop with slight overshoot → pills slide in |
| Hero idle | Icons wobble on hover; *effortless* gets a soft shimmer on hover (cursor drift removed 2026-11-28, see note) |
| Tiles on scroll | Rise 24px + fade in, staggered 80ms |
| Tile hover | Lift + 2–3° tilt toward cursor; inner screen pans to reveal more UI; chip number counts up; arrow ↗ rotates to → |
| Tile click | Normal fade navigation in Phase 1 (morph-to-hero arrives in Phase 2) |
| Between the Builds | Draggable with inertia, spring settle; wheel/trackpad scrolls horizontally; cards tilt slightly with velocity |
| Footer | Wordmark shifts slowly with cursor (parallax); "Let's talk ↗" magnetic hover |
| Nav | Hide/show on scroll direction |

> **Note (2026-11-28):** Hero icon cursor drift was removed at the owner's request. Wobble on hover and the *effortless* shimmer are kept. Drift no longer appears in the reduced-motion rule below.

### Motion rules

1. **Single owner:** each property on each element is animated by exactly one system (GSAP). CSS transitions only for color/border/background changes on interactive states.
2. **Cleanup:** every motion module exports `init()` returning a `destroy()`; all tweens, ScrollTriggers, Draggables and listeners are killed on page leave. No stacking.
3. **Compositor-only:** animate `transform` and `opacity` only.
4. **Progressive enhancement:** content is fully visible without JS. Entrance states are applied by JS just before animating, so a GSAP failure leaves a static, usable page.
5. **`prefers-reduced-motion: reduce`:** no tilt, parallax, inertia, count-up or letter stagger; entrances become instant or a ≤200ms opacity fade. Strip still scrollable natively.
6. **Touch / coarse pointer:** no cursor-driven effects; tile hover state plays once when the tile scrolls into view; drag still works.

## Code structure

```
src/
  styles/tokens.css          CSS custom properties (color, type, spacing, radius)
  styles/global.css          reset, base typography, utilities
  layouts/Base.astro         <head>, fonts, meta, Nav, Footer, view transitions
  components/
    Nav.astro
    Hero.astro
    WorkGrid.astro
    WorkTile.astro
    BuildsStrip.astro
    BuildCard.astro
    ContactCta.astro
    Footer.astro
  motion/
    index.ts                 registers plugins, runs inits, handles reduced-motion + cleanup
    hero.ts
    tiles.ts
    builds-drag.ts
    magnetic.ts
    footer.ts
    nav.ts
  data/
    projects.ts
    builds.ts
  pages/index.astro
public/
  assets/                    images, CV (paths preserved)
  work/*.html                legacy case studies (temporary)
  build-lab/*.html           legacy Build Lab pages (temporary)
  contact.html, 404.html     legacy (temporary)
```

Each component has one job and receives content via props. Each motion module targets elements by `data-motion="…"` attributes, not class names, so styling changes don't break motion.

## Testing & acceptance

- **Playwright smoke tests:**
  - Homepage loads with zero console errors.
  - Each of the 4 tiles and 4 build cards links to the expected URL.
  - Legacy URLs (`/work/auto-qa`, `/build-lab/calora`, `/contact`, CV PDF) return 200.
  - Builds strip scrolls horizontally.
  - With reduced motion emulated, no element has a running GSAP tween after load.
- **Lighthouse (mobile):** Performance ≥ 90, Accessibility ≥ 90, Best Practices ≥ 90.
- **Manual:** Chrome + Safari desktop, iOS Safari / Android Chrome at 390px width; keyboard-only navigation reaches every link with a visible focus ring.
- **Layout stability:** all images have explicit width/height; CLS < 0.1.
- **Review:** user approves the homepage on the Vercel preview URL before Phase 2 begins.

## Open items (resolved during build, not blocking)

- Exact inline hero icons: reuse the wireframe's set or draw custom.
- Hospital screen asset: export from Figma at 2×.
- "How I build" card visual treatment.
- Final tuning of motion durations/easing after first preview.
