import { test, expect } from '@playwright/test';
import { gsapProp, motionReady } from './helpers';

// Playwright's loader cannot import projects.ts (it pulls in .png assets), so mirror the
// fields the tests need. tests/unit/data.test.ts covers the real data module.
const projects: { title: string; href?: string; metric?: string }[] = [
  { title: 'Auto QA', href: '/work/auto-qa', metric: '100% WORKFLOW ADOPTION' },
  { title: 'Employee Experience', href: '/work/employee-experience', metric: '~25% EMPLOYEE ADOPTION' },
  { title: 'WiseWay', href: '/work/wiseway', metric: 'ACADEMIC CASE STUDY' },
  { title: 'Website Redesign', metric: 'LEGACY → ACCESSIBLE' },
];

const apps = [
  { title: 'Calora', href: '/build-lab/calora.html' },
  { title: 'Post Call Analysis', href: '/build-lab/pca.html' },
  { title: 'SpendSmart', href: '/build-lab/spendsmart.html' },
];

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
    await expect(page.locator('[data-motion="hero-pill"]')).toHaveText(['Previously at Dentsu Creative | Kapture CX', 'Systems Prototyper']);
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
        await expect(tile.locator('[data-motion="tile-metric"]')).toHaveText(p.metric);
      } else {
        await expect(tile.locator('[data-motion="tile-metric"]')).toHaveCount(0);
      }
    }
    await expect(tiles.nth(3)).toContainText('Case study coming soon');
  });

  test('clicking a tile opens its case study', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-motion="tile"]').first().getByRole('link').click();
    await expect(page).toHaveURL(/\/work\/auto-qa\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Auto QA');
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

test.describe('between the builds', () => {
  test('renders 3 app cards and a How I build card that links to the About tools', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('[data-motion="build-card"]');
    await expect(cards).toHaveCount(4);
    for (const [i, b] of apps.entries()) {
      await expect(cards.nth(i)).toHaveAttribute('href', b.href);
      await expect(cards.nth(i)).toContainText(b.title);
      await expect(cards.nth(i)).toContainText('Try the app');
    }
    await expect(cards.nth(3)).toContainText('How I build');
    await expect(cards.nth(3)).toHaveAttribute('href', '/about?to=tools');
    await expect(cards.nth(3)).toContainText('See my tools');
  });

  test('cards are white with ink titles; product colour sits on the stage behind each device', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('[data-motion="build-card"]');
    for (let i = 0; i < 4; i++) {
      await expect(cards.nth(i)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await expect(cards.nth(i).locator('.build__title')).toHaveCSS('color', 'rgb(27, 27, 26)');
    }
    // sage, apricot, lemongrass: chosen to contrast with each product, not match it
    const stages = ['rgb(221, 227, 213)', 'rgb(246, 223, 200)', 'rgb(227, 239, 178)'];
    for (const [i, bg] of stages.entries()) {
      await expect(cards.nth(i).locator('.build__stage')).toHaveCSS('background-color', bg);
    }
    await expect(cards.nth(3).locator('.build__flow')).toHaveCSS('background-color', 'rgb(230, 224, 242)');
  });

  test('strip scrolls horizontally', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    const { scrollWidth, clientWidth } = await track.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
    await track.evaluate((el) => el.scrollBy({ left: 200, behavior: 'instant' }));
    expect(await track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('hover shadows fit inside the strip without clipping or widening the page', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    const room = await track.evaluate((el) => {
      const cards = [...el.querySelectorAll('[data-motion="build-card"]')];
      const t = el.getBoundingClientRect();
      el.scrollLeft = 0;
      const first = cards[0].getBoundingClientRect();
      el.scrollLeft = el.scrollWidth;
      const last = cards[cards.length - 1].getBoundingClientRect();
      const gutter = parseFloat(getComputedStyle(el.parentElement!).paddingLeft);
      return {
        top: first.top - t.top, bottom: t.bottom - first.bottom,
        left: first.left - t.left, right: t.right - last.right,
        side: Math.min(24, gutter),
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    // Shadow is 0 8px 24px: reaches 16px above, 32px below, 24px sideways (gutter-limited on mobile).
    expect(room.top).toBeGreaterThanOrEqual(15.5);
    expect(room.bottom).toBeGreaterThanOrEqual(31.5);
    expect(room.left).toBeGreaterThanOrEqual(room.side - 0.5);
    expect(room.right).toBeGreaterThanOrEqual(room.side - 0.5);
    expect(room.pageOverflow).toBeLessThanOrEqual(0);
  });
});

test.describe('build card recordings', () => {
  test('stay hidden at rest and fade in while a card is hovered', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch plays in view; covered below');
    await page.goto('/');
    await motionReady(page);
    const card = page.locator('[data-motion="build-card"]').first();
    const video = card.locator('[data-motion="build-video"]');
    await card.scrollIntoViewIfNeeded();
    await expect(video).toHaveCSS('opacity', '0');
    await card.hover();
    await expect(video).toHaveClass(/is-playing/, { timeout: 5000 });
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
    await page.mouse.move(5, 5);
    await expect(video).not.toHaveClass(/is-playing/);
    expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  });

  test('play on touch when the card is in view', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'hover devices play on hover');
    await page.goto('/');
    await motionReady(page);
    const card = page.locator('[data-motion="build-card"]').first();
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('[data-motion="build-video"]')).toHaveClass(/is-playing/, { timeout: 5000 });
  });

  test('never load under reduced motion', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    const card = page.locator('[data-motion="build-card"]').first();
    await card.scrollIntoViewIfNeeded();
    await card.hover().catch(() => {});
    await page.waitForTimeout(800);
    const v = card.locator('[data-motion="build-video"]');
    expect(await v.evaluate((el: HTMLVideoElement) => el.readyState)).toBe(0);
    await expect(v).toHaveCSS('opacity', '0');
    await ctx.close();
  });
});

test.describe('hero pitch alignment', () => {
  /** Vertical centre of each icon, and of the text line it sits on (a Range over the nearest same-line character). */
  const measureIcons = (page: import('@playwright/test').Page) => page.evaluate(() => {
    const pitch = document.querySelector('[data-motion="hero-pitch"]')!;
    const rangeRect = (node: Text, i: number) => {
      const r = document.createRange();
      r.setStart(node, i); r.setEnd(node, i + 1);
      return r.getBoundingClientRect();
    };
    const textBefore = (el: Element) => {
      let n = el.previousSibling;
      while (n && !(n.nodeType === 3 && n.textContent!.trim())) n = n.previousSibling;
      if (!n) return null;
      const t = n as Text;
      return rangeRect(t, t.data.trimEnd().length - 1);
    };
    const textAfter = (el: Element) => {
      let n = el.nextSibling;
      while (n && !(n.nodeType === 3 && n.textContent!.trim())) n = n.nextSibling;
      if (!n) return null;
      const t = n as Text;
      return rangeRect(t, t.data.length - t.data.trimStart().length);
    };
    return Array.from(pitch.querySelectorAll('[data-motion="hero-icon"]')).map((el) => {
      const r = el.getBoundingClientRect();
      const c = r.top + r.height / 2;
      const lines = [textBefore(el), textAfter(el)].filter((x): x is DOMRect => !!x).map((x) => x.top + x.height / 2);
      const line = lines.sort((a, b) => Math.abs(a - c) - Math.abs(b - c))[0];
      return { icon: c, line };
    });
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await motionReady(page);
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 6000 });
    await page.waitForTimeout(100);
  });

  test('each emoji is vertically centred on its text line', async ({ page }) => {
    for (const m of await measureIcons(page)) expect(Math.abs(m.icon - m.line), JSON.stringify(m)).toBeLessThanOrEqual(2);
  });

  test('"effortless" shares the baseline of the neighbouring text', async ({ page }) => {
    const d = await page.evaluate(() => {
      const impact = document.querySelector<HTMLElement>('[data-motion="hero-impact"]')!;
      // An empty inline-block sits on its line's baseline, so its bottom edge is the baseline.
      const probe = () => Object.assign(document.createElement('span'), { style: 'display:inline-block;width:0;height:0' });
      const inner = probe(); impact.prepend(inner);
      const outer = probe(); impact.before(outer);
      const r = { inner: inner.getBoundingClientRect().bottom, outer: outer.getBoundingClientRect().bottom };
      inner.remove(); outer.remove();
      return r;
    });
    expect(Math.abs(d.inner - d.outer), JSON.stringify(d)).toBeLessThanOrEqual(2);
  });

  test('after hovering an emoji it stays centred with no x/y offset', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'hover effects are off under a coarse pointer');
    const n = await page.locator('[data-motion="hero-icon"]').count();
    for (let i = 0; i < n; i++) {
      await page.locator('[data-motion="hero-icon"]').nth(i).hover();
      await page.mouse.move(700, 600); // lets the cursor drift elsewhere, as a real user would
      await expect.poll(() => gsapProp(page, '[data-motion="hero-icon"]', 'rotation', i), { timeout: 3000 }).toBe(0);
      await page.waitForTimeout(800); // any drift tween would have settled by now
      expect(await gsapProp(page, '[data-motion="hero-icon"]', 'x', i)).toBe(0);
      expect(await gsapProp(page, '[data-motion="hero-icon"]', 'y', i)).toBe(0);
    }
    for (const m of await measureIcons(page)) expect(Math.abs(m.icon - m.line), JSON.stringify(m)).toBeLessThanOrEqual(2);
  });
});

test.describe('contact CTA pill', () => {
  test('is an ink pill named "Let’s talk" that goes to /contact', async ({ page }) => {
    await page.goto('/');
    const cta = page.getByRole('link', { name: 'Let’s talk', exact: true });
    await expect(cta).toHaveCSS('background-color', 'rgb(27, 27, 26)');
    const { h, r } = await cta.evaluate((el) => ({ h: el.getBoundingClientRect().height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) }));
    expect(r).toBeGreaterThanOrEqual(h / 2);
    await cta.click();
    await expect(page).toHaveURL(/\/contact$/);
  });
});
