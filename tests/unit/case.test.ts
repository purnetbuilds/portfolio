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

  it('still accepts before on beforeAfter and video on motion, and an absolute public video path', () => {
    const r = withChange((d) => {
      d.hero.video = '/video/demo/hero.mp4' as unknown as null;
      d.decisions[0].visual = { ...visual, type: 'beforeAfter', before: { src: 'old.png', alt: 'The old spreadsheet workflow' } } as typeof visual;
      d.decisions[1].visual = { ...visual, type: 'motion', video: '/video/demo/flow.mp4' } as typeof visual;
    });
    expect(r.success).toBe(true);
  });

  it.each([
    ['beforeAfter without before', (d: Draft) => { d.decisions[0].visual.type = 'beforeAfter'; }],
    ['motion without video', (d: Draft) => { d.decisions[0].visual.type = 'motion'; }],
    ['callouts on a diagram', (d: Draft) => { Object.assign(d.decisions[0].visual, { type: 'diagram', callouts: [{ x: 10, y: 10, text: 'Note' }] }); }],
    ['a callout outside 0–100%', (d: Draft) => { Object.assign(d.decisions[0].visual, { callouts: [{ x: 120, y: 10, text: 'Note' }] }); }],
    ['a video path outside public/', (d: Draft) => { d.hero.video = 'clip.mp4' as unknown as null; }],
    ['before on a screen visual', (d: Draft) => { Object.assign(d.decisions[0].visual, { before: { src: 'old.png', alt: 'The old spreadsheet workflow' } }); }],
    ['video on a screen visual', (d: Draft) => { Object.assign(d.decisions[0].visual, { video: '/video/demo/flow.mp4' }); }],
    ['video on a diagram visual', (d: Draft) => { Object.assign(d.decisions[0].visual, { type: 'diagram', video: '/video/demo/flow.mp4' }); }],
    ['a protocol-relative video path (//host/x.mp4)', (d: Draft) => { d.hero.video = '//host/x.mp4' as unknown as null; }],
    ['a video path that climbs out (/../x.mp4)', (d: Draft) => { d.hero.video = '/../x.mp4' as unknown as null; }],
    ['a video path with .. in the middle', (d: Draft) => { d.hero.video = '/video/../secret/x.mp4' as unknown as null; }],
    ['fewer than 3 decisions', (d: Draft) => { d.decisions.pop(); }],
    ['more than 3 outcomes', (d: Draft) => { d.outcome.push({ label: 'Fourth', meaning: 'Meaning.' }); }],
    ['an unknown tile colour', (d: Draft) => { d.tile = 'lime'; }],
    ['short alt text', (d: Draft) => { d.hero.imageAlt = 'Hero'; }],
    ['an unknown field', (d: Draft & Record<string, unknown>) => { d.subtitle = 'Not in the schema'; }],
  ])('rejects %s', (_name, change) => {
    expect(withChange(change as (d: Draft & Record<string, unknown>) => void).success).toBe(false);
  });
});
