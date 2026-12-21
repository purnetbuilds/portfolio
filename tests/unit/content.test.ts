import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'astro/zod';
import { describe, expect, it } from 'vitest';
import { workSchema } from '../../src/lib/work-schema';
import { projects } from '../../src/data/projects';

// Vitest cannot import astro:content, so read the frontmatter directly and validate it with the same schema.
// image() is replaced by a path check; the files themselves are checked below.
const dir = new URL('../../src/content/work/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const imagePath = z.string().regex(/^\.\.\/\.\.\/assets\/(tiles|work\/[a-z-]+)\/[a-z-]+\.png$/);
const schema = workSchema(() => imagePath);

function frontmatter(file: string): unknown {
  const m = readFileSync(new URL(file, dir), 'utf8').match(/^---\n([\s\S]*?)\n---\s*$/);
  if (!m) throw new Error(`${file}: expected a frontmatter-only file`);
  return parse(m[1]);
}

const parsed = files.map((file) => ({ file, raw: frontmatter(file), result: schema.safeParse(frontmatter(file)) }));
const entries = parsed.flatMap((p) => (p.result.success ? [{ file: p.file, raw: p.raw, data: p.result.data }] : []));

/** Copy-doc text as it reads on the page: Markdown escapes removed, bold markers stripped, spaces collapsed within each line. Line breaks are kept: matches are anchored to them. */
const plain = (s: string) =>
  s
    .split('\n')
    .map((l) => l.replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1').replace(/\*\*/g, '').replace(/[^\S\n]+/g, ' ').trim())
    .join('\n');
const doc = plain(readFileSync(new URL('../../docs/copy/2026-11-27-case-study-copy.md', import.meta.url), 'utf8'));
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** True when `s` is a whole line, bullet or `|`-separated field of `scope`: it starts at a line, bullet or field start and is followed by the end of the line or a field separator, never by more sentence text. */
const hasField = (scope: string, s: string) => new RegExp(`(^|\\n|\\* | \\| )${escapeRe(s)}(?= \\| |[ ]*(\\n|$))`).test(scope);

// Per-project sections: tab 1 starts at a "<Title> — <company or subtitle>" line, tab 2 at a "### <n>. <Title> — …" line. A section runs to the next such line.
const headLines = doc.split('\n').flatMap((line, i) => (/^(?:#+ \d+\. )?[^|:*]+ — [^|]+$/.test(line) ? [{ i, line }] : []));
const docLines = doc.split('\n');
const sectionsOf = (title: string) =>
  headLines.flatMap((h, n) => {
    if (!new RegExp(`^(?:#+ \\d+\\. )?${escapeRe(title)} — `).test(h.line)) return [];
    const end = headLines[n + 1]?.i ?? docLines.length;
    return [{ tab: h.line.startsWith('#') ? 2 : 1, text: docLines.slice(h.i, end).join('\n') }];
  });
/** The text under a "### <name>" heading, up to the next heading. */
const under = (section: string, name: string) => section.split(new RegExp(`^### ${escapeRe(name)}$`, 'm'))[1]?.split(/^### /m)[0] ?? '';

describe('content files', () => {
  it('are the four case studies', () => {
    expect(files).toEqual(['auto-qa.md', 'employee-experience.md', 'hospital-booking.md', 'wiseway.md']);
  });

  it.each(files)('%s passes the schema', (file) => {
    const r = parsed.find((p) => p.file === file)!.result;
    expect(r.success, r.success ? '' : JSON.stringify(r.error.issues, null, 2)).toBe(true);
  });

  it('name each file after its slug', () => {
    expect(entries.map((e) => `${e.data.slug}.md`)).toEqual(entries.map((e) => e.file));
  });

  it('point at image files that exist', () => {
    for (const e of entries) {
      const d = e.data;
      const paths = [
        d.hero.image,
        d.problem.visual?.src,
        d.problem.visual?.before?.src,
        ...d.decisions.flatMap((x) => [x.visual.src, x.visual.before?.src]),
      ].filter((p): p is string => typeof p === 'string');
      for (const p of paths) expect(existsSync(new URL(p, new URL(e.file, dir))), `${e.file}: ${p}`).toBe(true);
    }
  });

  it('agree with the homepage tiles on order, title and tile colour', () => {
    const linked = projects.filter((p) => p.href);
    const sorted = [...entries].sort((a, b) => a.data.order - b.data.order);
    expect(sorted.map((e) => e.data.slug)).toEqual(linked.map((p) => p.id));
    for (const [i, e] of sorted.entries()) {
      const tile = linked[i];
      expect(e.data.order).toBe(Number(tile.index));
      expect(e.data.tile).toBe(tile.tile);
      // The case page uses the full product name from the copy doc; a tile may use its leading short form.
      expect(e.data.title === tile.title || e.data.title.startsWith(`${tile.title} `), `${e.data.title} vs ${tile.title}`).toBe(true);
    }
  });

  it('contain no Markdown, escapes or ellipses', () => {
    for (const e of entries) {
      const json = JSON.stringify(e.raw);
      expect(json, e.file).not.toMatch(/\*\*|\\\\|…|\.\.\.(?!\/)/);
    }
  });
});

describe('copy fidelity (verbatim from docs/copy/2026-11-27-case-study-copy.md)', () => {
  // Hospital Booking was written after that doc, so it is not in it.
  for (const e of entries.filter((x) => x.data.slug !== 'hospital-booking')) {
    const d = e.data;
    describe(d.slug, () => {
      const [tab1, tab2] = ['tab 1', 'tab 2'].map((_, i) => sectionsOf(d.title).filter((x) => x.tab === i + 1));
      it('finds exactly one section per tab', () => {
        expect(tab1.length, `${d.title}: tab 1 sections`).toBe(1);
        expect(tab2.length, `${d.title}: tab 2 sections`).toBe(1);
      });
      const inScope = (scope: string, s: string, where: string) =>
        expect(hasField(scope, s), `not verbatim, or not a whole line, in ${d.title} ${where} of the copy doc:\n${s}`).toBe(true);
      const t1 = tab1[0]?.text ?? '';
      const t2 = tab2[0]?.text ?? '';
      const expectInTab1 = (s: string) => inScope(t1, s, 'tab 1');
      const expectInTab2 = (s: string) => inScope(t2, s, 'tab 2');

      it('title, role, year and scope', () => {
        expect(t1.startsWith(`${d.title} — `), `${d.title} — …`).toBe(true);
        expectInTab1(`Role: ${d.chips[0]}`);
        expectInTab1(`Year: ${d.chips[d.chips.length - 1]}`);
        if (d.chips.length === 3) expectInTab1(`${d.title} — ${d.chips[1]}`);
        expectInTab1(`Scope: ${d.scope.join(', ')}`);
      });

      it('hero one-liner and 20-second card', () => {
        expectInTab2(`Hero one-liner ${d.answer}`);
        expectInTab2(`Problem: ${d.summary.problem}`);
        expectInTab2(`What I did: ${d.summary.did}`);
        expectInTab2(`Result: ${d.summary.result}`);
      });

      it('overview and problem', () => {
        inScope(under(t1, 'Summary'), d.overview, 'Summary');
        for (const p of d.problem.body) inScope(under(t1, 'Problem'), p, 'Problem');
      });

      it('decision titles and sentences', () => {
        for (const x of d.decisions) {
          expect(x.claim).toBe(x.label);
          inScope(under(t1, 'Decisions'), `${x.label}: ${x.body.join(' ')}`, 'Decisions');
        }
      });

      it('outcome text', () => {
        const outcome = under(t1, 'Outcome');
        for (const o of d.outcome) {
          if (o.value === undefined) {
            inScope(outcome, `${o.label}: ${o.meaning}`, 'Outcome');
          } else {
            const head = `${o.prefix}${o.value}${o.suffix} ${o.label}`;
            expect([`${head} ${o.meaning}`, `${head}: ${o.meaning}`].some((s) => hasField(outcome, s)), `${head} …`).toBe(true);
          }
        }
      });
    });
  }
});
