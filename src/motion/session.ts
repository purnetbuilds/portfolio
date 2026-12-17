/**
 * Entrances replay on every load (first visit, refresh, link). They skip only when the visitor comes back through
 * history (Back/Forward) or lands through a view transition, where the page should look as they left it.
 */
export function skipEntrance(): boolean {
  if (document.documentElement.classList.contains('vt-arrival')) return true;
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'back_forward';
  } catch { return false; }
}

/** "Played" flags. No longer gate the entrances (see skipEntrance); kept as a finished signal. Storage can be blocked. */
export function readFlag(key: string): boolean {
  try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
}
export function markFlag(key: string): void {
  try { sessionStorage.setItem(key, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}
