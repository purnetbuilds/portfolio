import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ABOUT } from '../../src/data/about';

/** Copy-doc text as it reads on the page: escapes undone, bold stripped, spaces collapsed. Line breaks kept: matches are anchored to them. */
const plain = (s: string) =>
  s
    .split('\n')
    .map((l) => l.replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1').replace(/\*\*/g, '').replace(/[^\S\n]+/g, ' ').trim())
    .join('\n');
const doc = plain(readFileSync(new URL('../../docs/copy/2026-11-28-about-copy.md', import.meta.url), 'utf8'));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when `s` is a whole line, bullet or `|`-separated field: boundary-anchored, never a fragment of a longer sentence. */
const hasField = (s: string) => new RegExp(`(^|\\n|\\* |- | \\| )${escapeRe(s)}(?= \\| |[ ]*(\\n|$))`).test(doc);
const section = (name: string) => doc.split(new RegExp(`^# ${escapeRe(name)}$`, 'm'))[1]?.split(/^# /m)[0] ?? '';
const inSection = (name: string, s: string) =>
  new RegExp(`(^|\\n|- | \\| )${escapeRe(s)}(?= \\| |[ ]*(\\n|$))`).test(section(name));

describe('about copy fidelity', () => {
  it('intro heading, steps and actions match the doc', () => {
    expect(inSection('About', `${ABOUT.heading} ${ABOUT.wave}`)).toBe(true);
    expect(ABOUT.steps).toHaveLength(3);
    ABOUT.steps.forEach((s, i) => {
      expect(s.n).toBe(`0${i + 1}`);
      expect(inSection('About', `${s.lead}${s.strong}${s.tail}`), s.strong).toBe(true);
      expect(s.lead.trim().length + s.tail.trim().length).toBeGreaterThan(0);
    });
    expect(inSection('About', ABOUT.actions.message)).toBe(true);
    expect(inSection('About', ABOUT.actions.cv)).toBe(true);
    expect(inSection('About', `${ABOUT.location.label} ${ABOUT.location.value}`)).toBe(true);
  });

  it('steps keep the doc order', () => {
    const lines = ABOUT.steps.map((s) => `${s.lead}${s.strong}${s.tail}`);
    const idx = lines.map((l) => section('About').indexOf(l));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });

  it('principles section matches the doc', () => {
    const p = ABOUT.principles;
    expect(inSection('How I think', `${p.titleLead}${p.titleAccent}`)).toBe(true);
    expect(p.titleAccent).toBe('ship.');
    expect(inSection('How I think', p.intro)).toBe(true);
    expect(p.items).toHaveLength(6);
    for (const it of p.items) {
      expect(inSection('How I think', `${it.label} | ${it.title} | ${it.line}`), it.title).toBe(true);
    }
    expect(p.items.map((i) => i.label.slice(0, 2))).toEqual(['01', '02', '03', '04', '05', '06']);
  });

  it('tools section matches the doc', () => {
    const t = ABOUT.tools;
    expect(inSection('Tools', `${t.titleLead}${t.titleAccent}`)).toBe(true);
    expect(t.titleAccent).toBe('shipping.');
    expect(inSection('Tools', t.intro)).toBe(true);
    expect(t.items.map((i) => i.name)).toEqual(['Figma', 'Claude', 'Framer', 'ChatGPT', 'GitHub', 'Vercel']);
    for (const it of t.items) expect(inSection('Tools', `${it.name} | ${it.line}`), it.name).toBe(true);
  });

  it('fidelity matcher rejects fragments', () => {
    expect(hasField('Architecture before screens.')).toBe(false);
    expect(hasField('Systems thinking')).toBe(true);
  });

  it('seo copy matches the spec', () => {
    expect(ABOUT.seo.title).toBe('About — Purnet Moirangthem');
    expect(ABOUT.seo.description).toBe('Product designer in Bangalore. From account management to product design: systems thinking, AI-assisted breadth, build-ready design.');
  });
});
