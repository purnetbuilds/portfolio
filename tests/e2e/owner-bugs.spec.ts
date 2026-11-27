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
  const ratios = async (page: Page, url: string, sel: string) => {
    await page.goto(url);
    await page.waitForSelector(sel, { state: 'attached' });
    return page.evaluate((s) => {
      const el = document.querySelector<HTMLElement>(s)!;
      const cs = getComputedStyle(el);
      // The bezel is the border or (as built) the padding: both are the ink ring around the screen.
      const bezel = Math.max(parseFloat(cs.borderTopWidth), parseFloat(cs.paddingTop));
      const width = parseFloat(cs.width) + (cs.boxSizing === 'border-box' ? 0 : 2 * (parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop)));
      return { border: bezel / width, radius: parseFloat(cs.borderTopLeftRadius) / width };
    }, sel);
  };
  const cases: { name: string; url: string; sel: string }[] = [
    { name: 'homepage tile', url: '/', sel: '.tile__screen--phone' },
    { name: 'case decision visual', url: `/work/${CASES.find((c) => c.portrait)!.slug}`, sel: '.visual__frame--phone .visual__shot' },
  ];
  for (const k of cases) {
    test(`${k.name}: border and radius are the same fraction of the frame width at 1440 and 390`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'sets both viewports itself');
      await page.setViewportSize({ width: 1440, height: 900 });
      const d = await ratios(page, k.url, k.sel);
      await page.setViewportSize({ width: 390, height: 844 });
      const m = await ratios(page, k.url, k.sel);
      expect(Math.abs(m.border / d.border - 1), `border ${JSON.stringify({ d, m })}`).toBeLessThan(0.01);
      expect(Math.abs(m.radius / d.radius - 1), `radius ${JSON.stringify({ d, m })}`).toBeLessThan(0.01);
    });
  }
});
