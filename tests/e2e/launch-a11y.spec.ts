import { test, expect, type Page } from '@playwright/test';
import { motionReady } from './helpers';

test('PM. home link: accessible name contains its visible text (WCAG 2.5.3)', async ({ page }) => {
  await page.goto('/');
  const mark = page.locator('.nav__mark');
  const visible = (await mark.innerText()).trim();
  expect(visible).toBe('PM.');
  const name = await mark.getAttribute('aria-label');
  expect(name?.startsWith(visible)).toBe(true);
  await expect(page.getByRole('link', { name: /^PM\., Purnet Moirangthem, home$/ })).toHaveAttribute('href', '/');
});

test.describe('mobile menu toggle announces its state once', () => {
  test.beforeEach(({}, info) => { test.skip(info.project.name !== 'mobile'); });

  test('name always contains the visible word (WCAG 2.5.3); state via aria-expanded', async ({ page }) => {
    await page.goto('/');
    const toggle = page.locator('[data-menu-toggle]');
    await expect(toggle).toHaveAccessibleName('Menu');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toHaveText('Menu');
    await expect(toggle.locator('[data-menu-label]')).toHaveText('Menu');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(toggle).toHaveAccessibleName('Close menu');
    // The visible swap is kept for sighted users, hidden from the accessibility tree.
    await expect(toggle.locator('[data-menu-label]')).toHaveText('Close');
    await expect(toggle.locator('[data-menu-label]')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('button', { name: 'Close' })).toHaveCount(1);
    await toggle.click();
    await expect(toggle.locator('[data-menu-label]')).toHaveText('Menu');
    await expect(toggle).toHaveAccessibleName('Menu');
  });
});

/** Puts the page in keyboard modality, focuses `selector` and returns its radius before/after plus the ring. */
async function ringOn(page: Page, selector: string) {
  await page.keyboard.press('Tab'); // keyboard modality, so programmatic focus matches :focus-visible
  return page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel)!;
    el.scrollIntoView({ block: 'center' });
    const before = getComputedStyle(el).borderRadius;
    el.focus();
    const cs = getComputedStyle(el);
    return { before, after: cs.borderRadius, outline: cs.outlineStyle, matches: el.matches(':focus-visible') };
  }, selector);
}

const ringCases: { name: string; path: string; selector: string; radius?: string }[] = [
  { name: 'work tile (24px)', path: '/', selector: '.tile__link', radius: '24px' },
  { name: 'build card (20px)', path: '/', selector: 'a.build', radius: '20px' },
  { name: 'contact CTA pill', path: '/', selector: '.cta__link', radius: '999px' },
  { name: 'skip link pill', path: '/', selector: '.skip-link', radius: '999px' },
  { name: 'about pill', path: '/about', selector: '.pill' },
  { name: '404 pill', path: '/404.html', selector: '.pill', radius: '999px' },
  { name: 'next project link', path: '/work/auto-qa', selector: '.next__link' },
];

for (const c of ringCases) {
  test(`focus ring follows the element's own radius: ${c.name}`, async ({ page }) => {
    await page.goto(c.path);
    const r = await ringOn(page, c.selector);
    expect(r.matches).toBe(true);
    expect(r.outline).not.toBe('none');
    if (c.selector !== '.next__link') expect(r.after).toBe(r.before); // next link sets its own 12px focus radius
    if (c.radius) expect(r.after).toBe(c.radius);
  });
}

test('plain text links keep a softly rounded focus ring', async ({ page }, info) => {
  await page.goto('/');
  const sel = info.project.name === 'mobile' ? 'footer a' : '.nav__links a';
  const r = await ringOn(page, sel);
  expect(r.matches).toBe(true);
  expect(r.after).toBe('4px');
});

test('nav stays visible on scroll while keyboard focus is inside it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop'); // the desktop nav links are the focusable nav content
  await page.goto('/');
  await motionReady(page);
  await page.keyboard.press('Tab'); // skip link
  await page.keyboard.press('Tab'); // PM. wordmark (inside the nav)
  await expect(page.locator('.nav__mark')).toBeFocused();
  // The dog paw sits beside the wordmark, but only shows when a mouse is present.
  if (await page.locator('[data-dog-toggle]').isVisible()) {
    await page.keyboard.press('Tab'); // paw
    await expect(page.locator('[data-dog-toggle]')).toBeFocused();
  }
  await page.keyboard.press('Tab'); // Work
  await expect(page.locator('.nav__links a').first()).toBeFocused();
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 250); await page.waitForTimeout(60); }
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(400);
  const top = await page.evaluate(() => document.querySelector('[data-motion="nav"]')!.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(-1);
  // Control: once focus leaves the nav, the same downward scroll hides it.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  const y0 = await page.evaluate(() => window.scrollY);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 250); await page.waitForTimeout(60); }
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(y0); // really scrolled further down
  await expect.poll(() => page.evaluate(() => document.querySelector('[data-motion="nav"]')!.getBoundingClientRect().bottom)).toBeLessThan(5);
});
