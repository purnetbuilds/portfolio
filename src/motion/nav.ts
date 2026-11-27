import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

export const initNav: MotionInit = (env) => {
  const nav = document.querySelector<HTMLElement>('[data-motion="nav"]');
  if (!nav) return () => {};
  let hidden = false;
  const setVisible = (visible: boolean) => {
    if (hidden === !visible) return;
    hidden = !visible;
    const tween = { duration: env.reduced ? 0 : 0.35, ease: 'power2.out', overwrite: true };
    gsap.to(nav, { yPercent: visible ? 0 : -100, ...tween });
    // The sticky case index (case pages only) travels with the nav: this module owns its y.
    const index = document.querySelector<HTMLElement>('[data-motion="case-index"]');
    if (index) gsap.to(index, { y: visible ? 0 : -nav.offsetHeight, ...tween });
  };
  const menuOpen = () => document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded') === 'true';
  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (nav.querySelector(':focus-visible')) return setVisible(true);
      if (menuOpen() || self.scroll() < 120) return setVisible(true);
      setVisible(self.direction !== 1);
    },
  });
  const onFocus = () => setVisible(true);
  nav.addEventListener('focusin', onFocus);
  return () => {
    st.kill();
    nav.removeEventListener('focusin', onFocus);
    gsap.killTweensOf(nav);
    gsap.set(nav, { clearProps: 'transform' });
    const index = document.querySelector<HTMLElement>('[data-motion="case-index"]');
    if (index) {
      gsap.killTweensOf(index);
      gsap.set(index, { clearProps: 'transform' });
    }
  };
};
