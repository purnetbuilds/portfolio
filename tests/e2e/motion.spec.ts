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
