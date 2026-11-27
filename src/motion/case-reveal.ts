import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { countUp } from './count-up';
import { playInView } from './video';
import type { Destroy, MotionInit } from './types';

export const OUTCOME_COUNT_TAG = 'case-count';

export const initCaseReveal: MotionInit = (env) => {
  const visuals = gsap.utils.toArray<HTMLElement>('[data-motion="case-visual"]');
  const counts = gsap.utils.toArray<HTMLElement>('[data-motion="outcome-count"]');
  if ((!visuals.length && !counts.length) || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  // Create the context first: ScrollTrigger may fire onEnter during create(), and those callbacks add to ctx.
  const ctx = gsap.context(() => {});
  ctx.add(() => {
    // Already revealed (late bundle after the safety timeout): leave visuals and callouts where they are.
    if (!env.revealed) {
      for (const visual of visuals) {
        const dots = visual.querySelectorAll<HTMLElement>('[data-motion="callout"]');
        gsap.set(visual, { y: 24, opacity: 0 });
        if (dots.length) gsap.set(dots, { scale: 0 });
        ScrollTrigger.create({
          trigger: visual,
          start: 'top 85%',
          once: true,
          onEnter: () => ctx.add(() => {
            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } }).to(visual, { y: 0, opacity: 1, duration: 0.7 });
            if (dots.length) tl.to(dots, { scale: 1, duration: 0.4, ease: 'back.out(2.5)', stagger: 0.12 }, '-=0.15');
          }),
        });
      }
    }

    // Back/forward restore: the numbers already counted once (destroy left them final); never replay.
    for (const el of env.restored ? [] : counts) {
      const target = Number(el.dataset.value);
      if (!Number.isFinite(target)) continue;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: () => ctx.add(() => { countUp(el, target, { duration: 1.2, tag: OUTCOME_COUNT_TAG }); }),
      });
    }
  });

  cleanups.push(playInView(gsap.utils.toArray<HTMLVideoElement>('[data-motion="case-video"]')));

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
    for (const el of counts) el.textContent = el.dataset.value ?? el.textContent;
  };
};
