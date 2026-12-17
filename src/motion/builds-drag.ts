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
  let pressed = false;

  // "Open live" label that trails the pointer over app cards (links only, not the How I build card).
  // Lives on <body> so the scrolling track can't clip it. Hidden while dragging: the drag is the action then.
  const label = document.createElement('span');
  label.className = 'builds-cursor';
  label.setAttribute('aria-hidden', 'true');
  label.dataset.motion = 'builds-cursor';
  // Text plus a round ↗ chip, the same family as the footer "Let's talk" button.
  const text = document.createElement('span');
  text.textContent = 'Open live';
  const chip = document.createElement('span');
  chip.className = 'builds-cursor__chip';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.25');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M7 17 17 7M8 7h9v9');
  svg.append(path);
  chip.append(svg);
  label.append(text, chip);
  document.body.append(label);
  gsap.set(label, { scale: 0.6, opacity: 0 });
  const lx = gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3.out' });
  const ly = gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3.out' });
  let overCard = false;
  const showLabel = (on: boolean) => {
    gsap.to(label, { scale: on ? 1 : 0.6, opacity: on ? 1 : 0, duration: on ? 0.3 : 0.2, ease: on ? 'back.out(2)' : 'power2.out', overwrite: 'auto' });
  };
  const OFFSET = 16;
  const onCardEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    overCard = true;
    gsap.set(label, { x: e.clientX + OFFSET, y: e.clientY + OFFSET });
    if (!pressed) showLabel(true);
  };
  const onCardMove = (e: PointerEvent) => { lx(e.clientX + OFFSET); ly(e.clientY + OFFSET); };
  const onCardLeave = () => { overCard = false; showLabel(false); };
  const links = cards.filter((c) => c.tagName === 'A');
  for (const c of links) {
    c.addEventListener('pointerenter', onCardEnter);
    c.addEventListener('pointermove', onCardMove);
    c.addEventListener('pointerleave', onCardLeave);
  }
  cleanups.push(() => {
    for (const c of links) {
      c.removeEventListener('pointerenter', onCardEnter);
      c.removeEventListener('pointermove', onCardMove);
      c.removeEventListener('pointerleave', onCardLeave);
    }
    gsap.killTweensOf(label);
    label.remove();
  });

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
    onPress() { gsap.killTweensOf(track); last = track.scrollLeft; dragged = false; pressed = true; },
    onDrag() { if (!dragged) showLabel(false); dragged = true; onScrollUpdate(); },
    onThrowUpdate: onScrollUpdate,
    onRelease() {
      pressed = false;
      if (overCard) showLabel(true);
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
