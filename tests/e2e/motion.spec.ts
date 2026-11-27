import { test, expect } from '@playwright/test';
import { activeTweens, collectErrors, motionReady } from './helpers';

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

test('nav stays visible while focus is inside it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop');
  await page.goto('/');
  const nav = page.locator('[data-motion="nav"]');
  await page.keyboard.press('Tab');
  await page.locator('[data-motion="nav"] a').first().focus();
  await page.evaluate(() => window.scrollBy(0, 800));
  await page.waitForTimeout(800);
  expect((await nav.boundingBox())!.y).toBeGreaterThanOrEqual(-1);
});

test.describe('slow JS', () => {
  test('late bundle after the safety timeout does not hide and replay the entrance', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 3500));
      await route.continue();
    });
    await page.goto('/', { waitUntil: 'commit' });
    await page.waitForTimeout(3000);
    const samples = await page.evaluate(async () => {
      const out: number[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 2500) {
        const l = document.querySelector('[data-motion="hero-letter"]');
        const t = document.querySelector('[data-motion="tile"]');
        if (l && t) out.push(Math.min(parseFloat(getComputedStyle(l).opacity), parseFloat(getComputedStyle(t).opacity)));
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    expect(samples.length).toBeGreaterThan(20);
    expect(Math.min(...samples)).toBe(1);
  });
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
    // Proof the entrance actually ran: some letter is mid-fade at some point.
    await expect.poll(
      () => page.locator('[data-motion="hero-letter"]').evaluateAll((els) => els.some((el) => parseFloat(getComputedStyle(el).opacity) < 1)),
      { timeout: 2000, intervals: [16, 16, 32, 50] },
    ).toBe(true);
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    const opacities = await page.locator('[data-motion="hero-letter"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(new Set(opacities)).toEqual(new Set(['1']));
    expect(await page.locator('.hero__line').count()).toBe(0); // SplitText reverted
  });

  test('slow webfonts do not keep the hero hidden', async ({ page }) => {
    await page.route('**/*.woff2', async (route) => {
      await new Promise((r) => setTimeout(r, 4000));
      await route.continue().catch(() => {});
    });
    await page.goto('/', { waitUntil: 'commit' }); // the load event itself waits on the delayed fonts
    await expect
      .poll(() => page.locator('[data-motion="hero-letter"]').first().evaluate((el) => getComputedStyle(el).opacity), { timeout: 2500 })
      .toBe('1');
  });

  test('entrance is skipped on reload in the same session', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    await page.reload();
    const firstLetter = page.locator('[data-motion="hero-letter"]').first();
    expect(await firstLetter.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await page.waitForLoadState('networkidle');
    // Tile tweens (entrance, coarse hover) may legitimately run; the hero must add none of its own.
    expect(await activeTweens(page, '[data-motion="tile"]')).toBe(0);
  });

  test('icons drift toward the cursor on desktop', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-hero-played') === '1', null, { timeout: 4000 });
    const icon = page.locator('[data-motion="hero-icon"]').first();
    const offset = () => icon.evaluate((el) => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      return { x: Number(g.getProperty(el, 'x')), y: Number(g.getProperty(el, 'y')) };
    });
    const before = await offset();
    await page.mouse.move(1400, 880);
    await expect.poll(async () => {
      const a = await offset();
      return Math.hypot(a.x - before.x, a.y - before.y);
    }).toBeGreaterThan(0.5);
  });
});

/** Samples every frame until a tile is strictly mid-entrance: 0 < opacity < 1, or 0 < |y| < 24. */
async function expectMidFade(page: import('@playwright/test').Page) {
  await expect.poll(
    () => page.locator('[data-motion="tile"]').evaluateAll((els) => {
      const g = (window as unknown as { __motion?: { gsap: typeof import('gsap').gsap } }).__motion?.gsap;
      return els.some((el) => {
        const o = parseFloat(getComputedStyle(el).opacity);
        const y = g ? Math.abs(Number(g.getProperty(el, 'y'))) : 0;
        return (o > 0 && o < 1) || (y > 0 && y < 24);
      });
    }),
    { timeout: 3000, intervals: [16, 16, 32, 50] },
  ).toBe(true);
}

test.describe('tile motion', () => {
  test('entrance plays on the first visit and ends fully visible', async ({ page }) => {
    await page.goto('/');
    // Proof the entrance ran: some tile is caught mid-fade (strictly between hidden and shown) or mid-slide.
    await expectMidFade(page);
    await page.locator('[data-motion="tile"]').last().scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('[data-motion="tile"]').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity).join(','))).toBe('1,1,1,1');
    expect(await page.evaluate(() => sessionStorage.getItem('pm-tiles-played'))).toBe('1');
  });

  // Scroll through the grid sampling every frame: no tile may dip below full opacity or move.
  async function expectNoEntrance(page: import('@playwright/test').Page) {
    expect(await page.evaluate(() => document.documentElement.classList.contains('tiles-pending'))).toBe(false);
    await motionReady(page);
    const samples = await page.evaluate(async () => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      const tiles = Array.from(document.querySelectorAll('[data-motion="tile"]'));
      const out: { opacity: number; y: number }[] = [];
      const t0 = performance.now();
      tiles[tiles.length - 1].scrollIntoView({ block: 'end' });
      while (performance.now() - t0 < 1200) {
        for (const t of tiles) out.push({ opacity: parseFloat(getComputedStyle(t).opacity), y: Number(g.getProperty(t, 'y')) });
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    expect(samples.length).toBeGreaterThan(40);
    expect(Math.min(...samples.map((s) => s.opacity))).toBe(1);
    expect(Math.max(...samples.map((s) => Math.abs(s.y)))).toBe(0);
  }

  test('entrance does not replay on a second visit in the same session', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-tiles-played') === '1', null, { timeout: 4000 });
    await page.goto('/');
    await expectNoEntrance(page);
  });

  test('entrance does not replay on reload in the same session', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-tiles-played') === '1', null, { timeout: 4000 });
    await page.reload();
    await expectNoEntrance(page);
  });

  test('a fresh session plays the entrance again', async ({ page, browser }, info) => {
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-tiles-played') === '1', null, { timeout: 4000 });
    const { viewport, isMobile, hasTouch } = info.project.use;
    const ctx = await browser.newContext({ viewport, isMobile, hasTouch }); // new context = new sessionStorage
    const fresh = await ctx.newPage();
    await fresh.goto(new URL('/', page.url()).href);
    await expectMidFade(fresh);
    await ctx.close();
  });

  test('back from a case page leaves the tiles visible with no replay', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    await page.waitForFunction(() => sessionStorage.getItem('pm-tiles-played') === '1', null, { timeout: 4000 });
    await page.locator('[data-motion="tile"]').first().getByRole('link').click();
    await page.waitForURL(/\/work\/auto-qa\/?$/);
    await page.goBack();
    await page.waitForURL((u) => u.pathname === '/');
    await expectNoEntrance(page);
  });

  test('hover rotates the arrow and counts the metric up', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const tile = page.locator('[data-motion="tile"]').first();
    await tile.scrollIntoViewIfNeeded();
    await expect.poll(() => tile.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    const arrow = tile.locator('[data-motion="tile-arrow"]');
    const rotation = () => arrow.evaluate((el) => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      return Number(g.getProperty(el, 'rotation'));
    });
    expect(await rotation()).toBe(0);
    await page.mouse.move(2, 2); // start clean, well away from the tile
    const countText = () => tile.locator('[data-motion="tile-count"]').textContent();
    expect(await countText()).toBe('100');
    await tile.locator('[data-motion="tile-media"]').hover({ position: { x: 40, y: 40 } });
    await expect.poll(rotation).toBeGreaterThan(40);
    // The count must visibly run (below 100 mid-flight), then land on 100.
    await expect.poll(async () => Number(await countText()), { intervals: [16, 16, 32, 50], timeout: 2000 }).toBeLessThan(100);
    await expect.poll(countText, { timeout: 3000 }).toBe('100');
  });
});

test.describe('builds strip motion', () => {
  test('mouse drag scrolls the strip and does not trigger a card click', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    const card = page.locator('a[data-motion="build-card"]').first();
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      (window as unknown as { __clicks: boolean[] }).__clicks = [];
      window.addEventListener('click', (e) => {
        (window as unknown as { __clicks: boolean[] }).__clicks.push(e.defaultPrevented);
        e.preventDefault(); // never navigate away, whatever happens
      });
    });
    const box = (await card.boundingBox())!;
    const y = box.y + box.height / 2;
    const startX = box.x + box.width - 20;
    await page.mouse.move(startX, y);
    await page.mouse.down();
    await page.mouse.move(startX - 200, y, { steps: 20 });
    await page.mouse.up();
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    const clicks = await page.evaluate(() => (window as unknown as { __clicks: boolean[] }).__clicks);
    // An empty array is the expected path: Draggable swallows the post-drag click before it reaches bubble listeners.
    // If one does arrive, it must already be cancelled.
    expect(clicks.length === 0 || clicks.every(Boolean)).toBe(true);
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('ctrl+wheel (pinch-zoom) is not blocked and does not scroll the strip', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    await track.scrollIntoViewIfNeeded();
    const res = await track.evaluate((el) => {
      const ev = new WheelEvent('wheel', { ctrlKey: true, deltaY: 100, bubbles: true, cancelable: true });
      el.dispatchEvent(ev);
      return { prevented: ev.defaultPrevented, left: el.scrollLeft };
    });
    expect(res).toEqual({ prevented: false, left: 0 });
  });

  test('vertical wheel over the strip scrolls it horizontally', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const track = page.locator('[data-motion="builds-track"]');
    await track.scrollIntoViewIfNeeded();
    await track.hover();
    await page.mouse.wheel(0, 300);
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  });

  test('a plain click on a card is not suppressed', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const card = page.locator('a[data-motion="build-card"]').first();
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      (window as unknown as { __clicks: boolean[] }).__clicks = [];
      window.addEventListener('click', (e) => {
        (window as unknown as { __clicks: boolean[] }).__clicks.push(e.defaultPrevented);
        e.preventDefault(); // recorded first; stop the external navigation
      });
    });
    await card.click();
    expect(await page.evaluate(() => (window as unknown as { __clicks: boolean[] }).__clicks)).toEqual([false]);
  });
});

test.describe('cta and footer motion', () => {
  const prop = (page: import('@playwright/test').Page, sel: string, p: string) =>
    page.evaluate(
      ([s, k]) =>
        (window as unknown as { __motion: { gsap: { getProperty: (el: Element, p: string) => number } } })
          .__motion.gsap.getProperty(document.querySelector(s)!, k),
      [sel, p],
    );

  test('Let’s talk is magnetic on hover', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const sel = '[data-motion="magnetic"]';
    const cta = page.locator(sel);
    await cta.scrollIntoViewIfNeeded();
    expect(Math.abs(await prop(page, sel, 'x'))).toBeLessThan(0.5);
    expect(Math.abs(await prop(page, sel, 'y'))).toBeLessThan(0.5);
    const b = (await cta.boundingBox())!;
    await page.mouse.move(b.x + 4, b.y + 4);
    await page.mouse.move(b.x + 8, b.y + 6);
    await expect.poll(async () => Math.abs(await prop(page, sel, 'x'))).toBeGreaterThan(1);
    await expect.poll(async () => Math.abs(await prop(page, sel, 'y'))).toBeGreaterThan(1);
  });

  test('footer wordmark shifts with the cursor', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto('/');
    const sel = '[data-motion="footer-wordmark"]';
    await page.locator('footer').scrollIntoViewIfNeeded();
    expect(Math.abs(await prop(page, sel, 'x'))).toBeLessThan(0.5);
    await page.mouse.move(10, 400);
    await expect.poll(async () => Math.abs(await prop(page, sel, 'x'))).toBeGreaterThan(1);
  });
});
