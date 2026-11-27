import type { MotionInit } from './types';

/**
 * Only the clicked tile morphs into the case hero. Every linked tile carries a view-transition-name
 * (set inline by WorkTile.astro); the ones that are not the destination would otherwise get their own
 * snapshot groups and animate separately. Right before the old page is captured we drop the others' names.
 *
 * `pageswap` (not a click handler) is the trigger because it fires for every same-origin navigation
 * that is about to unload this page and carries the real destination (`activation.entry.url`): it covers
 * Enter on a focused link, and ignores clicks that never navigate (modifier-click opens a new tab, which
 * a click handler would wrongly strip names for). No JS, no change: all names stay and the browser copes.
 *
 * The names are restored on init (init runs again on a bfcache restore), on `pageshow`, and on a module-level `pagereveal` listener.
 * destroy() deliberately does not restore: it runs on pagehide, after pageswap, while the snapshot is taken.
 */
const KEY = 'vtName';

/**
 * Restores every stripped name from the live DOM. Registered once at module level, outside the init/destroy cycle:
 * on a bfcache return, `pagereveal` fires before `pageshow` (where start() re-inits), and Chrome captures the
 * new state right after it, so the restore must already be listening even though destroy() ran at pagehide.
 */
const restoreAll = () => {
  for (const el of document.querySelectorAll<HTMLElement>('[data-motion="tile-media"]')) {
    if (el.dataset[KEY] !== undefined) el.style.viewTransitionName = el.dataset[KEY];
  }
};
let revealRestoreRegistered = false;

export const initTileMorph: MotionInit = () => {
  if (!revealRestoreRegistered) {
    revealRestoreRegistered = true;
    window.addEventListener('pagereveal', restoreAll);
  }
  const medias = Array.from(document.querySelectorAll<HTMLElement>('[data-motion="tile-media"]'))
    .filter((el) => el.style.viewTransitionName && el.style.viewTransitionName !== 'none');
  const stripped = Array.from(document.querySelectorAll<HTMLElement>('[data-motion="tile-media"]')).filter((el) => el.dataset[KEY]);
  if (!medias.length && !stripped.length) return () => {};
  const all = [...new Set([...medias, ...stripped])];
  for (const el of all) el.dataset[KEY] ??= el.style.viewTransitionName;

  const restore = () => { for (const el of all) el.style.viewTransitionName = el.dataset[KEY] ?? ''; };
  restore();

  const path = (href: string) => new URL(href, location.href).pathname.replace(/\/+$/, '');
  const onSwap = (e: Event) => {
    const url = (e as Event & { activation?: { entry?: { url?: string } } }).activation?.entry?.url;
    if (!url) return;
    const dest = path(url);
    for (const el of all) {
      const href = el.closest('a')?.getAttribute('href');
      el.style.viewTransitionName = href && path(href) === dest ? (el.dataset[KEY] ?? '') : 'none';
    }
  };
  const onShow = () => restore();
  window.addEventListener('pageswap', onSwap);
  window.addEventListener('pageshow', onShow);
  return () => {
    window.removeEventListener('pageswap', onSwap);
    window.removeEventListener('pageshow', onShow);
  };
};
