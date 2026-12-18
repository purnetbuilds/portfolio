import { test, expect, type Page } from '@playwright/test';
import { SITE } from '../../src/data/site';
import { activeTweens, collectErrors, gsapProp, motionReady } from './helpers';

const PRINCIPLES = ['Systems thinking', 'AI-assisted breadth', 'Build-ready design', 'Strategic collaboration', 'Business-aware design', 'Rapid iteration'];
const TOOLS = ['Figma', 'Claude', 'Framer', 'Gemini', 'GitHub', 'Vercel'];

async function openNav(page: Page, mobile: boolean) {
  if (mobile) {
    await page.locator('[data-menu-toggle]').click();
    return page.locator('[data-menu]');
  }
  return page.getByRole('navigation', { name: 'Primary' });
}

test.describe('nav About link', () => {
  for (const path of ['/', '/work/auto-qa', '/contact']) {
    test(`present on ${path} and goes to /about`, async ({ page }, info) => {
      await page.goto(path);
      const nav = await openNav(page, info.project.name === 'mobile');
      const link = nav.getByRole('link', { name: 'About' });
      await expect(link).toHaveAttribute('href', '/about');
      await link.click();
      await expect(page).toHaveURL(/\/about$/);
    });
  }

  test('sits between Work and Resume and is current on /about', async ({ page }, info) => {
    await page.goto('/about');
    const nav = await openNav(page, info.project.name === 'mobile');
    const names = await nav.getByRole('link').allTextContents();
    expect(names).toEqual(['Work', 'About', 'Resume (PDF)', 'Contact']);
    await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
    await expect(nav.getByRole('link', { name: 'Work' })).not.toHaveAttribute('aria-current', 'page');
  });
});

test.describe('about content', () => {
  test('heading, steps, cards and tiles', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: "Hi, I'm Purnet", exact: true })).toBeVisible();
    await expect(page).toHaveTitle('About — Purnet Moirangthem');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/about$/);
    await expect(page.locator('ol[data-about="steps"] > li')).toHaveCount(3);
    await expect(page.locator('ol[data-about="steps"] > li strong')).toHaveText(['account management', 'product design', 'design, edge cases, and engineering constraints']);
    await expect(page.locator('#principles h3')).toHaveText(PRINCIPLES);
    await expect(page.locator('#principles [data-about="card"]')).toHaveCount(6);
    await expect(page.locator('#tools h3')).toHaveText(TOOLS);
    await expect(page.locator('#tools [data-about="tile"]')).toHaveCount(6);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(3); // principles, tools, contact cta
    expect(errors).toEqual([]);
  });

  test('actions', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('link', { name: 'Send me a message' })).toHaveAttribute('href', '/contact');
    const cv = page.getByRole('link', { name: 'Download CV' });
    await expect(cv).toHaveAttribute('href', SITE.cvPath);
    await expect(cv).toHaveAttribute('download', '');
  });

  test('photo has explicit size and loads; logos are not broken', async ({ page }) => {
    await page.goto('/about');
    const photo = page.getByRole('img', { name: 'Portrait of Purnet Moirangthem' });
    await expect(photo).toHaveAttribute('width', /^\d+$/);
    await expect(photo).toHaveAttribute('height', /^\d+$/);
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    for (const tile of await page.locator('#tools [data-about="tile"]').all()) {
      await tile.scrollIntoViewIfNeeded();
      const ok = await tile.evaluate(async (t) => {
        if (t.querySelector('svg')) return true;
        const img = t.querySelector('img');
        if (!img) return false;
        if (!img.complete) await new Promise((r) => { img.onload = img.onerror = () => r(null); });
        return img.naturalWidth > 0;
      });
      expect(ok, await tile.locator('h3').textContent() ?? '').toBe(true);
    }
  });

  test('principles grid: 3 columns on desktop, 1 on mobile; tools 3 / 2', async ({ page }, info) => {
    await page.goto('/about');
    const cols = (sel: string) => page.locator(sel).evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    const mobile = info.project.name === 'mobile';
    expect(await cols('[data-about="cards"]')).toBe(mobile ? 1 : 3);
    expect(await cols('[data-about="tiles"]')).toBe(mobile ? 2 : 3);
  });

  test('no horizontal overflow', async ({ page }) => {
    await page.goto('/about');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe('about motion', () => {
  test('cards rise in on scroll (caught mid-reveal) and end at opacity 1', async ({ page }) => {
    await page.goto('/about');
    await motionReady(page);
    const card = '[data-about="card"]';
    expect(await gsapProp(page, card, 'opacity')).toBe(0);
    expect(await gsapProp(page, card, 'y')).toBe(24);
    await page.locator('#principles').scrollIntoViewIfNeeded();
    await page.locator('[data-about="card"]').last().scrollIntoViewIfNeeded();
    await expect.poll(
      () => page.locator(card).evaluateAll((els) => {
        const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
        return els.some((el) => { const o = Number(g.getProperty(el, 'opacity')); return o > 0 && o < 1; });
      }),
      { timeout: 4000, intervals: [16, 16, 32] },
    ).toBe(true);
    await expect.poll(() => page.locator(card).evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity).join(','))).toBe('1,1,1,1,1,1');
    await expect.poll(() => gsapProp(page, card, 'y', 5)).toBe(0);
  });

  test('tool tiles end at opacity 1 after scrolling in', async ({ page }) => {
    await page.goto('/about');
    await motionReady(page);
    await page.locator('[data-about="tile"]').last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('[data-about="tile"]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity).join(','))).toBe('1,1,1,1,1,1');
  });

  test('the intro rises in on load and the wave plays once', async ({ page }) => {
    await page.goto('/about');
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-about="intro-text"]', 'y'), { timeout: 3000, intervals: [16, 32] }).toBeGreaterThan(0);
    await expect.poll(() => gsapProp(page, '[data-about="wave"]', 'rotation'), { timeout: 4000, intervals: [16, 16, 32] }).not.toBe(0);
    await expect.poll(() => gsapProp(page, '[data-about="intro-text"]', 'y'), { timeout: 3000 }).toBe(0);
    await expect.poll(() => activeTweens(page), { timeout: 5000 }).toBe(0);
  });
});

test.describe('about with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('nothing animates and everything is visible', async ({ page }) => {
    await page.goto('/about');
    await page.waitForLoadState('networkidle');
    await motionReady(page);
    await page.waitForTimeout(600);
    expect(await activeTweens(page)).toBe(0);
    const o = await page.locator('[data-about="card"], [data-about="tile"], [data-about="intro-text"], [data-about="photo"]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(o.length).toBeGreaterThan(0);
    expect(o.every((v) => v === '1')).toBe(true);
  });
});

test.describe('about without JS', () => {
  test.use({ javaScriptEnabled: false });
  test('all content is visible', async ({ page }) => {
    await page.goto('/about');
    const o = await page.locator('[data-about="card"], [data-about="tile"], [data-about="intro-text"], [data-about="photo"]').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(o.length).toBe(14);
    expect(o.every((v) => v === '1')).toBe(true);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('arriving at a section', () => {
  test('/about?to=tools loads at the top, then glides to Tools and tidies the URL', async ({ page }) => {
    await page.goto('/about?to=tools');
    expect(await page.evaluate(() => scrollY)).toBeLessThan(40);
    await expect(page).toHaveURL(/\/about#tools$/, { timeout: 5000 });
    await expect.poll(async () => page.locator('#tools').evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 4000 })
      .toBeLessThan(120);
  });

  test('reduced motion jumps straight to Tools', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/about?to=tools');
    await expect(page).toHaveURL(/\/about#tools$/);
    await expect.poll(async () => page.locator('#tools').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBeLessThan(120);
    await ctx.close();
  });
});
