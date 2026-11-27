import type { Page } from '@playwright/test';

/** Collects console errors and uncaught page errors. Call before page.goto. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

/** Waits until motion has booted (the test hook exists only under automation). */
export async function motionReady(page: Page): Promise<void> {
  await page.waitForFunction(() => 'gsap' in ((window as unknown as { __motion?: object }).__motion ?? {}));
}

/** GSAP's current value of `prop` on the nth element matching `selector`. */
export async function gsapProp(page: Page, selector: string, prop: string, nth = 0): Promise<number> {
  return page.evaluate(([s, p, n]) => {
    const g = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion.gsap;
    return Number(g.getProperty(document.querySelectorAll(s)[Number(n)], p));
  }, [selector, prop, String(nth)] as const);
}

/** Active GSAP tweens. With `excludeSelector`, ignores the tile module's own tweens (see motion.spec). */
export async function activeTweens(page: Page, excludeSelector?: string): Promise<number> {
  return page.evaluate((exclude) => {
    const m = (window as unknown as { __motion: { gsap: typeof import('gsap').gsap } }).__motion;
    return m.gsap.globalTimeline.getChildren(true, true, false).filter((t) => {
      if (!t.isActive()) return false;
      if (!exclude) return true;
      const targets = ((t as unknown as { targets?: () => unknown[] }).targets?.() ?? []);
      // Ignore only the tile module's own tweens: tagged count-up proxy / hover-leave timers, or tweens whose Element targets all sit inside the excluded selector.
      const data = (t as unknown as { data?: unknown }).data;
      if (data === 'tile-count' || data === 'tile-hover-leave') return false;
      const els = targets.filter((x): x is Element => x instanceof Element);
      return !(els.length > 0 && els.length === targets.length && els.every((x) => x.closest(exclude)));
    }).length;
  }, excludeSelector);
}
