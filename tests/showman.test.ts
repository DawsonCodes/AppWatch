import { describe, expect, it } from 'vitest';
import { createFireworks } from '../src/lib/seasonal/fireworks.ts';
import type { Point } from '../src/lib/seasonal/fireworks.ts';
import { createShowman, findFloors } from '../src/lib/seasonal/showman.ts';
import type { Doing, Floor } from '../src/lib/seasonal/showman.ts';
import { createLetters } from '../src/lib/seasonal/letters.ts';
import { BARREL_WIDTH, launcherAt } from '../src/lib/seasonal/showmanLooks.ts';

const TICK = 1 / 60;
const WORDS: Floor = { left: 30, right: 280, y: -55 };
const GROUND: Floor = { left: 350, right: 1200, y: 0 };

/** Always the same "random" numbers, so he does the same things. */
function steadyRandom(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function onDuty(floors = [WORDS, GROUND], seed = 11) {
  const random = steadyRandom(seed);
  const shots: { from: Point; to: Point; seconds: number; x: number; facing: number }[] = [];
  const man = createShowman(
    (from, to, seconds) => shots.push({ from, to, seconds, x: man.x, facing: man.facing }),
    random,
  );
  const findTarget = () => ({ x: random() * 1300, y: -200 - random() * 400 });
  const run = (seconds: number, mayFire = true) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      man.step(TICK, floors, mayFire ? findTarget : null);
    }
  };
  return { man, shots, run };
}

describe('the man with the fireworks', () => {
  it('waves when greeted, and then goes back to work', () => {
    const { man, shots, run } = onDuty();
    man.greet();
    run(2);
    expect(man.doing).toBe('wave');
    expect(shots).toHaveLength(0);
    run(16);
    expect(shots.length).toBeGreaterThan(0);
  });

  it('makes up his own mind, differently for everyone', () => {
    const days = [1, 22, 333, 4444].map((seed) => {
      const { man, run } = onDuty([WORDS, GROUND], seed);
      const done: Doing[] = [];
      for (let i = 0; i < 60 * 400; i++) {
        run(TICK);
        if (man.doing !== done.at(-1)) done.push(man.doing);
      }
      return done;
    });
    for (const done of days) {
      expect([...new Set(done)].sort()).toEqual([
        'aim',
        'dance',
        'fetch',
        'jump',
        'look',
        'pick',
        'stumble',
        'walk',
        'wave',
      ]);
    }
    expect(new Set(days.map((done) => done.slice(0, 12).join())).size).toBe(days.length);
  });

  it('never goes long without firing', () => {
    for (const seed of [5, 66, 777]) {
      const { shots, run } = onDuty([WORDS, GROUND], seed);
      let quiet = 0;
      for (let i = 0; i < 240; i++) {
        const before = shots.length;
        run(1);
        quiet = shots.length > before ? 0 : quiet + 1;
        expect(quiet).toBeLessThan(20);
      }
      expect(shots.length).toBeGreaterThan(60);
    }
  });

  it('has his hat hop at every shot, and gets it back when it falls off', () => {
    const { man, shots, run } = onDuty();
    let [hops, falls, returns, fired] = [0, 0, 0, 0];
    let last = { ...man.hat };
    run(TICK);
    for (let i = 0; i < 60 * 240; i++) {
      run(TICK);
      const { hat } = man;
      if (shots.length > fired) {
        fired = shots.length;
        const before = hat.y;
        if (hat.state === 'falling') falls++;
        else {
          for (let wait = 0; wait < 6; wait++) run(TICK);
          expect(hat.y).toBeLessThan(before - 3);
          hops++;
        }
      } else if (last.state !== 'on' && hat.state === 'on') returns++;
      if (hat.state === 'lying') {
        const floor = [WORDS, GROUND].find(({ y }) => y === hat.y)!;
        expect(hat.x).toBeGreaterThanOrEqual(floor.left);
        expect(hat.x).toBeLessThanOrEqual(floor.right);
      }
      last = { ...hat };
    }
    expect(hops).toBeGreaterThan(30);
    expect(falls).toBeGreaterThan(4);
    expect(returns).toBeGreaterThanOrEqual(falls - 1);
  });

  it('walks both ways, and jumps on and off the words, without a gap', () => {
    const { man, run } = onDuty();
    const ways = new Set<number>();
    const stoodOn = new Set<number>();
    let jumps = 0;
    run(TICK);
    let last = { x: man.x, y: man.y, doing: man.doing };
    for (let i = 0; i < 60 * 180; i++) {
      run(TICK);
      expect(Math.abs(man.x - last.x)).toBeLessThan(5);
      expect(Math.abs(man.y - last.y)).toBeLessThan(8);
      if (man.doing === 'jump') {
        if (last.doing !== 'jump') jumps++;
        expect(man.y).toBeGreaterThan(WORDS.y - 30);
      } else {
        const floor = [WORDS, GROUND].find(({ y }) => y === man.y)!;
        stoodOn.add(floor.y);
        expect(man.x).toBeGreaterThanOrEqual(floor.left);
        expect(man.x).toBeLessThanOrEqual(floor.right);
        if (man.x !== last.x) ways.add(Math.sign(man.x - last.x));
      }
      last = { x: man.x, y: man.y, doing: man.doing };
    }
    expect(ways.size).toBe(2);
    expect(stoodOn.size).toBe(2);
    expect(jumps).toBeGreaterThan(4);
  });

  it('has a face that never stays the same for long', () => {
    const { man, run } = onDuty();
    const seen = { eyes: new Set(), brows: new Set(), quirk: new Set(), open: new Set() };
    let [winks, blinks] = [0, 0];
    for (let i = 0; i < 60 * 90; i++) {
      run(TICK);
      const { pose } = man;
      for (const name of ['eyes', 'brows', 'quirk', 'open'] as const) {
        seen[name].add(Math.round(pose[name] * 4));
      }
      if (pose.wink > 0.9) winks++;
      if (pose.blink > 0.8) blinks++;
    }
    // From a squint to wide open, from a frown to raised, and either one of them higher.
    expect([...seen.eyes]).toEqual(expect.arrayContaining([2, 3, 4, 5]));
    expect([...seen.brows]).toEqual(expect.arrayContaining([-1, 0, 2, 4]));
    expect([...seen.quirk]).toEqual(expect.arrayContaining([-3, 0, 3]));
    expect([...seen.open]).toEqual(expect.arrayContaining([0, 1, 2, 3]));
    expect(winks).toBeGreaterThan(0);
    expect(blinks).toBeGreaterThan(10);
  });

  it('never snaps from one pose to another', () => {
    const { man, run } = onDuty();
    run(TICK);
    // The most that each may change in a sixtieth of a second.
    const most = {
      ...{ turn: 0.15, walking: 0.4, lift: 0.12, shoulder: 0.11, recoil: 0.35, tuck: 0.1 },
      ...{ wave: 0.08, reach: 0.1, crouch: 0.32, open: 0.18, wide: 0.12, smile: 0.16 },
      ...{ lean: 0.09, flail: 0.1, look: 0.25, gaze: 0.2, eyes: 0.25, wink: 0.17 },
      ...{ brows: 0.25, frown: 0.25, quirk: 0.2, scarf: 0.3, scarfTip: 0.4 },
    };
    const limits = Object.entries(most) as [keyof typeof man.pose, number][];
    let lastHat = { ...man.hat };
    const inTheAir = () => man.doing === 'jump';
    let [last, lastX, lastSpeed] = [{ ...man.pose }, man.x, 0];
    let turns = 0;
    let grounded = 0;
    for (let i = 0; i < 60 * 180; i++) {
      if (i % 1700 === 900) man.greet();
      run(TICK);
      for (const [name, limit] of limits) {
        expect(Math.abs(man.pose[name] - last[name]), name).toBeLessThan(limit);
      }
      expect(Math.hypot(man.hat.x - lastHat.x, man.hat.y - lastHat.y)).toBeLessThan(8);
      lastHat = { ...man.hat };
      const speed = (man.x - lastX) / TICK;
      grounded = inTheAir() ? 0 : grounded + 1;
      if (grounded > 2) {
        expect(Math.abs(speed - lastSpeed)).toBeLessThan(15);
      }
      if (man.pose.turn > 0 !== last.turn > 0) turns++;
      [last, lastX, lastSpeed] = [{ ...man.pose }, man.x, speed];
    }
    expect(turns).toBeGreaterThan(10);
  });

  it('stays on the words where there is no room next to them, as on a phone', () => {
    const { man, shots, run } = onDuty([WORDS]);
    run(60);
    expect(man.y).toBe(WORDS.y);
    expect(shots.length).toBeGreaterThan(12);
  });

  it('copes when the page changes size', () => {
    const { man, run } = onDuty();
    run(20);
    for (let i = 0; i < 600; i++) man.step(TICK, i % 90 < 45 ? [WORDS] : [WORDS, GROUND], null);
    man.step(TICK, [WORDS], null);
    for (let i = 0; i < 60; i++) man.step(TICK, [WORDS], null);
    // He may be in the middle of a hop.
    while (man.doing === 'jump') man.step(TICK, [WORDS], null);
    expect(man.y).toBe(WORDS.y);
    expect(man.x).toBeLessThanOrEqual(WORDS.right);
  });

  it('fires from his launcher, the way he faces', () => {
    const { shots, run } = onDuty();
    run(60);
    expect(shots.length).toBeGreaterThan(12);
    for (const { from, to, seconds, x, facing } of shots) {
      expect((from.x - x) * facing).toBeGreaterThan(0);
      expect((to.x - x) * facing).toBeGreaterThanOrEqual(0);
      expect(Math.abs(from.x - x)).toBeLessThan(70);
      expect(to.y).toBeLessThan(from.y);
      expect(seconds).toBeGreaterThan(0.7);
      expect(seconds).toBeLessThan(2.2);
    }
  });

  it('carries the launcher clear of his body, face and hat at any angle', () => {
    // Circles around him, as drawn: his body, his head and the brim of his hat.
    const body = [
      { x: 0, y: -33, r: 7.5 },
      { x: 0, y: -45, r: 7.5 },
      { x: 0, y: -65, r: 10.5 },
      { x: 11.5, y: -73, r: 1.4 },
    ];
    for (let lift = 0; lift <= Math.PI / 2; lift += 0.02) {
      for (const kick of [0, 0.5, 1]) {
        const { back, front } = launcherAt(lift, kick, 0);
        for (let along = 0; along <= 1; along += 0.05) {
          const x = back.x + (front.x - back.x) * along;
          const y = back.y + (front.y - back.y) * along;
          for (const part of body) {
            expect(Math.hypot(x - part.x, y - part.y)).toBeGreaterThan(part.r + BARREL_WIDTH / 2);
          }
        }
      }
    }
  });

  it('sends each rocket off exactly where the launcher points', () => {
    const { shots, run } = onDuty();
    run(90);
    for (const { from, to, seconds, x, facing } of shots) {
      const sky = createFireworks(steadyRandom(3));
      sky.resize(1280, 800);
      sky.shoot(from, to, seconds);
      const { vx, vy } = sky.rockets[0]!;
      const { front } = launcherAt(Math.atan2(-vy, vx * facing), 0, 1);
      const stoodAt = [WORDS.y, GROUND.y].map((y) => Math.abs(y + front.y - from.y));
      expect(from.x).toBeCloseTo(x + facing * front.x, 1);
      // Breathing moves it up and down a bit.
      expect(Math.min(...stoodAt)).toBeLessThan(2);
    }
  });

  it('has his scarf blown back by a shot, and by his own speed', () => {
    const { man, shots, run } = onDuty();
    const [calm, blown, running]: number[][] = [[], [], []];
    let fired = 0;
    for (let i = 0; i < 60 * 240; i++) {
      run(TICK);
      const { scarf, walking } = man.pose;
      expect(Math.abs(scarf)).toBeLessThan(3);
      if (shots.length > fired) {
        fired = shots.length;
        run(0.15);
        blown!.push(man.pose.scarf);
      } else if (man.doing === 'aim') calm!.push(scarf);
      else if (walking > 1.3) running!.push(scarf);
    }
    const average = (list: number[]) => list.reduce((sum, one) => sum + one, 0) / list.length;
    expect(average(blown!)).toBeGreaterThan(average(calm!) + 0.4);
    expect(average(running!)).toBeGreaterThan(average(calm!) + 0.2);
  });

  it('holds his fire while the number is up', () => {
    const { man, shots, run } = onDuty();
    man.greet();
    run(20, false);
    expect(shots).toHaveLength(0);
    run(12);
    expect(shots.length).toBeGreaterThan(0);
  });

  it('sends up rockets that go off where he aimed, and the others wait', () => {
    const fireworks = createFireworks(steadyRandom(5));
    fireworks.resize(1280, 800);
    fireworks.shoot({ x: 300, y: 700 }, { x: 980, y: 200 }, 1.5);
    while (fireworks.lights.length === 0) fireworks.step(TICK, true);
    expect(Math.hypot(fireworks.lights[0]!.x - 980, fireworks.lights[0]!.y - 200)).toBeLessThan(12);
    for (let i = 0; i < 60 * 15; i++) fireworks.step(TICK, true);
    expect(fireworks.rockets).toHaveLength(0);
    for (let i = 0; i < 60 * 4; i++) fireworks.step(TICK);
    expect(fireworks.rockets.length + fireworks.sparks.length).toBeGreaterThan(0);
  });

  describe('on letters that give way', () => {
    const letters = createLetters();
    letters.place(
      Array.from({ length: 25 }, (_, i) => ({
        left: 20 + i * 11,
        right: 31 + i * 11,
        top: -55 + (i % 3),
      })),
    );
    const { man, run } = onDuty([{ ...WORDS, ground: letters }], 9);
    const step = () => {
      run(TICK);
      letters.step(TICK);
    };

    it('keeps his feet on them, and they go down under his weight', () => {
      let [deepest, highest, together] = [0, 0, 0];
      let checked = 0;
      for (let i = 0; i < 60 * 120; i++) {
        step();
        deepest = Math.max(deepest, ...letters.offsets);
        highest = Math.min(highest, ...letters.offsets);
        if (man.doing !== 'look' || man.pose.walking > 0.02 || i % 5) continue;
        checked++;
        const under = letters.heightAt(man.x + 4.5) - man.y;
        if (Math.abs(under - man.pose.frontFoot) < 1.5) together++;
        expect(letters.heightAt(man.x)).toBeGreaterThan(-55);
      }
      expect(checked).toBeGreaterThan(50);
      expect(together / checked).toBeGreaterThan(0.95);
      // Deep when he lands, and up a little when he leaves.
      expect(deepest).toBeGreaterThan(6);
      expect(highest).toBeLessThan(-0.5);
    });

    it('lets them settle again once he is gone', () => {
      for (let i = 0; i < 180; i++) letters.step(TICK);
      for (const offset of letters.offsets) expect(Math.abs(offset)).toBeLessThan(0.05);
    });
  });

  it('finds the words, and the ground next to them if there is room', () => {
    const rect = (left: number, top: number, right: number, bottom: number) =>
      ({ left, top, right, bottom }) as DOMRect;
    const [words, links] = [[rect(40, 620, 340, 640)], [rect(40, 650, 200, 665)]];
    const wide = findFloors(rect(0, 400, 1300, 700), words, links, rect(40, 600, 1260, 700));
    expect(wide).toHaveLength(2);
    expect(wide[0]).toMatchObject({ left: 52, right: 328, y: -80 });
    expect(wide[1]!.left).toBeGreaterThan(340);
    expect(wide[1]!.right).toBeLessThan(1260);
    const phone = findFloors(rect(0, 400, 390, 700), words, links, rect(16, 600, 374, 700));
    expect(phone).toHaveLength(1);
  });
});
