import { test, expect, type Page } from '@playwright/test';
import { collectErrors, gsapProp, motionReady } from './helpers';
import { CASES } from './cases';

/** Rest = no running tween on the nav or the case index, and scrollY unchanged across 2 animation frames. */
async function waitForRest(page: Page) {
  await page.waitForFunction(() => {
    const g = (window as unknown as { __motion?: { gsap: { isTweening(t: Element | null): boolean } } }).__motion?.gsap;
    const busy = ['nav', 'case-index'].some((k) => g?.isTweening(document.querySelector(`[data-motion="${k}"]`)));
    const w = window as unknown as { __restY?: number; __restN?: number };
    w.__restN = !busy && w.__restY === window.scrollY ? (w.__restN ?? 0) + 1 : 0;
    w.__restY = window.scrollY;
    return w.__restN >= 2;
  }, undefined, { polling: 'raf' });
}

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
      if (c.heroVideo) {
        const video = hero.locator('[data-motion="case-hero-media"] video');
        await expect(video).toBeVisible();
        await expect(video).toHaveAttribute('aria-label', /.{10,}/);
        expect((await page.request.get((await video.getAttribute('src'))!)).headers()['content-type']).toBe('video/mp4');
        expect((await page.request.get((await video.getAttribute('poster'))!)).ok()).toBe(true);
        return;
      }
      const img = hero.locator('[data-motion="case-hero-media"] img');
      await expect(img).toBeVisible();
      await expect(img).toHaveAttribute('alt', /.{10,}/);
      await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    });

    test('hero fills the first screen below the nav', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const vh = page.viewportSize()!.height;
      const nav = (await page.locator('[data-motion="nav"]').boundingBox())!;
      const hero = (await page.locator('[data-motion="case-hero"]').boundingBox())!;
      expect(hero.height).toBeGreaterThanOrEqual(vh - nav.height - 1);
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

for (const c of CASES) {
  test.describe(`case body: ${c.slug}`, () => {
    test('body has the 20-second card, overview, problem, every decision and the outcome', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const summary = page.locator('#summary');
      await expect(summary).toContainText('In 20 seconds');
      await expect(summary.locator('dt')).toHaveText(['Problem', 'What I did', 'Result']);
      for (const dd of await summary.locator('dd').all()) await expect(dd).not.toBeEmpty();
      await expect(summary.locator('.summary__overview')).not.toBeEmpty();
      await expect(page.locator('#problem h2')).toHaveText('Problem');
      await expect(page.locator('#problem p').first()).not.toBeEmpty();
      const decisions = c.index.slice(2, -1);
      for (const [i, label] of decisions.entries()) {
        const s = page.locator(`#decision-${i + 1}`);
        await expect(s.locator('h2')).toHaveText(label);
        await expect(s).toContainText(`Decision ${String(i + 1).padStart(2, '0')}`);
        await expect(s.locator('.case-section__body > p').first()).not.toBeEmpty();
      }
      await expect(page.locator(`#decision-${decisions.length + 1}`)).toHaveCount(0);
      await expect(page.locator('#outcome h2')).toHaveText('Outcome');
    });

    test('outcome cards show their stated values and labels', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await expect(page.locator('#outcome [data-outcome-big]')).toHaveText(c.outcomes.map((o) => o.big));
      await expect(page.locator('#outcome .outcome__meaning')).toHaveCount(3);
    });

    test('outcome: exactly 3 cards, numeric labels, and count elements carry the stated number', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await expect(page.locator('#outcome .outcome__card')).toHaveCount(3);
      await expect(page.locator('#outcome [data-outcome-big]')).toHaveText(c.outcomes.map((o) => o.big));
      const numeric = c.outcomes.filter((o) => o.value !== undefined);
      const counts = page.locator('#outcome [data-motion="outcome-count"]');
      await expect(counts).toHaveCount(numeric.length);
      expect(await counts.evaluateAll((els) => els.map((el) => Number((el as HTMLElement).dataset.value)))).toEqual(numeric.map((o) => o.value));
    });

    test('canonical and og:url have no trailing slash', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canonical).toMatch(new RegExp(`/work/${c.slug}$`));
      expect(await page.locator('meta[property="og:url"]').getAttribute('content')).toBe(canonical);
    });

    test('every reasoning fold opens', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const folds = page.locator('details.case-fold');
      await expect(folds).toHaveCount(c.folds);
      for (const fold of await folds.all()) {
        await fold.locator('summary').click();
        await expect(fold).toHaveAttribute('open', '');
      }
    });
  });
}

test.describe('case study without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const c of CASES) {
    test(`${c.slug}: all content is visible and values are final`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const hidden = await page
        .locator('[data-motion^="case-"], [data-motion="callout"], [data-motion="next-project"]')
        .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length);
      expect(hidden).toBe(0);
      for (const id of ['summary', 'problem', 'decision-1', 'outcome']) await expect(page.locator(`#${id}`)).toBeVisible();
      await expect(page.locator('#outcome [data-outcome-big]')).toHaveText(c.outcomes.map((o) => o.big));
    });
  }
});

for (const c of CASES) {
  test.describe(`case visuals: ${c.slug}`, () => {
    test('each decision has one visual with alt text and intrinsic size', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const count = c.index.length - 3;
      for (let i = 1; i <= count; i++) {
        const visuals = page.locator(`#decision-${i} [data-motion="case-visual"]`);
        await expect(visuals).toHaveCount(1);
        if (c.videos?.includes(i)) {
          const video = visuals.locator('video');
          await expect(video).toHaveAttribute('aria-label', /.{10,}/);
          await expect(video).toHaveAttribute('width', /\d+/);
          await expect(video).toHaveAttribute('height', /\d+/);
          const src = (await video.getAttribute('src'))!;
          expect((await page.request.get(src)).headers()['content-type']).toBe('video/mp4');
          expect((await page.request.get((await video.getAttribute('poster'))!)).ok()).toBe(true);
          // A phone-screen video sits in the same phone frame as the still screens.
          await expect(visuals.locator('.visual__frame--phone video')).toHaveCount(c.portrait ? 1 : 0);
          continue;
        }
        const img = visuals.locator('img');
        await expect(img).toHaveAttribute('alt', /.{10,}/);
        await expect(img).toHaveAttribute('width', /\d+/);
        await expect(img).toHaveAttribute('height', /\d+/);
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
        await expect(visuals.locator('.visual__frame--phone')).toHaveCount(c.portrait ? 1 : 0);
      }
    });

    test('links to a live build only at the end of the outcome, in a new tab', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const link = page.locator('.case-try__link');
      if (!c.tryIt) {
        await expect(link).toHaveCount(0);
        return;
      }
      await expect(page.locator('#outcome .case-try__link')).toHaveCount(1);
      await expect(link).toHaveAttribute('href', c.tryIt.href);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
      await expect(link).toHaveAccessibleName(`${c.tryIt.label} (opens in a new tab)`);
    });

    test('callouts are numbered dots on the screenshot with a matching legend', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const visual = page.locator('#decision-1 [data-motion="case-visual"]');
      const dots = visual.locator('[data-motion="callout"]');
      await expect(dots).toHaveCount(c.callouts.length);
      if (!c.callouts.length) {
        await expect(visual.locator('[data-motion="callout-legend"]')).toHaveCount(0);
        await expect(visual.locator('.callouts')).toHaveCount(0);
        return;
      }
      await expect(dots).toHaveText(c.callouts.map((_, i) => String(i + 1)));
      await expect(visual.locator('[data-motion="callout-legend"] li')).toHaveText(c.callouts.map((t, i) => `${i + 1}${t}`));
      await visual.scrollIntoViewIfNeeded();
      // Measure at rest: wait for the scroll reveal (rise and dot pop) to finish.
      await motionReady(page);
      await expect.poll(() => gsapProp(page, '#decision-1 [data-motion="case-visual"]', 'y')).toBe(0);
      for (let i = 0; i < c.callouts.length; i++) {
        await expect.poll(() => gsapProp(page, '#decision-1 [data-motion="callout"]', 'scale', i)).toBe(1);
      }
      const shot = (await visual.locator('.visual__shot').boundingBox())!;
      const centres: { x: number; y: number }[] = [];
      for (const [i, dot] of (await dots.all()).entries()) {
        const b = (await dot.boundingBox())!;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        centres.push({ x: cx, y: cy });
        // Whole dot inside the screenshot.
        expect(b.x).toBeGreaterThanOrEqual(shot.x - 0.5);
        expect(b.y).toBeGreaterThanOrEqual(shot.y - 0.5);
        expect(b.x + b.width).toBeLessThanOrEqual(shot.x + shot.width + 0.5);
        expect(b.y + b.height).toBeLessThanOrEqual(shot.y + shot.height + 0.5);
        // Placed where the content says (within 2px of x%/y% of the screenshot).
        const { x, y } = c.calloutPos[i];
        expect(Math.abs(cx - (shot.x + (shot.width * x) / 100))).toBeLessThanOrEqual(2);
        expect(Math.abs(cy - (shot.y + (shot.height * y) / 100))).toBeLessThanOrEqual(2);
      }
      const diameter = (await dots.first().boundingBox())!.width;
      for (let i = 0; i < centres.length; i++) {
        for (let j = i + 1; j < centres.length; j++) {
          expect(Math.hypot(centres[i].x - centres[j].x, centres[i].y - centres[j].y)).toBeGreaterThanOrEqual(diameter);
        }
      }
    });
  });
}

for (const c of CASES) {
  test.describe(`case index and next project: ${c.slug}`, () => {
    test('index lists every section and each entry targets its section', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link');
      await expect(links).toHaveText(c.index);
      for (const link of await links.all()) {
        const id = (await link.getAttribute('href'))!.slice(1);
        await expect(page.locator(`section#${id}`)).toHaveCount(1);
      }
    });

    test('index stays on screen while reading (sidebar on desktop, chip row on mobile)', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      await page.locator('#outcome').scrollIntoViewIfNeeded();
      const nav = page.getByRole('navigation', { name: 'On this page' });
      const box = (await nav.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeLessThan(200);
      if (info.project.name === 'mobile') {
        const row = nav.locator('[data-motion="case-index-list"]');
        expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
        expect(box.height).toBeLessThan(80);
      }
    });

    test('every index link scrolls its section into view, clear of the sticky chip row', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      await page.waitForFunction(() => 'gsap' in ((window as unknown as { __motion?: object }).__motion ?? {}));
      const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link');
      for (let i = 0; i < c.index.length; i++) {
        const link = links.nth(i);
        const id = (await link.getAttribute('href'))!.slice(1);
        // Bring the link on screen first, then wait for rest: the scroll hides the nav, which slides the sticky
        // index up for 0.35s, and a click aimed mid-slide lands below the moving chip.
        await link.scrollIntoViewIfNeeded();
        await waitForRest(page);
        await link.click();
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        await expect(page.locator(`section#${id}`)).toBeInViewport();
        if (info.project.name === 'mobile') {
          const rowBottom = async () => (await page.locator('[data-motion="case-index"]').boundingBox())!.y + (await page.locator('[data-motion="case-index"]').boundingBox())!.height;
          const headTop = async () => (await page.locator(`section#${id} h2`).boundingBox())!.y;
          // The last section may be too short to scroll to the top; it only has to clear the row.
          await expect.poll(async () => (await headTop()) - (await rowBottom()), { timeout: 5000 }).toBeGreaterThanOrEqual(-0.5);
        }
        // Let the scroll settle before the next click.
        let prev = -1;
        await expect.poll(async () => { const y = await page.evaluate(() => window.scrollY); const done = y === prev; prev = y; return done; }).toBe(true);
      }
    });

    test('index slides up with the nav and back down with it', async ({ page }, info) => {
      await page.goto(`/work/${c.slug}`);
      await page.waitForFunction(() => 'gsap' in ((window as unknown as { __motion?: object }).__motion ?? {}));
      const nav = page.locator('[data-motion="nav"]');
      const index = page.locator('[data-motion="case-index"]');
      const mobile = info.project.name === 'mobile';
      const sTop = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s-3')) || 24);
      const hiddenTop = mobile ? 0 : sTop;
      await page.mouse.move(10, 400);
      await page.evaluate(() => window.scrollTo(0, 1200));
      await page.evaluate(() => window.scrollBy(0, 400));
      await expect.poll(async () => (await nav.boundingBox())?.y ?? 0).toBeLessThan(-40);
      await expect.poll(async () => Math.abs((await index.boundingBox())!.y - hiddenTop)).toBeLessThanOrEqual(2);
      await page.evaluate(() => window.scrollBy(0, -200));
      await expect.poll(async () => (await nav.boundingBox())?.y ?? -100).toBeGreaterThanOrEqual(-1);
      const navH = (await nav.boundingBox())!.height;
      await expect.poll(async () => (await index.boundingBox())!.y).toBeGreaterThanOrEqual(navH - 2);
    });

    test('mobile chip focus ring is not clipped by the scrolling list', async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile');
      await page.goto(`/work/${c.slug}`);
      const first = page.getByRole('navigation', { name: 'On this page' }).getByRole('link').first();
      for (let i = 0; i < 20 && !(await first.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      const { width, offset } = await first.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { width: parseFloat(cs.outlineWidth), offset: parseFloat(cs.outlineOffset) };
      });
      expect(width).toBeGreaterThan(0);
      // One synchronous read, so the index sliding with the nav cannot skew the two boxes.
      const { chip, list } = await page.evaluate(() => {
        const a = document.activeElement!.getBoundingClientRect();
        const l = document.querySelector('[data-motion="case-index-list"]')!.getBoundingClientRect();
        return { chip: { x: a.x, y: a.y, width: a.width, height: a.height }, list: { x: l.x, y: l.y, width: l.width, height: l.height } };
      });
      const grow = width + offset;
      expect(chip.x - grow).toBeGreaterThanOrEqual(list.x - 0.5);
      expect(chip.y - grow).toBeGreaterThanOrEqual(list.y - 0.5);
      expect(chip.x + chip.width + grow).toBeLessThanOrEqual(list.x + list.width + 0.5);
      expect(chip.y + chip.height + grow).toBeLessThanOrEqual(list.y + list.height + 0.5);
    });

    test('next project links to the following case study', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      const link = page.getByRole('navigation', { name: 'Next project' }).getByRole('link');
      await expect(link).toHaveAttribute('href', c.next.href);
      await expect(link).toContainText(c.next.title);
      await link.click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.next.title);
    });
  });
}

test.describe('case index without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('index links jump to their sections natively', async ({ page }) => {
    const c = CASES[0];
    await page.goto(`/work/${c.slug}`);
    await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Outcome' }).click();
    await expect(page).toHaveURL(/#outcome$/);
    await expect(page.locator('#outcome')).toBeInViewport();
  });
});
