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

  const setActive = (active: HTMLAnchorElement | null) => {
    for (const { link } of pairs) {
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (!active) return;
    // Mobile chip row: keep the active chip in view (this scrolls the row; it is not layout animation).
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2, behavior });
    }
  };

  let locked = false;
  let target: HTMLAnchorElement | null = null;
  // ScrollTrigger.create may fire onToggle synchronously (page loaded mid-scroll), before `triggers` is assigned.
  let ready = false;
  let settleTimer = 0;
  let maxTimer = 0;

  // A section is active from when its top crosses 45% of the viewport until the next one's does.
  // The last one stays active to the end of the page (it may be too short to reach the line otherwise).
  const triggers = pairs.map(({ section }, i) => {
    const next = pairs[i + 1]?.section;
    return ScrollTrigger.create({
      trigger: section,
      start: 'top 45%',
      ...(next ? { endTrigger: next, end: 'top 45%' } : { end: 'max' }),
      onToggle: () => { if (ready && !locked) sync(); },
    });
  });

  ready = true;
  sync();

  // Active item = the section whose trigger is active; none above the first section.
  function sync() {
    const i = triggers.findIndex((t) => t.isActive);
    setActive(i === -1 ? null : pairs[i].link);
  }

  // While a click-initiated scroll runs, ignore toggles so the active item does not flicker through
  // the sections it passes. Released once scrolling settles (no scroll event for SETTLE ms), or after MAX ms.
  const SETTLE = 150;
  const MAX = 3000;
  const release = () => {
    if (!locked) return;
    locked = false;
    window.clearTimeout(settleTimer);
    window.clearTimeout(maxTimer);
    window.removeEventListener('scroll', onScroll);
    // Keep the clicked item only if the page actually landed on it (a short section's top may never
    // cross the 45% line); if the user interrupted the scroll, fall back to the computed section.
    const pair = target && pairs.find((p) => p.link === target);
    const atMax = window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 2;
    // Landed = the section's top sits at its scroll-margin offset (where scrollIntoView puts it), or the page is
    // at the very bottom and the target is the last section (which may be too short to reach the offset).
    const offset = pair ? parseFloat(getComputedStyle(pair.section).scrollMarginTop) || 0 : 0;
    const landed = pair && (
      Math.abs(pair.section.getBoundingClientRect().top - offset) <= 4 ||
      (atMax && pair === pairs[pairs.length - 1])
    );
    if (landed) {
      setActive(target);
      // The forced item can go stale (a short section stays "active" while the user scrolls on):
      // hand control back to the section triggers on the next user scroll.
      window.addEventListener('scroll', onUserScroll, { passive: true, once: true });
    } else sync();
    target = null;
  };
  function onUserScroll() { sync(); }
  function onScroll() {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(release, SETTLE);
  }
  const lock = () => {
    locked = true;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.clearTimeout(settleTimer);
    window.clearTimeout(maxTimer);
    settleTimer = window.setTimeout(release, SETTLE);
    maxTimer = window.setTimeout(release, MAX);
  };

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as Element).closest<HTMLAnchorElement>('[data-motion="case-index-link"]');
    const pair = link && pairs.find((p) => p.link === link);
    if (!pair) return;
    e.preventDefault();
    window.removeEventListener('scroll', onUserScroll);
    lock();
    target = pair.link;
    pair.section.scrollIntoView({ behavior, block: 'start' });
    pair.section.focus({ preventScroll: true });
    history.replaceState(null, '', `#${pair.section.id}`);
    setActive(pair.link);
  };
  nav.addEventListener('click', onClick);

  return () => {
    nav.removeEventListener('click', onClick);
    locked = false;
    window.clearTimeout(settleTimer);
    window.clearTimeout(maxTimer);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('scroll', onUserScroll);
    triggers.forEach((t) => t.kill());
    pairs.forEach(({ link }) => link.removeAttribute('aria-current'));
  };
};
