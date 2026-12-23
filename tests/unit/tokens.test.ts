import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
const tokens = Object.fromEntries(
  [...css.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g)].map((m) => [m[1], m[2]]),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('tokens', () => {
  it('defines every spec color', () => {
    for (const name of ['bg', 'ink', 'ink-muted', 'line', 'accent', 'tile-butter', 'tile-peach', 'tile-blush', 'tile-sand', 'build-card', 'stage-powder', 'stage-apricot', 'stage-lemongrass', 'stage-lilac', 'pixel-frost']) {
      expect(tokens[name], name).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it('contains no lime', () => {
    expect(css.toUpperCase()).not.toContain('#D4FF32');
  });

  it.each(['bg', 'tile-butter', 'tile-peach', 'tile-blush', 'tile-sand'])('ink on %s meets AA body', (bg) => {
    expect(contrast(tokens.ink, tokens[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['ink-muted', 'accent'])('%s on bg meets AA body', (fg) => {
    expect(contrast(tokens[fg], tokens.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['ink', 'ink-muted'])('%s on surface (case-study cards) meets AA body', (fg) => {
    expect(contrast(tokens[fg], tokens.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('ink on the white build card meets AA body', () => {
    expect(contrast(tokens.ink, tokens['build-card'])).toBeGreaterThanOrEqual(4.5);
  });

  it('uses the approved build stage colours (contrast with each product, never match it)', () => {
    expect(tokens['build-card']).toBe('#FFFFFF');
    expect(tokens['stage-powder']).toBe('#CFE2F1');
    expect(tokens['stage-apricot']).toBe('#F6DFC8');
    expect(tokens['stage-lemongrass']).toBe('#E3EFB2');
    expect(tokens['pixel-frost']).toBe('#D4DAED');
  });

  it('error text colour meets AA on bg', () => {
    expect(contrast(tokens.error, tokens.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('BuildCard never sets white or ink-muted text', () => {
    const card = readFileSync(new URL('../../src/components/BuildCard.astro', import.meta.url), 'utf8');
    expect(card).not.toMatch(/#fff\b|#ffffff|color:\s*white/i);
    expect(card).not.toContain('--ink-muted');
    expect(card).toContain('color: var(--ink)');
  });
});
