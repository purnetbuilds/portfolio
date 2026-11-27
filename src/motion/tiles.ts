import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { tiltFromPointer } from './math';
import type { Destroy, MotionInit } from './types';

interface TileHover { enter(): void; leave(): void; move(e: PointerEvent): void; kill(): void }

function tileHover(tile: HTMLElement, allowTilt: boolean): TileHover {
  const media = tile.querySelector<HTMLElement>('[data-motion="tile-media"]');
  const img = tile.querySelector<HTMLElement>('[data-motion="tile-screen"] img');
  const arrow = tile.querySelector<HTMLElement>('[data-motion="tile-arrow"]');
  const count = tile.querySelector<HTMLElement>('[data-motion="tile-count"]');
  const target = count ? Number(count.dataset.value) : 0;
  let countTween: gsap.core.Tween | undefined;

  if (media) gsap.set(media, { transformPerspective: 900 });
  const rx = media ? gsap.quickTo(media, 'rotationX', { duration: 0.5, ease: 'power3.out' }) : () => {};
  const ry = media ? gsap.quickTo(media, 'rotationY', { duration: 0.5, ease: 'power3.out' }) : () => {};

  return {
    enter() {
      if (media) gsap.to(media, { y: -6, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
      if (img) gsap.to(img, { scale: 1.06, yPercent: -3, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 45, duration: 0.35, ease: 'back.out(2)', overwrite: 'auto' });
      if (count) {
        countTween?.kill();
        const o = { v: 0 };
        countTween = gsap.to(o, {
          v: target, duration: 0.7, ease: 'power2.out',
          onUpdate: () => { count.textContent = String(Math.round(o.v)); },
        });
      }
    },
    leave() {
      if (media) gsap.to(media, { y: 0, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      rx(0);
      ry(0);
      if (img) gsap.to(img, { scale: 1, yPercent: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto' });
      if (arrow) gsap.to(arrow, { rotation: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
      countTween?.kill();
      if (count) count.textContent = String(target);
    },
    move(e) {
      if (!allowTilt || !media) return;
      const t = tiltFromPointer(e.clientX, e.clientY, media.getBoundingClientRect());
      rx(t.rotateX);
      ry(t.rotateY);
    },
    kill() {
      countTween?.kill();
      if (count) count.textContent = String(target);
      const els = [media, img, arrow].filter(Boolean) as HTMLElement[];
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
    gsap.set(tiles, { y: 24, opacity: 0 });
    ScrollTrigger.batch(tiles, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.08 }),
    });

    for (const tile of tiles) {
      const h = tileHover(tile, !env.coarse);
      cleanups.push(() => h.kill());
      if (env.coarse) {
        ScrollTrigger.create({
          trigger: tile,
          start: 'top 70%',
          once: true,
          onEnter: () => { h.enter(); gsap.delayedCall(1.2, () => h.leave()); },
        });
        continue;
      }
      const onEnter = () => h.enter();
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
