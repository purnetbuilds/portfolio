import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { iconDrift } from './math';
import type { Destroy, MotionInit } from './types';

const PLAYED_KEY = 'pm-hero-played';

function readPlayed(): boolean {
  try { return sessionStorage.getItem(PLAYED_KEY) === '1'; } catch { return false; }
}
function markPlayed() {
  try { sessionStorage.setItem(PLAYED_KEY, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}

function idle(root: HTMLElement): Destroy {
  const icons = Array.from(root.querySelectorAll<HTMLElement>('[data-motion="hero-icon"]'));
  const movers = icons.map((el) => ({
    el,
    x: gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' }),
    y: gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' }),
  }));
  const onMove = (e: PointerEvent) => {
    for (const m of movers) {
      const r = m.el.getBoundingClientRect();
      const d = iconDrift(e.clientX, e.clientY, r.left + r.width / 2, r.top + r.height / 2);
      m.x(d.x);
      m.y(d.y);
    }
  };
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

  window.addEventListener('pointermove', onMove, { passive: true });
  icons.forEach((el) => el.addEventListener('pointerenter', wobble));
  impact?.addEventListener('pointerenter', onShimmer);

  return () => {
    window.removeEventListener('pointermove', onMove);
    icons.forEach((el) => el.removeEventListener('pointerenter', wobble));
    impact?.removeEventListener('pointerenter', onShimmer);
    gsap.killTweensOf([...icons, shimmer].filter(Boolean) as HTMLElement[]);
    gsap.set(icons, { clearProps: 'transform' });
    if (shimmer) gsap.set(shimmer, { clearProps: 'transform,opacity' });
  };
}

export const initHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="hero"]');
  if (!root || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  const startIdle = () => { if (!env.coarse) cleanups.push(idle(root)); };
  const ctx = gsap.context(() => {}, root);
  let destroyed = false;

  if (env.revealed || readPlayed()) {
    // Content is already visible (played this session, or revealed by the safety timeout): idle only.
    if (env.revealed) markPlayed();
    startIdle();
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
