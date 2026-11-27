import { test, expect, type Page } from '@playwright/test';
import { activeTweens, collectErrors, gsapProp, motionReady } from './helpers';
import { CASES } from './cases';

const AUTO_QA = CASES[0];

test.describe('case hero motion', () => {
  test('entrance runs once on load and ends fully visible', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto(`/work/${AUTO_QA.slug}`);
    // Proof the entrance ran: the media starts below its resting place (the pending CSS alone hides the text, so y is the real signal).
    await motionReady(page);
    await expect.poll(() => gsapProp(page, '[data-motion="case-hero-media"]', 'y'), { timeout: 5000, intervals: [16, 32, 50] }).toBeGreaterThan(1);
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

  test('the hero pan pauses while the hero is off screen and resumes when it returns', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const sel = '[data-motion="case-hero-pan"] img';
    const paused = () => page.evaluate(() => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      const t = g.globalTimeline.getChildren(true, true, false).find((x) => (x as unknown as { data?: unknown }).data === 'case-hero-pan');
      return t ? t.paused() : null;
    });
    await expect.poll(() => gsapProp(page, sel, 'y'), { timeout: 4000 }).toBeLessThan(-1);
    expect(await paused()).toBe(false);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(paused).toBe(true);
    const frozen = await gsapProp(page, sel, 'y');
    await page.waitForTimeout(400);
    expect(await gsapProp(page, sel, 'y')).toBe(frozen); // y stopped changing
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(paused).toBe(false);
    await expect.poll(() => gsapProp(page, sel, 'y')).not.toBe(frozen); // resumed
  });

  test('a video hero plays in view, pauses off screen and does not pan', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __play: number; __pause: number };
      w.__play = 0;
      w.__pause = 0;
      HTMLMediaElement.prototype.play = function () { w.__play++; return Promise.resolve(); };
      HTMLMediaElement.prototype.pause = function () { w.__pause++; };
    });
    await page.route(`**/work/${AUTO_QA.slug}/`, async (route) => {
      const res = await route.fetch();
      // Keep the pan <img> and ADD the <video>: the video must win over the image, or the pan would still start.
      const html = (await res.text()).replace(
        /(<div class="case-hero__pan"[^>]*data-motion="case-hero-pan"[\s\S]*?<\/div>)/,
        '<video class="case-hero__video" data-motion="case-hero-video" muted playsinline loop></video>$1', // video first so it is in view
      );
      await route.fulfill({ response: res, body: html });
    });
    await page.goto(`/work/${AUTO_QA.slug}/`);
    await motionReady(page);
    expect(await page.locator('[data-motion="case-hero-video"]').count()).toBe(1);
    expect(await page.locator('[data-motion="case-hero-pan"] img').count()).toBe(1); // the pan image is still in the DOM
    const counts = () => page.evaluate(() => { const w = window as unknown as { __play: number; __pause: number }; return { play: w.__play, pause: w.__pause }; });
    await expect.poll(async () => (await counts()).play, { timeout: 5000 }).toBeGreaterThan(0);
    // No pan tween exists: wait past the 1s pan delay, then look for the tag.
    await page.waitForTimeout(1500);
    const panTweens = await page.evaluate(() => {
      const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
      return g.globalTimeline.getChildren(true, true, false).filter((t) => (t as unknown as { data?: unknown }).data === 'case-hero-pan').length;
    });
    expect(panTweens).toBe(0);
    const before = (await counts()).pause;
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await counts()).pause, { timeout: 5000 }).toBeGreaterThan(before);
  });

  test('late bundle after the safety timeout does not hide and replay the hero', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.route('**/_astro/*.js', async (route) => {
      await new Promise((r) => setTimeout(r, 3500));
      await route.continue();
    });
    await page.goto(`/work/${AUTO_QA.slug}`, { waitUntil: 'commit' });
    await page.waitForFunction(() => document.documentElement.dataset.motionTimedOut === '1');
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

/** Records window.scrollY on every frame for `ms` after clicking the index link `label` (clicked in-page). */
async function scrollTrace(page: Page, label: string, ms = 1000): Promise<number[]> {
  return page.evaluate(async ([text, duration]) => {
    const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]'))
      .find((a) => a.textContent === text)!;
    const ys: number[] = [window.scrollY];
    link.click();
    const t0 = performance.now();
    while (performance.now() - t0 < Number(duration)) {
      await new Promise((r) => requestAnimationFrame(r));
      ys.push(window.scrollY);
    }
    return ys;
  }, [label, String(ms)] as const);
}

test.describe('case index', () => {
  test('active item follows the section in view', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    expect(await current()).toEqual([]); // hero in view: nothing active yet
    await page.locator('#summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual(['Summary']);
    await page.locator('#decision-2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual([AUTO_QA.index[3]]);
    await page.locator('#outcome').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual(['Outcome']);
  });

  test('active item clears when scrolling back above the first section', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    await page.locator('#summary').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual(['Summary']);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => page.locator('[data-motion="case-index-link"][aria-current]').count()).toBe(0);
  });

  test('a click scroll never flickers through intermediate sections', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const seen = await page.evaluate(async (label) => {
      const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]'));
      const link = links.find((a) => a.textContent === label)!;
      const seenIds = new Set<string>();
      const sample = () => links.forEach((a) => { if (a.hasAttribute('aria-current')) seenIds.add(a.dataset.target!); });
      link.click();
      sample();
      let lastY = -1, still = 0;
      const t0 = performance.now();
      while (performance.now() - t0 < 4000 && still < 30) {
        await new Promise((r) => requestAnimationFrame(r));
        sample();
        still = window.scrollY === lastY ? still + 1 : 0;
        lastY = window.scrollY;
      }
      // Keep sampling through the lock release.
      const t1 = performance.now();
      while (performance.now() - t1 < 500) { await new Promise((r) => requestAnimationFrame(r)); sample(); }
      return Array.from(seenIds);
    }, AUTO_QA.index[5]);
    expect(seen).toEqual(['decision-4']);
  });

  test('mobile: the active chip stays fully visible in the chip row without moving the page', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile');
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const list = page.locator('[data-motion="case-index-list"]');
    expect(await list.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    const startLeft = await list.evaluate((el) => el.scrollLeft);
    await page.locator('#outcome').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const chip = page.locator('[data-motion="case-index-link"][aria-current="true"]');
    await expect(chip).toHaveText('Outcome');
    // Page scroll has settled; from here only the chip row may move.
    await expect.poll(async () => {
      const a = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(150);
      return a === (await page.evaluate(() => window.scrollY));
    }).toBe(true);
    const y0 = await page.evaluate(() => window.scrollY);
    const fits = () => page.evaluate(() => {
      const c = document.querySelector('[data-motion="case-index-link"][aria-current="true"]')!.getBoundingClientRect();
      const r = document.querySelector('[data-motion="case-index-list"]')!.getBoundingClientRect();
      return c.left >= r.left - 0.5 && c.right <= r.right + 0.5;
    });
    await expect.poll(fits).toBe(true);
    expect(await list.evaluate((el) => el.scrollLeft)).toBeGreaterThan(startLeft);
    expect(await page.evaluate(() => window.scrollY)).toBe(y0);
  });

  test('loading mid-page marks the right item and keeps clicks smooth', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    await page.locator('#decision-2').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    await expect.poll(current).toEqual([AUTO_QA.index[3]]);
    await page.reload();
    await motionReady(page);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(500); // scroll was restored
    await expect.poll(current).toEqual([AUTO_QA.index[3]]);
    const ys = await scrollTrace(page, AUTO_QA.index[1]);
    expect(new Set(ys).size).toBeGreaterThan(5);
    await expect.poll(current).toEqual([AUTO_QA.index[1]]);
    await page.waitForTimeout(400); // lock released: still the clicked item
    expect(await current()).toEqual([AUTO_QA.index[1]]);
  });

  test('an interrupted click scroll does not leave the clicked item active', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    await page.evaluate((label) => {
      Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]')).find((a) => a.textContent === label)!.click();
    }, AUTO_QA.index[5]);
    await page.waitForTimeout(150);
    // Interrupt the smooth scroll. Mobile emulation can keep the animation alive after one instant jump, so hold the page at the top for a moment.
    await page.evaluate(async () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 250) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(r));
      }
    });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
    expect(await page.locator('[data-motion="case-index-link"][aria-current]').count()).toBe(0);
  });

  test('clicking Outcome keeps it active after the scroll lock releases', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    await scrollTrace(page, 'Outcome', 1200);
    await page.waitForTimeout(400);
    expect(await current()).toEqual(['Outcome']);
  });

  test('a forced item hands back to the section in view on the next scroll', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const current = () => page.locator('[data-motion="case-index-link"][aria-current="true"]').allTextContents();
    await scrollTrace(page, 'Problem', 1200);
    await page.waitForTimeout(400); // lock released
    expect(await current()).toEqual(['Problem']); // the short section stays forced
    await page.mouse.wheel(0, 600);
    // Problem is short: 600px further down, a different section is in view.
    await expect.poll(async () => (await current())[0], { timeout: 3000 }).not.toBe('Problem');
    expect((await current()).length).toBe(1);
  });

  test('clicking an item scrolls smoothly to its section and marks it active', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const target = page.locator('#decision-4');
    expect((await target.boundingBox())!.y).toBeGreaterThan(900);
    const ys = await scrollTrace(page, AUTO_QA.index[5]);
    // Smooth: several distinct intermediate positions, not a single jump.
    expect(new Set(ys).size).toBeGreaterThan(5);
    await expect.poll(async () => (await target.boundingBox())!.y).toBeLessThan(200);
    expect((await target.boundingBox())!.y).toBeGreaterThanOrEqual(0);
    await expect(page).toHaveURL(/#decision-4$/);
    await expect(page.locator('[data-motion="case-index-link"][aria-current="true"]')).toHaveText(AUTO_QA.index[5]);
  });

  test('keyboard: Enter on an index link moves to the section', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const link = page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Outcome' });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#outcome')).toBeFocused();
    await expect.poll(async () => (await page.locator('#outcome').boundingBox())!.y).toBeLessThan(200);
  });
});

test.describe('case reveal', () => {
  test('decision visuals rise in on scroll and callouts pop in after them', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const visual = '#decision-1 [data-motion="case-visual"]';
    const dot = '#decision-1 [data-motion="callout"]';
    expect(await gsapProp(page, visual, 'opacity')).toBe(0);
    expect(await gsapProp(page, visual, 'y')).toBe(24);
    expect(await gsapProp(page, dot, 'scale')).toBe(0);
    await page.locator(visual).scrollIntoViewIfNeeded();
    await expect.poll(() => gsapProp(page, visual, 'opacity')).toBe(1);
    expect(await gsapProp(page, visual, 'y')).toBe(0);
    for (let i = 0; i < AUTO_QA.callouts.length; i++) {
      await expect.poll(() => gsapProp(page, dot, 'scale', i)).toBe(1);
    }
  });

  test('outcome values count up once on scroll-in and end at the stated number', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const count = page.locator('#outcome [data-motion="outcome-count"]').first();
    expect(await count.textContent()).toBe('100');
    await count.scrollIntoViewIfNeeded();
    await expect.poll(async () => Number(await count.textContent()), { intervals: [16, 16, 32, 50], timeout: 2000 }).toBeLessThan(100);
    await expect.poll(() => count.textContent(), { timeout: 3000 }).toBe('100');
    await page.locator('#summary').scrollIntoViewIfNeeded();
    await count.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await count.textContent()).toBe('100'); // once: no second count
  });

  test('screen readers get the final value even mid-count', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const card = page.locator('#outcome .outcome__big').first();
    const count = card.locator('[data-motion="outcome-count"]');
    await count.scrollIntoViewIfNeeded();
    await expect.poll(async () => Number(await count.textContent()), { intervals: [16, 16, 32], timeout: 2000 }).toBeLessThan(100);
    // Mid-count: the animated digits are hidden from assistive tech; the text it reads is the full value.
    expect(await count.evaluate((el) => el.closest('[aria-hidden="true"]') !== null)).toBe(true);
    expect(await card.locator('.visually-hidden').evaluate((el) => (el as HTMLElement).textContent)).toBe(AUTO_QA.outcomes[0].big);
    expect(await card.locator('.visually-hidden').evaluate((el) => el.closest('[aria-hidden="true"]') === null)).toBe(true);
  });

  for (const c of CASES) {
    test(`${c.slug}: every outcome value ends at its stated number`, async ({ page }) => {
      await page.goto(`/work/${c.slug}`);
      await page.locator('#outcome').scrollIntoViewIfNeeded();
      await expect.poll(() => page.locator('#outcome [data-outcome-big]').allTextContents(), { timeout: 3000 })
        .toEqual(c.outcomes.map((o) => o.big));
    });
  }
});

test.describe('case reveal and index with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('visuals are visible and values final without scrolling animation', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    await page.locator('#outcome').scrollIntoViewIfNeeded();
    expect(await page.locator('#outcome [data-outcome-big]').allTextContents()).toEqual(AUTO_QA.outcomes.map((o) => o.big));
    expect(await activeTweens(page)).toBe(0);
    const hidden = await page.locator('[data-motion="case-visual"], [data-motion="callout"]').evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length);
    expect(hidden).toBe(0);
  });

  test('index click jumps instantly', async ({ page }) => {
    await page.goto(`/work/${AUTO_QA.slug}`);
    await motionReady(page);
    const ys = await scrollTrace(page, 'Outcome', 300);
    expect(new Set(ys).size).toBeLessThanOrEqual(2);
    expect((await page.locator('#outcome').boundingBox())!.y).toBeLessThan(200);
    await expect(page.locator('[data-motion="case-index-link"][aria-current="true"]')).toHaveText('Outcome');
  });
});

test.describe('tile → hero view transition', () => {
  test('tile media and case hero media share a view-transition name', async ({ page }) => {
    await page.goto('/');
    for (const c of CASES) {
      await expect(page.locator(`[data-motion="tile"] a[href="/work/${c.slug}"] [data-motion="tile-media"]`))
        .toHaveCSS('view-transition-name', `work-${c.slug}`);
    }
    for (const c of CASES) {
      await page.goto(`/work/${c.slug}`);
      await expect(page.locator('[data-motion="case-hero-media"]')).toHaveCSS('view-transition-name', `work-${c.slug}`);
    }
  });

  test('arriving from a tile keeps the hero media in place (no entrance under the morph)', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop');
    // Chromium sometimes declines to start the cross-document view transition. Record which path ran
    // and assert the matching behaviour (both are correct by design).
    await page.addInitScript(() => {
      window.addEventListener('pagereveal', (e) => {
        (window as unknown as { __vt: boolean }).__vt = !!(e as unknown as { viewTransition?: unknown }).viewTransition;
      });
    });
    await page.goto('/');
    await motionReady(page);
    await page.locator('[data-motion="tile"]').first().getByRole('link').click();
    await page.waitForURL(/\/work\/auto-qa\/?$/);
    await motionReady(page);
    const vt = await page.evaluate(() => (window as unknown as { __vt?: boolean }).__vt === true);
    info.annotations.push({ type: 'view-transition', description: vt ? 'transition' : 'fallback' });
    const media = '[data-motion="case-hero-media"]';
    if (vt) {
      // Transition path: the head script marks the arrival; no media entrance ran under the morph.
      expect(await page.evaluate(() => document.documentElement.classList.contains('vt-arrival'))).toBe(true);
      expect(await gsapProp(page, media, 'opacity')).toBe(1);
      expect(await gsapProp(page, media, 'y')).toBe(0);
    } else {
      // Fallback path: no arrival class; the normal entrance runs to completion.
      expect(await page.evaluate(() => document.documentElement.classList.contains('vt-arrival'))).toBe(false);
      await expect.poll(() => gsapProp(page, media, 'opacity')).toBe(1);
      await expect.poll(() => gsapProp(page, media, 'y')).toBe(0);
    }
    await expect(page.locator(media)).toHaveCSS('opacity', '1');
  });
});
