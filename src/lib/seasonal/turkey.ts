/**
 * The turkey of Thanksgiving. It lives on the same things as Dan (see danStage.ts): it struts
 * around, pecks, shows off its tail, and flutters from one card to another. When Dan runs after
 * it (see danChase.ts), it runs, hops over his head, or turns around and chases him. It can't
 * resist corn, though. Once it has its ribbon, it follows him everywhere.
 *
 * Positions are in px from the upper left corner of the page.
 */

import { BAG, CORN, drawBag } from './cornBag.ts';
import type { Doing, Floor } from './dan.ts';
import { during, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';
import { nearestPiece } from './ground.ts';
import { createSpring, ease } from './springs.ts';
import {
  drawTurkey,
  STRIDE,
  TURKEY_BEAK,
  TURKEY_HIGH,
  TURKEY_REACH,
  turkeyAtRest,
} from './turkeyLooks.ts';
import type { TurkeyPose } from './turkeyLooks.ts';
import { drawFeather, FEATHERS } from './turkeyTail.ts';

export type TurkeyDoing =
  /** Not on the page. */
  | 'away'
  /** Going somewhere, without any hurry. */
  | 'strut'
  | 'look'
  | 'peck'
  /** Its tail as wide as it gets, and a loud gobble. */
  | 'show'
  /** Away from Dan, or after him. */
  | 'run'
  | 'charge'
  /** In the air. */
  | 'flap'
  /** At the corn, or on its way there. */
  | 'eat'
  /** In his arms. */
  | 'held'
  /** Next to him, and sitting there. */
  | 'follow'
  | 'roost';

/** Where Dan is, and what he is up to. */
export interface Him extends Point {
  size: number;
  facing: number;
  doing: Doing;
  floor: Floor | null;
}

export interface TurkeyWorld {
  floors: readonly Floor[];
  view: { top: number; bottom: number };
  /** How fast the page is being scrolled, in px per second. */
  scrolling?: number;
  dan: Him | null;
}

/** What Dan knows about it, and does with it. */
export interface Bird extends Readonly<Point> {
  readonly size: number;
  readonly doing: TurkeyDoing;
  readonly facing: number;
  /** What it stands on, or is about to land on. */
  readonly floor: Floor | null;
  /** It has a ribbon. */
  readonly tame: boolean;
  /** So many grains of corn are left. */
  readonly corn: number;
  /** It has him by his trousers, right now. */
  readonly bites: boolean;
  /** He is after it, or not any more. */
  chase(on: boolean): void;
  /** He jumps at it. */
  dodge(): void;
  /** It has had enough of him: it runs after him for a while. */
  attack(seconds: number): void;
  /** A handful of corn flies from there to about here. */
  feed(from: Point, to: number, floor: Floor): void;
  /** And so does the bag, with the rest of it. */
  catchBag(from: Point, to: number, floor: Floor): void;
  /** It is in his hands there, or he lets it go. */
  hold(at: (Point & { size: number; facing: number }) | null): void;
  /** He puts a ribbon on it. They are friends now. */
  pardon(): void;
  /** They have a reason to be glad. */
  cheer(): void;
  draw(ctx: CanvasRenderingContext2D): void;
}

export interface Turkey extends Bird {
  readonly pose: Readonly<TurkeyPose>;
  /** Feathers or corn are flying or lying around. */
  readonly litters: boolean;
  /** All of that is in here. */
  readonly litterBox: { left: number; right: number; top: number; bottom: number } | null;
  /** How far it gets from where it stands. */
  readonly reach: typeof TURKEY_REACH;
  step(seconds: number, world: TurkeyWorld): void;
  /** Only what is lying and flying around. */
  drawLitter(ctx: CanvasRenderingContext2D): void;
  /** Whether that is on it, and what happens when someone presses it. */
  isAt(spot: Point): boolean;
  startle(): void;
}

interface Feather extends Point {
  vx: number;
  vy: number;
  angle: number;
  size: number;
  color: string;
  /** Where it is in its swing from side to side. */
  sways: number;
  age: number;
  lies: boolean;
}

interface Grain extends Point {
  vx: number;
  vy: number;
  /** What it falls on, by that thing's key. */
  key: unknown;
  lies: boolean;
  age: number;
}

/** The bag, by its middle. It turns until it lies on its side, and then some of it falls out. */
interface Sack extends Grain {
  size: number;
  /** Which way it flies, and since when it lies there. */
  way: number;
  lay: number;
}

/** How fast it is, in its units per second: strutting, after him or next to him, and away from him. */
const STRUTS = 25;
const CHARGES = 118;
const KEEPS_UP = 150;
const RUNS = [132, 205] as const;
const SPEEDS_UP = 620;
/** Running away, it doesn't let him get closer than this. */
const TOO_CLOSE = 46;
/** This close to an end of the floor there is nowhere left to run to. */
const CORNERED = 30;
/** How far it can fly, and how fast. */
const FLIES = 640;
const FLIGHT_S = 0.42;
const FLIGHT_PER_PX = 1 / 460;
const BEATS = 8;
/** How far above his hat it gets. */
const OVER_HIM = 104;
/** It stays this far from him once it has a ribbon. */
const BESIDE = 40;
/** So long is one peck, and that is when its beak is down. */
const PECK_S = 0.44;
const PECKS_AT = 0.2;
const GOBBLE_S = 0.8;
/** It stays away for this long after it got out of view. */
const GONE_S = 0.7;
const MOST_FEATHERS = 60;
/** So much of it is in a handful, and falls out of the bag. It lies there for that long. */
const GRAINS = 3;
const SPILLS = 6;
const LIES_S = 20;
const BAG_FLIES_S = 0.55;

export function createTurkey(random: () => number = Math.random): Turkey {
  const pose = turkeyAtRest();
  let [x, y, size] = [0, 0, 1];
  let doing: TurkeyDoing = 'away';
  let [since, lasts] = [0, 0];
  let world: TurkeyWorld = { floors: [], view: { top: 0, bottom: 0 }, dan: null };
  /** Which piece of the floor it is on, or about to be on, and where that was. */
  let under: unknown;
  let anchor: Point = { x: 0, y: 0 };
  let facing = 1;
  /** Towards us, for a moment. */
  let fronts = 0;
  let speed = 0;
  let goal = 0;
  /** For how long it has been out of view, and the page has been still. */
  let lost = 0;
  let settled = 0;
  let flight = { from: { x: 0, y: 0 }, to: 0, above: 0, time: 1 };
  let chased = false;
  /** It lets him come closer for a moment, and has done that this long ago. */
  let teases = 0;
  let sinceTease = 9;
  /** For how much longer it is after him, and how long ago it has pecked him. */
  let angry = 0;
  let pecked = 9;
  let bites = false;
  let tame = false;
  let gobbles = 0;
  let clock = 0;
  let nextBlink = 1;
  /** What hangs from its beak, and how fast that swings. */
  let swinging = 0;
  let before = { x: 0, speed: 0 };
  let feathers: Feather[] = [];
  let grains: Grain[] = [];
  let sack: Sack | null = null;
  /** For how long he has been somewhere else. */
  let apart = 0;
  let last: TurkeyDoing = 'look';

  const between = (low: number, high: number) => low + random() * (high - low);
  const springs = {
    yaw: createSpring(0, 15),
    walking: createSpring(0, 22),
    crouch: createSpring(0, 20),
    tuck: createSpring(0, 18),
    lean: createSpring(0, 18),
    neck: createSpring(0, 13),
    ahead: createSpring(0, 13),
    peck: createSpring(0, 34),
    fan: createSpring(0, 11),
    puff: createSpring(0, 11),
    wings: createSpring(0, 17),
    beak: createSpring(0, 30),
    eyes: createSpring(1, 20),
    cross: createSpring(0, 14),
    ribbon: createSpring(0, 10),
  };

  const floorNow = (): Floor | undefined =>
    world.floors.find(({ row }) => row.pieces.some(({ key }) => key === under));
  const within = (at: number, { left, right }: Floor) => Math.min(right, Math.max(left, at));
  const inView = (floor: Floor) =>
    floor.y - TURKEY_HIGH * floor.size >= world.view.top && floor.y <= world.view.bottom - 2;
  /** Whether Dan stands on that. */
  const hasHim = (floor: Floor) =>
    world.dan?.floor != null && keyOf(world.dan.floor) === keyOf(floor);
  const keyOf = (floor: Floor) => floor.row.pieces[0]?.key;

  function begin(next: TurkeyDoing, seconds = 0): void {
    if (doing !== 'flap') last = doing;
    doing = next;
    since = 0;
    lasts = seconds;
  }

  function standOn(floor: Floor): void {
    const piece = nearestPiece(floor.row.pieces, x);
    under = piece?.key;
    anchor = { x: piece?.left ?? 0, y: piece?.top ?? 0 };
  }

  /** Some of its feathers come off. */
  function shed(count: number, hard = 1): void {
    for (let i = 0; i < count && feathers.length < MOST_FEATHERS; i++) {
      const angle = between(-Math.PI, 0);
      const fast = between(40, 170) * hard * size;
      feathers.push({
        x: x + between(-9, 9) * size,
        y: y - between(12, 30) * size,
        vx: Math.cos(angle) * fast,
        vy: Math.sin(angle) * fast,
        angle: between(0, 6),
        size: between(6.5, 11) * size,
        color: FEATHERS[Math.floor(random() * FEATHERS.length)]!,
        ...{ sways: between(0, 6), age: 0, lies: false },
      });
    }
  }

  // ---------------------------------------------------------------- In the air

  function flutter(floor: Floor, at: number, above = 0): void {
    const to = within(at, floor);
    const far = Math.hypot(to - x, floor.y - y);
    flight = {
      from: { x, y },
      to,
      above: Math.max(above, 22 * size + 0.1 * far),
      time: FLIGHT_S + far * FLIGHT_PER_PX + above / 900,
    };
    if (Math.abs(to - x) > 4) facing = to < x ? -1 : 1;
    const piece = nearestPiece(floor.row.pieces, to);
    under = piece?.key;
    anchor = { x: piece?.left ?? 0, y: piece?.top ?? 0 };
    speed = 0;
    begin('flap');
  }

  function fly(seconds: number): void {
    const floor = floorNow();
    // That isn't there any more.
    if (!floor) return escape() ? undefined : leave();
    moveAlong(floor, true);
    size += (floor.size - size) * ease(5, seconds);
    const part = Math.min(1, since / flight.time);
    const { from, to, above } = flight;
    x = mix(from.x, to, part);
    const top = floor.row.heightAt(to);
    y = mix(from.y, top, part ** 1.35) - 4 * above * part * (1 - part);
    if (part < 1) return;
    y = top;
    floor.row.press(x, 5);
    if (random() < 0.5) shed(2, 0.5);
    speed = facing * 40;
    goal = x;
    begin('look', chased ? 0.05 : between(0.3, 0.9));
  }

  /** Somewhere else that it can get to, if there is anything. */
  function perch(
    good: (floor: Floor) => boolean = () => true,
  ): { floor: Floor; at: number } | null {
    const here = floorNow();
    const options = world.floors
      .filter((floor) => floor !== here && floor.right - floor.left > 50 && inView(floor))
      .filter(good)
      .map((floor) => {
        let at = within(x + between(-190, 190), floor);
        const him = hasHim(floor) ? world.dan! : null;
        // Not on his head.
        if (him && Math.abs(at - him.x) < 70 * size) {
          at = within(him.x + (at < him.x ? -90 : 90) * size, floor);
        }
        const far = Math.hypot(at - x, floor.y - y);
        return { floor, at, worth: him && !tame ? 0.05 : 1 / (1 + (far / 230) ** 2), far };
      })
      .filter(({ far }) => far < FLIES * size);
    let left = random() * options.reduce((sum, { worth }) => sum + worth, 0);
    return options.find(({ worth }) => (left -= worth) <= 0) ?? options.at(-1) ?? null;
  }

  function escape(good?: (floor: Floor) => boolean): boolean {
    const to = perch(good);
    if (to) flutter(to.floor, to.at);
    return to !== null;
  }

  /** Over his head, to where he has just come from. */
  function hopOver(floor: Floor): boolean {
    const him = world.dan;
    if (!him) return false;
    const way = him.x < x ? -1 : 1;
    const at = him.x + way * between(95, 170) * size;
    if (within(at, floor) !== at) return false;
    flutter(floor, at, OVER_HIM * him.size);
    return true;
  }

  // ---------------------------------------------------------------- Coming and going

  function leave(): void {
    begin('away');
    [lost, speed, angry, chased] = [0, 0, 0, false];
    grains = [];
    sack = null;
  }

  /** It comes down from above. */
  function enter(): void {
    const options = world.floors.filter(
      (floor) => floor.right - floor.left > 60 && inView(floor) && (tame || !hasHim(floor)),
    );
    const floor = options[Math.floor(random() * options.length)];
    if (!floor) return;
    const near = tame && hasHim(floor) ? world.dan! : null;
    const at = near
      ? near.x + (random() < 0.5 ? -70 : 70) * floor.size
      : between(floor.left + 10, floor.right - 10);
    const to = within(at, floor);
    size = floor.size;
    x = to + (random() < 0.5 ? -1 : 1) * between(130, 240);
    y = world.view.top - 12 * size;
    flutter(floor, to, 1);
  }

  /** What it stands on, or is about to, has moved with the page. */
  function moveAlong(floor: Floor, flies = false): void {
    const piece = floor.row.pieces.find(({ key }) => key === under);
    if (!piece) return;
    const by = piece.left - anchor.x;
    anchor = { x: piece.left, y: piece.top };
    if (by === 0) return;
    if (flies) flight.to += by;
    else [x, goal] = [x + by, goal + by];
  }

  // ---------------------------------------------------------------- What it does

  /** What next? */
  function decide(floor: Floor): void {
    if (angry > 0) return begin('charge');
    if (chased) return begin('run');
    if (hungryFor()) return begin('eat', 14);
    if (tame && world.dan) return keepCompany(floor);
    const ideas: [TurkeyDoing, number][] = [
      ['strut', 5],
      ['peck', 3.4],
      ['look', 1.6],
      ['show', 2.4],
      ['flap', 1],
    ];
    idle(floor, ideas);
  }

  function idle(floor: Floor, ideas: [TurkeyDoing, number][]): void {
    const open = ideas.filter(([idea]) => idea !== last || idea === 'strut');
    let left = random() * open.reduce((sum, [, weight]) => sum + weight, 0);
    const [idea] = open.find(([, weight]) => (left -= weight) <= 0) ?? open[0]!;
    if (idea === 'flap' && escape()) return;
    if (idea === 'peck') return begin('peck', PECK_S * Math.floor(between(2, 5)) + 0.3);
    if (idea === 'show') return showOff();
    if (idea === 'look') {
      if (random() < 0.5) facing = -facing;
      return begin('look', between(0.6, 1.8));
    }
    const far = between(30, 130) * size * (random() < 0.5 ? -1 : 1);
    goal = within(x + far, floor);
    if (Math.abs(goal - x) < 14 * size) goal = within(x - far, floor);
    begin('strut', 7);
  }

  function showOff(): void {
    begin('show', between(1.8, 3));
    gobbles = GOBBLE_S;
  }

  /** The closest grain, if it is allowed to look for one. */
  function hungryFor(): Grain | undefined {
    if (chased || angry > 0) return undefined;
    return grains
      .filter(({ lies, age }) => lies && age < LIES_S - 0.6)
      .sort((a, b) => away(a) - away(b))[0];
  }
  const away = (spot: Point) => Math.hypot(spot.x - x, spot.y - y);

  /** Close to Dan, and not in his way. */
  function keepCompany(floor: Floor): void {
    const dan = world.dan!;
    if (!hasHim(floor)) return begin('look', 0.4);
    const rests = ['sit', 'nap', 'read', 'stargaze'].includes(dan.doing);
    const far = Math.abs(dan.x - x);
    if (far > 1.7 * BESIDE * size) return begin('follow', 6);
    if (rests && random() < 0.7) {
      facing = dan.x < x ? -1 : 1;
      return begin('roost', between(3, 6));
    }
    idle(floor, [
      ['peck', 3],
      ['look', 3],
      ['show', 1.6],
      ['strut', far < 0.8 * BESIDE * size ? 6 : 1],
    ]);
  }

  /** Which way it is to run from him, and how fast. */
  function flee(floor: Floor): number {
    const dan = world.dan;
    const at = dan && hasHim(floor) ? dan : null;
    if (!chased) {
      begin('look', 0.5);
      return 0;
    }
    if (!at) {
      // From over here it watches him, and tells him what it thinks of that.
      facing = (dan?.x ?? 0) < x ? -1 : 1;
      if (gobbles <= 0 && since > 0.5 && random() < 0.012) gobbles = GOBBLE_S;
      return 0;
    }
    const way = at.x === x ? facing : Math.sign(x - at.x);
    const far = Math.abs(x - at.x) / size;
    const room = (way > 0 ? floor.right - x : x - floor.left) / size;
    facing = way;
    if (room < CORNERED && far < 2.6 * TOO_CLOSE) {
      if (random() < 0.42 && hopOver(floor)) return 0;
      if (escape((one) => !hasHim(one)) || hopOver(floor)) shed(3);
      return 0;
    }
    if (far < 0.62 * TOO_CLOSE) {
      if (!escape((one) => !hasHim(one))) hopOver(floor);
      shed(4);
      return 0;
    }
    // Come on, get me!
    if (teases <= 0 && sinceTease > 2.6 && far > 78 && far < 190 && room > 130) {
      if (random() < 0.045) {
        [teases, sinceTease] = [1.7, 0];
        gobbles = GOBBLE_S;
      }
    }
    if (teases > 0 && far > 50) {
      facing = far > 74 ? -way : way;
      return 0;
    }
    teases = 0;
    // The closer he is, the faster.
    const pace = mix(RUNS[1], RUNS[0], Math.min(1, Math.max(0, (far - TOO_CLOSE) / 90)));
    return way * pace * Math.min(1, room / 26) * Number(far < 230);
  }

  /** After him, with its beak ahead. */
  function charge(floor: Floor): number {
    const { dan } = world;
    if (angry <= 0 || !dan) {
      showOff();
      return 0;
    }
    if (!hasHim(floor)) {
      facing = dan.x < x ? -1 : 1;
      if (since > 0.6 && dan.floor && inView(dan.floor)) {
        flutter(dan.floor, dan.x - dan.facing * 80 * size);
      }
      return 0;
    }
    facing = dan.x < x ? -1 : 1;
    if (since < 0.9) return 0;
    const far = Math.abs(dan.x - x) / size - TURKEY_BEAK;
    if (far < 12 && pecked > 0.7) pecked = 0;
    return facing * CHARGES * Math.min(1, Math.max(0, far / 14));
  }

  /** To the next grain, and there it goes. */
  function eat(seconds: number, floor: Floor): number {
    const grain = hungryFor();
    if (!grain || since > lasts) {
      begin('look', 0.7);
      return 0;
    }
    if (!floor.row.pieces.some(({ key }) => key === grain.key)) {
      const there = world.floors.find(({ row }) => row.pieces.some(({ key }) => key === grain.key));
      if (!there || !inView(there)) grains = grains.filter((one) => one !== grain);
      else if (since > 0.35) flutter(there, grain.x - (grain.x < x ? -1 : 1) * 26 * size);
      return 0;
    }
    const way = grain.x < x ? -1 : 1;
    const off = grain.x - x - way * 17 * size;
    if (pecked < PECK_S || Math.abs(off) < 3 * size) {
      if (pecked >= PECK_S) {
        pecked = 0;
        facing = way;
      }
      if (pecked < PECKS_AT && pecked + seconds >= PECKS_AT) {
        grains = grains.filter((one) => one !== grain);
      }
      return 0;
    }
    // It may have to step back for that, and walks around to it when that is far.
    facing = Math.abs(off) > 16 * size ? Math.sign(off) : way;
    return Math.sign(off) * Math.min(62, 14 + Math.abs(off) / size);
  }

  /** Gives how fast it wants to go, in its units per second. */
  function act(seconds: number, floor: Floor): number {
    if (doing === 'run') return flee(floor);
    if (doing === 'charge') return charge(floor);
    if (doing === 'eat') return eat(seconds, floor);
    if (doing === 'strut' || doing === 'follow') {
      const dan = world.dan;
      if (doing === 'follow') {
        if (!dan || !hasHim(floor)) {
          begin('look', 0.3);
          return 0;
        }
        const side = x < dan.x ? -1 : 1;
        goal = within(dan.x + side * BESIDE * size, floor);
      }
      const off = goal - x;
      if (Math.abs(off) < 3 * size || since > lasts) {
        decide(floor);
        return 0;
      }
      facing = Math.sign(off);
      const pace =
        doing === 'follow' ? Math.min(KEEPS_UP, 24 + (1.7 * Math.abs(off)) / size) : STRUTS;
      return facing * Math.min(pace, 9 + (4 * Math.abs(off)) / size);
    }
    if (since > lasts) decide(floor);
    return 0;
  }

  function walk(seconds: number): void {
    const floor = floorNow();
    if (!floor) {
      if (!escape()) leave();
      return;
    }
    moveAlong(floor);
    size += (floor.size - size) * ease(9, seconds);
    lost = inView(floor) ? 0 : lost + seconds;
    if (lost > 0.45) return leave();
    // Something has changed its mind.
    const free = !['run', 'charge', 'flap', 'eat'].includes(doing);
    if (free && (angry > 0 || chased || (hungryFor() && doing !== 'show'))) decide(floor);
    if (tame && !chased && world.dan?.floor && !hasHim(floor)) {
      apart += seconds;
      const him = world.dan;
      const waits = him.floor!.big ? 1.2 : 0.8;
      if (apart > waits && free && inView(him.floor!)) {
        apart = 0;
        const side = him.x < x ? 1 : -1;
        return flutter(him.floor!, him.x + side * between(40, 64) * him.size);
      }
    } else apart = 0;
    const wanted = act(seconds, floor) * size;
    if ((doing as TurkeyDoing) === 'flap') return;
    const most = SPEEDS_UP * size * seconds;
    speed += Math.max(-most, Math.min(most, wanted - speed));
    const to = within(x + speed * seconds, floor);
    if (to !== x + speed * seconds) speed = 0;
    const moved = to - x;
    x = to;
    standOn(floor);
    y = floor.row.heightAt(x);
    floor.row.press(x, 0.3 + 0.004 * Math.abs(speed));
    const way = facing * Math.sign(moved) || 1;
    pose.stride +=
      (way * Math.abs(moved) * Math.PI * 2) / size / (STRIDE * Math.max(0.4, pose.walking));
  }

  // ---------------------------------------------------------------- How it looks

  function adjust(seconds: number): void {
    clock += seconds;
    pecked += seconds;
    gobbles = Math.max(0, gobbles - seconds);
    const flies = doing === 'flap';
    const held = doing === 'held';
    const fast = Math.abs(speed) / size;
    const flight01 = flies ? Math.min(1, since / flight.time) : 0;
    const pecks =
      doing === 'peck' && since < lasts - 0.3
        ? since % PECK_S
        : ['eat', 'charge'].includes(doing)
          ? pecked
          : 9;
    const down = during(pecks, 0, 0.15) - during(pecks, 0.24, PECK_S);
    const loud = gobbles > 0 ? Math.min(1, 5 * gobbles, 5 * (GOBBLE_S - gobbles)) : 0;
    const rattles = loud * Math.sin(clock * 58);
    // Held, it kicks for a while, and then it is quite comfortable there.
    const kicks = held ? 1 - during(since, 0.7, 1.5) : 0;
    const angers = doing === 'charge';
    const shows = doing === 'show' || angers;
    if (doing === 'show' && since > 0.2) fronts = 0.75;
    else if (doing === 'look' && since === 0) fronts = random() < 0.5 ? 0.6 : 0;
    else if (!['look', 'show'].includes(doing)) fronts = 0;

    const side = Math.PI / 2 - (Math.PI / 2) * (1 - fronts) * facing;
    pose.turn = Math.cos(springs.yaw.step(side, seconds));
    const goals = {
      walking: fast < 3 ? 0 : mix(0.62, 1.55, Math.min(1, Math.max(0, (fast - 20) / 150))),
      crouch: doing === 'roost' ? 1.55 : (doing === 'look' && since < 0.13 ? 0.9 : 0) + 0.2 * loud,
      tuck: Number(flies && flight01 > 0.06 && flight01 < 0.86) + 0.8 * Number(held),
      lean:
        (flies ? mix(-0.34, 0.12, flight01) : 0) +
        0.3 * down +
        0.1 * Math.min(1, fast / 140) -
        0.12 * Number(shows) -
        0.2 * Number(held),
      neck:
        doing === 'look' || doing === 'run'
          ? 0.9 * Number(fast < 20)
          : doing === 'roost'
            ? -1.7
            : shows
              ? -0.5
              : 0,
      ahead: Math.max(
        Math.min(1, Math.max(0, (fast - 55) / 60)),
        0.75 * loud,
        flies ? 0.5 : 0,
        angers ? 0.6 : 0,
      ),
      peck: down * (angers ? 0.35 : 1),
      fan: shows ? 1 : tame && doing === 'look' ? 0.35 : kicks * 0.5,
      puff: shows ? 1 : 0,
      wings: flies
        ? 1
        : held
          ? kicks
          : Math.max(0.36 * Number(fast > 90), 0.22 * loud, 0.3 * Number(angers)),
      beak: Math.max(loud * (0.7 + 0.3 * rattles), kicks * 0.7, angers && down > 0 ? 0.6 : 0),
      eyes:
        kicks > 0.2 || (chased && doing === 'run') || flies ? 1.25 : doing === 'roost' ? 0.55 : 1,
      cross: Number(angers || (doing === 'show' && angry > 0)),
      ribbon: Number(tame),
    };
    for (const name of Object.keys(goals) as (keyof typeof goals)[]) {
      pose[name] = springs[name].step(goals[name], seconds);
    }
    // Down is quicker than up, and slower when it is about to land.
    const rate = flies ? BEATS * (1 - 0.35 * flight01) : held ? 9 : 12;
    const beat = Math.sin(clock * rate * Math.PI * 2);
    const calm = flies || held ? 1 : 0.35;
    pose.beat = calm * (0.25 + 0.75 * beat) + (1 - calm) * 0.2;
    if (flies && flight01 > 0.8) pose.beat = mix(pose.beat, 0.7, (flight01 - 0.8) / 0.2);
    if (held) {
      pose.stride += 30 * kicks * seconds;
      pose.walking = Math.max(pose.walking, kicks);
    }
    // Its head stays where it is while its body moves on, and then catches up.
    const step = (((pose.stride / Math.PI) % 1) + 1) % 1;
    const stays = step < 0.7 ? 1 - (2 * step) / 0.7 : -1 + (2 * (step - 0.7)) / 0.3;
    pose.nod = 2.3 * stays * Math.min(1, pose.walking) * (1 - pose.ahead) + 0.9 * rattles;
    nextBlink -= seconds;
    if (nextBlink < 0) nextBlink = between(1.4, 4);
    pose.blink = Math.max(0, 1 - Math.abs(nextBlink - 0.08) / 0.08);
    if (doing === 'roost' && world.dan?.doing === 'nap') pose.blink = 1;
    if (seconds === 0) return;
    const now = (x - before.x) / size / seconds;
    const jerk = Math.max(-2600, Math.min(2600, (now - before.speed) / seconds));
    before = { x, speed: now };
    const push = -0.011 * jerk - 0.014 * now + 22 * rattles + 30 * down * pose.turn;
    swinging += (push - 170 * pose.swing - 7 * swinging) * seconds;
    pose.swing = Math.max(-1.1, Math.min(1.1, pose.swing + swinging * seconds));
  }

  /** Feathers sway down, and corn bounces. Both lie there for a while. */
  function stepLitter(seconds: number): void {
    const isUnder = (spot: Point, floor: Floor, before: number) => {
      const top = floor.row.heightAt(spot.x);
      return (
        spot.x > floor.left - 14 && spot.x < floor.right + 14 && before <= top && spot.y >= top
      );
    };
    for (const one of feathers) {
      one.age += seconds;
      if (one.lies) continue;
      one.sways += 3.4 * seconds;
      one.vx *= Math.exp(-3.2 * seconds);
      one.vy += (38 * size - one.vy) * ease(3.4, seconds);
      const sway = Math.cos(one.sways) * Math.min(1, 1.4 * one.age);
      const was = one.y;
      one.x += (one.vx + 26 * size * sway) * seconds;
      one.y += (one.vy - 9 * size * Math.abs(sway)) * seconds;
      one.angle += (1.7 * sway + one.vx * 0.05) * seconds;
      const floor = one.vy > 0 && world.floors.find((floor) => isUnder(one, floor, was));
      if (floor)
        Object.assign(one, {
          lies: true,
          y: floor.row.heightAt(one.x),
          age: Math.max(one.age, 1.6),
        });
    }
    feathers = feathers.filter(({ age, y: at }) => age < 4 && at < world.view.bottom + 80);
    for (const one of grains) {
      one.age += seconds;
      const floor = world.floors.find(({ row }) => row.pieces.some(({ key }) => key === one.key));
      if (!floor) {
        one.age = Infinity;
        continue;
      }
      one.x = within(one.x + one.vx * seconds, floor);
      const top = floor.row.heightAt(one.x);
      if (one.lies) {
        one.y = top;
        one.vx *= Math.exp(-9 * seconds);
        continue;
      }
      one.vy += 900 * size * seconds;
      one.y += one.vy * seconds;
      if (one.y < top) continue;
      one.y = top;
      one.lies = one.vy < 90 * size;
      one.vy *= -0.34;
      one.vx *= 0.5;
    }
    grains = grains.filter(({ age }) => age < LIES_S);
    if (sack) stepSack(seconds, sack);
  }

  const floorOf = (one: Grain) =>
    world.floors.find(({ row }) => row.pieces.some(({ key }) => key === one.key));

  function stepSack(seconds: number, one: Sack): void {
    one.age += seconds;
    const floor = floorOf(one);
    // It stays until all of its corn is gone, and a bit longer.
    if (grains.length === 0 && one.lies) one.age = Math.max(one.age, LIES_S - 1.5);
    if (!floor || one.age > LIES_S) {
      sack = null;
      return;
    }
    one.x = within(one.x + one.vx * seconds, floor);
    const top = floor.row.heightAt(one.x) - BAG.half * 0.94 * one.size;
    if (one.lies) {
      one.y = top;
      one.vx *= Math.exp(-7 * seconds);
      one.lay += seconds;
      return;
    }
    one.vy += 900 * one.size * seconds;
    one.y += one.vy * seconds;
    if (one.y < top) return;
    Object.assign(one, { y: top, lies: true, lay: 0, vx: one.vx * 0.35 });
    floor.row.press(one.x, 9);
    // Out of its open end.
    const from = { x: one.x + one.way * BAG.high * one.size, y: one.y };
    pour(from, SPILLS, () => between(4, 26) * one.way * one.size, floor);
  }

  /** Corn that flies from there, and comes down that far away from it. */
  function pour(from: Point, count: number, far: () => number, floor: Floor): void {
    for (let i = 0; i < count; i++) {
      const time = Math.max(0.12, (floor.y - from.y) / (190 * floor.size));
      const at = within(from.x + far(), floor);
      grains.push({
        ...{ x: from.x, y: from.y, vx: (at - from.x) / time },
        vy: (floor.y - from.y) / time - 450 * floor.size * time + between(-25, 25),
        key: nearestPiece(floor.row.pieces, at)?.key,
        ...{ lies: false, age: 0 },
      });
    }
  }

  return {
    pose,
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get size() {
      return size;
    },
    get doing() {
      return doing;
    },
    get facing() {
      return facing;
    },
    get floor() {
      return doing === 'away' || doing === 'held' ? null : (floorNow() ?? null);
    },
    get tame() {
      return tame;
    },
    get corn() {
      return grains.length;
    },
    get bites() {
      return bites;
    },
    reach: TURKEY_REACH,
    get litterBox() {
      const all = [...feathers, ...grains, ...(sack ? [sack] : [])];
      if (all.length === 0) return null;
      const room = 18 * Math.max(size, sack?.size ?? 0);
      const [xs, ys] = [all.map((one) => one.x), all.map((one) => one.y)];
      return {
        ...{ left: Math.min(...xs) - room, right: Math.max(...xs) + room },
        ...{ top: Math.min(...ys) - room, bottom: Math.max(...ys) + room },
      };
    },
    get litters() {
      return feathers.length + grains.length > 0 || sack !== null;
    },

    chase(on) {
      chased = on && doing !== 'away' && doing !== 'held';
      // That is not the time for it.
      if (chased)
        for (const one of [...grains, ...(sack ? [sack] : [])])
          one.age = Math.max(one.age, LIES_S - 0.5);
    },
    dodge() {
      const floor = floorNow();
      if (!floor || doing === 'flap' || doing === 'held') return;
      shed(11, 1.5);
      gobbles = GOBBLE_S;
      const way = (world.dan?.x ?? 0) < x ? 1 : -1;
      const at = x + way * between(85, 150) * size;
      if (random() < 0.4 && escape((one) => !hasHim(one))) return;
      if (within(at, floor) === at) flutter(floor, at, 34 * size);
      else if (!hopOver(floor)) escape();
    },
    attack(seconds) {
      if (doing === 'away' || doing === 'held') return;
      [angry, chased] = [seconds, false];
      gobbles = GOBBLE_S;
    },
    feed(from, to, floor) {
      pour(from, GRAINS, () => to - from.x + between(-9, 9) * floor.size, floor);
    },
    catchBag(from, to, floor) {
      const [time, large] = [BAG_FLIES_S, floor.size];
      const at = within(to, floor);
      const falls = floor.y - BAG.half * 0.94 * large - from.y;
      sack = {
        ...{ x: from.x, y: from.y, size: large, way: Math.sign(at - from.x) || 1 },
        ...{ vx: (at - from.x) / time, vy: falls / time - 450 * large * time },
        key: nearestPiece(floor.row.pieces, at)?.key,
        ...{ lies: false, age: 0, lay: 0 },
      };
    },
    hold(at) {
      if (at) {
        if (doing !== 'held') {
          begin('held');
          [chased, angry, speed] = [false, 0, 0];
          gobbles = GOBBLE_S;
          shed(6);
        }
        ({ x, y, size, facing } = at);
        return;
      }
      if (doing !== 'held') return;
      const floor = world.dan?.floor;
      if (!floor) return leave();
      x = within(x, floor);
      standOn(floor);
      y = floor.y;
      begin('look', 1.2);
    },
    pardon() {
      tame = true;
    },
    cheer() {
      if (['away', 'held', 'flap'].includes(doing)) return;
      showOff();
    },

    step(seconds, next) {
      world = next;
      since += seconds;
      bites = doing === 'charge' && pecked < PECKS_AT && pecked + seconds >= PECKS_AT;
      if (!world.dan) chased = false;
      settled = Math.abs(world.scrolling ?? 0) > 30 ? 0 : settled + seconds;
      stepLitter(seconds);
      teases = Math.max(0, teases - seconds);
      sinceTease += seconds;
      angry = Math.max(0, angry - seconds);
      if (doing === 'away') {
        if (since > GONE_S && settled > 0.35 && world.dan) enter();
        if (doing === 'away') return;
      }
      if (doing === 'flap') fly(seconds);
      else if (doing !== 'held') walk(seconds);
      adjust(seconds);
    },

    draw(ctx) {
      if (doing === 'away') return;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      drawTurkey(ctx, pose);
      ctx.restore();
    },

    drawLitter(ctx) {
      if (sack) {
        const { x: atX, y: atY, size: large, way, age, lies, lay } = sack;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, (LIES_S - age) * 1.4));
        ctx.translate(atX, atY);
        // Once around, and it settles down on its side.
        const turned = Math.PI / 2 + (lies ? 0.09 * Math.sin(lay * 22) * Math.exp(-7 * lay) : 0);
        ctx.rotate(way * (lies ? turned : mix(1.2, turned + Math.PI * 2, age / BAG_FLIES_S)));
        ctx.scale(large, large);
        drawBag(ctx, lies ? 0.6 : 1);
        ctx.restore();
      }
      for (const { x: atX, y: atY, vx, lies, age } of grains) {
        ctx.globalAlpha = Math.min(1, (LIES_S - age) * 2);
        ctx.fillStyle = CORN.shade;
        ctx.beginPath();
        const turned = lies ? 0 : age * 9 + vx;
        ctx.ellipse(atX, atY - 1.6 * size, 2.5 * size, 1.9 * size, turned, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = CORN.color;
        ctx.beginPath();
        ctx.ellipse(
          atX - 0.2 * size,
          atY - 1.9 * size,
          1.9 * size,
          1.3 * size,
          turned,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      for (const { x: atX, y: atY, angle, size: long, color, sways, lies, age } of feathers) {
        ctx.globalAlpha = Math.min(1, (4 - age) * 1.4);
        const thin = lies ? 0.42 : 0.55 + 0.45 * Math.sin(sways * 1.3);
        const at = { x: atX, y: lies ? atY - 0.14 * long : atY, size: long, thin };
        drawFeather(ctx, { ...at, angle: lies ? Math.PI / 2 : angle }, color);
      }
      ctx.globalAlpha = 1;
    },

    isAt(spot) {
      if (doing === 'away' || doing === 'held') return false;
      const [aside, up] = [Math.abs(spot.x - x) / size, (y - spot.y) / size];
      return aside < 19 && up > -4 && up < TURKEY_HIGH + 2;
    },
    startle() {
      const floor = floorNow();
      if (!floor || ['away', 'held', 'flap'].includes(doing)) return;
      shed(9, 1.4);
      gobbles = GOBBLE_S;
      const at = x + (random() < 0.5 ? -1 : 1) * between(10, 60) * size;
      flutter(floor, at, 40 * size);
    },
  };
}
