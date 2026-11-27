import { gsap } from 'gsap';

/**
 * Counts an element's text from 0 to `target` (whole numbers). Shared by the tile hover chip and the
 * case-study outcome cards. `tag` is stored as the tween's data so tests can tell these tweens apart.
 */
export function countUp(el: HTMLElement, target: number, opts: { duration: number; tag: string }): gsap.core.Tween {
  const o = { v: 0 };
  el.textContent = '0';
  return gsap.to(o, {
    v: target,
    duration: opts.duration,
    data: opts.tag,
    ease: 'power2.out',
    onUpdate: () => { el.textContent = String(Math.round(o.v)); },
    onComplete: () => { el.textContent = String(target); },
  });
}
