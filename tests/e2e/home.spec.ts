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
