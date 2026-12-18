import { wheelToScroll } from './math';
import type { MotionInit } from './types';

/**
 * The builds strip scrolls natively (trackpad, touch, shift+wheel). A plain vertical wheel over it also
 * moves it sideways until it reaches an end, so mouse users without a horizontal wheel can browse it.
 * No drag: it competed with clicking the cards.
 */
export const initBuilds: MotionInit = () => {
  const track = document.querySelector<HTMLElement>('[data-motion="builds-track"]');
  if (!track) return () => {};

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return; // trackpad pinch-zoom
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? track.clientWidth : 1;
    const res = wheelToScroll(track.scrollLeft, track.scrollWidth - track.clientWidth, e.deltaX * k, e.deltaY * k);
    if (!res.consume) return;
    e.preventDefault();
    track.scrollLeft = res.next;
  };
  track.addEventListener('wheel', onWheel, { passive: false });
  return () => track.removeEventListener('wheel', onWheel);
};
