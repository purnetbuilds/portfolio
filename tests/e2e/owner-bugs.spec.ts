import { test, expect, type Page } from '@playwright/test';
import { gsapProp, motionReady } from './helpers';
import { CASES } from './cases';

/**
 * Samples (every animation frame) the case index against its in-flow position and the hero while the page is
 * scrolled down from the top in small steps, until the index is well past its sticky line.
 */
async function sampleScrollDown(page: Page) {
  return page.evaluate(async () => {
    const index = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
    const hero = document.querySelector<HTMLElement>('[data-motion="case-hero"]')!;
    const frameOf = (): { top: number; natural: number; sticky: number; heroBottom: number; mediaBottom: number } => {
      const parent = index.parentElement!;
      const pcs = getComputedStyle(parent);
      const natural = parent.getBoundingClientRect().top + parseFloat(pcs.paddingTop) + parseFloat(pcs.borderTopWidth);
      return {
        top: index.getBoundingClientRect().top,
        natural,
        sticky: parseFloat(getComputedStyle(index).top),
        heroBottom: hero.getBoundingClientRect().bottom,
        mediaBottom: hero.querySelector('[data-motion="case-hero-media"]')!.getBoundingClientRect().bottom,
      };
    };
    const samples: ReturnType<typeof frameOf>[] = [];
    let raf = 0;
    const loop = () => { samples.push(frameOf()); raf = requestAnimationFrame(loop); };
    loop();
    const wait = (n: number) => new Promise<void>((r) => { const t = () => (n-- <= 0 ? r() : requestAnimationFrame(t)); t(); });
    for (let i = 0; i < 400; i++) {
      window.scrollBy(0, 12);
      await wait(2);
      const f = frameOf();
      if (f.natural < f.sticky - 200) break;
    }
    await wait(30);
    cancelAnimationFrame(raf);
    return samples;
  });
}

for (const c of CASES) {
  test.describe(`owner bugs A/B: ${c.slug}`, () => {
    test('the index never rides above its in-flow position or over the hero while scrolling down', async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await motionReady(page);
      // Let the hero entrance finish: its media rises from below, which would otherwise poke out of the hero.
      await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 6000 }).toBe(0);
      await page.mouse.move(10, 400);
      const samples = await sampleScrollDown(page);
      const notStuck = samples.filter((s) => s.natural >= s.sticky);
      expect(notStuck.length).toBeGreaterThan(20); // the sampling really covered the in-flow phase
      expect(samples.some((s) => s.natural < s.sticky - 150)).toBe(true); // ...and the stuck phase
      // Not stuck: the index sits at its natural position, never above it.
      const above = notStuck.filter((s) => s.top < s.natural - 1);
      expect(above, `index above natural: ${JSON.stringify(above[0])}`).toEqual([]);
      // Never over the hero (any time the hero is still on screen).
      const overHero = samples.filter((s) => s.heroBottom > 0 && s.top < s.heroBottom - 1);
      expect(overHero, `index over hero: ${JSON.stringify(overHero[0])}`).toEqual([]);
      // Mobile chip row (and the sidebar) never over the hero media.
      const overMedia = samples.filter((s) => s.mediaBottom > 0 && s.top < s.mediaBottom - 1);
      expect(overMedia, `index over hero media: ${JSON.stringify(overMedia[0])}`).toEqual([]);
    });
  });
}

test.describe('owner bug D: index click landing when the nav stays visible', () => {
  test('landing clears the nav and the index when the nav will not hide', async ({ page }, info) => {
    const mobile = info.project.name === 'mobile';
    await page.goto(`/work/${CASES[0].slug}`);
    await motionReady(page);
    // Menu "open" keeps nav.ts from hiding the nav (it only checks aria-expanded); body scroll is not locked here.
    await page.evaluate(() => document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'true'));
    await page.evaluate(() => {
      Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]')).find((a) => a.textContent === 'Problem')!.click();
    });
    await page.waitForFunction(() => {
      const w = window as unknown as { __y?: number; __n?: number };
      w.__n = w.__y === window.scrollY ? (w.__n ?? 0) + 1 : 0; w.__y = window.scrollY;
      return w.__n >= 20;
    }, undefined, { polling: 'raf' });
    const r = await page.evaluate(() => {
      const nav = document.querySelector('[data-motion="nav"]')!.getBoundingClientRect();
      const idx = document.querySelector('[data-motion="case-index"]')!.getBoundingClientRect();
      const h = document.querySelector('#problem h2')!.getBoundingClientRect();
      return { navBottom: nav.bottom, indexBottom: idx.bottom, indexRight: idx.right, headingTop: h.top, headingLeft: h.left };
    });
    expect(r.navBottom).toBeGreaterThan(40); // the nav really stayed visible
    expect(r.headingTop).toBeGreaterThanOrEqual(r.navBottom - 1);
    if (mobile) expect(r.headingTop).toBeGreaterThanOrEqual(r.indexBottom - 1);
    else expect(r.headingLeft).toBeGreaterThanOrEqual(r.indexRight - 1); // sidebar is beside the heading
  });
});

test.describe('owner bug E: tile view-transition names survive pagehide -> pagereveal', () => {
  test('names are restored on pagereveal even before pageshow', async ({ page }) => {
    await page.goto('/');
    await motionReady(page);
    const names = () => page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-motion="tile-media"]'))
        .map((el) => getComputedStyle(el).viewTransitionName).filter((n) => n !== 'none').sort());
    const all = await names();
    expect(all.length).toBe(CASES.length);
    await page.evaluate((slug) => {
      const e = new Event('pageswap');
      Object.defineProperty(e, 'activation', { value: { entry: { url: `${location.origin}/work/${slug}` } } });
      window.dispatchEvent(e);
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }));
    }, CASES[1].slug);
    expect((await names()).length).toBe(1);
    await page.evaluate(() => window.dispatchEvent(new Event('pagereveal')));
    expect(await names()).toEqual(all);
  });
});

test.describe('owner bug C: phone frame scales with the phone', () => {
  // The bezel is padding on an ink background (not a border), so measure the padding.
  const measure = async (page: Page, url: string, sel: string) => {
    await page.goto(url);
    await page.waitForSelector(sel, { state: 'attached' });
    return page.evaluate((s) => {
      const el = document.querySelector<HTMLElement>(s)!;
      const cs = getComputedStyle(el);
      const width = el.offsetWidth;
      const bezel = parseFloat(cs.paddingTop);
      const radius = parseFloat(cs.borderTopLeftRadius);
      const imgRadius = parseFloat(getComputedStyle(el.querySelector('img')!).borderTopLeftRadius);
      return { width, bezel, radius, imgRadius, bezelRatio: bezel / width, radiusRatio: radius / width, imgRatio: imgRadius / width };
    }, sel);
  };
  const portraitSlug = CASES.find((c) => c.portrait)!.slug;
  const cases: { name: string; url: string; sel: string }[] = [
    { name: 'homepage tile', url: '/', sel: '.tile__screen--phone' },
    { name: 'case decision visual', url: `/work/${portraitSlug}`, sel: '.visual__frame--phone .visual__shot' },
  ];
  for (const k of cases) {
    test(`${k.name}: bezel and radii are the same fraction of the frame width at 1440, 390 and 320`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'sets the viewports itself');
      await page.setViewportSize({ width: 1440, height: 900 });
      const d = await measure(page, k.url, k.sel);
      for (const w of [390, 320]) {
        await page.setViewportSize({ width: w, height: 844 });
        const m = await measure(page, k.url, k.sel);
        for (const key of ['bezelRatio', 'radiusRatio', 'imgRatio'] as const) {
          expect(Math.abs(m[key] / d[key] - 1), `${key} at ${w}: ${JSON.stringify({ d, m })}`).toBeLessThan(0.01);
        }
      }
    });
  }
  test('absolute values at 1440', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sets the viewport itself');
    await page.setViewportSize({ width: 1440, height: 900 });
    const tile = await measure(page, '/', '.tile__screen--phone');
    expect(Math.abs(tile.bezel - 4.48), JSON.stringify(tile)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(tile.radius - 21.9), JSON.stringify(tile)).toBeLessThanOrEqual(0.5);
    const visual = await measure(page, `/work/${portraitSlug}`, '.visual__frame--phone .visual__shot');
    expect(Math.abs(tile.imgRadius - 17.4), JSON.stringify(tile)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(visual.bezel - 9), JSON.stringify(visual)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(visual.radius - 44), JSON.stringify(visual)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(visual.imgRadius - 35), JSON.stringify(visual)).toBeLessThanOrEqual(0.5);
  });
  test('homepage tile phone frame at 320 keeps the 1440 proportions and fits the viewport', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sets the viewport itself');
    await page.setViewportSize({ width: 1440, height: 900 });
    const d = await measure(page, '/', '.tile__screen--phone');
    await page.setViewportSize({ width: 320, height: 844 });
    const m = await measure(page, '/', '.tile__screen--phone');
    expect(m.width, JSON.stringify(m)).toBeLessThanOrEqual(320 - 32);
    for (const key of ['bezelRatio', 'radiusRatio', 'imgRatio'] as const) {
      expect(Math.abs(m[key] / d[key] - 1), `${key}: ${JSON.stringify({ d, m })}`).toBeLessThan(0.01);
    }
    expect(m.bezel).toBeGreaterThan(0);
    expect(m.imgRadius).toBeGreaterThan(0);
  });
  test('at 320 the min() engages: the frame is narrower than 290px', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sets the viewport itself');
    await page.setViewportSize({ width: 320, height: 844 });
    const m = await measure(page, `/work/${portraitSlug}`, '.visual__frame--phone .visual__shot');
    expect(m.width).toBeLessThan(290);
    expect(m.bezel).toBeLessThan(9);
  });
});

test.describe('stuck-phase slide: the index travels with the nav once stuck', () => {
  test('index top = sticky top - nav height while the nav is hidden, and returns to sticky top when it shows', async ({ page }) => {
    await page.goto(`/work/${CASES[0].slug}`);
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 6000 }).toBe(0);
    await page.mouse.move(10, 400);
    const info = () => page.evaluate(() => {
      const idx = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
      const nav = document.querySelector<HTMLElement>('[data-motion="nav"]')!;
      return { top: idx.getBoundingClientRect().top, sticky: parseFloat(getComputedStyle(idx).top), navH: nav.offsetHeight };
    });
    // Down until well into the stuck phase (index natural position far above its sticky line).
    for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(40); }
    await expect.poll(() => gsapProp(page, '[data-motion="nav"]', 'yPercent')).toBe(-100);
    await expect.poll(() => gsapProp(page, '[data-motion="case-index"]', '--nav-shift')).toBe(1);
    await expect.poll(() => page.evaluate(() => {
      const idx = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
      return idx.parentElement!.getBoundingClientRect().top < -100;
    })).toBe(true);
    const hidden = await info();
    expect(hidden.navH).toBeGreaterThan(40);
    expect(Math.abs(hidden.top - (hidden.sticky - hidden.navH)), JSON.stringify(hidden)).toBeLessThanOrEqual(2);
    // Up until the nav shows: the index is back on its sticky line.
    await page.mouse.wheel(0, -150);
    await expect.poll(() => gsapProp(page, '[data-motion="nav"]', 'yPercent')).toBe(0);
    await expect.poll(() => gsapProp(page, '[data-motion="case-index"]', '--nav-shift')).toBe(0);
    const shown = await info();
    expect(Math.abs(shown.top - shown.sticky), JSON.stringify(shown)).toBeLessThanOrEqual(2);
  });
});

test.describe('nav re-measures when layout above the index shifts without a resize (font load)', () => {
  test('the index stays in flow, not pulled up by a stale measurement, after the hero grows', async ({ page }) => {
    await page.goto(`/work/${CASES[0].slug}`);
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 6000 }).toBe(0);
    // Simulates a late font swap: the hero grows 120px; no resize event, no scroll.
    await page.addStyleTag({ content: '[data-motion="case-hero"] { margin-bottom: 120px !important; }' });
    // Give the shift a few frames to be observed (the user scrolls after the font swap, not in the same frame).
    await page.evaluate(() => new Promise<void>((r) => { let n = 5; const t = () => (n-- <= 0 ? r() : requestAnimationFrame(t)); t(); }));
    // Scroll down to where the index is 20px short of its sticky line (still in flow) and let the nav hide.
    const target = await page.evaluate(() => {
      const idx = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
      const parent = idx.parentElement!;
      const pcs = getComputedStyle(parent);
      const natural = parent.getBoundingClientRect().top + window.scrollY + parseFloat(pcs.paddingTop) + parseFloat(pcs.borderTopWidth);
      return natural - parseFloat(getComputedStyle(idx).top) - 20;
    });
    expect(target).toBeGreaterThan(200);
    await page.mouse.move(10, 400);
    for (let y = 0; y < target - 150; y += 150) { await page.mouse.wheel(0, 150); await page.waitForTimeout(30); }
    await page.evaluate((y) => window.scrollTo(0, y), target);
    await expect.poll(() => gsapProp(page, '[data-motion="nav"]', 'yPercent')).toBe(-100);
    await expect.poll(() => gsapProp(page, '[data-motion="case-index"]', '--nav-shift')).toBe(1);
    const inFlow = await page.evaluate(() => {
      const idx = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
      const parent = idx.parentElement!;
      const pcs = getComputedStyle(parent);
      const natural = parent.getBoundingClientRect().top + parseFloat(pcs.paddingTop) + parseFloat(pcs.borderTopWidth);
      return { top: idx.getBoundingClientRect().top, natural, sticky: parseFloat(getComputedStyle(idx).top) };
    });
    expect(inFlow.natural).toBeGreaterThan(inFlow.sticky); // really still in flow
    expect(Math.abs(inFlow.top - inFlow.natural), JSON.stringify(inFlow)).toBeLessThanOrEqual(1);
    // Then stuck: the index sits on the sticky line minus the nav height.
    await page.evaluate(() => window.scrollBy(0, 400));
    await expect.poll(() => page.evaluate(() => {
      const idx = document.querySelector<HTMLElement>('[data-motion="case-index"]')!;
      const nav = document.querySelector<HTMLElement>('[data-motion="nav"]')!;
      return Math.round(idx.getBoundingClientRect().top - (parseFloat(getComputedStyle(idx).top) - nav.offsetHeight));
    })).toBe(0);
  });
});

