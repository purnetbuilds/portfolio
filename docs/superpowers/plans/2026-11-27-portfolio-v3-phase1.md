# Portfolio v3 — Phase 1 (Foundation & Homepage) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static v2 homepage with an Astro + GSAP v3 homepage (hero, 2×2 work grid, Between the Builds strip, contact CTA, footer, expressive motion), and keep every legacy URL working.

**Architecture:** Astro static site at the repo root on branch `v3-astro`. Legacy pages and assets move into `public/` unchanged, so they are served at the same paths. Content lives in typed data modules (`src/data/*`). Components are presentational and take props. All motion lives in `src/motion/*`: one module per area, each `init(env)` returns `destroy()`, and each targets `data-motion="…"` attributes. Pure math helpers are unit-tested with Vitest. Page behaviour is covered by Playwright against `astro preview`.

**Tech Stack:** Astro 7 (`astro@^7.4.13`), GSAP 3.15 (core, ScrollTrigger, Draggable, InertiaPlugin, SplitText; all free in the `gsap` package), Fontsource (Instrument Sans Variable, Instrument Serif, Geist Mono Variable), Vitest 5, Playwright 1.65, Lighthouse 13. Node 24 (Astro 7 needs ≥22.23.4). Deployed on Vercel.

**Spec:** `docs/superpowers/specs/2026-11-26-portfolio-v3-phase1-design.md`

## Global Constraints

- Branch: `v3-astro`. Never push to `main`. Never touch the remote `v3` branch.
- Commit author email: keep the one already set in this repo's `git config user.email`. It's the only one Vercel accepts. Don't change it or override it with `--author`.
- Stage files by explicit path. Never `git add -A` or `git add .`. (Task 0 commits the one unrelated deletion on its own.)
- Colors (from spec): `--bg #F4F3EF`, `--ink #1B1B1A`, `--ink-muted #6E6C66`, `--line #E3E1DA`, `--accent #5E7357`, `--tile-butter #F2E7B6`, `--tile-peach #F2D6C9`, `--tile-blush #F0D3DD`, `--tile-sand #F1DFC3`, `--build-sage #5E7357`, `--build-plum #5B3A5E`, `--build-orange` **`#B54E26`** (see Spec corrections). No lime.
- Text must meet WCAG AA: 4.5:1 body, 3:1 large. White text on build cards. `--ink-muted` text only on `--bg`, never on tile colors (it fails there: 3.8–4.2:1).
- Type: Instrument Sans 600 44px (name), 400 26px/1.35 (pitch), 500 22px (tile title), 400 16px (body); Instrument Serif Italic for the impact word only; Geist Mono 500 11px for labels, chips, tags and counters. Self-hosted woff2, `font-display: swap`.
- Spacing: 8px grid. Max width 1280px. Gutters: 80px desktop, 40px tablet, 20px mobile. Tiles 24px radius, no border. Chips fully rounded with a 1px `--line` border.
- Breakpoints: ≥1024 desktop (2×2), 640–1023 tablet (2×2, tighter), <640 mobile (1 column).
- Motion rules: (1) one owner per property per element (GSAP). CSS transitions only for color, border and background. (2) Every module's `init()` returns `destroy()`, which kills its tweens, ScrollTriggers, Draggables and listeners. (3) Animate `transform` and `opacity` only. (The builds settle tween on `scrollLeft` is the single exception; it is scrolling, not layout.) (4) Content is fully visible without JS. (5) Under `prefers-reduced-motion: reduce`: no tilt, drift, parallax, inertia, count-up or letter stagger. (6) Under a coarse pointer: no cursor-driven effects, tile hover plays once on scroll-in, and drag uses native scroll.
- New-site links to legacy pages use the `.html` path (e.g. `/work/auto-qa.html`), because `astro preview` does not resolve clean URLs. On Vercel, `cleanUrls: true` makes both forms work.
- CV path is `/assets/Purnet_resume.pdf` (lowercase `r`; this is the tracked file and the live URL).

## Spec corrections found while planning

These are facts that differ from the approved spec. The plan follows the facts.

1. **Live URLs are `.html` today.** On `https://purnet-ux.vercel.app` (the live domain; `purnet-portfolio.vercel.app` now 307-redirects there), `/work/auto-qa.html` returns 200 and `/work/auto-qa` returns 404. So shared links use `.html`. The plan keeps `.html` working and adds `cleanUrls: true`, so the spec's clean URLs also work from now on.
2. **CV filename** is `Purnet_resume.pdf`, not `Purnet_Resume.pdf`.
3. **`--build-orange #C8582C` fails AA with white text** (4.30:1). The plan uses `#B54E26` (5.14:1), the nearest darker shade of the same hue.
4. **`/build-lab.html` is also a legacy page.** The case-study and Build Lab pages link to it, so it is copied too.
5. **Tile 04 is a non-link "coming soon" card (user decision, 2026-11-27).** The only existing material is a UI-only Behance page, and the user judged it too weak. So tile 04 keeps its sand color, Figma image, title and tags, but has no link, no ↗ arrow and no metric chip (the ~18% figure is dropped until a case study backs it). It shows "Case study coming soon". The hospital case study moves into Phase 2.
6. **Open items resolved:** hero icons are the wireframe's emoji (🧩 🎛️ 🤖 ✨). Tile images were exported from Figma (`242:2`, `243:2`, `241:2`, `239:2`) to `src/assets/tiles/` at 2000px max. The "How I build" card uses an ink (`#1B1B1A`) fill with white text.

---

## File Structure

```
astro.config.mjs              site URL
tsconfig.json                 Astro strict preset
vitest.config.ts              unit tests in tests/unit
playwright.config.ts          e2e against `astro preview` on :4321, desktop + 390px mobile projects
vercel.json                   framework astro, dist output, cleanUrls, headers carried over
scripts/capture-builds.mjs    screenshots of the 3 live apps → src/assets/builds/*.png
scripts/check-urls.sh         post-deploy URL + header check against a deployment URL
scripts/lighthouse.mjs        Lighthouse (mobile) gate: perf/a11y/best-practices ≥ 90, CLS < 0.1
src/
  assets/tiles/*.png          tile screens (already present, untracked)
  assets/builds/*.png         build-card screens (Task 7)
  styles/tokens.css           CSS custom properties
  styles/global.css           reset, base type, utilities, focus ring, motion-pending states
  layouts/Base.astro          <head>, fonts, meta, pending-class script, Nav, Footer, motion boot
  components/Nav.astro        wordmark, links, mobile menu
  components/Hero.astro
  components/WorkGrid.astro
  components/WorkTile.astro
  components/BuildsStrip.astro
  components/BuildCard.astro
  components/ContactCta.astro
  components/Footer.astro
  data/site.ts                name, LinkedIn, email href, CV path (already written)
  data/projects.ts            4 tiles
  data/builds.ts              3 apps + "How I build"
  motion/types.ts             MotionEnv, Destroy, MotionInit
  motion/math.ts              pure helpers (unit-tested)
  motion/index.ts             plugin registration, env detection, init/destroy orchestration
  motion/nav.ts  hero.ts  tiles.ts  builds-drag.ts  magnetic.ts  footer.ts
  pages/index.astro
public/
  favicon.svg
  assets/                     moved from /assets (paths preserved)
  work/*.html  build-lab/*.html  build-lab.html  contact.html  404.html   legacy, unchanged
tests/
  unit/tokens.test.ts  unit/data.test.ts  unit/math.test.ts
  e2e/helpers.ts  e2e/legacy.spec.ts  e2e/layout.spec.ts  e2e/home.spec.ts  e2e/motion.spec.ts
```

Removed: `index.html` (old homepage, replaced) and `server.js` (replaced by `astro dev` / `astro preview`).

---

### Task 0: Preflight

**Files:**
- Already exists (untracked, written during planning): `src/data/site.ts`

**Interfaces:**
- Produces: `SITE` with `name`, `linkedin`, `emailHref` (a `mailto:` link the user supplied), `cvPath`. Used by Nav and Footer.

- [ ] **Step 1: Preflight checks**

Run:
```bash
cd "/Volumes/Drive B/Claude/Portfolio v2"
git branch --show-current     # expect: v3-astro
git config user.email         # expect: the address already set for this repo (do not change it)
node -v                       # expect: v24.x (≥ 22.23.4)
ls src/assets/tiles           # expect: auto-qa.png employee-experience.png healthcare.png wiseway.png
grep -c "emailHref: 'mailto:" src/data/site.ts   # expect: 1
```
If the branch is wrong, the email is unset, or `site.ts` is missing, stop and ask the user before continuing. Do not change `site.ts`; it holds values the user supplied. It is committed with Task 3.

- [ ] **Step 2: Commit the stray deletion on its own**

The user confirmed the old pixel-cursor-trail spec (v2-only) is not needed; git history keeps it.
```bash
git rm -q docs/superpowers/specs/2026-04-29-pixel-cursor-trail-design.md
git commit -m "docs: remove obsolete v2 pixel cursor trail spec

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
After this commit the working tree has no unrelated changes, but keep staging by explicit path anyway.

---

### Task 1: Astro scaffold, legacy pages in `public/`, Vercel config

**Files:**
- Create: `package.json` (via npm), `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/pages/index.astro` (temporary), `public/favicon.svg`, `tests/e2e/legacy.spec.ts`
- Move: `assets/` → `public/assets/`, `work/` → `public/work/`, `build-lab/` → `public/build-lab/`, `build-lab.html`, `contact.html`, `404.html` → `public/`
- Delete: `index.html`, `server.js`
- Modify: `vercel.json`, `.gitignore`

**Interfaces:**
- Produces: npm scripts `dev`, `build`, `preview`, `check`, `test`, `test:e2e`, `lighthouse`, `capture:builds`. The preview server runs on `http://localhost:4321`.

- [ ] **Step 1: Move legacy files into `public/`**

```bash
cd "/Volumes/Drive B/Claude/Portfolio v2"
mkdir -p public
git mv assets public/assets
git mv work public/work
git mv build-lab public/build-lab
git mv build-lab.html contact.html 404.html public/
git rm -q index.html server.js
# Local-only image masters must not be copied into dist on local builds:
mkdir -p design-masters
mv "public/assets/Uncompressed images" "design-masters/Uncompressed images"
ls public public/assets
```
Expected: `public/` lists `404.html assets build-lab build-lab.html contact.html work`.

- [ ] **Step 2: Update `.gitignore`**

Replace the whole file with:
```gitignore
.claude/
.DS_Store
**/.DS_Store
public/assets/Mockups/.agents/
public/assets/Mockups/skills-lock.json
node_modules/
.vercel

# Local-only image masters (originals of EX-opt/QA-opt)
design-masters/

# Stray export, intentionally untracked
public/assets/ChatGPT Image *.png

# Build + test output
dist/
.astro/
test-results/
playwright-report/
.lighthouse/

# Agent scratch (progress ledger, task briefs)
.superpowers/
```

- [ ] **Step 3: Install dependencies**

```bash
npm init -y >/dev/null
npm pkg set name=portfolio private=true type=module engines.node="24.x"
npm pkg delete main scripts.test keywords author license description version
npm install astro@^7.4.13 gsap@^3.15.1 sharp @fontsource-variable/instrument-sans@^5.3.0 @fontsource/instrument-serif@^5.3.0 @fontsource-variable/geist-mono@^5.3.0
npm install -D typescript @astrojs/check vitest@^5.1.2 @playwright/test@^1.65.1 lighthouse@^13.6.0
npx playwright install chromium
npm pkg set scripts.dev="astro dev" scripts.build="astro build" scripts.preview="astro preview --port 4321" scripts.check="astro check" scripts.test="vitest run" scripts.test:e2e="playwright test" scripts.lighthouse="node scripts/lighthouse.mjs" scripts.capture:builds="node scripts/capture-builds.mjs"
```
Expected: all installs succeed. `cat package.json` shows the eight scripts.

- [ ] **Step 4: Write config files**

`astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://purnet-ux.vercel.app',
});
```

`tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "public"]
}
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
```

`playwright.config.ts`:
```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4321' },
  webServer: {
    // Astro 7 preview daemonizes when it detects an AI agent (AI_AGENT / CLAUDECODE env),
    // which Playwright reads as "exited early". Strip those vars for the preview process only.
    command: 'npm run build && env -u AI_AGENT -u CLAUDECODE npm run preview',
    url: 'http://localhost:4321',
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      testIgnore: /legacy\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
});
```

`public/favicon.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1B1B1A"/><text x="32" y="42" font-family="system-ui, sans-serif" font-size="26" font-weight="600" text-anchor="middle" fill="#F4F3EF">PM.</text></svg>
```

Temporary `src/pages/index.astro` (Task 4 replaces it):
```astro
---
---
<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>Purnet Moirangthem</title></head>
  <body><h1>Purnet Moirangthem</h1></body>
</html>
```

- [ ] **Step 5: Write `vercel.json`**

This carries the existing headers over unchanged, removes the no-op rewrite, points Vercel at Astro, and adds `cleanUrls`.
```json
{
  "framework": "astro",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "cleanUrls": true,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" },
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://formspree.io; frame-src 'self' https://calora-ten.vercel.app https://spendsmart-pink.vercel.app https://pca-phi.vercel.app; frame-ancestors 'self'; base-uri 'self'; form-action 'self' https://formspree.io" }
      ]
    },
    {
      "source": "/assets/(.*)\\.pdf",
      "headers": [
        { "key": "Content-Type", "value": "application/pdf" },
        { "key": "Content-Disposition", "value": "attachment" }
      ]
    }
  ]
}
```

- [ ] **Step 6: Write the failing legacy-URL test**

`tests/e2e/legacy.spec.ts`:
```ts
import { test, expect } from '@playwright/test';

const LEGACY_PAGES = [
  '/work/auto-qa.html',
  '/work/employee-experience.html',
  '/work/wiseway.html',
  '/build-lab.html',
  '/build-lab/calora.html',
  '/build-lab/pca.html',
  '/build-lab/spendsmart.html',
  '/contact.html',
  '/404.html',
];

for (const path of LEGACY_PAGES) {
  test(`legacy page ${path} returns 200`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/html');
  });
}

test('CV PDF is served', async ({ request }) => {
  const res = await request.get('/assets/Purnet_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('pdf');
});

test('legacy case study loads its images', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/assets/') && r.status() >= 400) failed.push(r.url()); });
  await page.goto('/work/auto-qa.html');
  await page.waitForLoadState('networkidle');
  expect(failed).toEqual([]);
});
```

- [ ] **Step 7: Run tests**

Run: `npx playwright test tests/e2e/legacy.spec.ts`
Expected: all 11 PASS (desktop project only). If the build fails, fix the config before continuing. The tests could not have run before this task because there was no build.

- [ ] **Step 8: Commit**

```bash
git add .gitignore package.json package-lock.json astro.config.mjs tsconfig.json vitest.config.ts playwright.config.ts vercel.json public src/pages/index.astro tests/e2e/legacy.spec.ts
# The moves and deletions from Step 1 are already staged by git mv / git rm.
git status --short   # expect only renames (R), deletions (D) and the new files above; src/data and src/assets stay untracked
git commit -m "chore: scaffold Astro v3, move legacy pages into public/

Legacy pages and assets keep their URLs. Vercel now builds Astro to dist
with cleanUrls on, so both .html and clean paths resolve.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Design tokens, fonts, global styles

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/global.css`, `tests/unit/tokens.test.ts`

**Interfaces:**
- Produces: CSS custom properties listed below; utility classes `.container`, `.visually-hidden`, `.chip`, `.label`, `.skip-link`; root classes `motion-pending` and `hero-pending` (hide animated elements until motion boots).

- [ ] **Step 1: Write the failing contrast test**

`tests/unit/tokens.test.ts`:
```ts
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
    for (const name of ['bg', 'ink', 'ink-muted', 'line', 'accent', 'tile-butter', 'tile-peach', 'tile-blush', 'tile-sand', 'build-sage', 'build-plum', 'build-orange', 'build-ink']) {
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

  it.each(['build-sage', 'build-plum', 'build-orange', 'build-ink'])('white on %s meets AA body', (bg) => {
    expect(contrast('#FFFFFF', tokens[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run tests/unit/tokens.test.ts`
Expected: FAIL with `ENOENT` (tokens.css does not exist yet).

- [ ] **Step 3: Write `src/styles/tokens.css`**

```css
:root {
  /* Color */
  --bg: #F4F3EF;
  --ink: #1B1B1A;
  --ink-muted: #6E6C66;
  --line: #E3E1DA;
  --accent: #5E7357;
  --tile-butter: #F2E7B6;
  --tile-peach: #F2D6C9;
  --tile-blush: #F0D3DD;
  --tile-sand: #F1DFC3;
  --build-sage: #5E7357;
  --build-plum: #5B3A5E;
  --build-orange: #B54E26; /* spec #C8582C fails AA with white (4.30:1) */
  --build-ink: #1B1B1A;
  --chip-on-tile: rgba(255, 255, 255, 0.72);
  --wordmark: rgba(27, 27, 26, 0.06);

  /* Type */
  --font-sans: 'Instrument Sans Variable', system-ui, -apple-system, sans-serif;
  --font-serif: 'Instrument Serif', Georgia, serif;
  --font-mono: 'Geist Mono Variable', ui-monospace, SFMono-Regular, monospace;
  --fs-name: 44px;
  --fs-pitch: 26px;
  --fs-cta: 28px;
  --fs-tile: 22px;
  --fs-body: 16px;
  --fs-label: 11px;

  /* Space (8px grid) */
  --s-1: 8px;
  --s-2: 16px;
  --s-3: 24px;
  --s-4: 32px;
  --s-5: 40px;
  --s-6: 48px;
  --s-8: 64px;
  --s-10: 80px;
  --s-12: 96px;

  /* Shape + layout */
  --radius-tile: 24px;
  --radius-card: 20px;
  --radius-pill: 999px;
  --max-w: 1280px;
  --gutter: 80px;
}

@media (max-width: 1023px) {
  :root { --gutter: 40px; }
}

@media (max-width: 639px) {
  :root {
    --gutter: 20px;
    --fs-name: 32px;
    --fs-pitch: 20px;
    --fs-cta: 24px;
    --fs-tile: 20px;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/tokens.test.ts`
Expected: PASS (all cases).

- [ ] **Step 5: Write `src/styles/global.css`**

```css
*, *::before, *::after { box-sizing: border-box; }
* { margin: 0; }
html { -webkit-text-size-adjust: 100%; }
body {
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: var(--fs-body);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
img, picture, svg { display: block; max-width: 100%; height: auto; }
a { color: inherit; text-decoration: none; }
ul, ol { padding: 0; list-style: none; }
button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
  border-radius: 4px;
}

.container {
  width: 100%;
  max-width: calc(var(--max-w) + 2 * var(--gutter));
  margin-inline: auto;
  padding-inline: var(--gutter);
}

.visually-hidden {
  position: absolute !important;
  width: 1px; height: 1px;
  padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0);
  white-space: nowrap; border: 0;
}

.skip-link {
  position: absolute; left: var(--s-2); top: -100px; z-index: 100;
  padding: var(--s-1) var(--s-2);
  background: var(--ink); color: var(--bg);
  border-radius: var(--radius-pill);
}
.skip-link:focus-visible { top: var(--s-2); }

.label {
  font-family: var(--font-mono);
  font-size: var(--fs-label);
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--ink-muted);
}

.chip {
  display: inline-flex; align-items: center;
  padding: 7px 12px;
  font-family: var(--font-mono);
  font-size: var(--fs-label);
  font-weight: 500;
  line-height: 1.2;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  white-space: nowrap;
}

/* Hidden only while motion boots; head script adds these classes, motion/index.ts removes them,
   a 2.5s safety timeout also removes them. Without JS they never apply. */
.hero-pending [data-motion="hero-letter"],
.hero-pending [data-motion="hero-underline"],
.hero-pending [data-motion="hero-pitch"],
.hero-pending [data-motion="hero-pill"],
.motion-pending [data-motion="tile"] { opacity: 0; }

@view-transition { navigation: auto; }
@media (prefers-reduced-motion: reduce) {
  @view-transition { navigation: none; }
}
```

- [ ] **Step 6: Commit**

```bash
git add src/styles/tokens.css src/styles/global.css tests/unit/tokens.test.ts
git commit -m "feat: add v3 design tokens and global styles with AA contrast test

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Content data modules

**Files:**
- Create: `src/data/projects.ts`, `src/data/builds.ts`, `tests/unit/data.test.ts`
- Commit: `src/data/site.ts` (from Task 0), `src/assets/tiles/*.png`

**Interfaces:**
- Produces:
  - `type TileColor = 'butter' | 'peach' | 'blush' | 'sand'`
  - `interface Metric { prefix?: string; value?: number; suffix?: string; label: string }`
  - `interface Project { id: string; index: string; title: string; metric?: Metric; tags: string[]; href?: string; note?: string; image: ImageMetadata; imageAlt: string; tile: TileColor; media: 'screen' | 'phone' }`. A project with no `href` renders as a non-link "coming soon" tile; a project with no `metric` has no chip.
  - `projects: Project[]`, `metricText(m: Metric): string`
  - `type BuildColor = 'sage' | 'plum' | 'orange' | 'ink'`
  - `interface BuildApp { kind: 'app'; id: string; title: string; description: string; href: string; color: BuildColor; image: ImageMetadata; imageAlt: string }`
  - `interface ProcessCard { kind: 'process'; id: 'how-i-build'; title: string; steps: string[]; color: 'ink' }`
  - `type Build = BuildApp | ProcessCard`, `builds: Build[]`

Build images do not exist until Task 7, so `builds.ts` here uses tile images as stand-ins. Task 7 swaps the imports.

- [ ] **Step 1: Write the failing data test**

`tests/unit/data.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { projects, metricText } from '../../src/data/projects';
import { builds } from '../../src/data/builds';

describe('projects', () => {
  it('has the four tiles in spec order', () => {
    expect(projects.map((p) => [p.index, p.title])).toEqual([
      ['01', 'Auto QA'],
      ['02', 'Employee Experience'],
      ['03', 'WiseWay'],
      ['04', 'Website Redesign'],
    ]);
  });

  it('renders spec chip text, with no chip on tile 04', () => {
    expect(projects.map((p) => (p.metric ? metricText(p.metric) : null))).toEqual([
      '100% WORKFLOW ADOPTION',
      '~25% TEAM EFFICIENCY',
      'ACADEMIC CASE STUDY',
      null,
    ]);
  });

  it('links to legacy case studies; tile 04 is coming soon with no link', () => {
    expect(projects.map((p) => p.href)).toEqual([
      '/work/auto-qa.html',
      '/work/employee-experience.html',
      '/work/wiseway.html',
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

  it('links each app to its legacy Build Lab page', () => {
    const apps = builds.filter((b) => b.kind === 'app');
    expect(apps.map((b) => b.href)).toEqual([
      '/build-lab/calora.html',
      '/build-lab/pca.html',
      '/build-lab/spendsmart.html',
    ]);
    expect(apps.map((b) => b.color)).toEqual(['sage', 'plum', 'orange']);
  });

  it('makes How I build informational with the four tools', () => {
    const card = builds.find((b) => b.kind === 'process');
    expect(card && 'href' in card).toBe(false);
    expect(card?.steps).toEqual(['Claude Code', 'Figma', 'GitHub', 'Vercel']);
  });
});
```

- [ ] **Step 2: Run it and watch it fail**

Run: `npx vitest run tests/unit/data.test.ts`
Expected: FAIL, `Cannot find module '../../src/data/projects'`.

- [ ] **Step 3: Write `src/data/projects.ts`**

```ts
import type { ImageMetadata } from 'astro';
import autoQa from '../assets/tiles/auto-qa.png';
import employeeExperience from '../assets/tiles/employee-experience.png';
import wiseway from '../assets/tiles/wiseway.png';
import healthcare from '../assets/tiles/healthcare.png';

export type TileColor = 'butter' | 'peach' | 'blush' | 'sand';

export interface Metric {
  prefix?: string;
  value?: number;
  suffix?: string;
  label: string;
}

export interface Project {
  id: string;
  index: string;
  title: string;
  /** Omit for no chip. */
  metric?: Metric;
  tags: string[];
  /** Omit for a non-link "coming soon" tile. */
  href?: string;
  note?: string;
  image: ImageMetadata;
  imageAlt: string;
  tile: TileColor;
  media: 'screen' | 'phone';
}

export function metricText(m: Metric): string {
  if (m.value === undefined) return m.label;
  return `${m.prefix ?? ''}${m.value}${m.suffix ?? ''} ${m.label}`;
}

export const projects: Project[] = [
  {
    id: 'auto-qa',
    index: '01',
    title: 'Auto QA',
    metric: { value: 100, suffix: '%', label: 'WORKFLOW ADOPTION' },
    tags: ['Enterprise SaaS', 'Human-in-the-loop'],
    href: '/work/auto-qa.html',
    image: autoQa,
    imageAlt: 'Auto QA dashboard showing conversation quality scores and agent trends',
    tile: 'butter',
    media: 'screen',
  },
  {
    id: 'employee-experience',
    index: '02',
    title: 'Employee Experience',
    metric: { prefix: '~', value: 25, suffix: '%', label: 'TEAM EFFICIENCY' },
    tags: ['Autonomous Workflows', 'LLM Architecture', 'Multi-persona'],
    href: '/work/employee-experience.html',
    image: employeeExperience,
    imageAlt: 'Employee Experience workspace with AI assistant, tasks and threads',
    tile: 'peach',
    media: 'screen',
  },
  {
    id: 'wiseway',
    index: '03',
    title: 'WiseWay',
    metric: { label: 'ACADEMIC CASE STUDY' },
    tags: ['Mobile UX', 'Senior-focused', 'Cognitive ease'],
    href: '/work/wiseway.html',
    image: wiseway,
    imageAlt: 'WiseWay cab booking app screen designed for senior riders',
    tile: 'blush',
    media: 'phone',
  },
  {
    id: 'healthcare',
    index: '04',
    title: 'Website Redesign',
    tags: ['Complex IA', 'Cross-Platform UX'],
    note: 'Case study coming soon',
    image: healthcare,
    imageAlt: 'Redesigned hospital website homepage with appointment booking',
    tile: 'sand',
    media: 'screen',
  },
];
```

- [ ] **Step 4: Write `src/data/builds.ts`**

```ts
import type { ImageMetadata } from 'astro';
// Stand-in images until Task 7 captures real app screens.
import calora from '../assets/tiles/auto-qa.png';
import pca from '../assets/tiles/employee-experience.png';
import spendsmart from '../assets/tiles/healthcare.png';

export type BuildColor = 'sage' | 'plum' | 'orange' | 'ink';

export interface BuildApp {
  kind: 'app';
  id: string;
  title: string;
  description: string;
  href: string;
  color: BuildColor;
  image: ImageMetadata;
  imageAlt: string;
}

export interface ProcessCard {
  kind: 'process';
  id: 'how-i-build';
  title: string;
  steps: string[];
  color: 'ink';
}

export type Build = BuildApp | ProcessCard;

export const builds: Build[] = [
  {
    kind: 'app',
    id: 'calora',
    title: 'Calora',
    description: 'Dessert shop with AI recommendations and search.',
    href: '/build-lab/calora.html',
    color: 'sage',
    image: calora,
    imageAlt: 'Calora storefront home screen',
  },
  {
    kind: 'app',
    id: 'pca',
    title: 'Post Call Analysis',
    description: 'No-code dashboard builder for call insights.',
    href: '/build-lab/pca.html',
    color: 'plum',
    image: pca,
    imageAlt: 'Post Call Analysis dashboard builder',
  },
  {
    kind: 'app',
    id: 'spendsmart',
    title: 'SpendSmart',
    description: 'Financial advisor powered by Claude.',
    href: '/build-lab/spendsmart.html',
    color: 'orange',
    image: spendsmart,
    imageAlt: 'SpendSmart spending insights screen',
  },
  {
    kind: 'process',
    id: 'how-i-build',
    title: 'How I build',
    steps: ['Claude Code', 'Figma', 'GitHub', 'Vercel'],
    color: 'ink',
  },
];
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run`
Expected: PASS (tokens + data). If the `.png` imports fail under Vitest, add `assetsInclude: ['**/*.png']` to `vitest.config.ts` and re-run.

- [ ] **Step 6: Commit**

```bash
git add src/data/site.ts src/data/projects.ts src/data/builds.ts src/assets/tiles tests/unit/data.test.ts
git commit -m "feat: add typed homepage content data and tile images

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Base layout, Nav, Contact CTA, Footer

**Files:**
- Create: `src/layouts/Base.astro`, `src/components/Nav.astro`, `src/components/ContactCta.astro`, `src/components/Footer.astro`, `tests/e2e/helpers.ts`, `tests/e2e/layout.spec.ts`
- Modify: `src/pages/index.astro` (replace the temporary page)

**Interfaces:**
- Consumes: `SITE`; `global.css` classes.
- Produces: `<Base title description>` with a default slot. Elements: `[data-motion="nav"]`, `[data-menu-toggle]`, `[data-menu]`, `[data-motion="magnetic"]` (CTA link), `[data-motion="footer-wordmark"]`, `main#main`. The motion boot script tag goes in at Task 8.

- [ ] **Step 1: Write the e2e helper and failing layout tests**

`tests/e2e/helpers.ts`:
```ts
import type { Page } from '@playwright/test';

/** Collects console errors and uncaught page errors. Call before page.goto. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}
```

`tests/e2e/layout.spec.ts`:
```ts
import { test, expect } from '@playwright/test';
import { SITE } from '../../src/data/site';
import { collectErrors } from './helpers';

test('homepage loads with zero console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('desktop nav shows Work, Resume, Contact and hides About', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#work');
  await expect(nav.getByRole('link', { name: 'Resume ↗' })).toHaveAttribute('href', SITE.cvPath);
  await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact.html');
  await expect(nav.getByRole('link', { name: 'About' })).toHaveCount(0);
});

test('mobile menu opens, closes on Escape', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const toggle = page.locator('[data-menu-toggle]');
  await expect(toggle).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('[data-menu]').getByRole('link', { name: 'Contact' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-menu]')).toBeHidden();
});

test('contact CTA and footer links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Let’s talk ↗' })).toHaveAttribute('href', '/contact.html');
  const footer = page.locator('footer');
  await expect(footer.getByRole('link', { name: 'Email ↗' })).toHaveAttribute('href', SITE.emailHref);
  await expect(footer.getByRole('link', { name: 'LinkedIn ↗' })).toHaveAttribute('href', SITE.linkedin);
  await expect(footer).toContainText('© 2026 Purnet Moirangthem');
  await expect(footer).toContainText('Made with care. Always a work in progress.');
});

test('keyboard focus shows a visible ring', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab'); // skip link
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Tab'); // wordmark
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe('none');
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/layout.spec.ts`
Expected: FAIL (no nav, CTA or footer on the temporary page).

- [ ] **Step 3: Write `src/components/Nav.astro`**

```astro
---
import { SITE } from '../data/site';

interface Props { showAbout?: boolean }
const { showAbout = false } = Astro.props;

const links = [
  { label: 'Work', href: '/#work' },
  ...(showAbout ? [{ label: 'About', href: '/about' }] : []),
  { label: 'Resume ↗', href: SITE.cvPath },
  { label: 'Contact', href: '/contact.html' },
];
---
<header class="nav" data-motion="nav">
  <div class="container nav__inner">
    <a href="/" class="nav__mark" aria-label="Purnet Moirangthem, home">PM.</a>
    <nav aria-label="Primary" class="nav__primary">
      <ul class="nav__links">
        {links.map((l) => <li><a href={l.href}>{l.label}</a></li>)}
      </ul>
    </nav>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>Menu</button>
  </div>
</header>
<div id="mobile-menu" class="menu" hidden data-menu>
  <nav aria-label="Mobile">
    <ul class="menu__links">
      {links.map((l) => <li><a href={l.href}>{l.label}</a></li>)}
    </ul>
  </nav>
</div>

<script>
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-menu]');
  if (toggle && menu) {
    const set = (open: boolean) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
      menu.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }
</script>

<style>
  .nav {
    position: sticky; top: 0; z-index: 50;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
  }
  :global(body:has([data-menu]:not([hidden]))) .nav { z-index: 70; }
  .nav__inner { display: flex; align-items: center; justify-content: space-between; height: 88px; }
  .nav__mark { font-size: 26px; font-weight: 600; letter-spacing: -0.02em; }
  .nav__links { display: flex; gap: var(--s-6); font-size: 15px; }
  .nav__links a { transition: color 150ms ease; }
  .nav__links a:hover { color: var(--accent); }
  .nav__toggle { display: none; font-family: var(--font-mono); font-size: 12px; text-transform: uppercase; padding: var(--s-1) 0; }
  .menu {
    position: fixed; inset: 0; z-index: 60;
    background: var(--bg);
    padding: 120px var(--gutter) var(--s-6);
  }
  .menu__links { display: grid; gap: var(--s-3); font-size: 32px; font-weight: 500; }
  @media (max-width: 639px) {
    .nav__inner { height: 64px; }
    .nav__primary { display: none; }
    .nav__toggle { display: block; }
  }
</style>
```

`.menu` sits outside `<header>` because GSAP will transform the header (Task 8), and a transformed ancestor would trap a `position: fixed` child. While the menu is open, the `:has()` rule lifts the header (z 70) above the menu (z 60), so the Close button stays reachable.

- [ ] **Step 4: Write `src/components/ContactCta.astro`**

```astro
---
---
<section class="cta container" aria-labelledby="cta-title">
  <div class="cta__grid">
    <h2 id="cta-title" class="cta__title">Good design starts with<br />a good conversation.</h2>
    <div class="cta__side">
      <p class="cta__copy">Have a thoughtful problem in mind?<br />I’d love to hear about it.</p>
      <a class="cta__link" href="/contact.html" data-motion="magnetic">Let’s talk ↗</a>
    </div>
  </div>
</section>

<style>
  .cta { padding-block: var(--s-10) var(--s-8); }
  .cta__grid {
    display: grid; grid-template-columns: 1fr 371px; gap: var(--s-4);
    padding-top: var(--s-5);
    border-top: 1px solid var(--line);
  }
  .cta__title { font-size: 28px; font-weight: 500; line-height: 1.25; letter-spacing: -0.01em; }
  .cta__copy { color: var(--ink-muted); }
  .cta__link {
    display: inline-block; margin-top: var(--s-4);
    font-size: var(--fs-cta); font-weight: 500;
    transition: color 150ms ease;
  }
  .cta__link:hover { color: var(--accent); }
  @media (max-width: 1023px) { .cta__grid { grid-template-columns: 1fr; } }
</style>
```

- [ ] **Step 5: Write `src/components/Footer.astro`**

```astro
---
import { SITE } from '../data/site';
---
<footer class="footer">
  <div class="container footer__row">
    <p>© 2026 Purnet Moirangthem</p>
    <p>Made with care. Always a work in progress.</p>
    <p class="footer__links">
      <a href={SITE.emailHref}>Email ↗</a>
      <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
    </p>
  </div>
  <div class="footer__wordmark" data-motion="footer-wordmark" aria-hidden="true">Purnet</div>
</footer>

<style>
  .footer { position: relative; overflow: hidden; padding-top: var(--s-4); min-height: 260px; }
  .footer__row {
    position: relative; z-index: 1;
    display: flex; justify-content: space-between; gap: var(--s-3); flex-wrap: wrap;
    font-family: var(--font-mono); font-size: 12px; color: var(--ink-muted);
  }
  .footer__links { display: flex; gap: var(--s-6); }
  .footer__links a { color: var(--ink); transition: color 150ms ease; }
  .footer__links a:hover { color: var(--accent); }
  .footer__wordmark {
    position: absolute; left: 0; right: 0; bottom: -0.22em;
    text-align: center;
    font-size: clamp(120px, 22vw, 340px); font-weight: 600; letter-spacing: -0.04em; line-height: 1;
    color: var(--wordmark);
    pointer-events: none; user-select: none;
  }
  @media (max-width: 639px) { .footer__row { flex-direction: column; } }
</style>
```

- [ ] **Step 6: Write `src/layouts/Base.astro`**

```astro
---
import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/geist-mono';
import '../styles/tokens.css';
import '../styles/global.css';
import Nav from '../components/Nav.astro';
import Footer from '../components/Footer.astro';

interface Props { title: string; description: string }
const { title, description } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site);
const ogImage = new URL('/assets/og-image-v2.png', Astro.site);
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={canonical} />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:card" content="summary_large_image" />
    <script is:inline>
      (function () {
        try {
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
          var d = document.documentElement;
          d.classList.add('motion-pending');
          if (!sessionStorage.getItem('pm-hero-played')) d.classList.add('hero-pending');
          setTimeout(function () { d.classList.remove('motion-pending', 'hero-pending'); }, 2500);
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <Nav />
    <main id="main"><slot /></main>
    <Footer />
  </body>
</html>
```

- [ ] **Step 7: Replace `src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import ContactCta from '../components/ContactCta.astro';
---
<Base
  title="Purnet Moirangthem — Product Designer"
  description="Senior product designer for agentic AI platforms and enterprise SaaS. Systems thinking, craft, and code-literate prototyping."
>
  <ContactCta />
</Base>
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `npx playwright test tests/e2e/layout.spec.ts tests/e2e/legacy.spec.ts`
Expected: PASS. (Until Task 8 the pending classes clear by the 2.5s timeout. No test depends on them yet.)

- [ ] **Step 9: Commit**

```bash
git add src/layouts/Base.astro src/components/Nav.astro src/components/ContactCta.astro src/components/Footer.astro src/pages/index.astro tests/e2e/helpers.ts tests/e2e/layout.spec.ts
git commit -m "feat: add base layout, nav with mobile menu, contact CTA and footer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Hero

**Files:**
- Create: `src/components/Hero.astro`, `tests/e2e/home.spec.ts`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Produces: `[data-motion="hero"]` root containing `[data-motion="hero-letter"]` (one per letter), `[data-motion="hero-underline"]`, `[data-motion="hero-pitch"]`, `[data-motion="hero-icon"]` ×4, `[data-motion="hero-impact"]` (the `<em>`), `[data-motion="hero-shimmer"]`, `[data-motion="hero-pill"]` ×2.

- [ ] **Step 1: Write failing hero tests**

`tests/e2e/home.spec.ts`:
```ts
import { test, expect } from '@playwright/test';

test.describe('hero', () => {
  test('shows name as one accessible heading', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Purnet Moirangthem' })).toBeVisible();
  });

  test('shows pitch, impact word and pills', async ({ page }) => {
    await page.goto('/');
    const pitch = page.locator('[data-motion="hero-pitch"]');
    await expect(pitch).toContainText('a product designer,');
    await expect(pitch).toContainText('AI platforms that make complex work feel');
    await expect(page.locator('[data-motion="hero-impact"]')).toHaveText('effortless');
    await expect(page.locator('[data-motion="hero-icon"]')).toHaveCount(4);
    await expect(page.locator('[data-motion="hero-pill"]')).toHaveText(['UI/UX Designer @ Kapture CX', 'Systems Prototyper']);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('hero content is fully visible', async ({ page }) => {
    await page.goto('/');
    const opacity = await page.locator('[data-motion="hero-letter"]').first().evaluate((el) => getComputedStyle(el).opacity);
    expect(opacity).toBe('1');
    await expect(page.locator('[data-motion="hero-pitch"]')).toBeVisible();
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/home.spec.ts`
Expected: FAIL (no heading).

- [ ] **Step 3: Write `src/components/Hero.astro`**

```astro
---
import { SITE } from '../data/site';

const words = SITE.name.split(' ');
const pills = ['UI/UX Designer @ Kapture CX', 'Systems Prototyper'];
---
<section class="hero container" data-motion="hero" aria-labelledby="hero-name">
  <h1 id="hero-name" class="hero__name">
    <span class="visually-hidden">{SITE.name}</span>
    <span class="hero__letters" aria-hidden="true">
      {words.map((word, i) => (
        <Fragment>
          <span class="hero__word">
            {[...word].map((ch) => <span class="hero__letter" data-motion="hero-letter">{ch}</span>)}
          </span>
          {i < words.length - 1 && ' '}
        </Fragment>
      ))}
    </span>
    <span class="hero__underline" data-motion="hero-underline" aria-hidden="true"></span>
  </h1>

  <p class="hero__pitch" data-motion="hero-pitch">
    a product designer, <span class="hero__icon" data-motion="hero-icon" aria-hidden="true">🧩</span> systems architect,
    and orchestrator <span class="hero__icon" data-motion="hero-icon" aria-hidden="true">🎛️</span> passionate about
    building intuitive <span class="hero__icon" data-motion="hero-icon" aria-hidden="true">🤖</span> AI platforms that
    make complex work feel <span class="hero__icon" data-motion="hero-icon" aria-hidden="true">✨</span>
    <em class="hero__impact" data-motion="hero-impact">effortless<span class="hero__shimmer" data-motion="hero-shimmer" aria-hidden="true"></span></em>
  </p>

  <ul class="hero__pills" aria-label="Roles">
    {pills.map((p) => <li class="chip" data-motion="hero-pill">{p}</li>)}
  </ul>
</section>

<style>
  .hero { padding-block: 85px var(--s-8); }
  .hero__name {
    position: relative; display: inline-block;
    font-size: var(--fs-name); font-weight: 600; line-height: 1; letter-spacing: -0.02em;
    padding-bottom: 10px;
  }
  .hero__word { display: inline-block; white-space: nowrap; }
  .hero__letter { display: inline-block; }
  .hero__underline {
    position: absolute; left: 0; bottom: 0;
    width: 100%; height: 4px; border-radius: 2px;
    background: var(--accent);
  }
  .hero__pitch {
    max-width: 1060px; margin-top: var(--s-2);
    font-size: var(--fs-pitch); line-height: 1.35;
  }
  .hero__icon { display: inline-block; font-size: 0.85em; }
  .hero__impact {
    position: relative; display: inline-block; overflow: hidden;
    font-family: var(--font-serif); font-style: italic; font-weight: 400;
    font-size: 1.08em; line-height: 1.1;
  }
  .hero__shimmer {
    position: absolute; inset: 0; opacity: 0; pointer-events: none;
    background: linear-gradient(100deg, transparent 35%, var(--accent) 50%, transparent 65%);
    mix-blend-mode: lighten;
  }
  .hero__pills { display: flex; flex-wrap: wrap; gap: var(--s-1); margin-top: var(--s-3); }
  @media (max-width: 639px) { .hero { padding-block: var(--s-6) var(--s-5); } }
</style>
```

- [ ] **Step 4: Add the hero to `src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Hero from '../components/Hero.astro';
import ContactCta from '../components/ContactCta.astro';
---
<Base
  title="Purnet Moirangthem — Product Designer"
  description="Senior product designer for agentic AI platforms and enterprise SaaS. Systems thinking, craft, and code-literate prototyping."
>
  <Hero />
  <ContactCta />
</Base>
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx playwright test tests/e2e/home.spec.ts tests/e2e/layout.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/Hero.astro src/pages/index.astro tests/e2e/home.spec.ts
git commit -m "feat: add hero with name underline, emoji pitch and role pills

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Selected work grid

**Files:**
- Create: `src/components/WorkGrid.astro`, `src/components/WorkTile.astro`
- Modify: `src/pages/index.astro`, `tests/e2e/home.spec.ts`

**Interfaces:**
- Consumes: `projects`, `Project`, `metricText` from `src/data/projects.ts`
- Produces: `section#work`. Per tile: `[data-motion="tile"]` (article) > `[data-motion="tile-media"]` > `[data-motion="tile-metric"]` containing `[data-motion="tile-count"][data-value]` when numeric, and `[data-motion="tile-screen"] img`; plus `[data-motion="tile-arrow"]`.

- [ ] **Step 1: Add failing tile tests to `tests/e2e/home.spec.ts`**

Add to the top-level imports:
```ts
import { projects, metricText } from '../../src/data/projects';
```
Append:
```ts
test.describe('work grid', () => {
  test('renders four tiles; the first three link, tile 04 is coming soon', async ({ page }) => {
    await page.goto('/');
    const tiles = page.locator('[data-motion="tile"]');
    await expect(tiles).toHaveCount(4);
    for (const [i, p] of projects.entries()) {
      const tile = tiles.nth(i);
      await expect(tile).toContainText(p.title);
      if (p.href) {
        await expect(tile.getByRole('link')).toHaveAttribute('href', p.href);
        await expect(tile.locator('[data-motion="tile-arrow"]')).toHaveCount(1);
      } else {
        await expect(tile.getByRole('link')).toHaveCount(0);
        await expect(tile.locator('[data-motion="tile-arrow"]')).toHaveCount(0);
      }
      if (p.metric) {
        await expect(tile.locator('[data-motion="tile-metric"]')).toHaveText(metricText(p.metric));
      } else {
        await expect(tile.locator('[data-motion="tile-metric"]')).toHaveCount(0);
      }
    }
    await expect(tiles.nth(3)).toContainText('Case study coming soon');
  });

  test('shows the section header and counter', async ({ page }) => {
    await page.goto('/');
    const work = page.locator('#work');
    await expect(work).toContainText(/selected work/i);
    await expect(work).toContainText('01 — 04');
  });

  test('tile images have explicit dimensions', async ({ page }) => {
    await page.goto('/');
    const imgs = page.locator('[data-motion="tile-screen"] img');
    await expect(imgs).toHaveCount(4);
    for (const img of await imgs.all()) {
      await expect(img).toHaveAttribute('width', /\d+/);
      await expect(img).toHaveAttribute('height', /\d+/);
    }
  });

  test('grid is 2 columns on desktop and 1 on mobile', async ({ page }, info) => {
    await page.goto('/');
    const cols = await page.locator('.work__grid').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(info.project.name === 'desktop' ? 2 : 1);
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/home.spec.ts -g "work grid"`
Expected: FAIL (0 tiles).

- [ ] **Step 3: Write `src/components/WorkTile.astro`**

```astro
---
import { Image } from 'astro:assets';
import type { Project } from '../data/projects';

interface Props { project: Project; eager?: boolean }
const { project: p, eager = false } = Astro.props;
const m = p.metric;
// Tiles without an href (e.g. tile 04, "coming soon") render as a plain div: no link, no arrow.
const Wrapper = p.href ? 'a' : 'div';
---
<article class={`tile tile--${p.tile}`} data-motion="tile">
  <Wrapper class="tile__link" href={p.href}>
    <div class="tile__media" data-motion="tile-media">
      {m && (
        <span class="tile__metric" data-motion="tile-metric">{m.value === undefined
          ? m.label
          : <Fragment>{m.prefix}<span data-motion="tile-count" data-value={m.value}>{m.value}</span>{m.suffix} {m.label}</Fragment>}</span>
      )}
      <div class={`tile__screen tile__screen--${p.media}`} data-motion="tile-screen">
        <Image
          src={p.image}
          alt={p.imageAlt}
          widths={p.media === 'phone' ? [240, 480] : [520, 800, 1200]}
          sizes={p.media === 'phone' ? '160px' : '(min-width: 640px) 42vw, 85vw'}
          loading={eager ? 'eager' : 'lazy'}
        />
      </div>
    </div>
    <div class="tile__head">
      <h3 class="tile__title">{p.title}</h3>
      {p.href && <span class="tile__arrow" data-motion="tile-arrow" aria-hidden="true">↗</span>}
    </div>
  </Wrapper>
  <ul class="tile__tags" aria-label="Tags">
    {p.tags.map((t) => <li class="chip">{t}</li>)}
    {p.note && <li class="tile__note label">{p.note}</li>}
  </ul>
</article>

<style>
  .tile__link { display: block; border-radius: var(--radius-tile); }
  .tile__media {
    position: relative; display: grid; place-items: center;
    aspect-ratio: 628 / 378; overflow: hidden;
    border-radius: var(--radius-tile);
  }
  .tile--butter .tile__media { background: var(--tile-butter); }
  .tile--peach .tile__media { background: var(--tile-peach); }
  .tile--blush .tile__media { background: var(--tile-blush); }
  .tile--sand .tile__media { background: var(--tile-sand); }
  .tile__metric {
    position: absolute; top: 12px; left: 14px; z-index: 1;
    padding: 4px 8px; border-radius: var(--radius-pill);
    background: var(--chip-on-tile);
    font-family: var(--font-mono); font-size: var(--fs-label); font-weight: 500; letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }
  .tile__screen { overflow: hidden; box-shadow: 0 12px 32px rgba(27, 27, 26, 0.12); }
  .tile__screen--screen { width: 81.5%; aspect-ratio: 16 / 9; border-radius: 10px; }
  .tile__screen--screen :global(img) { width: 100%; height: auto; transform-origin: 50% 0; }
  .tile__screen--phone { height: 81%; aspect-ratio: 521 / 1128; border: 5px solid var(--ink); border-radius: 26px; }
  .tile__screen--phone :global(img) { width: 100%; height: 100%; object-fit: cover; }
  .tile__head { display: flex; justify-content: space-between; align-items: baseline; margin-top: var(--s-2); }
  .tile__title { font-size: var(--fs-tile); font-weight: 500; letter-spacing: -0.01em; }
  .tile__arrow { display: inline-block; font-size: 24px; line-height: 1; }
  .tile__tags { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-1); margin-top: var(--s-1); }
  .tile__note { margin-left: var(--s-1); }
</style>
```

- [ ] **Step 4: Write `src/components/WorkGrid.astro`**

```astro
---
import WorkTile from './WorkTile.astro';
import type { Project } from '../data/projects';

interface Props { projects: Project[] }
const { projects } = Astro.props;
const last = String(projects.length).padStart(2, '0');
---
<section id="work" class="work container" aria-labelledby="work-title">
  <div class="work__header">
    <h2 id="work-title" class="label">Selected work</h2>
    <span class="label" aria-hidden="true">01 — {last}</span>
  </div>
  <div class="work__grid">
    {projects.map((p, i) => <WorkTile project={p} eager={i < 2} />)}
  </div>
</section>

<style>
  .work { padding-bottom: var(--s-8); scroll-margin-top: 88px; }
  .work__header { display: flex; justify-content: space-between; margin-bottom: var(--s-3); }
  .work__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--s-6) var(--s-3); }
  @media (max-width: 1023px) { .work__grid { gap: var(--s-5) var(--s-2); } }
  @media (max-width: 639px) { .work__grid { grid-template-columns: minmax(0, 1fr); } }
</style>
```

- [ ] **Step 5: Add to `src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Hero from '../components/Hero.astro';
import WorkGrid from '../components/WorkGrid.astro';
import ContactCta from '../components/ContactCta.astro';
import { projects } from '../data/projects';
---
<Base
  title="Purnet Moirangthem — Product Designer"
  description="Senior product designer for agentic AI platforms and enterprise SaaS. Systems thinking, craft, and code-literate prototyping."
>
  <Hero />
  <WorkGrid projects={projects} />
  <ContactCta />
</Base>
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx playwright test tests/e2e/home.spec.ts tests/e2e/layout.spec.ts`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/components/WorkGrid.astro src/components/WorkTile.astro src/pages/index.astro tests/e2e/home.spec.ts
git commit -m "feat: add 2x2 selected work grid with metric chips and tags

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Between the Builds strip

**Files:**
- Create: `scripts/capture-builds.mjs`, `src/assets/builds/{calora,pca,spendsmart}.png` (generated), `src/components/BuildsStrip.astro`, `src/components/BuildCard.astro`
- Modify: `src/data/builds.ts` (real image imports), `src/pages/index.astro`, `tests/e2e/home.spec.ts`

**Interfaces:**
- Consumes: `builds`, `Build`, `BuildApp`, `ProcessCard`
- Produces: `section#builds`, a scroll container `[data-motion="builds-track"]` (a `div` with `overflow-x: auto`) wrapping `ul.builds__list`, and cards `[data-motion="build-card"]` ×4.

- [ ] **Step 1: Write `scripts/capture-builds.mjs` and capture screens**

```js
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const APPS = {
  calora: 'https://calora-ten.vercel.app/',
  pca: 'https://pca-phi.vercel.app/',
  spendsmart: 'https://spendsmart-pink.vercel.app/',
};

mkdirSync('src/assets/builds', { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
for (const [id, url] of Object.entries(APPS)) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `src/assets/builds/${id}.png` });
  console.log(`saved src/assets/builds/${id}.png`);
}
await browser.close();
```

Run: `npm run capture:builds && sips -g pixelWidth -g pixelHeight src/assets/builds/*.png`
Expected: three files, each 1280×800. Open each one and check it shows the app, not an error or a blank page. If one is wrong, tell the user and ask for a replacement image before continuing.

- [ ] **Step 2: Swap the stand-in imports in `src/data/builds.ts`**

Replace the comment and the three image import lines with:
```ts
import calora from '../assets/builds/calora.png';
import pca from '../assets/builds/pca.png';
import spendsmart from '../assets/builds/spendsmart.png';
```

Run: `npx vitest run`
Expected: PASS.

- [ ] **Step 3: Add failing strip tests to `tests/e2e/home.spec.ts`**

Add to the top-level imports:
```ts
import { builds } from '../../src/data/builds';
```
Append:
```ts
test.describe('between the builds', () => {
  test('renders 3 app cards with links and an informational How I build card', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('[data-motion="build-card"]');
    await expect(cards).toHaveCount(4);
    const apps = builds.filter((b) => b.kind === 'app');
    for (const [i, b] of apps.entries()) {
      await expect(cards.nth(i)).toHaveAttribute('href', b.href);
      await expect(cards.nth(i)).toContainText(b.title);
      await expect(cards.nth(i)).toContainText('Live ↗');
    }
    await expect(cards.nth(3)).toContainText('How I build');
    expect(await cards.nth(3).evaluate((el) => el.tagName)).not.toBe('A');
    await expect(cards.nth(3).locator('a')).toHaveCount(0);
  });

  test('strip scrolls horizontally', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    const { scrollWidth, clientWidth } = await track.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
    await track.evaluate((el) => el.scrollBy({ left: 200, behavior: 'instant' }));
    expect(await track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 4: Run and watch it fail**

Run: `npx playwright test tests/e2e/home.spec.ts -g "between the builds"`
Expected: FAIL (0 cards).

- [ ] **Step 5: Write `src/components/BuildCard.astro`**

```astro
---
import { Image } from 'astro:assets';
import type { Build } from '../data/builds';

interface Props { build: Build }
const { build: b } = Astro.props;
---
{b.kind === 'app' ? (
  <a class={`build build--${b.color}`} href={b.href} data-motion="build-card" draggable="false">
    <div class="build__screen">
      <Image src={b.image} alt={b.imageAlt} widths={[340, 680]} sizes="340px" loading="lazy" draggable="false" />
    </div>
    <h3 class="build__title">{b.title}</h3>
    <p class="build__desc">{b.description}</p>
    <span class="build__live">Live ↗</span>
  </a>
) : (
  <div class={`build build--${b.color}`} data-motion="build-card">
    <h3 class="build__title">{b.title}</h3>
    <ol class="build__steps">
      {b.steps.map((s) => <li>{s}</li>)}
    </ol>
  </div>
)}

<style>
  .build {
    display: flex; flex-direction: column; gap: var(--s-1);
    width: 340px; height: 100%; padding: var(--s-2);
    border-radius: var(--radius-card);
    color: #fff;
  }
  .build--sage { background: var(--build-sage); }
  .build--plum { background: var(--build-plum); }
  .build--orange { background: var(--build-orange); }
  .build--ink { background: var(--build-ink); justify-content: flex-end; }
  .build__screen { overflow: hidden; border-radius: 12px; aspect-ratio: 16 / 10; margin-bottom: var(--s-1); }
  .build__screen :global(img) { width: 100%; height: 100%; object-fit: cover; object-position: top; }
  .build__title { font-size: 20px; font-weight: 500; }
  .build__desc { font-size: 15px; line-height: 1.4; }
  .build__live { margin-top: auto; font-family: var(--font-mono); font-size: var(--fs-label); text-transform: uppercase; letter-spacing: 0.04em; }
  .build__steps { display: grid; gap: var(--s-1); margin-top: var(--s-1); font-family: var(--font-mono); font-size: 13px; counter-reset: step; }
  .build__steps li { counter-increment: step; }
  .build__steps li::before { content: '0' counter(step) '  '; opacity: 0.7; white-space: pre; }
  @media (max-width: 639px) { .build { width: 280px; } }
</style>
```

- [ ] **Step 6: Write `src/components/BuildsStrip.astro`**

```astro
---
import BuildCard from './BuildCard.astro';
import type { Build } from '../data/builds';

interface Props { builds: Build[] }
const { builds } = Astro.props;
---
<section id="builds" class="builds" aria-labelledby="builds-title">
  <div class="container builds__header">
    <h2 id="builds-title" class="label">Between the builds</h2>
    <p class="builds__intro">Side projects I design, code and ship end to end.</p>
  </div>
  <div class="container">
    <div class="builds__track" data-motion="builds-track" tabindex="0" role="region" aria-label="Side projects, scrolls horizontally">
      <ul class="builds__list">
        {builds.map((b) => <li><BuildCard build={b} /></li>)}
      </ul>
    </div>
  </div>
</section>

<style>
  .builds { padding-block: var(--s-4) var(--s-8); }
  .builds__header { display: grid; gap: var(--s-1); margin-bottom: var(--s-3); }
  .builds__intro { font-size: 18px; }
  .builds__track { overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; border-radius: var(--radius-card); }
  .builds__track::-webkit-scrollbar { display: none; }
  .builds__list { display: flex; gap: var(--s-3); width: max-content; padding-block: var(--s-1); }
  .builds__list > li { display: flex; }
</style>
```

- [ ] **Step 7: Add to `src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Hero from '../components/Hero.astro';
import WorkGrid from '../components/WorkGrid.astro';
import BuildsStrip from '../components/BuildsStrip.astro';
import ContactCta from '../components/ContactCta.astro';
import { projects } from '../data/projects';
import { builds } from '../data/builds';
---
<Base
  title="Purnet Moirangthem — Product Designer"
  description="Senior product designer for agentic AI platforms and enterprise SaaS. Systems thinking, craft, and code-literate prototyping."
>
  <Hero />
  <WorkGrid projects={projects} />
  <BuildsStrip builds={builds} />
  <ContactCta />
</Base>
```

- [ ] **Step 8: Run tests to verify they pass**

Run: `npm test && npx playwright test`
Expected: all PASS.

- [ ] **Step 9: Commit**

```bash
git add scripts/capture-builds.mjs src/assets/builds src/data/builds.ts src/components/BuildsStrip.astro src/components/BuildCard.astro src/pages/index.astro tests/e2e/home.spec.ts
git commit -m "feat: add Between the Builds strip with live app screens

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Motion core, pure helpers, nav hide/show

**Files:**
- Create: `src/motion/types.ts`, `src/motion/math.ts`, `src/motion/index.ts`, `src/motion/nav.ts`, `tests/unit/math.test.ts`, `tests/e2e/motion.spec.ts`
- Modify: `src/layouts/Base.astro` (boot script)

**Interfaces:**
- Produces:
  - `interface MotionEnv { reduced: boolean; coarse: boolean }`, `type Destroy = () => void`, `type MotionInit = (env: MotionEnv) => Destroy`
  - `math.ts`: `clamp(v, min, max): number`; `interface Box { left; top; width; height }`; `tiltFromPointer(x, y, box, max = 3): { rotateX: number; rotateY: number }`; `magneticOffset(x, y, box, strength = 0.3): { x: number; y: number }`; `parallaxOffset(clientX, viewportWidth, range = 40): number`; `iconDrift(px, py, cx, cy, factor = 0.02, max = 6): { x: number; y: number }`; `nearestSnap(value, points: number[]): number`; `wheelToScroll(scrollLeft, maxScroll, deltaX, deltaY): { next: number; consume: boolean }`; `velocityTilt(delta, k = 0.35, max = 4): number`
  - `index.ts`: `readEnv(): MotionEnv`, `start(): Destroy`. It also sets `window.__motion = { gsap, ScrollTrigger }` for tests.
  - `nav.ts`: `initNav: MotionInit`

- [ ] **Step 1: Write failing math tests**

`tests/unit/math.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  clamp, tiltFromPointer, magneticOffset, parallaxOffset, iconDrift, nearestSnap, wheelToScroll, velocityTilt,
} from '../../src/motion/math';

const box = { left: 100, top: 100, width: 200, height: 100 };

describe('clamp', () => {
  it('bounds values', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('tiltFromPointer', () => {
  it('is flat at the center', () => {
    expect(tiltFromPointer(200, 150, box)).toEqual({ rotateX: 0, rotateY: 0 });
  });
  it('tilts toward the pointer at the corners', () => {
    expect(tiltFromPointer(300, 100, box)).toEqual({ rotateX: 3, rotateY: 3 });
    expect(tiltFromPointer(100, 200, box)).toEqual({ rotateX: -3, rotateY: -3 });
  });
  it('clamps outside the box and respects max', () => {
    expect(tiltFromPointer(9999, 150, box, 2)).toEqual({ rotateX: 0, rotateY: 2 });
  });
});

describe('magneticOffset', () => {
  it('pulls toward the pointer by strength', () => {
    expect(magneticOffset(300, 150, box, 0.5)).toEqual({ x: 50, y: 0 });
    expect(magneticOffset(200, 150, box)).toEqual({ x: 0, y: 0 });
  });
});

describe('parallaxOffset', () => {
  it('maps the viewport to -range..range', () => {
    expect(parallaxOffset(0, 1000, 40)).toBe(-40);
    expect(parallaxOffset(500, 1000, 40)).toBe(0);
    expect(parallaxOffset(1000, 1000, 40)).toBe(40);
    expect(parallaxOffset(2000, 1000, 40)).toBe(40);
  });
});

describe('iconDrift', () => {
  it('drifts a few px toward the pointer, capped', () => {
    expect(iconDrift(200, 100, 100, 100)).toEqual({ x: 2, y: 0 });
    expect(iconDrift(5000, -5000, 0, 0)).toEqual({ x: 6, y: -6 });
  });
});

describe('nearestSnap', () => {
  it('picks the closest point', () => {
    expect(nearestSnap(170, [0, 364, 728])).toBe(0);
    expect(nearestSnap(190, [0, 364, 728])).toBe(364);
    expect(nearestSnap(999, [0, 364, 728])).toBe(728);
  });
  it('returns the value when there are no points', () => {
    expect(nearestSnap(42, [])).toBe(42);
  });
});

describe('wheelToScroll', () => {
  it('converts vertical wheel to horizontal scroll inside bounds', () => {
    expect(wheelToScroll(0, 500, 0, 100)).toEqual({ next: 100, consume: true });
  });
  it('lets the page scroll at the ends', () => {
    expect(wheelToScroll(500, 500, 0, 100)).toEqual({ next: 500, consume: false });
    expect(wheelToScroll(0, 500, 0, -100)).toEqual({ next: 0, consume: false });
  });
  it('ignores mostly-horizontal gestures (native handles them)', () => {
    expect(wheelToScroll(100, 500, 80, 10)).toEqual({ next: 100, consume: false });
  });
});

describe('velocityTilt', () => {
  it('tilts against motion and caps', () => {
    expect(velocityTilt(0)).toBe(0);
    expect(velocityTilt(4)).toBe(-1.4);
    expect(velocityTilt(-100)).toBe(4);
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx vitest run tests/unit/math.test.ts`
Expected: FAIL, `Cannot find module '../../src/motion/math'`.

- [ ] **Step 3: Write `src/motion/math.ts`**

```ts
export interface Box { left: number; top: number; width: number; height: number }

/** Rounds to 2 decimals and normalizes -0 to 0. */
const r = (n: number) => Math.round(n * 100) / 100 + 0;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Degrees of tilt toward the pointer. Right edge → rotateY +max, top edge → rotateX +max. */
export function tiltFromPointer(x: number, y: number, box: Box, max = 3) {
  const nx = clamp((x - box.left) / box.width, 0, 1) * 2 - 1;
  const ny = clamp((y - box.top) / box.height, 0, 1) * 2 - 1;
  return { rotateX: r(-ny * max), rotateY: r(nx * max) };
}

export function magneticOffset(x: number, y: number, box: Box, strength = 0.3) {
  return {
    x: r((x - (box.left + box.width / 2)) * strength),
    y: r((y - (box.top + box.height / 2)) * strength),
  };
}

export function parallaxOffset(clientX: number, viewportWidth: number, range = 40) {
  return r(clamp((clientX / viewportWidth) * 2 - 1, -1, 1) * range);
}

export function iconDrift(px: number, py: number, cx: number, cy: number, factor = 0.02, max = 6) {
  return { x: r(clamp((px - cx) * factor, -max, max)), y: r(clamp((py - cy) * factor, -max, max)) };
}

export function nearestSnap(value: number, points: number[]) {
  if (!points.length) return value;
  return points.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best), points[0]);
}

export function wheelToScroll(scrollLeft: number, maxScroll: number, deltaX: number, deltaY: number) {
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return { next: scrollLeft, consume: false };
  const next = clamp(scrollLeft + deltaY, 0, maxScroll);
  return { next, consume: next !== scrollLeft };
}

export function velocityTilt(delta: number, k = 0.35, max = 4) {
  return r(clamp(-delta * k, -max, max));
}
```

- [ ] **Step 4: Run the math tests**

Run: `npx vitest run tests/unit/math.test.ts`
Expected: PASS.

- [ ] **Step 5: Write `src/motion/types.ts`, `src/motion/nav.ts`, `src/motion/index.ts`**

`src/motion/types.ts`:
```ts
export interface MotionEnv { reduced: boolean; coarse: boolean }
export type Destroy = () => void;
export type MotionInit = (env: MotionEnv) => Destroy;
```

`src/motion/nav.ts`:
```ts
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

export const initNav: MotionInit = (env) => {
  const nav = document.querySelector<HTMLElement>('[data-motion="nav"]');
  if (!nav) return () => {};
  let hidden = false;
  const setVisible = (visible: boolean) => {
    if (hidden === !visible) return;
    hidden = !visible;
    gsap.to(nav, { yPercent: visible ? 0 : -100, duration: env.reduced ? 0 : 0.35, ease: 'power2.out', overwrite: true });
  };
  const menuOpen = () => document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded') === 'true';
  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (menuOpen() || self.scroll() < 120) return setVisible(true);
      setVisible(self.direction !== 1);
    },
  });
  const onFocus = () => setVisible(true);
  nav.addEventListener('focusin', onFocus);
  return () => {
    st.kill();
    nav.removeEventListener('focusin', onFocus);
    gsap.killTweensOf(nav);
    gsap.set(nav, { clearProps: 'transform' });
  };
};
```

`src/motion/index.ts`:
```ts
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { SplitText } from 'gsap/SplitText';
import type { Destroy, MotionEnv, MotionInit } from './types';
import { initNav } from './nav';

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, SplitText);

const MODULES: MotionInit[] = [initNav];

export function readEnv(): MotionEnv {
  return {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    coarse: matchMedia('(pointer: coarse)').matches || !matchMedia('(hover: hover)').matches,
  };
}

export function start(): Destroy {
  const env = readEnv();
  const destroys: Destroy[] = [];
  for (const init of MODULES) {
    try {
      destroys.push(init(env));
    } catch (err) {
      console.warn('[motion] init failed', err);
    }
  }
  document.documentElement.classList.remove('motion-pending', 'hero-pending');
  (window as unknown as { __motion?: unknown }).__motion = { gsap, ScrollTrigger };
  return () => {
    for (const d of destroys.splice(0).reverse()) {
      try { d(); } catch (err) { console.warn('[motion] destroy failed', err); }
    }
  };
}
```

- [ ] **Step 6: Boot motion from `src/layouts/Base.astro`**

Add this just before `</body>`:
```astro
    <script>
      import { start } from '../motion/index';
      let destroy = start();
      addEventListener('pagehide', () => destroy());
      addEventListener('pageshow', (e) => {
        if ((e as PageTransitionEvent).persisted) destroy = start();
      });
    </script>
```

- [ ] **Step 7: Write motion e2e tests**

`tests/e2e/motion.spec.ts`:
```ts
import { test, expect, type Page } from '@playwright/test';
import { collectErrors } from './helpers';

async function activeTweens(page: Page): Promise<number> {
  return page.evaluate(() => {
    const m = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion;
    return m.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length;
  });
}

test('motion boots without console errors and clears pending classes', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.waitForFunction(() => 'gsap' in ((window as unknown as { __motion?: object }).__motion ?? {}));
  const cls = await page.evaluate(() => document.documentElement.className);
  expect(cls).not.toContain('pending');
  expect(errors).toEqual([]);
});

test('nav hides on scroll down and returns on scroll up', async ({ page }) => {
  await page.goto('/');
  const nav = page.locator('[data-motion="nav"]');
  await page.evaluate(() => window.scrollBy(0, 800));
  await expect.poll(async () => (await nav.boundingBox())?.y ?? 0).toBeLessThan(-40);
  await page.evaluate(() => window.scrollBy(0, -200));
  await expect.poll(async () => (await nav.boundingBox())?.y ?? -100).toBeGreaterThanOrEqual(-1);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no GSAP tween is running after load', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(800);
    expect(await activeTweens(page)).toBe(0);
  });
});
```

- [ ] **Step 8: Run all tests**

Run: `npm test && npx playwright test`
Expected: all PASS.

- [ ] **Step 9: Commit**

```bash
git add src/motion tests/unit/math.test.ts tests/e2e/motion.spec.ts src/layouts/Base.astro
git commit -m "feat: add motion core with env detection, cleanup and nav hide/show

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Hero motion

**Files:**
- Create: `src/motion/hero.ts`
- Modify: `src/motion/index.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: hero `data-motion` targets (Task 5), `iconDrift` (Task 8), `MotionInit`
- Produces: `initHero: MotionInit`. Session key `pm-hero-played` = `'1'` once the entrance finishes. (The Base head script reads the same key.)

- [ ] **Step 1: Add failing hero motion tests to `tests/e2e/motion.spec.ts`**

```ts
test.describe('hero motion', () => {
  test('entrance plays once per session and ends fully visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    const opacities = await page.locator('[data-motion="hero-letter"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(new Set(opacities)).toEqual(new Set(['1']));
    expect(await page.locator('.hero__line').count()).toBe(0); // SplitText reverted
  });

  test('entrance is skipped on reload in the same session', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    await page.reload();
    const firstLetter = page.locator('[data-motion="hero-letter"]').first();
    expect(await firstLetter.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('icons drift toward the cursor on desktop', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    await page.mouse.move(1400, 880);
    await expect.poll(() => page.locator('[data-motion="hero-icon"]').first().evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/motion.spec.ts -g "hero motion"`
Expected: FAIL (session key never set).

- [ ] **Step 3: Write `src/motion/hero.ts`**

```ts
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { iconDrift } from './math';
import type { Destroy, MotionInit } from './types';

const PLAYED_KEY = 'pm-hero-played';

function readPlayed(): boolean {
  try { return sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { return false; }
}
function markPlayed() {
  try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}

function idle(root: HTMLElement): Destroy {
  const icons = Array.from(root.querySelectorAll<HTMLElement>('[data-motion="hero-icon"]'));
  const movers = icons.map((el) => ({
    el,
    x: gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' }),
    y: gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' }),
  }));
  const onMove = (e: PointerEvent) => {
    for (const m of movers) {
      const r = m.el.getBoundingClientRect();
      const d = iconDrift(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2);
      m.x(d.x);
      m.y(d.y);
    }
  };
  const wobble = (e: Event) => {
    gsap.to(e.currentTarget as HTMLElement, { keyframes: { rotation: [0, -12, 10, -6, 0] }, duration: 0.6, ease: 'power1.inOut', overwrite: 'auto' });
  };
  const impact = root.querySelector<HTMLElement>('[data-motion="hero-impact"]');
  const shimmer = root.querySelector<HTMLElement>('[data-motion="hero-shimmer"]');
  const onShimmer = () => {
    if (!shimmer) return;
    gsap.fromTo(shimmer, { xPercent: -100, opacity: 1 }, {
      xPercent: 100, duration: 0.8, ease: 'power2.inOut', overwrite: true,
      onComplete: () => { gsap.set(shimmer, { opacity: 0 }); },
    });
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  icons.forEach((el) => el.addEventListener('pointerenter', wobble));
  impact?.addEventListener('pointerenter', onShimmer);

  return () => {
    window.removeEventListener('pointermove', onMove);
    icons.forEach((el) => el.removeEventListener('pointerenter', wobble));
    impact?.removeEventListener('pointerenter', onShimmer);
    gsap.killTweensOf([...icons, shimmer].filter(Boolean) as HTMLElement[]);
    gsap.set(icons, { clearProps: 'transform' });
  };
}

export const initHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="hero"]');
  if (!root || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  const startIdle = () => { if (!env.coarse) cleanups.push(idle(root)); };
  const ctx = gsap.context(() => {}, root);

  if (readPlayed()) {
    startIdle();
  } else {
    ctx.add(() => {
      const letters = root.querySelectorAll('[data-motion="hero-letter"]');
      const underline = root.querySelector('[data-motion="hero-underline"]');
      const pitch = root.querySelector<HTMLElement>('[data-motion="hero-pitch"]');
      const pills = root.querySelectorAll('[data-motion="hero-pill"]');
      if (!pitch) return;
      const split = new SplitText(pitch, { type: 'lines', linesClass: 'hero__line' });
      const icons = pitch.querySelectorAll('[data-motion="hero-icon"]');

      gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          split.revert();
          markPlayed();
          startIdle();
        },
      })
        .from(letters, { yPercent: 100, opacity: 0, duration: 0.5, stagger: 0.015 })
        .from(underline, { scaleX: 0, transformOrigin: 'left center', duration: 0.4 }, '-=0.3')
        .from(split.lines, { y: 16, opacity: 0, duration: 0.5, stagger: 0.06 }, '-=0.25')
        .from(icons, { scale: 0, duration: 0.45, ease: 'back.out(2.5)', stagger: 0.06 }, '-=0.4')
        .from(pills, { x: -16, opacity: 0, duration: 0.35, stagger: 0.06 }, '-=0.3');
    });
  }

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
```

- [ ] **Step 4: Register the module in `src/motion/index.ts`**

Add `import { initHero } from './hero';` and change the list to:
```ts
const MODULES: MotionInit[] = [initNav, initHero];
```

- [ ] **Step 5: Run tests**

Run: `npx playwright test tests/e2e/motion.spec.ts tests/e2e/home.spec.ts`
Expected: PASS, including reduced motion (0 active tweens) and no-JS visibility.

- [ ] **Step 6: Manual check**

Run `npm run dev`, open `http://localhost:4321` in a private window (fresh session) and watch the entrance: letters → underline → pitch lines → icons pop → pills. Hover an emoji (wobble) and *effortless* (sage shimmer sweep). Reload: no entrance.

- [ ] **Step 7: Commit**

```bash
git add src/motion/hero.ts src/motion/index.ts tests/e2e/motion.spec.ts
git commit -m "feat: add hero entrance (once per session), icon drift, wobble and shimmer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Tile motion

**Files:**
- Create: `src/motion/tiles.ts`
- Modify: `src/motion/index.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: tile `data-motion` targets (Task 6), `tiltFromPointer`
- Produces: `initTiles: MotionInit`

Ownership (motion rule 1): the article `[data-motion="tile"]` owns entrance `y` and `opacity`. `[data-motion="tile-media"]` owns hover `y`, `rotationX` and `rotationY`. The screen `img` owns `scale` and `yPercent`. `[data-motion="tile-arrow"]` owns `rotation`.

- [ ] **Step 1: Add failing tile motion tests**

Append to `tests/e2e/motion.spec.ts`:
```ts
test.describe('tile motion', () => {
  test('tiles fade in on scroll and end fully visible', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-motion="tile"]').last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).join(','))).toBe('1,1,1,1');
  });

  test('hover rotates the arrow and counts the metric up', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const tile = page.locator('[data-motion="tile"]').first();
    await tile.scrollIntoViewIfNeeded();
    await expect.poll(() => tile.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await tile.locator('[data-motion="tile-media"]').hover({ position: { x: 40, y: 40 } });
    await expect.poll(() => tile.locator('[data-motion="tile-arrow"]').evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
    await expect.poll(() => tile.locator('[data-motion="tile-count"]').textContent()).toBe('100');
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/motion.spec.ts -g "tile motion"`
Expected: the hover test FAILS (no arrow transform). The scroll test may already pass because tiles are visible by default. That's fine; it guards against regressions.

- [ ] **Step 3: Write `src/motion/tiles.ts`**

```ts
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { tiltFromPointer } from './math';
import type { Destroy, MotionInit } from './types';

interface TileHover { enter(): void; leave(): void; move(e: PointerEvent): void; kill(): void }

function tileHover(tile: HTMLElement, allowTilt: boolean): TileHover {
  const media = tile.querySelector<HTMLElement>('[data-motion="tile-media"]');
  const img = tile.querySelector<HTMLElement>('[data-motion="tile-screen"] img');
  const arrow = tile.querySelector<HTMLElement>('[data-motion="tile-arrow"]');
  const count = tile.querySelector<HTMLElement>('[data-motion="tile-count"]');
  const target = count ? Number(count.dataset.value) : 0;
  let countTween: gsap.core.Tween | undefined;

  if (media) gsap.set(media, { transformPerspective: 900 });
  const rx = media ? gsap.quickTo(media, 'rotationX', { duration: 0.5, ease: 'power3.out' }) : () => {};
  const ry = media ? gsap.quickTo(media, 'rotationY', { duration: 0.5, ease: 'power3.out' }) : () => {};

  return {
    enter() {
      if (media) gsap.to(media, { y: -6, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      if (img) gsap.to(img, { scale: 1.06, yPercent: -3, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 45, duration: 0.35, ease: 'back.out(2)', overwrite: 'auto' });
      if (count) {
        countTween?.kill();
        const o = { v: 0 };
        countTween = gsap.to(o, {
          v: target, duration: 0.7, ease: 'power2.out',
          onUpdate: () => { count.textContent = String(Math.round(o.v)); },
        });
      }
    },
    leave() {
      if (media) gsap.to(media, { y: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      rx(0);
      ry(0);
      if (img) gsap.to(img, { scale: 1, yPercent: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      countTween?.kill();
      if (count) count.textContent = String(target);
    },
    move(e) {
      if (!allowTilt || !media) return;
      const t = tiltFromPointer(e.clientX, e.clientY, media.getBoundingClientRect());
      rx(t.rotateX);
      ry(t.rotateY);
    },
    kill() {
      countTween?.kill();
      if (count) count.textContent = String(target);
      const els = [media, img, arrow].filter(Boolean) as HTMLElement[];
      gsap.killTweensOf(els);
      gsap.set(els, { clearProps: 'transform' });
    },
  };
}

export const initTiles: MotionInit = (env) => {
  const tiles = gsap.utils.toArray<HTMLElement>('[data-motion="tile"]');
  if (!tiles.length || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {
    gsap.set(tiles, { y: 24, opacity: 0 });
    ScrollTrigger.batch(tiles, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
    });

    for (const tile of tiles) {
      const h = tileHover(tile, !env.coarse);
      cleanups.push(() => h.kill());
      if (env.coarse) {
        ScrollTrigger.create({
          trigger: tile,
          start: 'top 70%',
          once: true,
          onEnter: () => { h.enter(); gsap.delayedCall(1.2, () => h.leave()); },
        });
        continue;
      }
      const onEnter = () => h.enter();
      const onLeave = () => h.leave();
      const onMove = (e: PointerEvent) => h.move(e);
      tile.addEventListener('pointerenter', onEnter);
      tile.addEventListener('pointerleave', onLeave);
      tile.addEventListener('pointermove', onMove);
      tile.addEventListener('focusin', onEnter);
      tile.addEventListener('focusout', onLeave);
      cleanups.push(() => {
        tile.removeEventListener('pointerenter', onEnter);
        tile.removeEventListener('pointerleave', onLeave);
        tile.removeEventListener('pointermove', onMove);
        tile.removeEventListener('focusin', onEnter);
        tile.removeEventListener('focusout', onLeave);
      });
    }
  });

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
```

- [ ] **Step 4: Register in `src/motion/index.ts`**

Add `import { initTiles } from './tiles';` and set:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles];
```

- [ ] **Step 5: Run tests**

Run: `npx playwright test`
Expected: all PASS (including the reduced-motion and no-JS tests).

- [ ] **Step 6: Commit**

```bash
git add src/motion/tiles.ts src/motion/index.ts tests/e2e/motion.spec.ts
git commit -m "feat: add tile scroll entrance, hover tilt, screen pan, arrow and count-up

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Builds strip drag, inertia, wheel

**Files:**
- Create: `src/motion/builds-drag.ts`
- Modify: `src/motion/index.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: `[data-motion="builds-track"]`, `[data-motion="build-card"]` (Task 7); `wheelToScroll`, `nearestSnap`, `velocityTilt`
- Produces: `initBuilds: MotionInit`

Notes: Draggable `type: 'scrollLeft'` wraps the track's contents in a helper div. That's why the track is a `div` around the `ul` (Task 7). Draggable runs only for a fine pointer when motion is allowed; touch uses native scroll. Wheel-to-horizontal runs in every mode because it isn't motion. There is no CSS `scroll-snap`, because it would fight the inertia tween.

- [ ] **Step 1: Add failing strip motion tests**

Append to `tests/e2e/motion.spec.ts`:
```ts
test.describe('builds strip motion', () => {
  test('mouse drag scrolls the strip and does not trigger a card click', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    await track.scrollIntoViewIfNeeded();
    const box = (await track.boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width - 60, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - 300, y, { steps: 12 });
    await page.mouse.move(box.x + 60, y, { steps: 12 });
    await page.mouse.up();
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('vertical wheel over the strip scrolls it horizontally', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    await track.scrollIntoViewIfNeeded();
    await track.hover();
    await page.mouse.wheel(0, 300);
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/motion.spec.ts -g "builds strip motion"`
Expected: FAIL. Mouse drag on a native overflow container selects text or navigates instead of scrolling, and the wheel scrolls the page.

- [ ] **Step 3: Write `src/motion/builds-drag.ts`**

```ts
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { nearestSnap, velocityTilt, wheelToScroll } from './math';
import type { Destroy, MotionInit } from './types';

export const initBuilds: MotionInit = (env) => {
  const track = document.querySelector<HTMLElement>('[data-motion="builds-track"]');
  if (!track) return () => {};
  const cards = gsap.utils.toArray<HTMLElement>('[data-motion="build-card"]', track);
  const cleanups: Destroy[] = [];

  const onWheel = (e: WheelEvent) => {
    const res = wheelToScroll(track.scrollLeft, track.scrollWidth - track.clientWidth, e.deltaX, e.deltaY);
    if (!res.consume) return;
    e.preventDefault();
    track.scrollLeft = res.next;
  };
  track.addEventListener('wheel', onWheel, { passive: false });
  cleanups.push(() => track.removeEventListener('wheel', onWheel));

  if (env.reduced || env.coarse || !cards.length) {
    return () => cleanups.splice(0).forEach((c) => c());
  }

  const tilt = cards.map((c) => gsap.quickTo(c, 'rotation', { duration: 0.4, ease: 'power3.out' }));
  let last = track.scrollLeft;
  let dragged = false;

  const onScrollUpdate = () => {
    const v = velocityTilt(track.scrollLeft - last);
    last = track.scrollLeft;
    tilt.forEach((t) => t(v));
  };
  const settle = () => {
    tilt.forEach((t) => t(0));
    const max = track.scrollWidth - track.clientWidth;
    const origin = cards[0].offsetLeft;
    const points = cards.map((c) => Math.min(max, c.offsetLeft - origin));
    gsap.to(track, { scrollLeft: nearestSnap(track.scrollLeft, points), duration: 0.6, ease: 'back.out(1.6)' });
  };

  const [drag] = Draggable.create(track, {
    type: 'scrollLeft',
    inertia: true,
    edgeResistance: 0.85,
    minimumMovement: 6,
    dragClickables: true,
    cursor: 'grab',
    activeCursor: 'grabbing',
    onPress() { gsap.killTweensOf(track); last = track.scrollLeft; dragged = false; },
    onDrag() { dragged = true; onScrollUpdate(); },
    onThrowUpdate: onScrollUpdate,
    onDragEnd() { if (!this.isThrowing) settle(); },
    onThrowComplete: settle,
  });

  const blockClickAfterDrag = (e: MouseEvent) => {
    if (!dragged) return;
    e.preventDefault();
    e.stopPropagation();
    dragged = false;
  };
  track.addEventListener('click', blockClickAfterDrag, true);

  cleanups.push(() => {
    track.removeEventListener('click', blockClickAfterDrag, true);
    drag.kill();
    gsap.killTweensOf(track);
    gsap.killTweensOf(cards);
    gsap.set(cards, { clearProps: 'transform' });
  });

  return () => cleanups.splice(0).forEach((c) => c());
};
```

- [ ] **Step 4: Register in `src/motion/index.ts`**

Add `import { initBuilds } from './builds-drag';` and set:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles, initBuilds];
```

- [ ] **Step 5: Run tests**

Run: `npx playwright test`
Expected: all PASS. The Task 7 "strip scrolls horizontally" test still passes, because `scrollBy` works with Draggable attached.

- [ ] **Step 6: Manual check**

In `npm run dev`: drag the strip with a mouse. It should throw with inertia, cards should lean with speed, and it should settle onto a card edge with a slight overshoot. A plain click on a card still navigates. Trackpad horizontal swipe scrolls natively.

- [ ] **Step 7: Commit**

```bash
git add src/motion/builds-drag.ts src/motion/index.ts tests/e2e/motion.spec.ts
git commit -m "feat: add draggable inertia strip with velocity tilt, settle and wheel scroll

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Magnetic CTA and footer parallax

**Files:**
- Create: `src/motion/magnetic.ts`, `src/motion/footer.ts`
- Modify: `src/motion/index.ts`, `tests/e2e/motion.spec.ts`

**Interfaces:**
- Consumes: `[data-motion="magnetic"]` (ContactCta), `[data-motion="footer-wordmark"]` (Footer); `magneticOffset`, `parallaxOffset`
- Produces: `initMagnetic: MotionInit`, `initFooter: MotionInit`

- [ ] **Step 1: Add failing tests**

Append to `tests/e2e/motion.spec.ts`:
```ts
test.describe('cta and footer motion', () => {
  test('Let’s talk is magnetic on hover', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const cta = page.locator('[data-motion="magnetic"]');
    await cta.scrollIntoViewIfNeeded();
    const b = (await cta.boundingBox())!;
    await page.mouse.move(b.x + 4, b.y + 4);
    await page.mouse.move(b.x + 8, b.y + 6);
    await expect.poll(() => cta.evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
  });

  test('footer wordmark shifts with the cursor', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const mark = page.locator('[data-motion="footer-wordmark"]');
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.mouse.move(10, 400);
    await expect.poll(() => mark.evaluate((el) => getComputedStyle(el).transform)).not.toBe('none');
  });
});
```

- [ ] **Step 2: Run and watch it fail**

Run: `npx playwright test tests/e2e/motion.spec.ts -g "cta and footer motion"`
Expected: FAIL (transform stays `none`).

- [ ] **Step 3: Write `src/motion/magnetic.ts`**

```ts
import { gsap } from 'gsap';
import { magneticOffset } from './math';
import type { Destroy, MotionInit } from './types';

export const initMagnetic: MotionInit = (env) => {
  if (env.reduced || env.coarse) return () => {};
  const els = gsap.utils.toArray<HTMLElement>('[data-motion="magnetic"]');
  const cleanups: Destroy[] = els.map((el) => {
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    const onMove = (e: PointerEvent) => {
      const o = magneticOffset(e.clientX, e.clientY, el.getBoundingClientRect(), 0.3);
      qx(o.x);
      qy(o.y);
    };
    const onLeave = () => { qx(0); qy(0); };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
    };
  });
  return () => cleanups.splice(0).forEach((c) => c());
};
```

- [ ] **Step 4: Write `src/motion/footer.ts`**

```ts
import { gsap } from 'gsap';
import { parallaxOffset } from './math';
import type { MotionInit } from './types';

export const initFooter: MotionInit = (env) => {
  const mark = document.querySelector<HTMLElement>('[data-motion="footer-wordmark"]');
  if (!mark || env.reduced || env.coarse) return () => {};
  const qx = gsap.quickTo(mark, 'x', { duration: 1.2, ease: 'power3.out' });
  const onMove = (e: PointerEvent) => qx(parallaxOffset(e.clientX, window.innerWidth, 40));
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    gsap.killTweensOf(mark);
    gsap.set(mark, { clearProps: 'transform' });
  };
};
```

- [ ] **Step 5: Register in `src/motion/index.ts`**

Add `import { initMagnetic } from './magnetic';` and `import { initFooter } from './footer';`, then set:
```ts
const MODULES: MotionInit[] = [initNav, initHero, initTiles, initBuilds, initMagnetic, initFooter];
```

- [ ] **Step 6: Run the full suite**

Run: `npm test && npx playwright test`
Expected: all PASS.

- [ ] **Step 7: Commit**

```bash
git add src/motion/magnetic.ts src/motion/footer.ts src/motion/index.ts tests/e2e/motion.spec.ts
git commit -m "feat: add magnetic CTA and footer wordmark parallax

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Acceptance gates, deploy preview, user review

**Files:**
- Create: `scripts/lighthouse.mjs`, `scripts/check-urls.sh`

**Interfaces:**
- Consumes: the whole site.
- Produces: a Vercel preview URL that passes the checks, plus a report to the user.

- [ ] **Step 1: Write `scripts/lighthouse.mjs`**

```js
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:4321/';
const out = '.lighthouse/home.json';
mkdirSync('.lighthouse', { recursive: true });

execFileSync('npx', [
  'lighthouse', url, '--quiet',
  '--output=json', `--output-path=${out}`,
  '--only-categories=performance,accessibility,best-practices',
  '--chrome-flags=--headless=new',
], { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromium.executablePath() } });

const { categories, audits } = JSON.parse(readFileSync(out, 'utf8'));
let ok = true;
for (const [id, c] of Object.entries(categories)) {
  const score = Math.round(c.score * 100);
  console.log(`${id.padEnd(16)} ${score}${score < 90 ? '  ← below 90' : ''}`);
  if (score < 90) ok = false;
}
const cls = audits['cumulative-layout-shift'].numericValue;
console.log(`${'CLS'.padEnd(16)} ${cls.toFixed(3)}${cls >= 0.1 ? '  ← not < 0.1' : ''}`);
if (cls >= 0.1) ok = false;
process.exit(ok ? 0 : 1);
```
Lighthouse's default form factor is mobile, which matches the spec.

- [ ] **Step 2: Write `scripts/check-urls.sh`**

```bash
#!/usr/bin/env bash
# Usage: scripts/check-urls.sh https://<deployment-url>
set -euo pipefail
BASE="${1:?usage: scripts/check-urls.sh https://<deployment-url>}"
fail=0

check() {
  local code
  code=$(curl -s -o /dev/null -L -w '%{http_code}' "$BASE$1")
  if [ "$code" = "200" ]; then echo "ok   $code $1"; else echo "FAIL $code $1"; fail=1; fi
}

for p in / \
  /work/auto-qa /work/auto-qa.html \
  /work/employee-experience /work/employee-experience.html \
  /work/wiseway /work/wiseway.html \
  /build-lab /build-lab.html \
  /build-lab/calora /build-lab/calora.html /build-lab/pca.html /build-lab/spendsmart.html \
  /contact /contact.html \
  /assets/Purnet_resume.pdf; do
  check "$p"
done

if curl -sI "$BASE/assets/Purnet_resume.pdf" | tr -d '\r' | grep -qi '^content-disposition:.*attachment'; then
  echo "ok   CV Content-Disposition: attachment"
else
  echo "FAIL CV Content-Disposition missing"; fail=1
fi
if curl -sI "$BASE/" | tr -d '\r' | grep -qi '^content-security-policy:'; then
  echo "ok   CSP header present"
else
  echo "FAIL CSP header missing"; fail=1
fi
exit $fail
```
Run: `chmod +x scripts/check-urls.sh`

- [ ] **Step 3: Run local gates**

```bash
npm run check
npm test
npx playwright test
npm run build
npm run preview > /tmp/astro-preview.log 2>&1 &
PREVIEW_PID=$!
sleep 4
npm run lighthouse
kill $PREVIEW_PID
```
Expected: `astro check` reports 0 errors, all tests PASS, and every Lighthouse category is ≥ 90 with CLS < 0.1. If performance is below 90, look first at the LCP element in `.lighthouse/home.json` (`largest-contentful-paint-element`). If it is the hero name hidden by `hero-pending`, drop the name letters from the pending CSS and from the entrance, keeping the rest of the entrance. Fix, re-run, and only then continue.

- [ ] **Step 4: Commit and push**

```bash
git add scripts/lighthouse.mjs scripts/check-urls.sh
git commit -m "chore: add Lighthouse and deployed-URL acceptance scripts

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push origin v3-astro
```

- [ ] **Step 5: Verify the Vercel preview**

Find the preview URL for the pushed commit (Vercel dashboard, or the Vercel MCP `list_deployments` for project `prj_gzU3ZKzB0sbI0OwBQffrJIhV4yNx`). Wait for state READY. If the build fails, read the build logs and fix. A common cause is the Node version: `engines.node` must be `24.x`.

Run: `scripts/check-urls.sh https://<preview-url>` and `npm run lighthouse -- https://<preview-url>`
Expected: every line `ok`, and Lighthouse ≥ 90 with CLS < 0.1. If curl returns 401, the preview has Vercel deployment protection. Run these checks in a logged-in browser instead, or ask the user to share a bypass link. Don't disable protection.

- [ ] **Step 6: Manual review pass**

Check on the preview URL and note results:
- Chrome and Safari desktop: entrance, tile hover, strip drag, magnetic CTA and wordmark parallax all behave, and nothing jumps.
- 390px width (iOS Safari or Android Chrome, or devtools): 1-column grid, tile hover plays once on scroll-in, the strip swipes natively, and the menu opens and closes.
- macOS "Reduce motion" on: no entrance, no tilt, drift or parallax, and the strip still scrolls.
- Keyboard only: Tab reaches skip link, nav, every tile, every build card, the CTA and footer links, each with a visible sage ring.

- [ ] **Step 7: Hand off to the user**

Send the user the preview URL with the gate results (Lighthouse scores, `check-urls` output, test counts). Ask them to approve the homepage before Phase 2, and list the tuning knobs: motion durations and easing in `src/motion/*.ts`, the strip settle ease, and the tile pan amount.

---

## Self-review (done while writing)

- **Spec coverage:** scaffold (T1); tokens and type (T2); data in `src/data/*` (T3); nav with About hidden and mobile menu, CTA, footer (T4); hero (T5); 2×2 grid with chip, media, title ↗, tags, and tile 04 as a non-link "coming soon" card with no chip (T6, per user decision); Between the Builds with 3 links and an informational card (T7); motion rules: single owner, destroy, compositor-only, progressive enhancement, reduced motion, coarse pointer (T8–T12); nav hide/show (T8); hero entrance and idle (T9); tile scroll, hover and count-up (T10); strip drag, inertia, wheel and tilt (T11); footer parallax and magnetic CTA (T12); legacy URLs and vercel headers (T1, T13); Playwright smoke tests: console errors, tile and card links, legacy 200s, strip scroll, reduced-motion zero tweens (T1, T4, T6–T8); Lighthouse and CLS (T13); manual browsers and keyboard (T13); user approval on preview (T13). Tile click uses a cross-document view transition (CSS `@view-transition` in T2), which is the spec's "normal fade navigation".
- **Out of scope, as the spec says:** new case-study, About and restyled Contact pages; the tile→hero morph; OG regeneration; the swap to `main`.
- **Type consistency:** `MotionInit`, `MotionEnv` and `Destroy` are defined in T8 and used by T9–T12. Every `data-motion` name used in T8–T12 is produced in T4–T7. `metricText`, `projects`, `builds` and `SITE` keep the same names across T0, T3, T6, T7 and the tests. `Project.metric` and `Project.href` are optional; T6 and T10 guard for both (T10's `tileHover` already handles a missing arrow and count).
