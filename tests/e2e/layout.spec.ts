import { test, expect } from '@playwright/test';
import { SITE } from '../../src/data/site';
import { collectErrors } from './helpers';

test('homepage loads with zero console errors', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('desktop nav shows Work, About, Resume, Contact', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/#work');
  await expect(nav.getByRole('link', { name: 'Resume (PDF)' })).toHaveAttribute('href', SITE.cvPath);
  await expect(nav.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
  await expect(nav.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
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

test('mobile menu moves focus in, inerts the background and locks scroll', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  await page.locator('[data-menu-toggle]').click();
  await expect(page.locator('[data-menu] a').first()).toBeFocused();
  await expect(page.locator('#main')).toHaveAttribute('inert', '');
  await expect(page.locator('footer')).toHaveAttribute('inert', '');
  await expect(page.locator('.skip-link')).toHaveAttribute('inert', '');
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
});

test('mobile menu Escape restores focus, inert and scroll', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(page.locator('#main')).not.toHaveAttribute('inert', /.*/);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('mobile menu toggle twice closes the menu', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  const toggle = page.locator('[data-menu-toggle]');
  await toggle.click();
  await toggle.click();
  await expect(page.locator('[data-menu]')).toBeHidden();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});

test('mobile menu auto-closes when viewport reaches desktop width', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile');
  await page.goto('/');
  await page.locator('[data-menu-toggle]').click();
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(page.locator('[data-menu]')).toBeHidden();
  await expect(page.locator('#main')).not.toHaveAttribute('inert', /.*/);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('contact CTA and footer links', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Let’s talk', exact: true })).toHaveAttribute('href', '/contact');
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
