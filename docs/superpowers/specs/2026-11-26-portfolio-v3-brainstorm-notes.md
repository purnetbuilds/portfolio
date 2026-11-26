# Portfolio v3 — Brainstorm Notes

**Date:** 2026-11-26
**Companion to:** `2026-11-26-portfolio-v3-phase1-design.md` (the spec holds the decisions; this file holds the reasoning and inputs behind them)

## Why revamp

- Current site (v2) is text-heavy: ~3,500–4,000 words per case study, long homepage blurbs, skills grid.
- Homepage shows one project per viewport; recruiters must scroll to see more. Felt "boring and not dynamic enough".
- Motion is minimal and subtle; misses chances to be fun and interactive.
- Goal: more recruiter eyeballs; read as senior and visually strong within ~5 seconds.

## Decisions and rejected options

| Question | Chosen | Rejected (and why) |
|---|---|---|
| Target role | Senior PD (IC) + design-engineer blend | Design lead/manager: too much of a stretch at 4+ years of experience |
| Case-study format | Skim-first, depth on demand | Visual-only short pages: loses credibility with hiring managers. Keep current depth: the core problem |
| Homepage first fold | Work-first, 2×2 bento | Live-product hero; bold statement + reel |
| 4th tile | Healthcare website redesign | Build Lab tile: moved to its own "Between the Builds" strip instead. About/contact tile |
| Aesthetic | Light + warm (Figma wireframe) | Dark slate `#0D0E12` + lime `#D4FF32`: user has seen it on many sites; reads as generic "AI slop". Hybrid light/dark: hard to keep coherent |
| Grid | Equal 2×2 (wireframe) | Asymmetric 60/40 masonry (Gemini plan): user prefers the wireframe |
| Motion | Expressive | Subtle (too close to v2), minimal |
| Stack | Astro + GSAP | Next.js + Motion: heavier than a portfolio needs. Plain HTML + GSAP: copy-paste across pages (caused the v2 gallery bug to need 3× fixes) |
| Healthcare case study | Hold; tile links to live site | Full case study; short visual page |

Lesson behind the "no dark/lime" call: the warmth of the wireframe is what differentiates the site; boldness should come from motion and media, not a trendy palette.

## Input 1: Figma file `Portfolio-v3` (key `2OXvMQoGyQwuQHhU1CAQo7`)

**Wireframes page, frame `231:2`:** light warm off-white; Carolyn Lee–style hero (name + sage underline, pitch with inline emoji/icons, role pills); 2×2 grid with pastel tiles (butter, peach, blush, sand), metric chip top-left, title + ↗, tag chips; calm contact block; simple footer.

**Case study page:** 8 slides (01–08) plus "Auto QA · Premium product tour" (`57:2`), a dark, lime-accented re-skin of the Auto QA dashboard. Strongest visual in the file; parked with the dark direction, but worth revisiting as a case-study hero idea in Phase 2 (re-skinned product visuals instead of raw enterprise screenshots).

**Reference page:**
- Hero: Carolyn Lee portfolio (friendly name/pitch/pills); a founders talent network (big serif headline, portrait cards).
- Cards: Givingli bento footer; SuperKalam/Livespace "boarding pass" project cards.
- Projects / case studies: Frontify × Brenntag, Crescent × Telra, Diffblue × Goldman Sachs (big outcome headline, large stat numbers, sticky TOC + metadata sidebar), Intercom Fin (product UI with scroll-linked feature list), Designer Fund "AI in Design" (bold editorial case-study header). These inform the Phase 2 skim-first template.
- Tabs/menu: Collins (dark full-screen menu with story cards).
- Footer: Mako (giant "Get in Touch" over red gradient), Jitter (warm gradient footer), Cluster (oversized faded wordmark; adopted for the v3 footer).
- Animation: one screen recording (not reviewed in detail).
- Empty sections: About, Typography, Layouts.

## Input 2: Earlier Gemini strategy doc ("Portfolio v3: Core Strategy & Design System")

- **Persona:** "The Orchestrator": strategic product designer and UX architect for agentic AI, complex SaaS orchestration, enterprise systems. Kept as niche framing.
- **"5-second showcase":** visual-first; native UI motion, spatial physics, interactive states; no generative AI video/art. Kept.
- **Visual direction:** dark `#0D0E12` + lime `#D4FF32`, brutalist 80pt+ headlines with −3 to −4% tracking, italic serif impact words, 11pt mono labels. Rejected palette and brutalist scale; kept italic serif accent (hero only) and mono labels.
- **Hero copy idea:** "Orchestrating agentic AI and enterprise SaaS." + ROI sub-headline. Replaced by the friendlier wireframe pitch.
- **Bento:** asymmetric 60/40, 24px radius, 1px frames, rich hover; big number + micro label ("100% / WORKFLOW ADOPTION"). Kept radius, hover richness and number+label lockups; dropped asymmetry and frames.
- **Projects listed:** Agentic AI platforms (~25% team efficiency), Auto QA & Post Call Analysis (100% workflow adoption), Centralized Design System (30% faster handoff; swapped out for WiseWay), Healthcare provider platforms (~18%, refined to drop-off reduction).
- **"Between the Builds" playground:** horizontal-scroll strip of code-literate prototypes (Claude Code, Framer, GitHub, Vercel), bold gradient cards. Kept; colors adapted to the light theme (sage, plum, burnt orange).

## Parked items

- v2 case-study "Time Machine Stack" gallery jitter: parked; v3 replaces those pages.
- Dark "premium product tour" visual: revisit in Phase 2 as a possible case-study hero treatment.
- Design System project (30% faster handoff): possible future case study.
