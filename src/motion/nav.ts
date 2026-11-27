import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

/** The nav never hides above this scroll position (px). case-index.ts imports it to predict where a click scroll lands. */
export const NAV_HIDE_SCROLL = 120;

export const initNav: MotionInit = (env) => {
  const nav = document.querySelector<HTMLElement>('[data-motion="nav"]');
  if (!nav) return () => {};
  let hidden = false;
  const index = document.querySelector<HTMLElement>('[data-motion="case-index"]');
  // The sticky case index (case pages only) travels with the nav, but only while it is pinned: this module owns its y.
  // `--nav-shift` (0 shown .. 1 hidden) is the tweened value (unused by CSS); the y it produces is that fraction of
  // how far the index is currently held below its in-flow position by its sticky line, capped at the nav's height.
  // In flow (natural top at or below the sticky line) the pinned amount is 0, so it never leaves its place under the hero.
  // Layout reads are cached and refreshed on ScrollTrigger refresh (which also fires on resize and font load),
  // so the per-scroll update does no layout reads.
  let stickyTop = 0;
  let naturalDoc = 0; // document-relative top of the index's in-flow position
  let navH = 0;
  const measure = () => {
    if (!index) return;
    const parent = index.parentElement!;
    const pcs = getComputedStyle(parent);
    naturalDoc = parent.getBoundingClientRect().top + window.scrollY + parseFloat(pcs.paddingTop) + parseFloat(pcs.borderTopWidth);
    stickyTop = parseFloat(getComputedStyle(index).top) || 0;
    navH = nav.offsetHeight;
  };
  const applyIndex = () => {
    if (!index) return;
    const pinned = Math.min(navH, Math.max(0, stickyTop - (naturalDoc - window.scrollY)));
    const shift = Number(gsap.getProperty(index, '--nav-shift')) || 0;
    gsap.set(index, { y: -shift * pinned });
  };
  const onRefresh = () => { measure(); applyIndex(); };
  measure();
  const setVisible = (visible: boolean) => {
    if (hidden === !visible) return;
    hidden = !visible;
    const tween = { duration: env.reduced ? 0 : 0.35, ease: 'power2.out', overwrite: true };
    gsap.to(nav, { yPercent: visible ? 0 : -100, ...tween });
    if (index) gsap.to(index, { '--nav-shift': visible ? 0 : 1, ...tween, onUpdate: applyIndex, onComplete: applyIndex });
  };
  const menuOpen = () => document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded') === 'true';
  const st = ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      applyIndex();
      if (nav.querySelector(':focus-visible')) return setVisible(true);
      if (menuOpen() || self.scroll() < NAV_HIDE_SCROLL) return setVisible(true);
      setVisible(self.direction !== 1);
    },
  });
  ScrollTrigger.addEventListener('refresh', onRefresh);
  const onFocus = () => setVisible(true);
  nav.addEventListener('focusin', onFocus);
  return () => {
    st.kill();
    ScrollTrigger.removeEventListener('refresh', onRefresh);
    nav.removeEventListener('focusin', onFocus);
    gsap.killTweensOf(nav);
    gsap.set(nav, { clearProps: 'transform' });
    if (index) {
      gsap.killTweensOf(index);
      gsap.set(index, { clearProps: 'transform,--nav-shift' });
    }
  };
};
