import type { MotionInit } from './types';

/** Sections a link can ask the About page to glide to, e.g. /about?to=tools. */
const TARGETS = new Set(['tools']);
const PAUSE_MS = 600;

/**
 * Arriving with ?to=<section>: the page loads at the top (so the visitor sees they are on About and the
 * intro plays), then glides down to the section. A query, not a #hash, because a hash makes the browser
 * jump before any script runs. The URL is then rewritten to /about#<section> so it stays shareable.
 * Reduced motion jumps straight there; a visitor who scrolls during the pause keeps control.
 */
export const initAboutArrive: MotionInit = (env) => {
  const params = new URLSearchParams(location.search);
  const to = params.get('to');
  if (!to || !TARGETS.has(to)) return () => {};
  const target = document.getElementById(to);
  if (!target) return () => {};

  const clean = () => {
    params.delete('to');
    const q = params.toString();
    history.replaceState(history.state, '', `${location.pathname}${q ? `?${q}` : ''}#${to}`);
  };

  if (env.reduced) {
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    clean();
    return () => {};
  }

  let cancelled = false;
  const cancel = () => { cancelled = true; };
  const opts = { passive: true, once: true } as const;
  addEventListener('wheel', cancel, opts);
  addEventListener('touchmove', cancel, opts);
  addEventListener('keydown', cancel, opts);

  const timer = window.setTimeout(() => {
    if (!cancelled && scrollY < 40) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    clean();
  }, PAUSE_MS);

  return () => {
    clearTimeout(timer);
    removeEventListener('wheel', cancel);
    removeEventListener('touchmove', cancel);
    removeEventListener('keydown', cancel);
  };
};
