import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { countUp } from './count-up';
import { entrySide, leanTilt } from './math';
import { markFlag, skipEntrance } from './session';
import type { Destroy, MotionInit } from './types';

interface TileHover { enter(e?: PointerEvent): void; leave(): void; move(e: PointerEvent): void; kill(): void }

// Tween markers so tests can tell tile-owned target-less tweens from anything else.
const COUNT_TAG = 'tile-count';
const LEAVE_TAG = 'tile-hover-leave';
const PLAYED_KEY = 'pm-tiles-played';

function tileHover(tile: HTMLElement, allowTilt: boolean): TileHover {
  const media = tile.querySelector<HTMLElement>('[data-motion="tile-media"]');
  const img = tile.querySelector<HTMLElement>('[data-motion="tile-screen"] img');
  const arrow = tile.querySelector<HTMLElement>('[data-motion="tile-arrow"]');
  const count = tile.querySelector<HTMLElement>('[data-motion="tile-count"]');
  // Soft spotlight on the tile colour that follows the pointer; positioned within the media box.
  const glare = tile.querySelector<HTMLElement>('[data-motion="tile-glare"]');
  const glareBox = media;
  let entry = { x: 1, y: -1 };
  const parsed = count ? Number(count.dataset.value) : NaN;
  const countable = count !== null && Number.isFinite(parsed);
  const target = countable ? parsed : 0;
  let countTween: gsap.core.Tween | undefined;
  let destroyed = false;

  if (media) gsap.set(media, { transformPerspective: 900 });
  const rx = media ? gsap.quickTo(media, 'rotationX', { duration: 0.5, ease: 'power3.out' }) : () => {};
  const ry = media ? gsap.quickTo(media, 'rotationY', { duration: 0.5, ease: 'power3.out' }) : () => {};
  if (glare) gsap.set(glare, { xPercent: -50, yPercent: -50, opacity: 0 });
  const gx = glare ? gsap.quickTo(glare, 'x', { duration: 0.6, ease: 'power3.out' }) : () => {};
  const gy = glare ? gsap.quickTo(glare, 'y', { duration: 0.6, ease: 'power3.out' }) : () => {};
  const aim = (e: PointerEvent, snap = false) => {
    if (!media) return;
    const t = leanTilt(e.clientX, e.clientY, media.getBoundingClientRect(), entry);
    rx(t.rotateX);
    ry(t.rotateY);
    if (glare && glareBox) {
      const b = glareBox.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      if (snap) gsap.set(glare, { x, y });
      else { gx(x); gy(y); }
    }
  };

  return {
    enter(e) {
      if (destroyed) return;
      if (media) gsap.to(media, { y: -6, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      // Lean in from the side the pointer arrived on, so even a dead-centre hover tilts.
      if (allowTilt && e && media) {
        entry = entrySide(e.clientX, e.clientY, media.getBoundingClientRect());
        aim(e, true);
        if (glare) gsap.to(glare, { opacity: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
      }
      if (img) gsap.to(img, { scale: 1.06, yPercent: -3, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 45, duration: 0.35, ease: 'back.out(2)', overwrite: 'auto' });
      if (count && countable) {
        countTween?.kill();
        countTween = countUp(count, target, { duration: 0.7, tag: COUNT_TAG });
      }
    },
    leave() {
      if (destroyed) return;
      if (media) gsap.to(media, { y: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      rx(0);
      ry(0);
      if (glare) gsap.to(glare, { opacity: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
      if (img) gsap.to(img, { scale: 1, yPercent: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      countTween?.kill();
      if (count && countable) count.textContent = String(target);
    },
    move(e) {
      if (destroyed || !allowTilt || !media) return;
      aim(e);
    },
    kill() {
      destroyed = true;
      countTween?.kill();
      if (count && countable) count.textContent = String(target);
      const els = [media, img, arrow, glare].filter(Boolean) as HTMLElement[];
      gsap.killTweensOf(els);
      gsap.set(els, { clearProps: 'transform' });
    },
  };
}

export const initTiles: MotionInit = (env) => {
  const tiles = gsap.utils.toArray<HTMLElement>('[data-motion="tile"]');
  if (!tiles.length || env.reduced) return () => {};

  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {
    // Entrance plays on every load. Skip it when already revealed (late bundle after the safety timeout)
    // or on a Back/Forward return or view-transition arrival: the tiles then render in place.
    if (!env.revealed && !skipEntrance()) {
      gsap.set(tiles, { y: 24, opacity: 0 });
      ScrollTrigger.batch(tiles, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => {
          markFlag(PLAYED_KEY);
          gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 });
        },
      });
    }

    for (const tile of tiles) {
      const h = tileHover(tile, !env.coarse);
      cleanups.push(() => h.kill());
      if (env.coarse) {
        let leaveCall: gsap.core.Tween | undefined;
        cleanups.push(() => leaveCall?.kill());
        ScrollTrigger.create({
          trigger: tile,
          start: 'top 70%',
          once: true,
          onEnter: () => {
            h.enter();
            leaveCall = gsap.to({}, { duration: 1.2, data: LEAVE_TAG, onComplete: () => h.leave() });
          },
        });
        continue;
      }
      const onEnter = (e: Event) => h.enter(e instanceof PointerEvent ? e : undefined);
      const onLeave = () => h.leave();
      const onMove = (e: PointerEvent) => h.move(e);
      tile.addEventListener('pointerenter', onEnter);
      tile.addEventListener('pointerleave', onLeave);
      tile.addEventListener('pointermove', onMove);
      tile.addEventListener('focusin', onEnter);
      tile.addEventListener('focusout', onLeave);
      cleanups.push(() => {
        tile.removeEventListener('pointerenter', onEnter);
        tile.removeEventListener('pointerleave', onLeave);
        tile.removeEventListener('pointermove', onMove);
        tile.removeEventListener('focusin', onEnter);
        tile.removeEventListener('focusout', onLeave);
      });
    }
  });

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
