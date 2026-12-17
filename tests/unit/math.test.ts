import { describe, expect, it } from 'vitest';
import {
  clamp, tiltFromPointer, leanTilt, entrySide, magneticOffset, parallaxOffset, nearestSnap, wheelToScroll, velocityTilt,
} from '../../src/motion/math';

const box = { left: 100, top: 100, width: 200, height: 100 };

describe('clamp', () => {
  it('bounds values', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
  });
});

describe('tiltFromPointer', () => {
  it('is flat at the center', () => {
    expect(tiltFromPointer(200, 150, box)).toEqual({ rotateX: 0, rotateY: 0 });
  });
  it('tilts toward the pointer at the corners', () => {
    expect(tiltFromPointer(300, 100, box)).toEqual({ rotateX: 3, rotateY: 3 });
    expect(tiltFromPointer(100, 200, box)).toEqual({ rotateX: -3, rotateY: -3 });
  });
  it('clamps outside the box and respects max', () => {
    expect(tiltFromPointer(9999, 150, box, 2)).toEqual({ rotateX: 0, rotateY: 2 });
  });
});

describe('magneticOffset', () => {
  it('pulls toward the pointer by strength', () => {
    expect(magneticOffset(300, 150, box, 0.5)).toEqual({ x: 50, y: 0 });
    expect(magneticOffset(200, 150, box)).toEqual({ x: 0, y: 0 });
  });
});

describe('parallaxOffset', () => {
  it('maps the viewport to -range..range', () => {
    expect(parallaxOffset(0, 1000, 40)).toBe(-40);
    expect(parallaxOffset(500, 1000, 40)).toBe(0);
    expect(parallaxOffset(1000, 1000, 40)).toBe(40);
    expect(parallaxOffset(2000, 1000, 40)).toBe(40);
  });
});

describe('nearestSnap', () => {
  it('picks the closest point', () => {
    expect(nearestSnap(170, [0, 364, 728])).toBe(0);
    expect(nearestSnap(190, [0, 364, 728])).toBe(364);
    expect(nearestSnap(999, [0, 364, 728])).toBe(728);
  });
  it('returns the value when there are no points', () => {
    expect(nearestSnap(42, [])).toBe(42);
  });
});

describe('wheelToScroll', () => {
  it('converts vertical wheel to horizontal scroll inside bounds', () => {
    expect(wheelToScroll(0, 500, 0, 100)).toEqual({ next: 100, consume: true });
  });
  it('lets the page scroll at the ends', () => {
    expect(wheelToScroll(500, 500, 0, 100)).toEqual({ next: 500, consume: false });
    expect(wheelToScroll(0, 500, 0, -100)).toEqual({ next: 0, consume: false });
  });
  it('ignores mostly-horizontal gestures (native handles them)', () => {
    expect(wheelToScroll(100, 500, 80, 10)).toEqual({ next: 100, consume: false });
  });
});

describe('velocityTilt', () => {
  it('tilts against motion and caps', () => {
    expect(velocityTilt(0)).toBe(0);
    expect(velocityTilt(4)).toBe(-1.4);
    expect(velocityTilt(-100)).toBe(4);
  });
});

describe('leanTilt', () => {
  const box = { left: 100, top: 100, width: 200, height: 100 };
  it('still leans at dead centre, toward the entry side', () => {
    expect(leanTilt(200, 150, box, { x: -1, y: -1 })).toEqual({ rotateX: 1.5, rotateY: -2.5 });
    expect(leanTilt(200, 150, box, { x: 1, y: 1 })).toEqual({ rotateX: -1.5, rotateY: 2.5 });
  });
  it('adds tilt toward the pointer on top of the lean', () => {
    expect(leanTilt(300, 100, box, { x: 1, y: -1 })).toEqual({ rotateX: 5.5, rotateY: 6.5 });
  });
});

describe('entrySide', () => {
  const box = { left: 100, top: 100, width: 200, height: 100 };
  it('reports the side of centre per axis', () => {
    expect(entrySide(110, 110, box)).toEqual({ x: -1, y: -1 });
    expect(entrySide(290, 190, box)).toEqual({ x: 1, y: 1 });
  });
});
