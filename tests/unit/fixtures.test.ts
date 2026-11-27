import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { CASES } from '../e2e/cases';

// tests/e2e/cases.ts is an inline mirror of the content files (Playwright cannot import the collection).
// This test fails if the mirror drifts from the frontmatter.
const dir = new URL('../../src/content/work/', import.meta.url);

interface Fm {
  slug: string;
  order: number;
  title: string;
  answer: string;
  chips: string[];
  decisions: { label: string }[];
  outcome: { value?: number; prefix?: string; suffix?: string; label: string }[];
}
const entries: Fm[] = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => parse(readFileSync(new URL(f, dir), 'utf8').match(/^---\n([\s\S]*?)\n---\s*$/)![1]) as Fm)
  .sort((a, b) => a.order - b.order);

describe('tests/e2e/cases.ts fixture', () => {
  it('covers the same case studies as the content files, in homepage order', () => {
    expect(CASES.map((c) => c.slug)).toEqual(entries.map((e) => e.slug));
  });

  for (const c of CASES) {
    const e = entries.find((x) => x.slug === c.slug)!;
    describe(c.slug, () => {
      it('title, answer and chips match', () => {
        expect(c.title).toBe(e.title);
        expect(c.answer).toBe(e.answer);
        expect(c.chips).toEqual(e.chips);
      });

      it('index labels follow Summary, Problem, decisions, Outcome', () => {
        expect(c.index).toEqual(['Summary', 'Problem', ...e.decisions.map((d) => d.label), 'Outcome']);
        // ids are derived (summary, problem, decision-n, outcome): the count must agree too.
        expect(c.index.length).toBe(e.decisions.length + 3);
      });

      it('outcome cards: big text and numeric value match', () => {
        expect(c.outcomes.length).toBe(e.outcome.length);
        c.outcomes.forEach((o, i) => {
          const src = e.outcome[i];
          if (src.value !== undefined) {
            expect(o.value).toBe(src.value);
            expect(o.big).toBe(`${src.prefix ?? ''}${src.value}${src.suffix ?? ''}`);
          } else {
            expect(o.value).toBeUndefined();
            expect(o.big).toBe(src.label);
          }
        });
      });

      it('next points at the following case study, wrapping', () => {
        const next = entries[(entries.indexOf(e) + 1) % entries.length];
        expect(c.next).toEqual({ href: `/work/${next.slug}`, title: next.title });
      });
    });
  }
});
