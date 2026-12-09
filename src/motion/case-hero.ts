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
  const doc = document.documentElement;
  const cleanups: Destroy[] = [];
  const ctx = gsap.context(() => {}, root);

  // Arriving through the tile -> hero view transition: the media must stay in place for the new-page snapshot.
  const viaTransition = () => doc.classList.contains('vt-arrival');

  if (!env.revealed) {
    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        // fromTo with explicit ends: the targets are CSS-hidden while pending, so from() would read opacity 0 as the end value.
        .fromTo(text, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 })
        .fromTo(chips, { x: -16, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.04 }, '-=0.35');
      if (media && !viaTransition()) tl.fromTo(media, { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0.05);
    });
  }

  // pagereveal can fire after init (deferred module scripts). If it brings a view transition, undo the media entrance.
  const onReveal = (e: Event) => {
    if (!media || !(e as Event & { viewTransition?: unknown }).viewTransition) return;
    gsap.killTweensOf(media);
    gsap.set(media, { clearProps: 'transform,opacity' });
  };
  window.addEventListener('pagereveal', onReveal);
  cleanups.push(() => window.removeEventListener('pagereveal', onReveal));

  if (video) {
    cleanups.push(playInView([video]));
  } else if (img && media) {
    // The screenshot is larger than its window; travel the overflow, slowly, back and forth.
    // Screens also travel sideways (the shot is wider than the window); phones crop centred and only move down.
    const win = img.parentElement as HTMLElement;
    const panX = media.classList.contains('case-hero__media--screen');
    const distance = () => Math.max(0, img.offsetHeight - win.clientHeight);
    const distanceX = () => (panX ? Math.max(0, img.offsetWidth - win.clientWidth) : 0);
    let pan: gsap.core.Tween | undefined;
    // WCAG 2.2.2: the pan is one slow pass down and back up, then it rests at y 0 and never restarts.
    let finished = false;
    const build = () => {
      pan?.kill();
      pan = undefined;
      gsap.set(img, panX ? { x: 0, y: 0 } : { y: 0 });
      // Not laid out yet (no overflow to travel): wait for the image load or a width resize.
      if (finished || distance() === 0) return;
      ctx.add(() => {
        pan = gsap.to(img, {
          y: () => -distance(), ...(panX ? { x: () => -distanceX() } : {}), duration: 12, ease: 'sine.inOut', repeat: 1, yoyo: true, delay: 1, data: PAN_TAG,
          onComplete: () => { finished = true; pan = undefined; },
        });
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
        build(); // no-op once the pass has finished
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
