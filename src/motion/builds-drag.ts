import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { nearestSnap, velocityTilt, wheelToScroll } from './math';
import type { Destroy, MotionInit } from './types';

export const initBuilds: MotionInit = (env) => {
  const track = document.querySelector<HTMLElement>('[data-motion="builds-track"]');
  if (!track) return () => {};
  const cards = gsap.utils.toArray<HTMLElement>('[data-motion="build-card"]', track);
  const cleanups: Destroy[] = [];

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return; // trackpad pinch-zoom
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? track.clientWidth : 1;
    const res = wheelToScroll(track.scrollLeft, track.scrollWidth - track.clientWidth, e.deltaX * k, e.deltaY * k);
    if (!res.consume) return;
    e.preventDefault();
    gsap.killTweensOf(track);
    track.scrollLeft = res.next;
  };
  track.addEventListener('wheel', onWheel, { passive: false });
  cleanups.push(() => track.removeEventListener('wheel', onWheel));

  if (env.reduced || env.coarse || !cards.length) {
    return () => cleanups.splice(0).forEach((c) => c());
  }

  const tilt = cards.map((c) => gsap.quickTo(c, 'rotation', { duration: 0.4, ease: 'power3.out' }));
  let last = track.scrollLeft;
  let dragged = false;

  const onScrollUpdate = () => {
    const v = velocityTilt(track.scrollLeft - last);
    last = track.scrollLeft;
    tilt.forEach((t) => t(v));
  };
  const settle = () => {
    tilt.forEach((t) => t(0));
    const max = track.scrollWidth - track.clientWidth;
    const origin = cards[0].offsetLeft;
    const points = cards.map((c) => Math.min(max, c.offsetLeft - origin));
    gsap.to(track, { scrollLeft: nearestSnap(track.scrollLeft, points), duration: 0.6, ease: 'back.out(1.6)' });
  };

  const [drag] = Draggable.create(track, {
    type: 'scrollLeft',
    inertia: true,
    edgeResistance: 0.85,
    minimumMovement: 6,
    dragClickables: true,
    cursor: 'grab',
    activeCursor: 'grabbing',
    onPress() { gsap.killTweensOf(track); last = track.scrollLeft; dragged = false; },
    onDrag() { dragged = true; onScrollUpdate(); },
    onThrowUpdate: onScrollUpdate,
    onRelease() {
      if (dragged) setTimeout(() => { dragged = false; }, 0);
      else if (!this.isThrowing) settle();
    },
    onDragEnd() { if (!this.isThrowing) settle(); },
    onThrowComplete: settle,
  });

  // Defence in depth: Draggable already suppresses the post-drag click, this guards any path where it does not.
  const blockClickAfterDrag = (e: MouseEvent) => {
    if (!dragged) return;
    e.preventDefault();
    e.stopPropagation();
    dragged = false;
  };
  track.addEventListener('click', blockClickAfterDrag, true);

  cleanups.push(() => {
    track.removeEventListener('click', blockClickAfterDrag, true);
    drag.kill();
    gsap.killTweensOf(track);
    gsap.killTweensOf(cards);
    gsap.set(cards, { clearProps: 'transform' });
  });

  return () => cleanups.splice(0).forEach((c) => c());
};
