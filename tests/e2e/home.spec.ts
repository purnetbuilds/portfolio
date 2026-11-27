import { test, expect } from '@playwright/test';

// Playwright's loader cannot import projects.ts (it pulls in .png assets), so mirror the
// fields the tests need. tests/unit/data.test.ts covers the real data module.
const projects: { title: string; href?: string; metric?: string }[] = [
  { title: 'Auto QA', href: '/work/auto-qa', metric: '100% WORKFLOW ADOPTION' },
  { title: 'Employee Experience', href: '/work/employee-experience', metric: '~25% TEAM EFFICIENCY' },
  { title: 'WiseWay', href: '/work/wiseway', metric: 'ACADEMIC CASE STUDY' },
  { title: 'Website Redesign' },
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
  test('renders 3 app cards with links and an informational How I build card', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('[data-motion="build-card"]');
    await expect(cards).toHaveCount(4);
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
