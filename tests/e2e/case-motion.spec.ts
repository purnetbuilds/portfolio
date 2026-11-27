import { test, expect } from '@playwright/test';
import { activeTweens, collectErrors, gsapProp, motionReady } from './helpers';
import { CASES } from './cases';

const AUTO_QA = CASES[0];

test.describe('case hero motion', () => {
  test('entrance runs once on load and ends fully visible', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/work/${AUTO_QA.slug}`);
    // Proof the entrance ran: the title is mid-fade and the media is below its resting place at some point.
    await expect.poll(
      () => page.locator('[data-motion="case-hero-text"]').evaluateAll((els) => els.some((el) => parseFloat(getComputedStyle(el).opacity) < 1)),
      { timeout: 2000, intervals: [16, 16, 32, 50] },
    ).toBe(true);
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 2000, intervals: [16, 32, 50] }).toBeGreaterThan(1);
    await expect.poll(
      () => page.locator('[data-motion="case-hero-text"], [data-motion="case-hero-chip"], [data-motion="case-hero-media"]')
        .evaluateAll((els) => els.every((el) => getComputedStyle(el).opacity === '1')),
      { timeout: 3000 },
    ).toBe(true);
    expect(await gsapProp(page, '[data-motion="case-hero-media"]', 'y')).toBe(0);
    expect(errors).toEqual([]);
  });

  for (const c of CASES) {
    test(`${c.slug}: the hero screenshot pans slowly`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await motionReady(page);
      const sel = '[data-motion="case-hero-pan"] img';
      expect(await gsapProp(page, sel, 'y')).toBe(0);
      // The pan starts after a 1s delay and moves upward (negative y) through the screenshot's overflow.
      await expect.poll(() => gsapProp(page, sel, 'y'), { timeout: 4000 }).toBeLessThan(-1);
      const a = await gsapProp(page, sel, 'y');
      await page.waitForTimeout(500);
      expect(await gsapProp(page, sel, 'y')).toBeLessThan(a);
    });
  }

  test('late bundle after the safety timeout does not hide and replay the hero', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 3500));
      await route.continue();
    });
    await page.goto(`/work/${AUTO_QA.slug}`, { waitUntil: 'commit' });
    await page.waitForTimeout(3000);
    const samples = await page.evaluate(async () => {
      const out: number[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 2500) {
        const els = document.querySelectorAll('[data-motion="case-hero-text"], [data-motion="case-hero-media"]');
        if (els.length) out.push(Math.min(...Array.from(els, (el) => parseFloat(getComputedStyle(el).opacity))));
        await new Promise((r) => requestAnimationFrame(r));
      }
      return out;
    });
    expect(samples.length).toBeGreaterThan(20);
    expect(Math.min(...samples)).toBe(1);
  });

  test('playInView plays a video only while it is on screen', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __play: number; __pause: number };
      w.__play = 0;
      w.__pause = 0;
      HTMLMediaElement.prototype.play = function () { w.__play++; return Promise.resolve(); };
      HTMLMediaElement.prototype.pause = function () { w.__pause++; };
    });
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    await page.evaluate(() => {
      const v = document.createElement('video');
      v.id = 'probe-video';
      v.muted = true;
      v.playsInline = true;
      v.style.cssText = 'position:absolute;left:0;width:320px;height:200px;top:' + (document.documentElement.scrollHeight + 1500) + 'px';
      document.body.appendChild(v);
      (window as unknown as { __motion: { playInView: (v: HTMLVideoElement[]) => unknown } }).__motion.playInView([v]);
    });
    const counts = () => page.evaluate(() => { const w = window as unknown as { __play: number; __pause: number }; return { play: w.__play, pause: w.__pause }; });
    await page.waitForTimeout(300);
    expect((await counts()).play).toBe(0);
    await page.locator('#probe-video').scrollIntoViewIfNeeded();
    await expect.poll(async () => (await counts()).play).toBeGreaterThan(0);
    const before = (await counts()).pause;
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await counts()).pause).toBeGreaterThan(before);
  });
});

test.describe('case study with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const c of CASES) {
    test(`${c.slug}: no GSAP tween is running after load`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await page.waitForLoadState('networkidle');
      await motionReady(page);
      await page.waitForTimeout(800);
      expect(await activeTweens(page)).toBe(0);
      expect(await gsapProp(page, '[data-motion="case-hero-pan"] img', 'y')).toBe(0);
    });
  }

  test('hero is static and fully visible', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await page.waitForLoadState('networkidle');
    await motionReady(page);
    const sel = '[data-motion="case-hero-pan"] img';
    expect(await activeTweens(page)).toBe(0);
    expect(await gsapProp(page, sel, 'y')).toBe(0);
    await page.waitForTimeout(1000);
    expect(await gsapProp(page, sel, 'y')).toBe(0);
    const opacities = await page.locator('[data-motion="case-hero-text"], [data-motion="case-hero-chip"], [data-motion="case-hero-media"]')
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
    expect(opacities.length).toBeGreaterThan(0);
    expect(opacities.every((o) => o === '1')).toBe(true);
  });
});
