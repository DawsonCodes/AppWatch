import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Point } from '../src/lib/seasonal/fireworks.ts';
import type { Doing, Errand, Floor } from '../src/lib/seasonal/dan.ts';
import { inRows, wallsOf } from '../src/lib/seasonal/danStage.ts';
import type { Box } from '../src/lib/seasonal/danStage.ts';
import { OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import { GAMES } from '../src/lib/seasonal/danPlays.ts';
import { PRANKS } from '../src/lib/seasonal/danPranks.ts';
import { atRest, FEELS } from '../src/lib/seasonal/ground.ts';
import { cards, floorOf, home, IN_THE_AIR, onDuty, SIZE, steadyRandom, TICK } from './danWorld.ts';
import type { Shape } from './danWorld.ts';

describe('Dan', () => {
  it('leans on the word at first, with his launcher next to him, and then gets to work', () => {
    const { dan, shots, run } = onDuty();
    run(2);
    expect(dan.doing).toBe('lounge');
    expect(dan.x).toBeCloseTo(254);
    expect(dan.y).toBe(190);
    expect(dan.pose.fold).toBeGreaterThan(0.95);
    expect(dan.pose.apart).toBe(1);
    const done = new Set<Doing>();
    run(14, () => done.add(dan.doing));
    expect([...done]).toEqual(expect.arrayContaining(['takeup', 'wave', 'aim']));
    expect(shots.length).toBeGreaterThan(0);
  });

  it('just watches while the number is up', () => {
    const { dan, shots, world, run } = onDuty();
    const { findTarget } = world;
    world.findTarget = null;
    run(12);
    expect(dan.doing).toBe('lounge');
    expect(dan.pose.gaze).toBeGreaterThan(0.8);
    world.findTarget = findTarget;
    run(14);
    expect(shots.length).toBeGreaterThan(0);
  });

  describe('when there is something to tell', () => {
    const about = (at: Point, spot: Floor | null, more: Partial<Errand> = {}): Errand => ({
      ...{ at, seconds: 5, prompt: false, held: false, done: () => undefined, ...more },
      spot: spot && { floor: spot, left: spot.left, right: spot.right },
    });
    const onDutyFor = (seed: number, make: (floors: readonly Floor[]) => Errand) => {
      const all = onDuty(seed);
      const { world, run } = all;
      world.findTarget = null;
      world.quiet = true;
      run(6);
      let told = 0;
      const errand = make(world.floors);
      errand.done = () => {
        told++;
        world.errand = null;
      };
      world.errand = errand;
      return { ...all, errand, told: () => told };
    };

    it('goes there, points at it, and says it once', () => {
      for (const [seed, row, x] of [
        ...[[1, 2, 420] as const, [2, 3, 90] as const, [3, 2, 1200] as const],
        ...[[4, 1, 60] as const, [5, 3, 760] as const],
      ]) {
        const { dan, run, errand, told } = onDutyFor(seed, (floors) =>
          about({ x, y: floors[row]!.y + 40 }, floors[row]!),
        );
        let said = 0;
        run(40, () => {
          if (dan.telling !== errand) return;
          said += TICK;
          expect(dan.y).toBe(errand.spot!.floor.y);
          expect(Math.abs(dan.x - x)).toBeLessThan(110);
          expect(dan.facing).toBe(Math.sign(x - dan.x));
          if (said < 1) return;
          // His arm goes there, with one finger out.
          expect(dan.pose.finger).toBeGreaterThan(0.9);
          expect(dan.pose.holdAX * dan.facing).toBeGreaterThan(8);
          expect(dan.pose.holdAY).toBeGreaterThan(-48);
        });
        expect(told()).toBe(1);
        expect(said).toBeCloseTo(5, 0);
        expect(dan.telling).toBeNull();
      }
    });

    it('says it from wherever he is when it is out of view', () => {
      const { dan, run, errand, told } = onDutyFor(6, () => about({ x: 700, y: 2600 }, null));
      const floors = new Set<number>();
      run(25, () => dan.telling === errand && floors.add(dan.y));
      expect(told()).toBe(1);
      expect(floors.size).toBe(1);
    });

    it('drops what he plays with when it cannot wait', () => {
      const waited = (prompt: boolean) => {
        const { dan, world, run } = onDuty(8);
        world.findTarget = null;
        world.quiet = true;
        let time = 0;
        while (dan.doing !== 'read' && time++ < 60 * 900) run(TICK);
        world.errand = about({ x: dan.x + 100, y: 400 }, null, { prompt });
        for (time = 0; !dan.telling && time < 60 * 30; time++) run(TICK);
        return time / 60;
      };
      expect(waited(true)).toBeLessThan(1);
      expect(waited(false)).toBeGreaterThan(2);
    });

    it('goes on for as long as someone is about to press it', () => {
      const { dan, run, errand, told } = onDutyFor(9, (floors) =>
        about({ x: 500, y: 380 }, floors[2]!, { held: true }),
      );
      run(40);
      expect(dan.telling).toBe(errand);
      errand.held = false;
      run(1.5);
      expect(told()).toBe(1);
    });

    it('forgets about it when it is gone', () => {
      const { dan, world, run, errand } = onDutyFor(10, (floors) =>
        about({ x: 500, y: 380 }, floors[2]!),
      );
      let waited = 0;
      while (dan.telling !== errand && waited++ < 60 * 40) run(TICK);
      run(1);
      world.errand = null;
      run(0.1);
      expect(dan.telling).toBeNull();
      expect(dan.doing).not.toBe('point');
    });
  });

  it('only warms his hands and catches snow when it is cold', () => {
    const done = new Set<Doing>();
    for (const seed of [51, 52]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(300, () => done.add(dan.doing));
    }
    expect(done).not.toContain('warm');
    expect([...done]).toEqual(expect.arrayContaining(['read', 'magnify']));
  });

  it('never fires on a quiet day, and keeps the launcher on his back or puts it down', () => {
    const done = new Set<Doing>();
    let [away, total] = [0, 0];
    for (const seed of [21, 22, 23]) {
      const { dan, shots, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      run(10);
      run(290, () => {
        done.add(dan.doing);
        total++;
        if (dan.pose.sling > 0.95 || dan.pose.apart > 0.95) away++;
      });
      expect(shots).toEqual([]);
    }
    expect(done).not.toContain('aim');
    expect([...done]).toEqual(expect.arrayContaining(['climb', 'jump', 'walk', 'dance', 'wave']));
    expect(away / total).toBeGreaterThan(0.85);
  });

  describe('and the hat on the logo', () => {
    function withLogo(seed: number, floors = home()) {
      const guy = onDuty(seed, floors);
      const { world } = guy;
      world.findTarget = null;
      world.quiet = true;
      let puts = 0;
      const put = () => {
        puts++;
        world.crown = null;
      };
      world.crown = { x: 40, y: 20, size: 0.8, angle: -0.35, hat: OUTFITS.december, put };
      return { ...guy, puts: () => puts };
    }

    it('puts it on first thing, and only once', () => {
      for (let seed = 1; seed < 20; seed++) {
        const { dan, world, run, puts } = withLogo(seed);
        let waited = 0;
        while (puts() === 0 && waited++ < 60 * 40) run(TICK);
        expect(waited / 60).toBeLessThan(25);
        // Right below it.
        expect(Math.abs(dan.x - 40)).toBeLessThan(45);
        run(1);
        expect(dan.doing).toBe('dance');
        run(60);
        expect(puts()).toBe(1);
        expect(world.crown).toBeNull();
      }
    });

    it('tosses it from further away, as on an app page', () => {
      const name = floorOf(
        Array.from({ length: 6 }, (_, i): Shape => [122 + i * 18, 139 + i * 18, 170, 200]),
        FEELS.letters,
        3,
      );
      const { run, puts } = withLogo(3, [name, cards(0), cards(1)]);
      run(40);
      expect(puts()).toBe(1);
    });

    it('starts over when the page changes under him', () => {
      const { dan, world, run, puts } = withLogo(5);
      let waited = 0;
      while (dan.doing !== 'crown' && waited++ < 60 * 40) run(TICK);
      world.floors = [cards(2)];
      run(3);
      expect(puts()).toBe(0);
      world.floors = home();
      run(60);
      expect(puts()).toBe(1);
    });

    it('goes on without one when the logo is out of reach', () => {
      const { world, run, puts, dan } = withLogo(7);
      world.view = { top: 300, bottom: 1200 };
      const done = new Set<Doing>();
      run(60, () => done.add(dan.doing));
      expect(puts()).toBe(0);
      expect(done.size).toBeGreaterThan(6);
    });
  });

  it('does everything he can, in another order for everyone', () => {
    const days = [1, 22, 333, 4444].map((seed) => {
      const { dan, run } = onDuty(seed);
      const done: Doing[] = [];
      run(500, () => {
        if (dan.doing !== done.at(-1)) done.push(dan.doing);
      });
      return done;
    });
    // Everyone sees the most of him, and everything happens to someone.
    const most: Doing[] = [
      'aim',
      'fetch',
      'hang',
      'hoist',
      'jump',
      'look',
      'pick',
      'takeup',
      'walk',
    ];
    for (const done of days) {
      expect([...new Set(done)]).toEqual(expect.arrayContaining(most));
      expect(new Set(done).size).toBeGreaterThan(15);
    }
    const all: Doing[] = ['call', 'climb', 'dance', 'fly', 'putdown', 'slide', 'stumble', 'wave'];
    expect([...new Set(days.flat())]).toEqual(expect.arrayContaining(all));
    expect(new Set(days.map((done) => done.slice(0, 30).join())).size).toBe(days.length);
  }, 30_000);

  it('never goes long without firing', () => {
    for (const seed of [5, 66, 777]) {
      const { shots, run } = onDuty(seed);
      let [quiet, fired] = [0, 0];
      run(240, () => {
        quiet = shots.length > fired ? 0 : quiet + TICK;
        fired = shots.length;
        expect(quiet).toBeLessThan(35);
      });
      expect(shots.length).toBeGreaterThan(45);
    }
  });

  it('gets around on foot and by climbing, without a gap', () => {
    const { dan, world, run } = onDuty(3);
    const stoodOn = new Set<number>();
    run(TICK);
    let last = { x: dan.x, y: dan.y, doing: dan.doing };
    run(500, () => {
      expect(Math.abs(dan.x - last.x)).toBeLessThan(8);
      expect(Math.abs(dan.y - last.y)).toBeLessThan(28);
      // He pulls himself up from right where he hangs.
      if (dan.doing === 'hoist' && last.doing === 'hang') {
        expect(Math.abs(dan.y - last.y)).toBeLessThan(1);
      }
      if (!IN_THE_AIR.includes(dan.doing)) {
        const floor = world.floors.find(({ y }) => y === dan.y)!;
        stoodOn.add(floor.y);
        expect(dan.x).toBeGreaterThanOrEqual(floor.left);
        expect(dan.x).toBeLessThanOrEqual(floor.right);
      }
      last = { x: dan.x, y: dan.y, doing: dan.doing };
    });
    expect(stoodOn.size).toBe(5);
  });

  it('pushes everything he is on down, and it goes back up', () => {
    const { world, run } = onDuty(4);
    const deepest = new Map<Floor, number>();
    run(200, () => {
      for (const floor of world.floors) {
        const offsets = floor.row.pieces.map(({ give }) => give.offset);
        deepest.set(floor, Math.max(deepest.get(floor) ?? 0, ...offsets));
      }
    });
    expect(deepest.get(world.floors[0]!)).toBeGreaterThan(5);
    for (const depth of deepest.values()) {
      expect(depth).toBeGreaterThan(3);
      expect(depth).toBeLessThanOrEqual(9 * SIZE);
    }
    for (const { row } of world.floors) {
      for (let i = 0; i < 300; i++) row.step(TICK);
      for (const { give } of row.pieces) expect(give).toEqual(atRest());
    }
  });

  it('falls when what he stands on goes away, and lands on something else', () => {
    for (let seed = 1; seed < 12; seed++) {
      const { dan, world, run } = onDuty(seed);
      run(25);
      while (IN_THE_AIR.includes(dan.doing)) run(TICK);
      const from = dan.y;
      world.floors = world.floors.filter(({ y }) => Math.abs(y - from) > 15);
      run(TICK);
      if (from < 800) expect(dan.doing).toBe('fall');
      // Or off the page, and back in from the top.
      run(5);
      expect(dan.doing).not.toBe('fall');
      expect(dan.doing).not.toBe('away');
      expect(dan.pose.apart).toBeLessThanOrEqual(1);
    }
  });

  it('copes with someone who keeps changing the page', () => {
    const { dan, world, run } = onDuty(8);
    const all = home();
    for (let i = 0; i < 400; i++) {
      // The words and the search box are always there.
      world.floors = [all[0]!, all[1]!, ...[cards(0), cards(1), cards(2)].slice(0, i % 4)];
      run(0.2);
      // His bow is for one day only.
      const { bow, ...pose } = dan.pose;
      expect(bow).toBeNull();
      for (const value of Object.values(pose)) expect(Number.isFinite(value)).toBe(true);
      expect(dan.x).toBeGreaterThan(0);
      expect(dan.x).toBeLessThan(1400);
    }
    run(3);
    expect(dan.doing).not.toBe('away');
  });

  it('comes along when the page is scrolled', () => {
    const { dan, world, run } = onDuty(6, [...home(), cards(3), cards(4), cards(5), cards(6)]);
    run(10);
    for (const top of [700, 1000, 0, 900, 200]) {
      world.view = { top, bottom: top + 700 };
      run(4);
      while (IN_THE_AIR.includes(dan.doing)) run(TICK);
      expect(dan.y - 60).toBeGreaterThan(top);
      expect(dan.y).toBeLessThan(top + 700);
    }
  });

  it('is never out of view for long', () => {
    const floors = [...home(), cards(3), cards(4), cards(5), cards(6)];
    for (let seed = 1; seed < 9; seed++) {
      const { dan, world, run } = onDuty(seed, floors);
      run(8);
      let [gone, longest] = [0, 0];
      for (let i = 0; i < 25; i++) {
        const top = Math.round(steadyRandom(seed * 100 + i)() * 1100);
        world.view = { top, bottom: top + 700 };
        run(5, () => {
          const seen = dan.doing !== 'away' && dan.y > top + 20 && dan.y - 60 < top + 700;
          gone = seen ? 0 : gone + TICK;
          longest = Math.max(longest, gone);
        });
      }
      expect(longest).toBeLessThan(2.6);
    }
  });

  it('gets out of the way of the mouse', () => {
    const { dan, world, run } = onDuty(2);
    run(20);
    while (dan.doing !== 'look' || dan.hat.state !== 'on') run(TICK);
    const from = dan.x;
    world.pointer = { x: from + 4, y: dan.y - 40 };
    run(2);
    expect(Math.abs(dan.x - from)).toBeGreaterThan(25);
  });

  it('has his launcher in his hands, on his back, or left standing somewhere', () => {
    const [seen, climbed] = [{ down: 0, back: 0, hands: 0 }, new Set<Doing>()];
    for (const seed of [42, 43, 56, 67, 70]) {
      const { dan, run } = onDuty(seed);
      run(1);
      let last = dan.left && { x: dan.left.x, y: dan.left.y };
      run(300, () => {
        const { apart, sling, flash } = dan.pose;
        const { left } = dan;
        if (left) {
          seen.down++;
          climbed.add(dan.doing);
          // It never jumps from one place to another, and is next to him when he puts it down.
          const from = last ?? { x: dan.x + dan.facing * 20, y: dan.y };
          expect(Math.hypot(left.x - from.x, left.y - from.y)).toBeLessThan(16);
        } else if (last) expect(dan.doing).toBe('takeup');
        else if (sling > 0.95) seen.back++;
        else if (sling < 0.02) seen.hands++;
        if (flash === 1) expect(apart + sling).toBeLessThan(0.02);
        last = left && { x: left.x, y: left.y };
      });
    }
    for (const count of Object.values(seen)) expect(count).toBeGreaterThan(300);
    // He climbs without it, and whistles for it when he needs it.
    expect([...climbed]).toEqual(expect.arrayContaining(['climb', 'hoist', 'call']));
  });

  it('has his launcher come to him when what it stands on goes away', () => {
    const { dan, world, run } = onDuty(4);
    run(2);
    expect(dan.left).not.toBeNull();
    world.floors = [cards(0), cards(1)];
    let away = 0;
    run(8, () => {
      const { left } = dan;
      if (!left || dan.doing === 'fall') return;
      away = left.y < world.floors[0]!.y - 40 ? away + 1 : away;
    });
    expect(away).toBeGreaterThan(10);
    const { left } = dan;
    // What it stands on may give way a bit.
    if (left) expect(world.floors.some(({ y }) => Math.abs(y - left.y) < 10)).toBe(true);
  });

  it('flies up when there is no other way', () => {
    for (let seed = 1; seed < 12; seed++) {
      // A short page: the footer is far below the only row of cards.
      const { dan, world, run } = onDuty(seed, [cards(0)]);
      const footer = floorOf([[30, 150, 990, 1010]], FEELS.letters, 3, { size: 1.3 });
      const ground = floorOf([[300, 1300, 1004, 1010]], FEELS.solid, 1, { size: 1.3, flat: true });
      world.floors = [footer, ground];
      world.view.bottom = 1010;
      world.findTarget = null;
      world.quiet = true;
      run(12);
      expect(dan.y).toBeGreaterThan(900);
      world.floors = [cards(0), footer, ground];
      const done = new Set<Doing>();
      let waited = 0;
      while (dan.y !== 340 && waited++ < 60 * 90) run(TICK, () => done.add(dan.doing));
      expect(done).toContain('fly');
      expect(waited / 60).toBeLessThan(90);
    }
  });

  it('has a lot to do when there is nothing to do', () => {
    const done = new Set<Doing>();
    let flips = 0;
    for (const seed of [41, 42, 43, 44]) {
      const { dan, world, run } = onDuty(seed);
      world.findTarget = null;
      world.quiet = true;
      world.cold = true;
      run(300, () => {
        done.add(dan.doing);
        if (Math.abs(dan.pose.flip) > 3) flips++;
        // He sits down only where he stays.
        if (dan.pose.sit > 0.5) expect(IN_THE_AIR).not.toContain(dan.doing);
      });
    }
    // Kisses are for Valentine's Day, there is cake on a birthday, eggs and bunnies are for
    // Easter, pranks for April Fools' Day, leaves for the fall, spiders for Halloween and pies for
    // Thanksgiving. He is only tired at night, and he only shows off where he is big.
    const others = [
      ...([
        'kiss',
        'cheer',
        'eat',
        'dye',
        'nibble',
        'peekaboo',
        'haunt',
        'treat',
        'spider',
        'disguise',
        'yawn',
        'stargaze',
        'swing',
        'flex',
      ] as const),
      ...(['pie', 'football', 'gobble'] as const),
      ...(Object.keys(PRANKS) as Doing[]),
    ];
    const plays = (Object.keys(GAMES) as Doing[]).filter(
      (play) => !others.some((it) => it === play),
    );
    expect([...done]).toEqual(expect.arrayContaining([...plays, 'slide', 'fly']));
    for (const other of others) expect(done).not.toContain(other);
    expect(flips).toBeGreaterThan(0);
  });

  it('dozes off only when nobody is there, and wakes up when someone is', () => {
    const { dan, world, run } = onDuty(45);
    world.findTarget = null;
    world.quiet = true;
    world.pointer = { x: 1300, y: 800 };
    run(200, () => expect(dan.doing).not.toBe('nap'));
    world.pointer = null;
    let waited = 0;
    while (dan.doing !== 'nap' && waited++ < 60 * 900) run(TICK);
    run(3);
    expect(dan.doing).toBe('nap');
    expect(dan.pose.eyes).toBeLessThan(0.05);
    world.pointer = { x: 1300, y: 800 };
    run(0.4);
    expect(dan.doing).toBe('look');
    expect(dan.pose.eyes).toBeGreaterThan(1);
  });

  it('groups what is next to each other into floors, with sides to climb', () => {
    const box = (left: number, right: number, top: number): Box => ({
      ...{ key: `${left}`, left, right, top },
      bottom: top + 200,
    });
    const rows = inRows([
      box(330, 620, 101),
      box(20, 310, 100),
      box(20, 310, 320),
      box(700, 900, 100),
    ]);
    expect(rows.map((row) => row.map(({ left }) => left))).toEqual([[20, 330], [700], [20]]);
    expect(wallsOf(rows[0]!)).toEqual([
      { x: 20, side: -1, bottom: 300 },
      { x: 310, side: 1, bottom: 300 },
      { x: 330, side: -1, bottom: 301 },
      { x: 620, side: 1, bottom: 301 },
    ]);
    // The one that he stands on gives way a little. It is still in the middle of its row.
    const tabs = [0, 60, 120, 180].map((left) => box(left, left + 52, left === 60 ? 100.2 : 100));
    expect(inRows(tabs).map((row) => row.map(({ left }) => left))).toEqual([[0, 60, 120, 180]]);
  });

  it('has all of the page as his stage, also without a season', () => {
    const styles = ['base', 'components']
      .map((name) => readFileSync(new URL(`../src/styles/${name}.css`, import.meta.url), 'utf8'))
      .join('');
    const rule = (selector: string) => styles.split(`\n${selector} {`)[1]?.split('}')[0];
    // It fills the closest element around it with a position. Without any, that is the first screen.
    expect(rule('.dan-stage')).toMatch(/position: absolute;\s+inset: 0;/);
    expect(rule('.layout')).toContain('position: relative;');
  });
});
