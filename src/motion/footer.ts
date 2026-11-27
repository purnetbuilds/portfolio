import { gsap } from 'gsap';
import { parallaxOffset } from './math';
import type { MotionInit } from './types';

export const initFooter: MotionInit = (env) => {
  const mark = document.querySelector<HTMLElement>('[data-motion="footer-wordmark"]');
  if (!mark || env.reduced || env.coarse) return () => {};
  const qx = gsap.quickTo(mark, 'x', { duration: 1.2, ease: 'power3.out' });
  const onMove = (e: PointerEvent) => qx(parallaxOffset(e.clientX, window.innerWidth, 40));
  window.addEventListener('pointermove', onMove, { passive: true });
  return () => {
    window.removeEventListener('pointermove', onMove);
    gsap.killTweensOf(mark);
    gsap.set(mark, { clearProps: 'transform' });
  };
};
