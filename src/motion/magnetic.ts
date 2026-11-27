import { gsap } from 'gsap';
import { magneticOffset } from './math';
import type { Destroy, MotionInit } from './types';

export const initMagnetic: MotionInit = (env) => {
  if (env.reduced || env.coarse) return () => {};
  const els = gsap.utils.toArray<HTMLElement>('[data-motion="magnetic"]');
  const cleanups: Destroy[] = els.map((el) => {
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    const onMove = (e: PointerEvent) => {
      // getBoundingClientRect includes the current x/y offset, so the effective pull is ~0.23 rather than 0.3.
      // That is intentional, and it converges instead of running away.
      const o = magneticOffset(e.clientX, e.clientY, el.getBoundingClientRect(), 0.3);
      qx(o.x);
      qy(o.y);
    };
    const onLeave = () => { qx(0); qy(0); };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: 'transform' });
    };
  });
  return () => cleanups.splice(0).forEach((c) => c());
};
