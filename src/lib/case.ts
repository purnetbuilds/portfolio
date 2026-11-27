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
