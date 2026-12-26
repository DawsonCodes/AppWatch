import { describe, expect, it } from 'vitest';
import type { Digit } from '../src/lib/seasonal/digits.ts';
import { numberFor, styleFor } from '../src/lib/seasonal/fireworks.ts';
import { createParty, partyBox, seatsIn } from '../src/lib/seasonal/party.ts';
import type { Seat } from '../src/lib/seasonal/party.ts';
import { linesOf, steadyRandom, TICK } from './danWorld.ts';

const [WIDTH, HEIGHT] = [1280, 800];

/** A digit that looks like the number one: a bar, with a foot. */
function one(left = 500, top = 100, cell = 300): Digit {
  const high = cell * 1.5;
  return {
    ...{ left, top, width: cell, height: high },
    has(x, y) {
      const [across, down] = [(x - left) / cell, (y - top) / high];
      if (across < 0.2 || across > 0.8 || down < 0.08 || down > 0.92) return false;
      return down > 0.78 || (across > 0.4 && across < 0.62);
    },
  };
}

function party(seed = 5) {
  const random = steadyRandom(seed);
  const sky = createParty(random);
  sky.resize(WIDTH, HEIGHT);
  sky.setStyle(styleFor('birthday', null));
  const run = (seconds: number, each: () => void = () => undefined) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      sky.step(TICK);
      each();
    }
  };
  return { sky, run, random };
}

describe('the balloons of a number', () => {
  it('fill every digit, and none of them hides another one', () => {
    const digit = one();
    const seats = seatsIn(digit, 300, steadyRandom(3));
    for (const { x, y } of seats) expect(digit.has(x, y)).toBe(true);
    const apart = (a: Seat, b: Seat) => Math.hypot(a.x - b.x, a.y - b.y) / (a.size + b.size);
    seats.forEach((seat, index) => {
      for (const other of seats.slice(index + 1)) expect(apart(seat, other)).toBeGreaterThan(0.7);
    });
    // Nearly every spot of it is behind a balloon, or right next to one.
    let [spots, taken] = [0, 0];
    for (let y = digit.top; y < digit.top + digit.height; y += 6) {
      for (let x = digit.left; x < digit.left + digit.width; x += 6) {
        if (!digit.has(x, y)) continue;
        spots++;
        const near = seats.some((seat) => Math.hypot(seat.x - x, seat.y - y) < seat.size * 1.1);
        if (near) taken++;
      }
    }
    expect(taken / spots).toBeGreaterThan(0.8);
    expect(seats.length).toBeLessThan(120);
  });

  it('fit on any screen, for any age', () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [1280, 800],
      [2560, 1300],
    ] as const) {
      for (const digits of [1, 2, 3]) {
        const { x, cell, middle } = partyBox(digits, width, height);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x + digits * cell).toBeLessThanOrEqual(width);
        expect(middle - cell * 0.75).toBeGreaterThanOrEqual(0);
        expect(middle + cell * 0.75).toBeLessThan(height);
      }
    }
  });

  it('are as many years as AppWatch has been around', () => {
    expect(numberFor('birthday', new Date(2027, 6, 14))).toBe(1);
    expect(numberFor('birthday', new Date(2036, 6, 14))).toBe(10);
  });

  it('come up from below, stay a while, and are off again', () => {
    const { sky, run } = party();
    const seats = seatsIn(one(), 300, steadyRandom(3));
    sky.spell([seats]);
    expect(sky.balloons).toHaveLength(seats.length);
    for (const { y, size } of sky.balloons) expect(y - size).toBeGreaterThan(HEIGHT);
    expect(sky.spelling && sky.holds).toBe(true);
    run(2.6);
    for (const { x, y, seat } of sky.balloons) {
      expect(Math.hypot(x - seat!.x, y - seat!.y)).toBeLessThan(30);
    }
    // Two shots of confetti from below, once all of them are there.
    expect(sky.confetti.length).toBeGreaterThan(100);
    run(2);
    expect(sky.balloons).toHaveLength(seats.length);
    run(1.5);
    expect(sky.holds).toBe(false);
    run(6);
    expect(sky.spelling).toBe(false);
  });

  it('leave the page alone when there is nothing to show', () => {
    const { sky } = party();
    sky.spell([[]]);
    expect(sky.spelling).toBe(false);
  });
});

describe('the balloons in the background', () => {
  it('float up one by one, and never fill the page', () => {
    const { sky, run } = party();
    let [most, scraps, bunches] = [0, 0, 0];
    const seen = new Set<unknown>();
    run(240, () => {
      most = Math.max(most, sky.balloons.length);
      scraps = Math.max(scraps, sky.confetti.length);
      for (const balloon of sky.balloons) {
        if (seen.has(balloon)) continue;
        seen.add(balloon);
        expect(balloon.string).not.toBeNull();
        if (balloon.string!.x !== 0) bunches++;
      }
    });
    expect(seen.size).toBeGreaterThan(80);
    expect(bunches).toBeGreaterThan(5);
    expect(most).toBeLessThan(20);
    expect(scraps).toBeGreaterThan(40);
    expect(scraps).toBeLessThan(300);
  });

  it('pop when someone clicks on them, and nowhere else', () => {
    const { sky, run } = party();
    run(8);
    const balloon = sky.balloons[0]!;
    const { x, y, size } = balloon;
    expect(sky.at(x, y)).not.toBeNull();
    expect(sky.at(x + size * 9, y + size * 9)).toBeNull();
    const before = sky.confetti.length;
    sky.pop(balloon);
    expect(sky.balloons).not.toContain(balloon);
    expect(sky.confetti.length).toBeGreaterThan(before + 8);
    sky.clear();
    expect([sky.balloons, sky.confetti]).toEqual([[], []]);
  });

  it('get some confetti from Dan, which is in front of the page only at first', () => {
    const { sky, run } = party();
    sky.shoot({ x: 600, y: 300 }, { x: 760, y: 120 }, 1);
    expect(sky.confetti).toHaveLength(52);
    expect(sky.isNear).toBe(true);
    run(1);
    expect(sky.isNear).toBe(false);
    // It went up and to that side.
    const all = sky.confetti;
    const middle = all.reduce((sum, { x }) => sum + x, 0) / all.length;
    expect(middle).toBeGreaterThan(650);
    expect(Math.min(...all.map(({ y }) => y))).toBeLessThan(220);
  });

  it('can be drawn in every theme', () => {
    for (const theme of ['gray-dark', 'light', 'ms-paint']) {
      const { sky, run } = party();
      sky.setStyle(styleFor('birthday', theme));
      expect(new Set(styleFor('birthday', theme).colors.map(String)).size).toBeGreaterThan(4);
      run(12);
      linesOf((ctx) => {
        sky.draw(ctx);
        sky.drawNear(ctx);
      });
    }
  });
});
