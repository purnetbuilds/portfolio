import { test, expect } from '@playwright/test';
import { collectErrors } from './helpers';
import { CASES } from './cases';

for (const c of CASES) {
  test.describe(`case hero: ${c.slug}`, () => {
    test('loads with zero console errors and no failed requests', async ({ page }) => {
      const errors = collectErrors(page);
      const failed: string[] = [];
      page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
      await page.goto(`/work/${c.slug}`);
      await page.waitForLoadState('networkidle');
      expect(errors).toEqual([]);
      expect(failed).toEqual([]);
    });

    test('hero shows the title, one-liner, chips and loaded media', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.title);
      const hero = page.locator('[data-motion="case-hero"]');
      await expect(hero.locator('.case-hero__answer')).toHaveText(c.answer);
      await expect(hero.locator('.case-hero__chips li')).toHaveText(c.chips);
      const img = hero.locator('[data-motion="case-hero-media"] img');
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute('alt', /.{10,}/);
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    });

    test('hero stacks text above media on mobile and sits beside it on desktop', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      const text = (await page.locator('.case-hero__text').boundingBox())!;
      const media = (await page.locator('[data-motion="case-hero-media"]').boundingBox())!;
      if (info.project.name === 'mobile') expect(media.y).toBeGreaterThanOrEqual(text.y + text.height - 1);
      else expect(media.x).toBeGreaterThanOrEqual(text.x + text.width - 1);
    });
  });
}
