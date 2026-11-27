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
