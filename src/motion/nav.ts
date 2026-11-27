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
    gsap.to(nav, { yPercent: visible ? 0 : -100, duration: env.reduced ? 0 : 0.35, ease: 'power2.out', overwrite: true });
  };
  const menuOpen = () => document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded') === 'true';
  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      if (nav.contains(document.activeElement)) return setVisible(true);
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
  };
};
