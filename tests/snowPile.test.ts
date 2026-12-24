import { describe, expect, it } from 'vitest';
import type { Ball } from '../src/lib/snowballs.ts';
import { createSnowballs, MAX_R, stackHeight } from '../src/lib/snowballs.ts';
import { createSnowPile, pileLimit } from '../src/lib/snowPile.ts';

const WIDTH = 400;
const BOUNDS = { left: -100, right: 700, floor: 600 };
const TICK = 1 / 60;

type Pile = ReturnType<typeof createSnowPile>;
type Balls = ReturnType<typeof createSnowballs>;

/** Drop flakes evenly over the box. */
function snowOn(pile: Pile, flakes: number) {
  for (let i = 0; i < flakes; i++) {
    pile.catchFlake((i * 37) % WIDTH, -50, 10, 40);
    pile.step(TICK);
  }
}
function fullPile(): Pile {
  const pile = createSnowPile();
  pile.fit(WIDTH, 10);
  snowOn(pile, 3000);
  return pile;
}
const highest = (pile: Pile) => Math.max(...pile.heights);
const total = (pile: Pile) => pile.heights.reduce((a, b) => a + b, 0);

describe('snow pile', () => {
  it('catches flakes that reach the box, and no others', () => {
    const pile = createSnowPile();
    expect(pile.catchFlake(200, -10, 10, 40)).toBe(false); // no box yet
    pile.fit(WIDTH, 10);
    expect(pile.catchFlake(200, -50, -40, 40)).toBe(false); // still above
    expect(pile.catchFlake(200, 10, 20, 40)).toBe(false); // already below
    expect(pile.catchFlake(-50, -10, 10, 40)).toBe(false); // beside it
    expect(pile.catchFlake(200, -10, 10, 40)).toBe(true);
    expect(highest(pile)).toBeGreaterThan(0);
  });

  it('grows into an even layer, up to a limit, rounded at the ends', () => {
    const pile = createSnowPile();
    pile.fit(WIDTH, 10);
    snowOn(pile, 60);
    const early = total(pile);
    snowOn(pile, 3000);
    expect(total(pile)).toBeGreaterThan(early);
    expect(highest(pile)).toBeLessThanOrEqual(9);
    const middle = pile.heights.slice(8, -8);
    expect(Math.min(...middle)).toBeGreaterThan(highest(pile) * 0.7);
    expect(pile.heights[0]).toBeLessThan(highest(pile) / 2);
    expect(pileLimit(0, 100)).toBeLessThan(pileLimit(50, 100));
  });

  it('is swept by a pointer on it, not by one elsewhere', () => {
    const pile = fullPile();
    const full = total(pile);
    expect(pile.brush(200, 200, 20)).toBe(0);
    expect(total(pile)).toBe(full);
    expect(pile.brush(200, -4, 20)).toBeGreaterThan(0);
    expect(total(pile)).toBeLessThan(full);
    expect(pile.bits.length).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) pile.brush(i, -4, 5);
    expect(pile.bits.length).toBeLessThanOrEqual(80);
    for (let i = 0; i < 120; i++) pile.step(TICK);
    expect(pile.bits).toHaveLength(0);
  });

  it('loses specks to the wind, which blow along with it', () => {
    const pile = fullPile();
    for (let i = 0; i < 120; i++) pile.blow(TICK, () => 0);
    expect(pile.bits).toHaveLength(0); // no wind
    for (let i = 0; i < 600; i++) pile.blow(TICK, () => 80);
    expect(pile.bits.length).toBeGreaterThan(5);
    expect(pile.bits.length).toBeLessThanOrEqual(45);
    for (const bit of pile.bits) expect(bit.vx).toBeGreaterThan(0);
    pile.clear();
    for (let i = 0; i < 600; i++) pile.blow(TICK, () => 80);
    expect(pile.bits).toHaveLength(0); // no snow
  });

  it('keeps its shape when the box is resized, and clears', () => {
    const pile = fullPile();
    const before = highest(pile);
    pile.fit(300, 10);
    expect(highest(pile)).toBeGreaterThan(before / 2);
    pile.fit(20, 10); // too narrow for snow
    expect(pile.catchFlake(10, -10, 10, 40)).toBe(false);
    pile.fit(WIDTH, 10);
    snowOn(pile, 50);
    pile.clear();
    expect(total(pile)).toBe(0);
  });
});

describe('snowballs', () => {
  /** Sweep the pointer along the box, as the page does. */
  function sweep(pile: Pile, balls: Balls, from: number, to: number, stepPx = 6) {
    const direction = Math.sign(to - from);
    for (let x = from; (to - x) * direction > 0; x += direction * stepPx) {
      balls.gather(x, direction, pile.brush(x, -4, direction * stepPx));
      balls.push(x, -4, direction * stepPx * 60);
      pile.step(TICK);
      balls.step(TICK, BOUNDS);
    }
  }
  const settle = (balls: Balls, ticks = 240) => {
    for (let i = 0; i < ticks; i++) balls.step(TICK, BOUNDS);
  };
  /** Carry a ball to a spot, hold it there, and let go. */
  function place(balls: Balls, ball: Ball, x: number, y: number) {
    balls.grab(ball, ball.x, ball.y);
    for (let i = 0; i < 30; i++) {
      balls.drag(x, y, TICK);
      balls.step(TICK, BOUNDS);
    }
    balls.drop();
    settle(balls);
  }
  /** A box with three balls lying apart from each other. */
  function threeBalls() {
    const pile = fullPile();
    const balls = createSnowballs(pile);
    for (const x of [60, 180, 300]) {
      balls.gather(x, 1, 700);
      settle(balls, 60);
    }
    expect(balls.all).toHaveLength(3);
    return { pile, balls };
  }

  it('are rolled from swept snow, and grow up to a limit', () => {
    const pile = fullPile();
    const balls = createSnowballs(pile);
    sweep(pile, balls, 40, 160);
    expect(balls.all.length).toBeGreaterThan(0);
    const first = balls.all[0]!;
    const early = first.r;
    sweep(pile, balls, 160, 300);
    expect(first.r).toBeGreaterThanOrEqual(early);
    for (const ball of balls.all) expect(ball.r).toBeLessThanOrEqual(MAX_R);
  });

  it('are not made from a bare box', () => {
    const pile = createSnowPile();
    pile.fit(WIDTH, 10);
    const balls = createSnowballs(pile);
    sweep(pile, balls, 20, 380);
    expect(balls.all).toHaveLength(0);
  });

  it('can be picked up above the snow, where the pointer does not sweep', () => {
    const { balls } = threeBalls();
    const ball = balls.all[1]!;
    expect(balls.under(ball.x, ball.y - 4)).toBe(ball);
    expect(balls.under(ball.x, -2)).toBeNull();
    expect(balls.under(ball.x + 60, ball.y)).toBeNull();
    balls.grab(ball, ball.x, ball.y);
    expect(balls.holding).toBe(true);
    balls.drag(200, 30, TICK); // can't be dragged into the box
    expect(ball.y).toBeLessThan(0);
    balls.drop();
    expect(balls.holding).toBe(false);
  });

  it('stack into a snowman, no higher than three', () => {
    const { balls } = threeBalls();
    const [a, b, c] = balls.all as [Ball, Ball, Ball];
    place(balls, b, a.x, -60);
    expect(b.on).toBe(a);
    place(balls, c, a.x + 2, -90);
    expect(c.on).toBe(b);
    expect(stackHeight(c)).toBe(3);
    balls.gather(320, 1, 700);
    settle(balls);
    const fourth = balls.all[3]!;
    place(balls, fourth, a.x, -120);
    expect(fourth.on).toBeNull();
  });

  it('tumble when the ball below is taken away', () => {
    const { balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    place(balls, b, a.x, -60);
    place(balls, a, 250, -40);
    expect(b.on).toBeNull();
    expect(b.y).toBeCloseTo(-b.r * 0.94);
  });

  it('break when thrown down hard, and are gone once off the box', () => {
    const { pile, balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    balls.grab(a, 100, -200);
    for (let i = 0; i < 4; i++) balls.drag(100, -200 + i * 15, TICK);
    balls.drop();
    settle(balls, 60);
    expect(balls.all).not.toContain(a);
    expect(pile.bits.length).toBeGreaterThan(0);
    place(balls, b, -60, -40);
    expect(balls.all).not.toContain(b);
  });
});
