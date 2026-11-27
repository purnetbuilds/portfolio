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

/** Copy-doc text as it reads on the page: Markdown escapes removed, bold markers stripped, whitespace collapsed. */
const plain = (s: string) => s.replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g, '$1').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const doc = plain(readFileSync(new URL('../../docs/copy/2026-11-27-case-study-copy.md', import.meta.url), 'utf8'));

describe('content files', () => {
  it('are the three case studies', () => {
    expect(files).toEqual(['auto-qa.md', 'employee-experience.md', 'wiseway.md']);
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
  for (const e of entries) {
    const d = e.data;
    describe(d.slug, () => {
      const expectInDoc = (s: string) => expect(doc, `not verbatim in the copy doc:\n${s}`).toContain(s);

      it('title, role, year and scope', () => {
        expectInDoc(`${d.title} — `);
        expectInDoc(`Role: ${d.chips[0]}`);
        expectInDoc(`Year: ${d.chips[d.chips.length - 1]}`);
        if (d.chips.length === 3) expectInDoc(`${d.title} — ${d.chips[1]}`);
        expectInDoc(`Scope: ${d.scope.join(', ')}`);
      });

      it('hero one-liner and 20-second card', () => {
        expectInDoc(`Hero one-liner ${d.answer}`);
        expectInDoc(`Problem: ${d.summary.problem}`);
        expectInDoc(`What I did: ${d.summary.did}`);
        expectInDoc(`Result: ${d.summary.result}`);
      });

      it('overview and problem', () => {
        expectInDoc(d.overview);
        for (const p of d.problem.body) expectInDoc(p);
      });

      it('decision titles and sentences', () => {
        for (const x of d.decisions) {
          expect(x.claim).toBe(x.label);
          expectInDoc(`${x.label}: ${x.body.join(' ')}`);
        }
      });

      it('outcome text', () => {
        for (const o of d.outcome) {
          if (o.value === undefined) {
            expectInDoc(`${o.label}: ${o.meaning}`);
          } else {
            const head = `${o.prefix}${o.value}${o.suffix} ${o.label}`;
            expect([`${head} ${o.meaning}`, `${head}: ${o.meaning}`].some((s) => doc.includes(s)), `${head} …`).toBe(true);
          }
        }
      });
    });
  }
});
