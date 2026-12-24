import { describe, expect, it } from 'vitest';
import type { Ball } from '../src/lib/seasonal/snowballs.ts';
import { createSnowballs, NARROW_MAX_R, stackHeight } from '../src/lib/seasonal/snowballs.ts';
import { COLUMN_PX, createSnowPile, pileLimit } from '../src/lib/seasonal/snowPile.ts';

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

  it('forms an even layer, then slowly grows into mounds, rounded at the ends', () => {
    const pile = createSnowPile();
    pile.fit(WIDTH, 10);
    snowOn(pile, 110);
    const layer = pile.heights.slice(8, -8);
    expect(Math.max(...layer)).toBeLessThan(12);
    expect(Math.min(...layer)).toBeGreaterThan(Math.max(...layer) * 0.6);
    const early = total(pile);
    snowOn(pile, 3000);
    expect(total(pile)).toBeGreaterThan(early * 1.4);
    expect(highest(pile)).toBeLessThanOrEqual(30);
    expect(pile.heights[0]).toBeLessThan(highest(pile) / 2);
    const full = total(pile);
    snowOn(pile, 1000);
    expect(total(pile)).toBeCloseTo(full, -1); // full is full
  });

  it('is deeper on wide boxes than on phones', () => {
    const deepest = (columns: number) =>
      Math.max(...Array.from({ length: columns }, (_, column) => pileLimit(column, columns)));
    expect(deepest(163)).toBeGreaterThan(24);
    expect(deepest(163)).toBeLessThanOrEqual(31);
    expect(deepest(90)).toBeLessThan(19);
  });

  it('gets no deeper than the free space above the box', () => {
    const columns = 217;
    for (let column = 0; column < columns; column++) {
      const limit = pileLimit(column, columns, 18);
      expect(limit).toBeGreaterThan(0);
      expect(limit).toBeLessThanOrEqual(18);
    }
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
    expect(highest(pile)).toBeGreaterThan(before / 3);
    pile.fit(20, 10); // too narrow for snow
    expect(pile.catchFlake(10, -10, 10, 40)).toBe(false);
    pile.fit(WIDTH, 10);
    snowOn(pile, 50);
    pile.clear();
    expect(total(pile)).toBe(0);
  });
});

describe('snowballs', () => {
  /** Take the pointer away from the box, which lets go of a ball it pushes. */
  const lift = (balls: Balls) => balls.push(-1000, -400, 0, -400);
  /** Sweep the pointer along the box, as the page does. */
  function sweep(pile: Pile, balls: Balls, from: number, to: number, stepPx = 6) {
    const direction = Math.sign(to - from);
    for (let x = from; (to - x) * direction > 0; x += direction * stepPx) {
      balls.push(x, -4, direction * stepPx, 0);
      balls.gather(x, direction, pile.brush(x, -4, direction * stepPx));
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
      lift(balls);
      settle(balls, 60);
    }
    expect(balls.all).toHaveLength(3);
    return { pile, balls };
  }

  it('are rolled from swept snow, stay ahead of the pointer, and grow up to a limit', () => {
    const pile = fullPile();
    const balls = createSnowballs(pile);
    sweep(pile, balls, 20, 100);
    expect(balls.all).toHaveLength(1);
    const ball = balls.all[0]!;
    const early = ball.r;
    sweep(pile, balls, 100, 180);
    expect(balls.all).toEqual([ball]);
    expect(ball.x).toBeGreaterThan(175);
    expect(ball.r).toBeGreaterThan(early);
    expect(ball.r).toBeLessThan(NARROW_MAX_R);
    lift(balls);
    settle(balls);
    expect(ball.vx).toBe(0);
    expect(ball.x).toBeLessThan(WIDTH);
    const rested = ball.x;
    sweep(pile, balls, rested + 20, rested - 40); // and back again
    expect(ball.x).toBeLessThan(rested - 25);
  });

  it('are not made from a bare box', () => {
    const pile = createSnowPile();
    pile.fit(WIDTH, 10);
    const balls = createSnowballs(pile);
    sweep(pile, balls, 20, 380);
    expect(balls.all).toHaveLength(0);
  });

  it('can be picked up, and are kept out of the box', () => {
    const { balls } = threeBalls();
    const ball = balls.all[1]!;
    expect(balls.under(ball.x, ball.y)).toBe(ball);
    expect(balls.under(ball.x + 60, ball.y)).toBeNull();
    balls.grab(ball, ball.x, ball.y);
    expect(balls.holding).toBe(true);
    balls.drag(200, 30, TICK);
    expect(ball.y).toBeLessThan(0);
    balls.drop();
    expect(balls.holding).toBe(false);
  });

  it('stack into a snowman, smaller toward the top and no higher than three', () => {
    const { pile, balls } = threeBalls();
    const [a, b, c] = balls.all as [Ball, Ball, Ball];
    place(balls, b, a.x + 3, -90);
    expect(b.on).toBe(a);
    expect(b.x).toBeCloseTo(a.x, 0);
    place(balls, c, a.x - 2, -120);
    expect(c.on).toBe(b);
    expect(stackHeight(c)).toBe(3);
    expect(a.r).toBeGreaterThan(b.r);
    expect(b.r).toBeGreaterThan(c.r);
    balls.gather(320, 1, 700);
    lift(balls);
    settle(balls);
    // Pushing against a snowman doesn't move them.
    const at = a.x;
    sweep(pile, balls, 200, a.x);
    expect(a.x).toBe(at);
    expect(c.on).toBe(b);
  });

  /** Let the chunks of a burst ball land. */
  const land = (pile: Pile) => {
    for (let i = 0; i < 200; i++) pile.step(TICK);
  };

  it('blow up a full snowman when one more is dropped on top, and give the snow back', () => {
    const { pile, balls } = threeBalls();
    const [a, b, c] = balls.all as [Ball, Ball, Ball];
    place(balls, b, a.x, -90);
    place(balls, c, a.x, -120);
    balls.gather(320, 1, 700);
    lift(balls);
    settle(balls);
    const before = total(pile);
    pile.take(a.x, 60, 1);
    const swept = total(pile);
    expect(swept).toBeLessThan(before);
    place(balls, balls.all[3]!, a.x, -110);
    expect(balls.all).toHaveLength(0);
    land(pile);
    expect(total(pile)).toBeGreaterThan(swept + 50);
    expect(pile.bits).toHaveLength(0);
  });

  it('burst once they are too big, and give the snow back', () => {
    const { pile, balls } = threeBalls();
    const ball = balls.all[1]!;
    pile.take(ball.x, 80, 1);
    const swept = total(pile);
    ball.r = NARROW_MAX_R - 0.1;
    balls.step(TICK, BOUNDS);
    expect(balls.all).toContain(ball);
    ball.r = NARROW_MAX_R;
    balls.step(TICK, BOUNDS);
    expect(balls.all).not.toContain(ball);
    expect(pile.bits.length).toBeGreaterThan(20);
    land(pile);
    expect(total(pile)).toBeGreaterThan(swept + 50);
  });

  it('make a bigger snowman on a bigger base', () => {
    const sizes = [6, 13].map((r) => {
      const { balls } = threeBalls();
      const [a, b] = balls.all as [Ball, Ball];
      a.r = r;
      place(balls, b, a.x, -90);
      settle(balls, 200);
      return b.r;
    });
    expect(sizes[0]).toBeGreaterThan(6);
    expect(sizes[1]).toBeGreaterThan(sizes[0]! * 1.3);
  });

  it('look at the pointer, once they are a snowman', () => {
    const { balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    place(balls, b, a.x, -90);
    balls.push(a.x + 120, b.y, 1, 0);
    settle(balls, 60);
    expect(b.gazeX).toBeGreaterThan(0.8);
    // The gaze swings around without a jump.
    balls.push(a.x - 120, b.y, -1, 0);
    let last = b.gazeX;
    for (let i = 0; i < 60; i++) {
      balls.step(TICK, BOUNDS);
      expect(Math.abs(b.gazeX - last)).toBeLessThan(0.25);
      last = b.gazeX;
    }
    expect(b.gazeX).toBeLessThan(-0.4);
  });

  it('have a scarf that blows with the wind, and hangs still without it', () => {
    const { balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    place(balls, b, a.x, -90);
    expect(b.flutter).toBe(0);
    for (let i = 0; i < 90; i++) balls.step(TICK, BOUNDS, () => -60);
    expect(b.flutter).toBeLessThan(-0.5);
    for (let i = 0; i < 90; i++) balls.step(TICK, BOUNDS, () => 500);
    expect(b.flutter).toBeGreaterThan(0.9);
    expect(b.flutter).toBeLessThanOrEqual(1);
    settle(balls);
    expect(b.flutter).toBeCloseTo(0);
  });

  it('lose their face and arms when a snowman falls apart, and wobble when nudged', () => {
    const { balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    place(balls, b, a.x, -90);
    settle(balls, 200);
    expect(b.x).toBeCloseTo(a.x);
    balls.nudge();
    settle(balls, 3);
    expect(Math.abs(b.x - a.x)).toBeGreaterThan(0.5);
    settle(balls, 200);
    expect(b.x).toBeCloseTo(a.x);
    expect(balls.parts).toHaveLength(0);
    balls.grab(a, a.x, a.y);
    expect(balls.parts.map((part) => part.kind)).toEqual(['twig', 'carrot', 'twig']);
    settle(balls, 120);
    expect(balls.parts).toHaveLength(0);
  });

  it('have twigs for arms that lie on the ground when they fall off, not in it', () => {
    const { pile, balls } = threeBalls();
    const [base, head] = balls.all as [Ball, Ball];
    place(balls, head, base.x, base.y - base.r - head.r);
    settle(balls, 90);
    expect(balls.heads).toContain(head);
    for (const bit of ['left arm', 'right arm'] as const) {
      for (const way of [-1, 1]) {
        balls.lose(head, bit, way);
        settle(balls, 150);
        const twig = balls.loose!;
        expect(twig.lying).toBe(true);
        const ground = -(pile.heights[Math.round(twig.x / COLUMN_PX)] ?? 0);
        // Its tip, and that of the little branch on it.
        const branch = twig.tipY * Math.cos(0.55) + twig.tipX * Math.sin(0.55) * twig.bend;
        expect(twig.y + twig.tipY).toBeLessThan(ground + 0.5);
        expect(twig.y + branch).toBeLessThan(ground);
        balls.take();
        balls.mend(head);
      }
    }
  });

  it('are swallowed by much bigger ones', () => {
    const { balls } = threeBalls();
    const [big, small, other] = balls.all as [Ball, Ball, Ball];
    Object.assign(big, { r: 12, x: 170 });
    Object.assign(small, { r: 5, x: 180 });
    settle(balls, 5);
    expect(balls.all).toEqual([big, other]);
    expect(big.r).toBeGreaterThan(12);
  });

  it('knock a snowman over when thrown at them', () => {
    const { balls } = threeBalls();
    const [a, b, c] = balls.all as [Ball, Ball, Ball];
    place(balls, b, a.x, -90);
    balls.grab(c, a.x + 80, b.y - 8);
    for (let i = 0; i < 5; i++) balls.drag(a.x + 80 - i * 8, b.y - 8, TICK);
    balls.drop();
    settle(balls, 60);
    expect(balls.all).not.toContain(c);
    expect(b.on).toBeNull();
  });

  it('tumble when the ball below is taken away', () => {
    const { balls } = threeBalls();
    const [a, b] = balls.all as [Ball, Ball];
    place(balls, b, a.x, -90);
    expect(b.on).toBe(a);
    place(balls, a, 250, -60);
    expect(b.on).toBeNull();
    expect(b.falling).toBe(false);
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

  it('has a footprint where someone steps, with the snow pushed aside', () => {
    const pile = createSnowPile();
    pile.fit(400, 20);
    for (let x = 0; x < 400; x += 2) for (let i = 0; i < 6; i++) pile.add(x, 40);
    const at = 200 / COLUMN_PX;
    const [before, beside] = [pile.heights[at]!, pile.heights[at + 3]!];
    pile.tread(200, 0.5);
    expect(pile.heights[at]!).toBeLessThan(before * 0.7);
    expect(Math.max(...pile.heights.slice(at + 1, at + 6))).toBeGreaterThanOrEqual(beside);
    const total = (heights: ArrayLike<number>) => Array.from(heights).reduce((a, b) => a + b, 0);
    const sum = total(pile.heights);
    for (let i = 0; i < 50; i++) pile.tread(200, 0.5);
    expect(total(pile.heights)).toBeLessThanOrEqual(sum + 0.001);
    expect(Math.min(...pile.heights)).toBeGreaterThanOrEqual(0);
  });
});
