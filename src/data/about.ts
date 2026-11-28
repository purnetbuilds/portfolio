import figma from '../assets/about/tools/figma.svg';
import claude from '../assets/about/tools/claude.svg';
import framer from '../assets/about/tools/framer.svg';
import chatgpt from '../assets/about/tools/chatgpt-icon.svg';
import type { ImageMetadata } from 'astro';

/** Copy is verbatim from docs/copy/2026-11-28-about-copy.md (a unit test enforces it). */
export interface Step { n: string; lead: string; strong: string; tail: string }
export interface Principle { label: string; title: string; line: string }
export interface Tool { name: string; line: string; logo: ImageMetadata | 'github' | 'vercel' }

export const ABOUT = {
  seo: {
    title: 'About — Purnet Moirangthem',
    description: 'Product designer in Bangalore. From account management to product design: systems thinking, AI-assisted breadth, build-ready design.',
  },
  eyebrow: 'About',
  heading: "Hi, I'm Purnet",
  wave: '👋',
  steps: [
    { n: '01', lead: 'I started in ', strong: 'account management', tail: ', understanding how businesses and customers think.' },
    { n: '02', lead: 'Moved into ', strong: 'product design', tail: ' to build systems that scale.' },
    { n: '03', lead: 'Today, I work across ', strong: 'design, edge cases, and engineering constraints', tail: ' — using AI to explore more scenarios and ship with clarity.' },
  ] satisfies Step[],
  actions: { message: 'Send me a message', cv: 'Download CV' },
  location: { label: 'Based in', value: 'Bangalore, India' },
  photoAlt: 'Portrait of Purnet Moirangthem',
  principles: {
    eyebrow: 'How I think',
    titleLead: 'Skills I use to design systems that ',
    titleAccent: 'ship.',
    intro: 'Six heuristics I keep returning to — from first sketch to the Tuesday-morning fire drill after launch.',
    items: [
      { label: '01 — Foundations', title: 'Systems thinking', line: 'Architecture before screens. Think in components, states, and relationships — less rework later.' },
      { label: '02 — Exploration', title: 'AI-assisted breadth', line: 'More scenarios, explored faster. AI as a co-pilot for breadth, not a shortcut for depth.' },
      { label: '03 — Craft', title: 'Build-ready design', line: 'Implementation constraints baked in from the first sketch. No designs that can\'t be built.' },
      { label: '04 — Partnership', title: 'Strategic collaboration', line: 'Balance user needs with business goals. Partnership with PM and Eng — not a handoff.' },
      { label: '05 — Business', title: 'Business-aware design', line: 'Feasibility, metrics, long-term strategy shape every decision — not just the happy path.' },
      { label: '06 — Cadence', title: 'Rapid iteration', line: 'Fast feedback loops. Short cycles. Small bets. Quick refinement over grand reveals.' },
    ] satisfies Principle[],
  },
  tools: {
    eyebrow: 'Tools',
    titleLead: 'From design to validation to ',
    titleAccent: 'shipping.',
    intro: 'From design to validation to shipping — with collaboration at every step.',
    items: [
      { name: 'Figma', line: 'Design systems with variables & components, from token to prototype.', logo: figma },
      { name: 'Claude', line: 'AI-powered ideation & edge-case exploration. Breadth, critique, rewrites.', logo: claude },
      { name: 'Framer', line: 'Web design & responsive shipping. Portfolio + marketing surfaces.', logo: framer },
      { name: 'ChatGPT', line: 'UX writing, microcopy refinement, error-state wording at speed.', logo: chatgpt },
      { name: 'GitHub', line: 'Branches, commits, diffs — version control is part of the process.', logo: 'github' },
      { name: 'Vercel', line: 'Deploy previews and production pushes, straight from the branch.', logo: 'vercel' },
    ] satisfies Tool[],
  },
};
