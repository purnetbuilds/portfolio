import type { Destroy } from './types';

/** Plays muted videos while they are on screen and pauses them off screen. Callers skip this under reduced motion. */
export function playInView(videos: HTMLVideoElement[]): Destroy {
  if (!videos.length || !('IntersectionObserver' in window)) return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) v.play().catch(() => { /* autoplay refused: the poster stays */ });
        else v.pause();
      }
    },
    { threshold: 0.25 },
  );
  for (const v of videos) {
    v.muted = true;
    io.observe(v);
  }
  return () => {
    io.disconnect();
    videos.forEach((v) => v.pause());
  };
}
