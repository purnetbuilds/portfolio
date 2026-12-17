export interface Box { left: number; top: number; width: number; height: number }

/** Rounds to 2 decimals and normalizes -0 to 0. */
const r = (n: number) => Math.round(n * 100) / 100 + 0;

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Degrees of tilt toward the pointer. Right edge → rotateY +max, top edge → rotateX +max. */
export function tiltFromPointer(x: number, y: number, box: Box, max = 3) {
  const nx = clamp((x - box.left) / box.width, 0, 1) * 2 - 1;
  const ny = clamp((y - box.top) / box.height, 0, 1) * 2 - 1;
  return { rotateX: r(-ny * max), rotateY: r(nx * max) };
}

/** Which side of the box centre a point is on, per axis: -1 or 1 (dead centre counts as right / bottom). */
export function entrySide(x: number, y: number, box: Box) {
  return {
    x: x < box.left + box.width / 2 ? -1 : 1,
    y: y < box.top + box.height / 2 ? -1 : 1,
  };
}

/**
 * Tilt that never sits flat: a base lean toward the side the pointer came in from, plus tilt toward the pointer.
 * Same axes as tiltFromPointer. Dead centre still leans by `lean` (Y) and 60% of it (X).
 */
export function leanTilt(x: number, y: number, box: Box, entry: { x: number; y: number }, lean = 2.5, max = 4) {
  const nx = clamp((x - box.left) / box.width, 0, 1) * 2 - 1;
  const ny = clamp((y - box.top) / box.height, 0, 1) * 2 - 1;
  return { rotateX: r(-(entry.y * lean * 0.6 + ny * max)), rotateY: r(entry.x * lean + nx * max) };
}

export function magneticOffset(x: number, y: number, box: Box, strength = 0.3) {
  return {
    x: r((x - (box.left + box.width / 2)) * strength),
    y: r((y - (box.top + box.height / 2)) * strength),
  };
}

export function parallaxOffset(clientX: number, viewportWidth: number, range = 40) {
  return r(clamp((clientX / viewportWidth) * 2 - 1, -1, 1) * range);
}

export function nearestSnap(value: number, points: number[]) {
  if (!points.length) return value;
  return points.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best), points[0]);
}

export function wheelToScroll(scrollLeft: number, maxScroll: number, deltaX: number, deltaY: number) {
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return { next: scrollLeft, consume: false };
  const next = clamp(scrollLeft + deltaY, 0, maxScroll);
  return { next, consume: next !== scrollLeft };
}

export function velocityTilt(delta: number, k = 0.35, max = 4) {
  return r(clamp(-delta * k, -max, max));
}
