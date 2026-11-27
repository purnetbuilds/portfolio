import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MotionInit } from './types';

interface Pair { link: HTMLAnchorElement; section: HTMLElement }

export const initCaseIndex: MotionInit = (env) => {
  const nav = document.querySelector<HTMLElement>('[data-motion="case-index"]');
  if (!nav) return () => {};
  const list = nav.querySelector<HTMLElement>('[data-motion="case-index-list"]');
  const pairs: Pair[] = Array.from(nav.querySelectorAll<HTMLAnchorElement>('[data-motion="case-index-link"]'))
    .map((link) => ({ link, section: document.getElementById(link.dataset.target ?? '') }))
    .filter((p): p is Pair => p.section !== null);
  if (!pairs.length) return () => {};
  const behavior: ScrollBehavior = env.reduced ? 'instant' : 'smooth';

  const setActive = (active: HTMLAnchorElement) => {
    for (const { link } of pairs) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    // Mobile chip row: keep the active chip in view (this scrolls the row; it is not layout animation).
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2, behavior });
    }
  };

  // A section is active from when its top crosses 45% of the viewport until the next one's does.
  // The last one stays active to the end of the page (it may be too short to reach the line otherwise).
  const triggers = pairs.map(({ link, section }, i) => {
    const next = pairs[i + 1]?.section;
    return ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      ...(next ? { endTrigger: next, end: 'top 45%' } : { end: 'max' }),
      onToggle: (self) => { if (self.isActive) setActive(link); },
    });
  });

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('[data-motion="case-index-link"]');
    const pair = link && pairs.find((p) => p.link === link);
    if (!pair) return;
    e.preventDefault();
    pair.section.scrollIntoView({ behavior, block: 'start' });
    pair.section.focus({ preventScroll: true });
    history.replaceState(null, '', `#${pair.section.id}`);
    setActive(pair.link);
  };
  nav.addEventListener('click', onClick);

  return () => {
    nav.removeEventListener('click', onClick);
    triggers.forEach((t) => t.kill());
    pairs.forEach(({ link }) => link.removeAttribute('aria-current'));
  };
};
