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
