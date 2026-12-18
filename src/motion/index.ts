import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { SplitText } from 'gsap/SplitText';
import type { Destroy, MotionEnv, MotionInit } from './types';
import { initNav } from './nav';
import { initHero } from './hero';
import { initTiles } from './tiles';
import { initTileMorph } from './tile-morph';
import { initBuilds } from './builds-drag';
import { initBuildVideo } from './build-video';
import { initMagnetic } from './magnetic';
import { initFooter } from './footer';
import { initCaseHero } from './case-hero';
import { initCaseIndex } from './case-index';
import { initCaseReveal } from './case-reveal';
import { initAbout } from './about';
import { initAboutArrive } from './about-arrive';
import { playInView } from './video';

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, SplitText);

const MODULES: MotionInit[] = [
  initNav, initHero, initTiles, initTileMorph, initBuilds, initBuildVideo, initMagnetic, initFooter,
  initCaseHero, initCaseIndex, initCaseReveal, initAbout, initAboutArrive,
];

export function readEnv(): MotionEnv {
  return {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    coarse: matchMedia('(pointer: coarse)').matches || !matchMedia('(hover: hover)').matches,
    restored: false,
    revealed:
      document.documentElement.dataset.motionTimedOut === '1' ||
      !document.documentElement.classList.contains('motion-pending'),
  };
}

/** `restored`: this is a bfcache restore (pageshow persisted), not the page's first run. */
export function start(opts: { restored?: boolean } = {}): Destroy {
  const env = { ...readEnv(), restored: opts.restored ?? false };
  clearTimeout((window as unknown as { __motionRevealTimer?: number }).__motionRevealTimer);
  const destroys: Destroy[] = [];
  for (const init of MODULES) {
    try {
      destroys.push(init(env));
    } catch (err) {
      console.warn('[motion] init failed', err);
    }
  }
  document.documentElement.classList.remove('motion-pending', 'hero-pending', 'tiles-pending');
  // Test hook only: exposed solely under automation (Playwright sets navigator.webdriver) so visitors get no global.
  if (navigator.webdriver) (window as unknown as { __motion?: unknown }).__motion = { gsap, ScrollTrigger, playInView };
  return () => {
    for (const d of destroys.splice(0).reverse()) {
      try { d(); } catch (err) { console.warn('[motion] destroy failed', err); }
    }
  };
}
