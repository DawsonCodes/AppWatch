import { describe, expect, it } from 'vitest';
import { cupidFor, heartAt, isInHeart } from '../src/lib/seasonal/hearts.ts';

describe('hearts', () => {
  it('have an outline in equal steps, all the way around', () => {
    const spots = Array.from({ length: 48 }, (_, i) => heartAt(i / 48));
    const steps = spots.map(({ x, y }, i) => {
      const next = spots[(i + 1) % spots.length]!;
      return Math.hypot(next.x - x, next.y - y);
    });
    expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.35);
    // As wide as it should be, with its tip down and in the middle.
    expect(Math.max(...spots.map(({ x }) => x))).toBeCloseTo(1, 1);
    expect(Math.min(...spots.map(({ x }) => x))).toBeCloseTo(-1, 1);
    const tip = spots.reduce((lowest, spot) => (spot.y > lowest.y ? spot : lowest));
    expect(tip.x).toBeCloseTo(0, 1);
    expect(heartAt(1.25)).toEqual(heartAt(0.25));
    expect(heartAt(-0.75)).toEqual(heartAt(0.25));
  });

  it('know what is inside of them', () => {
    for (const [x, y] of [
      [0, 0],
      [0.6, -0.4],
      [-0.6, -0.4],
      [0, 1],
    ] as const) {
      expect(isInHeart(x, y), `${x} ${y}`).toBe(true);
    }
    // The notch at the top, both sides of the tip, and next to it.
    for (const [x, y] of [
      [0, -0.6],
      [0.7, 0.8],
      [-0.7, 0.8],
      [1.2, 0],
    ] as const) {
      expect(isInHeart(x, y), `${x} ${y}`).toBe(false);
    }
  });

  it('fit any screen with an arrow through them', () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [1280, 800],
      [3840, 2160],
    ] as const) {
      const { heart, arrow, middle, ahead } = cupidFor(width, height, () => 0);
      expect(heart.length + arrow.length).toBeLessThan(900);
      expect(heart.length).toBeGreaterThan(100);
      for (const { x, y } of [...heart, ...arrow]) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(width);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(height);
      }
      // It points up to the right, and the heart hides the middle of it.
      expect(ahead.x).toBeGreaterThan(0.9);
      expect(ahead.y).toBeLessThan(0);
      const half = Math.max(...heart.map(({ x }) => x)) - middle.x;
      const hidden = arrow.filter(({ x, y }) =>
        isInHeart(((x - middle.x) / half) * 1.2, ((y - middle.y) / half) * 1.2),
      );
      expect(hidden).toHaveLength(0);
    }
  });
});
