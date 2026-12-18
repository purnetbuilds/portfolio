import type { Destroy, MotionInit } from './types';

/**
 * App cards carry a short recording of the live app over their screenshot.
 * Hover devices: it plays while the card is hovered or focused, so the strip stays calm until someone shows
 * interest. Touch: it plays while the card is mostly on screen. Reduced motion: never loads; the screenshot stays.
 * The video fades in only once frames are actually playing, and rewinds after it fades out.
 */
export const initBuildVideo: MotionInit = (env) => {
  const videos = [...document.querySelectorAll<HTMLVideoElement>('[data-motion="build-video"]')];
  if (!videos.length || env.reduced) return () => {};
  const cleanups: Destroy[] = [];

  const play = (v: HTMLVideoElement) => {
    v.muted = true;
    v.play().catch(() => { /* autoplay refused: the screenshot stays */ });
  };
  const stop = (v: HTMLVideoElement) => {
    v.pause();
    v.classList.remove('is-playing');
  };

  for (const v of videos) {
    const onPlaying = () => v.classList.add('is-playing');
    // Rewind once faded out, so the next play starts from the top of the loop.
    const onFaded = (e: TransitionEvent) => { if (e.propertyName === 'opacity' && v.paused) v.currentTime = 0; };
    v.addEventListener('playing', onPlaying);
    v.addEventListener('transitionend', onFaded);
    cleanups.push(() => {
      v.removeEventListener('playing', onPlaying);
      v.removeEventListener('transitionend', onFaded);
      stop(v);
    });
  }

  if (env.coarse) {
    if (!('IntersectionObserver' in window)) return () => cleanups.splice(0).forEach((c) => c());
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) play(v); else stop(v);
      }),
      { threshold: 0.6 },
    );
    videos.forEach((v) => io.observe(v));
    cleanups.push(() => io.disconnect());
  } else {
    for (const v of videos) {
      const card = v.closest<HTMLElement>('[data-motion="build-card"]');
      if (!card) continue;
      const on = () => play(v);
      const off = () => stop(v);
      card.addEventListener('pointerenter', on);
      card.addEventListener('pointerleave', off);
      card.addEventListener('focusin', on);
      card.addEventListener('focusout', off);
      cleanups.push(() => {
        card.removeEventListener('pointerenter', on);
        card.removeEventListener('pointerleave', off);
        card.removeEventListener('focusin', on);
        card.removeEventListener('focusout', off);
      });
    }
  }

  return () => cleanups.splice(0).forEach((c) => c());
};
