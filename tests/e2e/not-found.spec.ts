import { test, expect } from '@playwright/test';

test('404 page uses the v3 layout with a single way home', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/nothing here\s*\(yet\)/);
  await expect(page.getByText('Even good designs have dead ends.')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Primary' }).or(page.locator('[data-menu-toggle]')).first()).toBeVisible();
  await expect(page.locator('footer')).toBeVisible();
  const home = page.getByRole('main').getByRole('link', { name: 'Back home' });
  await expect(home).toHaveAttribute('href', '/');
  await home.click();
  await expect(page).toHaveURL(/\/$/);
});
