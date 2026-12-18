import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

export const WAVE_TAG = 'about-wave';
/** Fired on document when the intro wave finishes; about-arrive waits for it before gliding to a section. */
export const WAVE_DONE = 'about:wave-done';
const WAVE = [0, 22, -10, 18, -6, 0];

export const initAbout: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-about="intro"]');
  if (!root || env.reduced) return () => {};

  const text = root.querySelector<HTMLElement>('[data-about="intro-text"]');
  const photo = root.querySelector<HTMLElement>('[data-about="photo"]');
  const wave = root.querySelector<HTMLElement>('[data-about="wave"]');
  const heading = root.querySelector<HTMLElement>('h1');
  const groups = ['card', 'tile'].map((k) => gsap.utils.toArray<HTMLElement>(`[data-about="${k}"]`));
  const cleanups: Array<() => void> = [];
  // Create the context first: ScrollTrigger may fire onEnter during create(), and those callbacks add to ctx.
  const ctx = gsap.context(() => {});

  const doWave = () => {
    if (!wave) return;
    gsap.killTweensOf(wave);
    gsap.fromTo(wave, { rotation: 0 }, {
      keyframes: WAVE.slice(1).map((r) => ({ rotation: r, duration: 0.8 / (WAVE.length - 1), ease: 'sine.inOut' })),
      data: WAVE_TAG,
      onComplete: () => document.dispatchEvent(new Event(WAVE_DONE)),
    });
  };

  ctx.add(() => {
    if (wave) gsap.set(wave, { transformOrigin: '70% 80%' });
    if (!env.revealed) {
      const targets = [text, photo].filter(Boolean) as HTMLElement[];
      // fromTo with explicit ends: the targets are CSS-hidden while pending.
      gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: doWave })
        .fromTo(targets, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1 });
    } else {
      doWave();
    }

    // Already revealed (late bundle after the safety timeout): leave cards and tiles where they are.
    if (!env.revealed) {
      for (const els of groups) {
        if (!els.length) continue;
        gsap.set(els, { y: 24, opacity: 0 });
        ScrollTrigger.batch(els, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) => ctx.add(() => {
            gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.06 });
          }),
        });
      }
    }
  });

  if (heading && !env.coarse) {
    heading.addEventListener('mouseenter', doWave);
    cleanups.push(() => heading.removeEventListener('mouseenter', doWave));
  }

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
    if (wave) gsap.set(wave, { clearProps: 'transform' });
  };
};
