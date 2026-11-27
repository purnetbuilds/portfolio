import { gsap } from 'gsap';
import { playInView } from './video';
import type { Destroy, MotionInit } from './types';

export const PAN_TAG = 'case-hero-pan';

export const initCaseHero: MotionInit = (env) => {
  const root = document.querySelector<HTMLElement>('[data-motion="case-hero"]');
  if (!root || env.reduced) return () => {};

  const text = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-text"]');
  const chips = root.querySelectorAll<HTMLElement>('[data-motion="case-hero-chip"]');
  const media = root.querySelector<HTMLElement>('[data-motion="case-hero-media"]');
  const img = root.querySelector<HTMLElement>('[data-motion="case-hero-pan"] img');
  const video = root.querySelector<HTMLVideoElement>('[data-motion="case-hero-video"]');
  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {}, root);

  if (!env.revealed) {
    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(text, { y: 24, opacity: 0, duration: 0.6, stagger: 0.08 })
        .from(chips, { x: -16, opacity: 0, duration: 0.4, stagger: 0.04 }, '-=0.35');
      if (media) tl.from(media, { y: 80, opacity: 0, duration: 0.9 }, 0.05);
    });
  }

  if (video) {
    cleanups.push(playInView([video]));
  } else if (img && media) {
    // The screenshot is taller than its window; travel the overflow, slowly, back and forth.
    const distance = () => Math.max(0, img.offsetHeight - media.clientHeight);
    let pan: gsap.core.Tween | undefined;
    const build = () => {
      pan?.kill();
      pan = undefined;
      gsap.set(img, { y: 0 });
      // Not laid out yet (no overflow to travel): wait for the image load or a width resize instead of looping 0 -> 0.
      if (distance() === 0) return;
      ctx.add(() => {
        pan = gsap.to(img, { y: () => -distance(), duration: 12, ease: 'sine.inOut', repeat: -1, yoyo: true, delay: 1, data: PAN_TAG });
      });
    };
    build();
    const onLoad = () => { if (!pan) build(); };
    img.addEventListener('load', onLoad);
    let raf = 0;
    let lastWidth = window.innerWidth;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        // Height-only resizes (mobile URL bar collapsing while scrolling) must not make the pan jump.
        if (window.innerWidth === lastWidth && pan) return;
        lastWidth = window.innerWidth;
        build();
      });
    };
    window.addEventListener('resize', onResize);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      img.removeEventListener('load', onLoad);
      pan?.kill();
    });
  }

  return () => {
    cleanups.splice(0).forEach((c) => c());
    ctx.revert();
  };
};
