import type { MotionInit } from './types';
import { WAVE_DONE } from './about';

/** Sections a link can ask the About page to glide to, e.g. /about?to=tools. */
const TARGETS = new Set(['tools']);
/** Glide once the intro wave has finished (~1.7s); cap the wait in case it never plays. */
const AFTER_WAVE_MS = 150;
const MAX_WAIT_MS = 2500;

/**
 * Arriving with ?to=<section>: the page loads at the top (so the visitor sees they are on About and the
 * intro fade and wave play), then, once the wave is done, glides down to the section. A query, not a #hash, because a hash makes the browser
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

  let done = false;
  let beat = 0;
  const glide = () => {
    if (done) return;
    done = true;
    if (!cancelled && scrollY < 40) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    clean();
  };
  const onWaveDone = () => { beat = window.setTimeout(glide, AFTER_WAVE_MS); };
  document.addEventListener(WAVE_DONE, onWaveDone, { once: true });
  const cap = window.setTimeout(glide, MAX_WAIT_MS);

  return () => {
    clearTimeout(cap);
    clearTimeout(beat);
    document.removeEventListener(WAVE_DONE, onWaveDone);
    removeEventListener('wheel', cancel);
    removeEventListener('touchmove', cancel);
    removeEventListener('keydown', cancel);
  };
};
