/** Once-per-session flags (hero and tile entrances). Storage can be blocked; then the entrance simply replays. */
export function readFlag(key: string): boolean {
  try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
}
export function markFlag(key: string): void {
  try { sessionStorage.setItem(key, '1'); } catch { /* storage blocked: entrance replays, harmless */ }
}
