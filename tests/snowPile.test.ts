import { describe, expect, it } from 'vitest';
import { createSnowPile, pileLimit } from '../src/lib/snowPile.ts';

const LEDGE = { x: 100, y: 200, width: 400 };

/** Drop flakes evenly over the box. */
function snowOn(pile: ReturnType<typeof createSnowPile>, flakes: number) {
  for (let i = 0; i < flakes; i++) {
    pile.catchFlake(105 + ((i * 37) % 390), 150, 201, 5);
    pile.step(1 / 60);
  }
}
const highest = (pile: ReturnType<typeof createSnowPile>) => Math.max(...pile.heights);
const total = (pile: ReturnType<typeof createSnowPile>) => pile.heights.reduce((a, b) => a + b, 0);

describe('snow pile', () => {
  it('catches flakes that reach the box, and no others', () => {
    const pile = createSnowPile();
    expect(pile.catchFlake(300, 190, 210, 5)).toBe(false); // no box yet
    pile.moveTo(LEDGE);
    expect(pile.catchFlake(300, 150, 160, 5)).toBe(false); // still above
    expect(pile.catchFlake(300, 210, 220, 5)).toBe(false); // already below
    expect(pile.catchFlake(50, 190, 210, 5)).toBe(false); // beside it
    expect(pile.catchFlake(300, 190, 210, 5)).toBe(true);
    expect(highest(pile)).toBeGreaterThan(0);
  });

  it('grows to a limit, lower at the ends', () => {
    const pile = createSnowPile();
    pile.moveTo(LEDGE);
    snowOn(pile, 100);
    const early = total(pile);
    snowOn(pile, 5000);
    expect(total(pile)).toBeGreaterThan(early);
    expect(highest(pile)).toBeLessThanOrEqual(12);
    expect(pile.heights[0]).toBeLessThan(3);
    expect(pileLimit(0, 100)).toBe(0);
  });

  it('is brushed off by a pointer on it, not by one elsewhere', () => {
    const pile = createSnowPile();
    pile.moveTo(LEDGE);
    snowOn(pile, 3000);
    const full = total(pile);
    pile.brush(300, 400, 20);
    expect(total(pile)).toBe(full);
    pile.brush(300, 196, 20);
    expect(total(pile)).toBeLessThan(full);
    expect(pile.bits.length).toBeGreaterThan(0);
    for (let i = 0; i < 300; i++) pile.brush(110 + i, 196, 5);
    expect(pile.bits.length).toBeLessThanOrEqual(70);
    for (let i = 0; i < 120; i++) pile.step(1 / 60);
    expect(pile.bits).toHaveLength(0);
  });

  it('keeps its snow while the box is away or resized, and clears', () => {
    const pile = createSnowPile();
    pile.moveTo(LEDGE);
    snowOn(pile, 1000);
    const before = highest(pile);
    pile.moveTo(null);
    pile.moveTo({ ...LEDGE, y: 50 });
    expect(highest(pile)).toBe(before);
    pile.moveTo({ ...LEDGE, width: 300 });
    expect(highest(pile)).toBeGreaterThan(before / 2);
    pile.clear();
    expect(total(pile)).toBe(0);
  });
});
