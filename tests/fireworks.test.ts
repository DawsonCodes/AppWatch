import { describe, expect, it } from 'vitest';
import {
  createFireworks,
  numberBox,
  numberFor,
  styleFor,
  STYLES,
} from '../src/lib/seasonal/fireworks.ts';
import { cupidFor } from '../src/lib/seasonal/hearts.ts';
import { linesOf } from './danWorld.ts';

const TICK = 1 / 60;
const [WIDTH, HEIGHT] = [1280, 800];

/** Always the same "random" numbers, so the show is too. */
function steadyRandom(): () => number {
  let seed = 7;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function show() {
  const fireworks = createFireworks(steadyRandom());
  fireworks.resize(WIDTH, HEIGHT);
  const run = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) fireworks.step(TICK);
  };
  return { fireworks, run };
}

const SHAPES = [200, 500, 800, 1000].map((x) =>
  [0, 40, 80, 120].map((down) => ({ x: x + (down % 80), y: 240 + down })),
);

describe('fireworks', () => {
  it('spell the year first: sparks take their places, stay a while and fall', () => {
    const { fireworks, run } = show();
    fireworks.spell(SHAPES);
    expect(fireworks.rockets).toHaveLength(4);
    run(4.6);
    expect(fireworks.rockets).toHaveLength(0);
    const placed = fireworks.sparks.filter((spark) => spark.home);
    expect(placed).toHaveLength(16);
    for (const spark of placed) {
      expect(Math.hypot(spark.x - spark.home!.x, spark.y - spark.home!.y)).toBeLessThan(1);
    }
    expect(fireworks.spelling).toBe(true);
    run(2);
    expect(fireworks.sparks.some((spark) => spark.home)).toBe(false);
    run(2);
    expect(fireworks.spelling).toBe(false);
  });

  it('go off now and then after the year, but not during it', () => {
    const { fireworks, run } = show();
    fireworks.spell(SHAPES);
    let ordinary = 0;
    for (let i = 0; i < 60 * 40; i++) {
      fireworks.step(TICK);
      const waiting = fireworks.rockets.filter((rocket) => !rocket.shape);
      if (fireworks.spelling) expect(waiting).toHaveLength(0);
      else ordinary = Math.max(ordinary, waiting.length);
      expect(fireworks.rockets.length).toBeLessThanOrEqual(4);
      expect(fireworks.sparks.length).toBeLessThan(1500);
    }
    expect(ordinary).toBeGreaterThan(0);
    run(1);
  });

  it('burst high up on the page, and give off light that fades', () => {
    const { fireworks, run } = show();
    fireworks.launch();
    const rocket = fireworks.rockets[0]!;
    while (fireworks.lights.length === 0) fireworks.step(TICK);
    expect(rocket.y).toBeGreaterThan(0);
    expect(rocket.y).toBeLessThan(HEIGHT * 0.35);
    const light = fireworks.lights[0]!;
    expect(STYLES.dark.colors).toContain(light.color);
    expect(light.strength).toBeGreaterThan(0.9);
    run(0.5);
    expect(light.strength).toBeLessThan(0.6);
    run(1);
    expect(fireworks.lights).not.toContain(light);
  });

  it('burn out, and are gone at once when cleared', () => {
    const { fireworks } = show();
    for (const kind of ['ball', 'ring', 'willow'] as const) {
      fireworks.burst(600, 200, kind, STYLES.dark.colors[0]!);
    }
    const sparks = [...fireworks.sparks];
    expect(sparks.length).toBeGreaterThan(150);
    for (let i = 0; i < 60 * 3; i++) fireworks.step(TICK);
    expect(fireworks.sparks.some((spark) => sparks.includes(spark))).toBe(false);
    fireworks.clear();
    expect([fireworks.rockets, fireworks.sparks, fireworks.lights]).toEqual([[], [], []]);
  });

  it("spell the new year, or the country's age in red, white and blue", () => {
    expect(numberFor('new-year', new Date(2027, 0, 1))).toBe(2027);
    expect(numberFor('fourth-of-july', new Date(2027, 6, 4))).toBe(251);
    expect(numberFor('fourth-of-july', new Date(2040, 6, 4))).toBe(264);
    expect(styleFor('new-year', 'light')).toBe(STYLES.light);
    for (const theme of ['gray-dark', 'light', 'ms-paint', null]) {
      const [red, white, blue, ...more] = styleFor('fourth-of-july', theme).colors;
      expect(more).toHaveLength(0);
      expect(red![0]).toBeGreaterThan(red![2]);
      expect(Math.max(...white!) - Math.min(...white!)).toBeLessThan(50);
      expect(blue![2]).toBeGreaterThan(blue![0]);
    }
  });

  describe("on Valentine's Day", () => {
    const hearts = () => {
      const all = show();
      all.fireworks.setStyle(styleFor('valentines', 'gray-dark'));
      return all;
    };

    it('are red and pink in every theme', () => {
      expect(numberFor('valentines', new Date(2027, 1, 14))).toBe(2027);
      for (const theme of ['gray-dark', 'light', 'ms-paint', null]) {
        const { colors, hearts: only } = styleFor('valentines', theme);
        expect(only).toBe(true);
        for (const [red, green, blue] of colors) {
          expect(red).toBeGreaterThan(180);
          expect(red).toBeGreaterThan(green);
          expect(red).toBeGreaterThanOrEqual(blue);
        }
      }
    });

    it('start with a big heart that an arrow goes through, and that beats', () => {
      const { fireworks, run } = hearts();
      const cupid = cupidFor(WIDTH, HEIGHT, () => 0);
      const standing = () => fireworks.sparks.filter((spark) => spark.home).length;
      fireworks.pierce(cupid);
      expect(fireworks.spelling).toBe(true);
      // The arrow is still on its way when the heart is there.
      while (standing() === 0) run(TICK);
      expect(standing()).toBe(cupid.heart.length);
      expect(fireworks.rockets).toHaveLength(1);
      while (fireworks.rockets.length > 0) run(TICK);
      expect(standing()).toBe(cupid.heart.length + cupid.arrow.length);
      // Its right side goes back and forth.
      run(0.9);
      const right = Array.from({ length: 70 }, () => {
        run(TICK);
        const lines = linesOf((ctx) => fireworks.draw(ctx));
        return Math.max(...lines.flatMap(({ points }) => points.map((point) => point.at(-2)!)));
      });
      const { x } = cupid.middle;
      const wider = (Math.max(...right) - x) / (Math.min(...right) - x);
      expect(wider).toBeGreaterThan(1.03);
      expect(wider).toBeLessThan(1.25);
      // Little ones fly out of it at the end, and are gone soon after.
      expect(fireworks.balloons).toHaveLength(0);
      while (standing() > 0) run(TICK);
      expect(fireworks.balloons.length).toBeGreaterThan(15);
      run(3.5);
      expect(fireworks.spelling).toBe(false);
    });

    it('go off as hearts, with a few that float up', () => {
      const { fireworks, run } = hearts();
      fireworks.shoot({ x: 300, y: 600 }, { x: 800, y: 200 }, 0.9, 0.94);
      expect(fireworks.rockets[0]!.size).toBe(0.94);
      while (fireworks.rockets.some((rocket) => rocket.whole)) run(TICK);
      const [light] = fireworks.lights;
      expect(Math.hypot(light!.x - 800, light!.y - 200)).toBeLessThan(20);
      const before = fireworks.balloons.map(({ y }) => y);
      expect(before.length).toBeGreaterThan(4);
      run(1.5);
      const after = fireworks.balloons.slice(0, before.length);
      expect(after.filter(({ y }, i) => y < before[i]!).length).toBeGreaterThan(before.length / 2);
    });

    it('never fill the page with them', () => {
      const { fireworks, run } = hearts();
      for (let i = 0; i < 60; i++) {
        fireworks.shoot({ x: 300, y: 600 }, { x: 200 + i * 15, y: 200 }, 0.5, 1);
        run(0.2);
        expect(fireworks.balloons.length).toBeLessThanOrEqual(60);
      }
      fireworks.clear();
      expect(fireworks.balloons).toHaveLength(0);
    });
  });

  it('fit the number on any screen', () => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [1280, 800],
      [3840, 2160],
    ] as const) {
      for (const digits of [3, 4, 5]) {
        const box = numberBox(digits, width, height);
        expect(box.x).toBeGreaterThan(0);
        expect(box.x + box.cell * digits).toBeLessThan(width);
        expect(box.middle - box.cell * 0.75).toBeGreaterThan(-height * 0.05);
      }
    }
  });
});
