import { describe, expect, it } from 'vitest';
import type { Doing, Floor } from '../src/lib/seasonal/dan.ts';
import { footOf, OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import { armOf, bobOf, HANGING, stepOf, strideLength } from '../src/lib/seasonal/danSteps.ts';
import { armsOf, cards, drawn, linesOf, onDuty, SIZE, TICK } from './danWorld.ts';

/** From a stroll to a run. */
const PACES = [0.2, 0.6, 1, 1.2, 1.45];
const STRIDE = Array.from({ length: 200 }, (_, i) => (i / 200) * 2 * Math.PI);

describe('How Dan walks', () => {
  it('goes forward exactly as fast as the foot he stands on goes back', () => {
    for (const pace of PACES) {
      const long = strideLength(pace);
      for (const stride of STRIDE) {
        const [now, next] = [stepOf(stride, pace), stepOf(stride + 0.01, pace)];
        if (!now.down || !next.down) continue;
        expect(now.raised).toBe(0);
        expect((now.forward - next.forward) / 0.01).toBeCloseTo(long, 5);
      }
    }
  });

  it('never moves a foot all at once', () => {
    for (const pace of PACES) {
      for (const stride of STRIDE) {
        const [now, next] = [stepOf(stride, pace), stepOf(stride + 0.01, pace)];
        expect(Math.abs(next.forward - now.forward)).toBeLessThan(0.45);
        expect(Math.abs(next.raised - now.raised)).toBeLessThan(0.25);
        expect(Math.abs(next.pitch - now.pitch)).toBeLessThan(0.03);
      }
    }
  });

  it('always has a foot on the ground when he walks, and at times none when he runs', () => {
    const inTheAir = (pace: number) =>
      STRIDE.filter((stride) => !stepOf(stride, pace).down && !stepOf(stride + Math.PI, pace).down);
    expect(inTheAir(1)).toHaveLength(0);
    expect(inTheAir(1.45).length).toBeGreaterThan(20);
  });

  it('puts his heel down first, and pushes off with his toes', () => {
    for (const pace of [0.6, 1]) {
      const landing = stepOf(Math.PI / 2 + 0.01, pace);
      const leaving = stepOf(Math.PI * 1.5 - 0.01, pace);
      expect(landing.down && leaving.down).toBe(true);
      expect(landing.pitch).toBeGreaterThan(0.15);
      expect(leaving.pitch).toBeLessThan(-0.2);
      expect(landing.forward).toBeGreaterThan(5);
      expect(leaving.forward).toBeLessThan(-5);
    }
  });

  it('swings each arm along with the leg on the other side', () => {
    for (const pace of [1, 1.45]) {
      let along = 0;
      for (const stride of STRIDE) {
        // The far arm goes by his stride, and the far leg is half a stride further.
        along += armOf(stride, pace).ahead * stepOf(stride + Math.PI, pace).forward;
      }
      expect(along).toBeLessThan(0);
    }
  });

  it('lets his arms hang when he stands or walks, and bends them when he runs', () => {
    const standing = armOf(0, 0);
    expect(Math.abs(standing.ahead)).toBeLessThan(2);
    expect(standing.down).toBeGreaterThan(HANGING * 0.97);
    const all = (pace: number) => STRIDE.map((stride) => armOf(stride, pace));
    const walking = all(1);
    for (const { ahead, down } of walking) {
      expect(Math.hypot(ahead, down)).toBeGreaterThan(HANGING * 0.95);
    }
    // They swing ahead of him and behind him.
    expect(Math.max(...walking.map(({ ahead }) => ahead))).toBeGreaterThan(8);
    expect(Math.min(...walking.map(({ ahead }) => ahead))).toBeLessThan(-8);
    for (const { ahead, down } of all(1.45)) {
      expect(Math.hypot(ahead, down)).toBeLessThan(HANGING * 0.85);
    }
  });

  it('has a leg on either side when he is turned to us, and one behind the other from the side', () => {
    const outfit = OUTFITS.everyday;
    const seen = { front: 0, side: 0 };
    for (const seed of [5, 6]) {
      const { dan, run } = onDuty(seed);
      run(90, () => {
        if (dan.doing === 'away') return;
        const legs = drawn(dan, outfit)
          .filter(({ color, solid }) => color === outfit.pants && solid === 1)
          .filter(({ points }) => points.length === 3);
        expect(legs).toHaveLength(2);
        const [back, front] = legs.map(({ points }) => points) as [number[][], number[][]];
        const apart = (at: number) => front[at]![0]! - back[at]![0]!;
        const turned = Math.abs(dan.pose.turn);
        if (turned < 0.3) {
          expect(apart(0)).toBeGreaterThan(4);
          seen.front++;
        } else if (turned > 0.99) {
          expect(Math.abs(apart(0))).toBeLessThan(1);
          seen.side++;
        }
        // Standing there, they don't get in each other's way.
        if (dan.doing === 'look' && turned < 0.3 && dan.pose.walking < 0.05) {
          expect(Math.min(apart(1), apart(2))).toBeGreaterThan(3);
        }
      });
    }
    expect(Math.min(seen.front, seen.side)).toBeGreaterThan(500);
  });

  it('is highest when his legs pass each other, and lowest just after a foot lands', () => {
    const height = STRIDE.map((stride) => bobOf(stride, 1));
    const highest = STRIDE[height.indexOf(Math.max(...height))]! % Math.PI;
    const lowest = STRIDE[height.indexOf(Math.min(...height))]! % Math.PI;
    expect(Math.min(highest, Math.PI - highest)).toBeLessThan(0.4);
    expect(Math.abs(lowest - Math.PI / 2)).toBeLessThan(0.4);
    expect(bobOf(1, 0)).toBeCloseTo(0);
  });

  it('keeps a foot where he put it, also when he starts, stops, and changes his pace', () => {
    const slid: number[] = [];
    let [went, total] = [0, 0];
    for (const seed of [3, 4]) {
      const { dan, run } = onDuty(seed);
      let last: { x: number; feet: ReturnType<typeof footOf>[] } | null = null;
      run(150, () => {
        const feet = [true, false].map((front) => footOf(dan.pose, front));
        const steady = Math.abs(dan.pose.turn) > 0.99;
        if (last && steady && dan.doing === 'walk') {
          went += Math.abs(dan.x - last.x) / SIZE;
          feet.forEach((foot, i) => {
            const before = last!.feet[i]!;
            if (foot.raised > 0.3 || before.raised > 0.3) return;
            slid.push(Math.abs(foot.x - before.x + (dan.x - last!.x) / SIZE));
          });
          total++;
        }
        last = { x: dan.x, feet };
      });
    }
    expect(total).toBeGreaterThan(1000);
    // They used to slide along for more than a third of the way.
    expect(slid.reduce((sum, one) => sum + one, 0)).toBeLessThan(went * 0.08);
  });

  it('has knees that bend forward, and legs that stay as long as they are', () => {
    const { pants } = OUTFITS.december;
    let bent = 0;
    for (const seed of [6, 7]) {
      const { dan, run } = onDuty(seed);
      run(60, () => {
        const { pose } = dan;
        if (dan.doing === 'away' || pose.sit > 0.01 || pose.perch > 0.01 || pose.flip !== 0) return;
        const legs = linesOf((ctx) => dan.draw(ctx, OUTFITS.december))
          .filter(({ color, points }) => color === pants && points.length === 3)
          .map(({ points }) => points as [number, number][]);
        expect(legs).toHaveLength(2);
        for (const [hip, knee, ankle] of legs as [number, number][][]) {
          const long =
            Math.hypot(knee![0] - hip![0], knee![1] - hip![1]) +
            Math.hypot(ankle![0] - knee![0], ankle![1] - knee![1]);
          expect(long).toBeLessThan(32);
          if (Math.abs(pose.turn) < 0.99) continue;
          // Ahead of the line from his hip to his ankle, the way he faces.
          const [dx, dy] = [ankle![0] - hip![0], ankle![1] - hip![1]];
          const ahead = ((knee![0] - hip![0]) * dy - (knee![1] - hip![1]) * dx) * pose.turn;
          expect(ahead).toBeGreaterThan(-0.01);
          bent++;
        }
      });
    }
    expect(bent).toBeGreaterThan(5000);
  });

  it('swings his arms back for a jump, and up when he takes off', () => {
    let [back, up] = [0, 0];
    for (const seed of [8, 9]) {
      const { dan, run } = onDuty(seed);
      run(200, () => {
        if (dan.doing !== 'jump') return;
        back = Math.min(back, dan.pose.fling);
        up = Math.max(up, dan.pose.fling);
      });
    }
    expect(back).toBeLessThan(-0.6);
    expect(up).toBeGreaterThan(0.6);
  });
});

describe('How Dan dances', () => {
  it('has both hands free for it, faces us, and moves all of him', () => {
    const [hips, hands] = [new Set<number>(), new Set<number>()];
    let dances = 0;
    for (let seed = 1; seed < 14; seed++) {
      const { dan, run } = onDuty(seed);
      let [before, since] = ['' as Doing, 0];
      run(90, () => {
        since = dan.doing === before ? since + TICK : 0;
        if (dan.doing === 'dance' && before !== 'dance') dances++;
        before = dan.doing;
        if (dan.doing !== 'dance' || since < 0.9) return;
        const { pose } = dan;
        expect(Math.max(pose.sling, pose.apart)).toBeGreaterThan(0.9);
        expect(Math.abs(pose.turn)).toBeLessThan(0.35);
        hips.add(Math.round(pose.hips));
        for (const [, , hand] of armsOf(drawn(dan))) hands.add(Math.round(hand![1]! / 10));
      });
    }
    expect(dances).toBeGreaterThan(2);
    expect(Math.min(...hips)).toBeLessThan(-1);
    expect(Math.max(...hips)).toBeGreaterThan(1);
    // From his hips to above his head.
    expect(Math.min(...hands)).toBeLessThanOrEqual(-7);
    expect(Math.max(...hands)).toBeGreaterThanOrEqual(-3);
  });
});

describe('Dan when the cards change places', () => {
  const loose = (floor: Floor): Floor => ({ ...floor, loose: true });
  /** Until he walks or looks around on what he is on. */
  function waitFor({ dan, world, run }: ReturnType<typeof onDuty>) {
    world.findTarget = null;
    world.quiet = true;
    run(3);
    for (let i = 0; i < 60 * 40 && !['walk', 'look'].includes(dan.doing); i++) run(TICK);
    expect(['walk', 'look']).toContain(dan.doing);
  }

  /** He stands on a card, and the cards start to move. */
  function shuffled(seed: number, after: Floor[]) {
    const guy = onDuty(seed, [loose(cards(0))]);
    waitFor(guy);
    const { dan, world, run } = guy;
    const from = { x: dan.x, y: dan.y };
    world.shuffling = true;
    run(TICK);
    const doing = dan.doing;
    let highest = dan.y;
    run(0.3, () => (highest = Math.min(highest, dan.y)));
    world.shuffling = false;
    world.floors = after;
    return { ...guy, from, doing, rose: from.y - highest };
  }

  it('hops off them, and lands on the new ones', () => {
    for (const seed of [1, 2, 3, 4]) {
      const after = loose(cards(0));
      const { dan, run, from, doing, rose } = shuffled(seed, [after]);
      expect(doing).toBe('jump');
      expect(rose).toBeGreaterThan(20);
      let waited = 0;
      while (dan.doing === 'jump' && waited++ < 60) run(TICK);
      expect(waited).toBeLessThan(50);
      expect(dan.doing).not.toBe('fall');
      expect(Math.abs(dan.y - after.y)).toBeLessThan(8);
      expect(Math.abs(dan.x - from.x)).toBeLessThan(60);
    }
  });

  it('falls when there is no card below him any more, instead of being pulled to one', () => {
    let fell = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const short = { ...loose(cards(0)), right: 60 };
      const { dan, run, from } = shuffled(seed, [short, cards(2)]);
      if (from.x < 200) continue;
      let last = dan.x;
      run(1, () => {
        expect(Math.abs(dan.x - last)).toBeLessThan(6);
        last = dan.x;
        if (dan.doing === 'fall') fell++;
      });
    }
    expect(fell).toBeGreaterThan(10);
  });

  it('stays where he is when something else than what he stands on moves', () => {
    const guy = onDuty(2, [cards(0)]);
    waitFor(guy);
    const { dan, world, run } = guy;
    const { doing } = dan;
    world.shuffling = true;
    run(TICK);
    expect(dan.doing).toBe(doing);
  });
});
