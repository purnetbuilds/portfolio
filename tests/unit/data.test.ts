import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { projects, metricText } from '../../src/data/projects';
import { type BuildApp, builds } from '../../src/data/builds';

describe('projects', () => {
  it('has the four tiles in spec order', () => {
    expect(projects.map((p) => [p.index, p.title])).toEqual([
      ['01', 'Auto QA'],
      ['02', 'Employee Experience'],
      ['03', 'WiseWay'],
      ['04', 'Website Redesign'],
    ]);
  });

  it('renders spec chip text on every tile', () => {
    expect(projects.map((p) => (p.metric ? metricText(p.metric) : null))).toEqual([
      '100% WORKFLOW ADOPTION',
      '~25% EMPLOYEE ADOPTION',
      'ACADEMIC CASE STUDY',
      'LEGACY → ACCESSIBLE',
    ]);
  });

  it('links to the case-study pages; tile 04 is coming soon with no link', () => {
    expect(projects.map((p) => p.href)).toEqual([
      '/work/auto-qa',
      '/work/employee-experience',
      '/work/wiseway',
      undefined,
    ]);
    expect(projects[3].note).toBe('Case study coming soon');
  });

  it('has spec tags and tile colors', () => {
    expect(projects.map((p) => p.tags)).toEqual([
      ['Enterprise SaaS', 'Human-in-the-loop'],
      ['Autonomous Workflows', 'LLM Architecture', 'Multi-persona'],
      ['Mobile UX', 'Senior-focused', 'Cognitive ease'],
      ['Complex IA', 'Cross-Platform UX'],
    ]);
    expect(projects.map((p) => p.tile)).toEqual(['butter', 'peach', 'blush', 'sand']);
  });

  it('gives every image alt text', () => {
    for (const p of projects) expect(p.imageAlt.length).toBeGreaterThan(10);
  });
});

describe('builds', () => {
  it('lists Calora, PCA, SpendSmart, then How I build', () => {
    expect(builds.map((b) => b.id)).toEqual(['calora', 'pca', 'spendsmart', 'how-i-build']);
  });

  it('gives each app a recording that exists under public/', () => {
    const apps = builds.filter((b): b is BuildApp => b.kind === 'app');
    for (const b of apps) {
      expect(b.video).toMatch(/^\/video\/builds\/[\w-]+\.webm$/);
      expect(existsSync(`public${b.video}`)).toBe(true);
    }
  });

  it('links each app to its legacy Build Lab page', () => {
    const apps = builds.filter((b) => b.kind === 'app');
    expect(apps.map((b) => b.href)).toEqual([
      '/build-lab/calora.html',
      '/build-lab/pca.html',
      '/build-lab/spendsmart.html',
    ]);
    expect(apps.map((b) => b.stage)).toEqual(['sage', 'apricot', 'lemongrass']);
  });

  it('links How I build to the About page Tools section, with the four tools', () => {
    const card = builds.find((b) => b.kind === 'process');
    expect(card?.href).toBe('/about?to=tools');
    expect(card?.steps).toEqual(['Claude Code', 'Figma', 'GitHub', 'Vercel']);
  });
});
