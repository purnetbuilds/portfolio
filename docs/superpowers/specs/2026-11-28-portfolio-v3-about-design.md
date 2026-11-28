# Portfolio v3 — About page

**Date:** 2026-11-28
**Branch:** `v3-astro`
**Status:** Approved by owner
**Builds on:** the Phase 1 and Phase 2 specs. Tokens, the Base layout, Nav, Footer, ContactCta, the motion rules and the test lessons all carry over.

## Goal

A new page at `/about`, built in the v3 look as a single flowing page. Copy is reused verbatim from the legacy homepage About, Principles and Tools sections, now held in `docs/copy/2026-11-28-about-copy.md`. The homepage content is unchanged.

## Nav

`src/components/Nav.astro` shows **About** (`/about`) between Work and Resume on every page, on desktop and in the mobile menu. That is, `showAbout` becomes true, or the flag is removed and About is always listed. The nav marks the current page with `aria-current="page"` on `/about`.

## Page structure (`src/pages/about.astro`)

1. **Intro**
   - Two columns on desktop (≥1024): the photo on the left, the text on the right. On tablet and mobile the photo is stacked first.
   - **Photo:** `public/assets/profilepic.png`, copied to `src/assets/about/profile.png` and served through `astro:assets` `<Image>` with explicit dimensions, `object-position: center 55%` and several widths.
     - It sits in a rounded tile (`--radius-tile`) on a pastel background (`--tile-sand`).
     - Alt text: "Portrait of Purnet Moirangthem".
     - A small location chip overlaps the photo's corner: 📍 "Based in" / "Bangalore, India".
   - **Text:**
     - Eyebrow `.label`: "About".
     - H1: "Hi, I'm Purnet 👋". "Purnet" uses the Instrument Serif italic accent. The 👋 is a decorative `span` (`aria-hidden`), and the accessible heading is "Hi, I'm Purnet".
     - The three-step path is an ordered list. Each step has a small mono step label (01 / 02 / 03) and the verbatim sentence, with the key phrase in `<strong>`:
       1. "I started in **account management**, understanding how businesses and customers think."
       2. "Moved into **product design** to build systems that scale."
       3. "Today, I work across **design, edge cases, and engineering constraints** — using AI to explore more scenarios and ship with clarity."

       A thin `--line` connector runs between the step markers.
     - A chips/actions row:
       - "Send me a message": primary pill (ink), linking to `/contact`.
       - "Download CV": outline pill, linking to `SITE.cvPath`, with the `download` attribute.
2. **How I think** (`id="principles"`)
   - Eyebrow: "How I think".
   - H2: "Skills I use to design systems that *ship.*" ("ship." uses the serif italic accent).
   - Intro line: "Six heuristics I keep returning to — from first sketch to the Tuesday-morning fire drill after launch."
   - Six cards in a 3×2 grid on desktop, 2 columns on tablet and 1 on mobile.
     - Each card holds the mono number and label (e.g. "01 — Foundations"), an H3 title and a line.
     - Cards are `--surface` with a `--line` border and `--radius-card`. No icons.
3. **Tools** (`id="tools"`)
   - Eyebrow: "Tools".
   - H2: "From design to validation to *shipping.*"
   - Intro line: "From design to validation to shipping — with collaboration at every step."
   - Six compact tiles in a 3×2 grid on desktop, 2 columns on mobile. Each tile has a 28px logo, an H3 name and a line.
     - Logos for Figma, Claude, Framer and ChatGPT come from `public/assets/Tools/*.svg` (copy them into `src/assets/about/tools/`).
     - GitHub and Vercel use their official single-colour marks as inline SVGs, filled with `currentColor` (ink).
     - Logos are decorative (`alt=""` / `aria-hidden`), because the name is in the H3.
4. **ContactCta** (the shared component, already the ink pill) and the Footer.

All copy comes from a typed `src/data/about.ts` (intro steps, principles and tools), so the page markup holds no hard-coded copy. The copy must match `docs/copy/2026-11-28-about-copy.md` verbatim, with only `**` stripped and `\` escapes undone.

## Motion

- Follows the Phase 1 motion rules: transform and opacity only; `init` returns `destroy`; nothing hidden without JS; under reduced motion everything is instant.
- Add `src/motion/about.ts` and register it in `MODULES`. It no-ops on other pages.
  - The intro text and photo rise in once on load. They are hidden only under `motion-pending`, and the module respects `env.revealed`.
  - Principle cards and tool tiles rise 24px and fade in on scroll, staggered 60ms, once.
  - The 👋 waves once after the entrance: a rotation keyframe of about 0.8s. On a fine pointer it waves again on hover.

## SEO

- Title: "About — Purnet Moirangthem".
- Description: "Product designer in Bangalore. From account management to product design: systems thinking, AI-assisted breadth, build-ready design."
- The canonical URL `/about` has no trailing slash, the same as the other pages.

## Accessibility

- One H1 and an H2 per section.
- The steps are an ordered list.
- Visible focus rings on the chips and buttons.
- Contrast follows the token rules: `--ink-muted` only on `--bg` or `--surface`. The location chip on the photo uses ink on a white chip.
- Decorative emoji and logos are `aria-hidden`.

## Testing

- **Unit.** `tests/unit/about.test.ts` checks every string in `src/data/about.ts` against the copy doc, using boundary-anchored matches (the Phase 2 fidelity-test lesson).
- **E2E.** New file `tests/e2e/about.spec.ts`. Run every check at both viewports unless noted.
  - Nav About link:
    - present on the homepage, a case page and contact;
    - navigates to `/about`;
    - has `aria-current="page"` on `/about`.
  - Content and actions:
    - the H1 accessible name is "Hi, I'm Purnet";
    - 3 steps, 6 principle cards and 6 tool tiles, with titles in order;
    - CTA hrefs (`/contact`, the CV with the `download` attribute).
  - Images:
    - the photo has explicit width and height, and its `naturalWidth` is greater than 0;
    - no tool logo is broken (`naturalWidth` greater than 0, or an inline SVG is present).
  - Layout: principles have 3 columns at 1440 and 1 at 390.
  - Motion:
    - cards end at opacity 1;
    - sample an intermediate state on first view to prove the reveal runs;
    - under reduced motion, no active tweens after load;
    - with no JS, all content is visible.
  - Zero console errors.
- **Deployed preview.**
  - `check-urls.sh` gets `/about` returning 200.
  - Lighthouse on mobile for `/about`: Performance, Accessibility and Best Practices each ≥ 90 (Best Practices excluding the preview-only Vercel toolbar), and CLS < 0.1.
