import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { markFlag, readFlag } from './session';
import type { Destroy, MotionInit } from './types';

const PLAYED_KEY = 'pm-hero-played';
const readPlayed = () => readFlag(PLAYED_KEY);
const markPlayed = () => markFlag(PLAYED_KEY);

function idle(root: HTMLElement): Destroy {
  const icons = Array.from(root.querySelectorAll<HTMLElement>('[data-motion="hero-icon"]'));
  const wobble = (e: Event) => {
    gsap.to(e.currentTarget as HTMLElement, { keyframes: { rotation: [0, -12, 10, -6, 0] }, duration: 0.6, ease: 'power1.inOut', overwrite: 'auto' });
  };
  const impact = root.querySelector<HTMLElement>('[data-motion="hero-impact"]');
  const shimmer = root.querySelector<HTMLElement>('[data-motion="hero-shimmer"]');
  const onShimmer = () => {
    if (!shimmer) return;
    gsap.fromTo(shimmer, { xPercent: -100, opacity: 1 }, {
      xPercent: 100, duration: 0.8, ease: 'power2.inOut', overwrite: true,
      onComplete: () => { gsap.set(shimmer, { opacity: 0 }); },
    });
  };

  icons.forEach((el) => el.addEventListener('pointerenter', wobble));
  impact?.addEventListener('pointerenter', onShimmer);

  return () => {
    icons.forEach((el) => el.removeEventListener('pointerenter', wobble));
    impact?.removeEventListener('pointerenter', onShimmer);
    gsap.killTweensOf([...icons, shimmer].filter(Boolean) as HTMLElement[]);
    gsap.set(icons, { clearProps: 'transform' });
    if (shimmer) gsap.set(shimmer, { clearProps: 'transform,opacity' });
  };
}

const GREET_TAG = 'hero-greet';

/**
 * One wave across the pitch after it is on screen, so the hero isn't static on load: the icons wiggle in
 * reading order, then the light sweeps across "effortless". Plays once per page load, touch included.
 */
function greet(root: HTMLElement, delay: number): Destroy {
  const icons = Array.from(root.querySelectorAll<HTMLElement>('[data-motion="hero-icon"]'));
  const shimmer = root.querySelector<HTMLElement>('[data-motion="hero-shimmer"]');
  const tl = gsap.timeline({ delay, data: GREET_TAG });
  icons.forEach((el, i) => {
    tl.to(el, { keyframes: { rotation: [0, -14, 11, -6, 0], scale: [1, 1.18, 1.1, 1.04, 1] }, duration: 0.6, ease: 'power1.inOut' }, i * 0.18);
  });
  if (shimmer) {
    tl.fromTo(shimmer, { xPercent: -100, opacity: 1 }, { xPercent: 100, duration: 0.9, ease: 'power2.inOut' }, '-=0.25')
      .set(shimmer, { opacity: 0 });
  }
  return () => {
    tl.kill();
    gsap.set(icons, { clearProps: 'transform' });
    if (shimmer) gsap.set(shimmer, { clearProps: 'transform,opacity' });
  };
}

export const initHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="hero"]');
  if (!root || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  const startIdle = () => { if (!env.coarse) cleanups.push(idle(root)); };
  const startGreet = (delay: number) => { cleanups.push(greet(root, delay)); };
  const ctx = gsap.context(() => {}, root);
  let destroyed = false;

  if (env.revealed || readPlayed()) {
    // Content is already visible (played this session, or revealed by the safety timeout): idle only.
    if (env.revealed) markPlayed();
    startIdle();
    startGreet(0.6);
  } else {
    const letters = root.querySelectorAll('[data-motion="hero-letter"]');
    const underline = root.querySelector('[data-motion="hero-underline"]');
    const pitch = root.querySelector<HTMLElement>('[data-motion="hero-pitch"]');
    const pills = root.querySelectorAll('[data-motion="hero-pill"]');
    if (pitch) {
      // start() removes the pending classes right after init, but SplitText waits for webfonts.
      // Apply the hidden entrance states synchronously so nothing flashes in the meantime.
      ctx.add(() => {
        gsap.set(letters, { yPercent: 100, opacity: 0 });
        gsap.set(underline, { scaleX: 0, transformOrigin: 'left center' });
        gsap.set(pills, { x: -16, opacity: 0 });
        gsap.set(pitch, { opacity: 0 });
      });
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      // Cap the wait: start() clears the 2.5s safety timer, so a slow font load must not keep the hero hidden.
      Promise.race([fontsReady, new Promise((r) => setTimeout(r, 800))]).then(() => {
        if (destroyed) return;
        ctx.add(() => {
          const split = new SplitText(pitch, { type: 'lines', linesClass: 'hero__line' });
          const icons = pitch.querySelectorAll('[data-motion="hero-icon"]');
          gsap.set(split.lines, { y: 16, opacity: 0 });
          gsap.set(icons, { scale: 0 });
          gsap.set(pitch, { opacity: 1 });

          gsap.timeline({
            defaults: { ease: 'power3.out' },
            onComplete: () => {
              split.revert();
              markPlayed();
              startIdle();
              startGreet(0.2);
            },
          })
            .to(letters, { yPercent: 0, opacity: 1, duration: 0.5, stagger: 0.015 })
            .to(underline, { scaleX: 1, duration: 0.4 }, '-=0.3')
            .to(split.lines, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06 }, '-=0.25')
            .to(icons, { scale: 1, duration: 0.45, ease: 'back.out(2.5)', stagger: 0.06 }, '-=0.4')
            .to(pills, { x: 0, opacity: 1, duration: 0.35, stagger: 0.06 }, '-=0.3');
        });
      });
    }
  }

  return () => {
    destroyed = true;
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
