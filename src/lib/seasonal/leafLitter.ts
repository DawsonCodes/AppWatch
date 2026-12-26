/**
 * The leaves that lie on top of a box on the page. They come down on it one by one (see
 * leaves.ts), the wind and the pointer blow them off again, and Dan does all kinds of things
 * with them: he rakes them together, jumps into the pile, and throws them into the air.
 *
 * Positions are relative to the box: x from its left edge, y down from its top edge, so
 * a leaf above the box has a negative y.
 */

import { mix } from './drawing.ts';
import { LEAF_KINDS, tintFor } from './leafShapes.ts';

export interface Leaf {
  kind: number;
  tint: number;
  /** Half of its width, in px, and how much of that there is already: some only show up later. */
  size: number;
  grown: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** How it is turned around its middle, tipped over to a side, and turned over: all in radians. */
  turn: number;
  tilt: number;
  flip: number;
  /** How fast it turns around and over while it falls. */
  turns: number;
  flips: number;
  /** Where it is in its swing from side to side, and how fast that goes. */
  phase: number;
  sway: number;
  /** From far away (0) to close (1). */
  depth: number;
  /** It comes to rest on what it falls on, instead of falling past behind it. */
  lands: boolean;
  /** In front of whoever is in the pile. */
  front: boolean;
  age: number;
  /** How it lies there in the end. */
  rest: { tilt: number; flip: number; up: number };
  /** Its place in a heap: from the left (-1) to the right, and from the ground (0) to the top. */
  spot: readonly [number, number] | null;
}

/** Leaves in one place, on top of each other. */
export interface Heap {
  x: number;
  leaves: Leaf[];
  /** How many leaves have had a place in it: every one of them gets another place. */
  taken: number;
  /** From its middle to its side, and how high it is. */
  wide: number;
  high: number;
  /** How far someone has pushed it in, from 0 to 1. */
  dent: number;
  /** How far it has been moved, in px. */
  gone: number;
  /** It is on the move, close together in front of a rake. */
  loose: boolean;
  /** For how long nobody has taken care of it. */
  age: number;
}

/** How the wind blows there, in px per second. */
type WindOn = (x: number, y: number) => readonly [x: number, y: number];

export interface Litter {
  readonly width: number;
  readonly lying: readonly Leaf[];
  readonly air: readonly Leaf[];
  /** Those that Dan has in his hands. */
  readonly held: readonly Leaf[];
  readonly pile: Heap | null;
  /** What is in front of the rake. */
  readonly bunch: Heap | null;
  /** Whether someone is in the pile, so that some of it is in front of him. He has to say so all the time. */
  dug: boolean;
  /** Follow the width of the box, its corner radius, and the free space above it. */
  fit(width: number, radius: number, room?: number): void;
  /** A falling leaf that moved from `fromY` to where it is. True if it stays there. */
  settle(leaf: Leaf, fromY: number): boolean;
  step(seconds: number, windOn?: WindOn): void;
  /** How many lie there between these two. */
  count(left: number, right: number): number;
  /** The rake is on the ground at `x`, and pulls everything that lies there along to this side. */
  rake(x: number, way: number): void;
  /** What has been raked together goes onto the pile at `x`. */
  heapUp(x: number): void;
  /** Whether that has got to the pile, or to where it will be. */
  reaches(x: number): boolean;
  /** Someone lands in the pile, or moves in it: that many of its leaves fly up, as a share. */
  splash(x: number, share: number, power: number): void;
  /** Throw some up that lie around there: `share` of them, at this speed. */
  kick(x: number, reach: number, vx: number, vy: number, share: number): void;
  /** Take up to `most` leaves from around there, hold them, and let go of them. */
  grab(x: number, reach: number, most: number): number;
  hold(x: number, y: number): void;
  toss(vx: number, vy: number): void;
  /** One more in the air, from there. */
  shed(x: number, y: number, vx: number, vy: number): void;
  /** Someone takes care of the pile. By itself it gets flat after a while. */
  tend(): void;
  clear(): void;
}

/** Leaves lie this far apart, on average, when there is no room for any more. */
const APART = 9.5;
/** So many of them are there from the start. */
const AT_FIRST = 0.62;
/** Narrower boxes have none. */
const MIN_WIDTH = 80;
/** How big a heap of one leaf would be, in px: to its side, and up. It grows as the root of that. */
const PILE = { wide: 7.1, high: 4.1 };
const BUNCH = { wide: 5.2, high: 4.4 };
/** How fast a thrown leaf slows down until it only flutters, per second. */
const DRAG = 2.4;
/** How fast it stops sliding once it is down. */
const FRICTION = 5;
/** Someone who hasn't moved what he holds for this long, or said that he is in the pile, is gone. */
const LEFT_S = 0.4;
/** He lifts the rake in between, so that takes longer. */
const RAKED_S = 4;
/** One that goes to another place in a heap is at full speed after this long. */
const SETS_OFF_S = 0.3;
/** A pile that nobody takes care of is gone after this long. */
const KEEPS_S = 75;
/** Under one that is raked away there is another one, this often. */
const TWINS = 0.92;
/** Wind above this many px per second takes some along. */
const LIFTS = 58;
const LIFTED_PER_S = 0.00042;
/** How far around the pointer it takes them along. */
const PUSHES = 17;

/** A new one. `late` goes from 0 to 1 over the fall. */
export function makeLeaf(late: number, random: () => number = Math.random): Leaf {
  const depth = random();
  const way = random() < 0.5 ? -1 : 1;
  const lies = 1.1 + 0.16 * random();
  return {
    kind: Math.floor(random() * LEAF_KINDS.length),
    tint: tintFor(late, random),
    size: 4.6 + depth * 2.7,
    grown: 1,
    ...{ x: 0, y: 0, vx: 0, vy: 0 },
    ...{ turn: random() * Math.PI * 2, tilt: 0, flip: random() * Math.PI * 2 },
    turns: (random() - 0.5) * 1.3,
    flips: (0.5 + random() * 2.1) * way,
    phase: random() * Math.PI * 2,
    sway: 1.5 + random() * 1.1,
    depth,
    lands: random() < 0.6,
    front: random() < 0.6,
    age: 0,
    rest: {
      tilt: (random() - 0.5) * 0.44,
      // Flat on the ground we look at it from the side. Some lie on their other side.
      flip: random() < 0.75 ? lies : Math.PI - lies,
      up: 1.6 + random() * 2.8,
    },
    spot: null,
  };
}

/**
 * It swings from side to side on its way down: it glides down to the middle, comes up a bit on
 * the other side, and hangs there for a moment. Thrown up, it has slowed down to that soon.
 */
export function flutter(
  leaf: Leaf,
  seconds: number,
  [windX, windY]: readonly [number, number] = [0, 0],
): void {
  const { depth, sway } = leaf;
  leaf.age += seconds;
  leaf.phase += sway * seconds;
  const [sin, cos] = [Math.sin(leaf.phase), Math.cos(leaf.phase)];
  const swing = 24 + 20 * depth;
  const carried = 0.6 + 0.5 * depth;
  const goalX = swing * cos + windX * carried;
  const goalY = 30 + 22 * depth - swing * 0.62 * 2 * sin * cos + windY * carried;
  const speed = Math.hypot(leaf.vx - goalX, leaf.vy - goalY);
  const slows = 1 - Math.exp(-DRAG * seconds);
  leaf.vx += (goalX - leaf.vx) * slows;
  leaf.vy += (goalY - leaf.vy) * slows;
  leaf.x += leaf.vx * seconds;
  leaf.y += leaf.vy * seconds;
  // It hangs from where it swings, and tumbles the more the faster it is.
  const tumbles = Math.min(4, speed / 70);
  leaf.tilt += (-0.75 * sin - leaf.tilt) * (1 - Math.exp(-5 * seconds));
  leaf.turn += leaf.turns * (1 + 1.6 * tumbles) * seconds;
  leaf.flip += leaf.flips * (1 + 1.2 * tumbles) * seconds;
}

/** The nearest angle to `from` that looks the same as `to`. */
const nearestTo = (from: number, to: number) =>
  to + Math.round((from - to) / (Math.PI * 2)) * Math.PI * 2;

/** How high a heap is there, as a share of its height: `at` goes from -1 to 1 across it. */
export function moundAt(at: number, dent = 0): number {
  if (Math.abs(at) >= 1) return 0;
  // Where someone is in it, it is pushed out to the sides.
  const hollow = Math.exp(-((at / 0.42) ** 2));
  const rim = Math.exp(-(((Math.abs(at) - 0.62) / 0.24) ** 2));
  return (1 - at * at) * (1 - 0.62 * dent * hollow + 0.34 * dent * rim);
}

/** Places that are spread evenly over a heap, one after another. */
function placeIn(index: number): readonly [number, number] {
  // Two steps that never repeat: the closest to even that a growing number of them can be.
  const [across, up] = [(0.5 + index * 0.7548776662) % 1, (0.5 + index * 0.5698402911) % 1];
  return [2 * Math.sin(Math.asin(2 * across - 1) / 3), up];
}

export function createLitter(
  /** How far into the fall it is, from 0 to 1. */
  late = 0.5,
  random: () => number = Math.random,
): Litter {
  let width = 0;
  let corner = 0;
  let room = Infinity;
  let lying: Leaf[] = [];
  let air: Leaf[] = [];
  let held: Leaf[] = [];
  let pile: Heap | null = null;
  let bunch: Heap | null = null;
  let hands = { x: 0, y: 0 };
  /** For how long nobody has had some in his hands, or been in the pile. */
  let idle = 0;
  let undug = Infinity;

  const between = (low: number, high: number) => low + random() * (high - low);
  const most = () => Math.floor(width / APART);
  /** What the ends of the box leave of it: a leaf doesn't lie on a round corner. */
  const ends = () => Math.min(width / 4, Math.max(6, corner * 0.8));

  const newHeap = (x: number, loose: boolean): Heap => ({
    ...{ x, leaves: [], taken: 0, wide: 0, high: 0 },
    ...{ dent: 0, gone: 0, loose, age: 0 },
  });

  function lieDown(leaf: Leaf): void {
    leaf.spot = null;
    leaf.vy = 0;
    lying.push(leaf);
  }

  function throwUp(leaf: Leaf, vx: number, vy: number): void {
    Object.assign(leaf, { vx, vy, spot: null, age: 0, lands: random() < 0.94 });
    // It starts wherever its swing is, but not all of them at the same time.
    leaf.phase += between(-1, 1);
    air.push(leaf);
  }

  function addTo(heap: Heap, leaf: Leaf): void {
    leaf.spot = placeIn(heap.taken++);
    leaf.age = 0;
    leaf.rest = { ...leaf.rest, tilt: between(-0.8, 0.8), flip: between(0.25, 1.05) };
    heap.leaves.push(leaf);
  }

  const inHeap = (heap: Heap | null, x: number) => heap && Math.abs(x - heap.x) < heap.wide;

  /** As many as there are by now, it is that big. */
  function shape(heap: Heap, seconds: number): void {
    const count = heap.leaves.reduce((sum, { grown }) => sum + grown, 0);
    const each = Math.sqrt(count) * Math.min(1, width / 420 + 0.24);
    const { wide, high } = heap.loose ? BUNCH : PILE;
    const goal = {
      wide: each * wide * (1 + 0.14 * heap.dent),
      high: Math.min(each * high, room - 5),
    };
    const soon = 1 - Math.exp(-7 * seconds);
    heap.wide += (goal.wide - heap.wide) * soon;
    heap.high += (goal.high - heap.high) * soon;
  }

  /** Every leaf goes to its place, some of them faster than others. */
  function stepHeap(heap: Heap, seconds: number, moved: number): void {
    shape(heap, seconds);
    heap.leaves.forEach((leaf, i) => {
      const [at, up] = leaf.spot!;
      // They tumble over each other while they are raked along.
      const rolls = moved === 0 ? 0 : Math.abs(Math.sin(heap.gone * 0.11 + i * 2.4));
      const x = heap.x + at * heap.wide;
      const y = -leaf.rest.up - up * moundAt(at, heap.dent) * heap.high - 3.2 * rolls;
      leaf.age += seconds;
      const starts = heap.loose ? 1 : Math.min(1, leaf.age / SETS_OFF_S);
      const quick = (5.5 + 5 * ((i * 0.618) % 1)) * starts;
      const soon = 1 - Math.exp(-quick * seconds);
      leaf.x += moved * 0.92;
      leaf.x += (x - leaf.x) * soon;
      leaf.y += (y - leaf.y) * soon;
      leaf.turn += moved * 0.05 * (i % 2 ? 1 : -1);
      leaf.tilt += (leaf.rest.tilt - 0.5 * at - leaf.tilt) * soon + moved * 0.025;
      leaf.flip += (nearestTo(leaf.flip, leaf.rest.flip) - leaf.flip) * soon;
      leaf.grown = Math.min(1, leaf.grown + 3.5 * seconds);
    });
  }

  /** Something small on the ground: it slides on a bit, and turns over until it is flat. */
  function stepLying(leaf: Leaf, seconds: number): void {
    const soon = 1 - Math.exp(-9 * seconds);
    leaf.vx *= Math.exp(-FRICTION * seconds);
    leaf.x += leaf.vx * seconds;
    leaf.turn += leaf.vx * 0.02 * seconds;
    leaf.y += (-leaf.rest.up - leaf.y) * soon;
    leaf.tilt += (leaf.rest.tilt - leaf.tilt) * soon;
    leaf.flip += (nearestTo(leaf.flip, leaf.rest.flip) - leaf.flip) * soon;
    leaf.grown = Math.min(1, leaf.grown + 3.5 * seconds);
  }

  /** Take those out of a list for which this is true. */
  function takeFrom(list: Leaf[], wanted: (leaf: Leaf) => boolean): [taken: Leaf[], left: Leaf[]] {
    const [taken, left]: [Leaf[], Leaf[]] = [[], []];
    for (const leaf of list) (wanted(leaf) ? taken : left).push(leaf);
    return [taken, left];
  }

  function takeFromHeap(heap: Heap, wanted: (leaf: Leaf) => boolean): Leaf[] {
    const [taken, left] = takeFrom(heap.leaves, wanted);
    heap.leaves = left;
    return taken;
  }

  /** The first ones have come down before anyone was looking. */
  function strew(): void {
    const { length } = lying;
    for (let i = length; i < most() * AT_FIRST; i++) {
      const leaf = makeLeaf(late, random);
      leaf.x = between(ends(), width - ends());
      Object.assign(leaf, { y: -leaf.rest.up, tilt: leaf.rest.tilt, flip: leaf.rest.flip });
      lying.push(leaf);
    }
  }

  function flatten(): void {
    if (!pile) return;
    for (const leaf of pile.leaves) {
      // They slide apart.
      leaf.vx = leaf.spot![0] * between(90, 330) + between(-60, 60);
      leaf.rest = { ...leaf.rest, tilt: between(-0.22, 0.22), flip: between(1.05, 1.25) };
      lieDown(leaf);
    }
    pile = null;
  }

  /** Those that are left fill the gaps, each of them from where it is. */
  function spreadOut(heap: Heap): void {
    const places = heap.leaves.map((_, i) => placeIn(i)).sort(([one], [other]) => one - other);
    const order = [...heap.leaves].sort((one, other) => one.spot![0] - other.spot![0]);
    order.forEach((leaf, i) => {
      leaf.spot = places[i]!;
    });
    heap.taken = heap.leaves.length;
  }

  function splash(x: number, share: number, power: number): void {
    if (!pile) return;
    const { x: middle, wide } = pile;
    const flying = takeFromHeap(pile, () => random() < share);
    for (const leaf of flying) {
      const aside = (leaf.x - x) / (wide || 1);
      const up = between(130, 330) * (1.15 - 0.55 * Math.min(1, Math.abs(aside)));
      throwUp(leaf, (aside * 170 + between(-70, 70)) * power, -up * power);
    }
    spreadOut(pile);
    if (Math.abs(x - middle) < wide) pile.dent = Math.min(1, pile.dent + power);
  }

  const litter: Litter = {
    get dug() {
      return undug < LEFT_S;
    },
    set dug(is) {
      undug = is ? 0 : Infinity;
    },
    get width() {
      return width;
    },
    get lying() {
      return lying;
    },
    get air() {
      return air;
    },
    get held() {
      return held;
    },
    get pile() {
      return pile;
    },
    get bunch() {
      return bunch;
    },
    fit(nextWidth, radius, nextRoom = Infinity) {
      corner = radius;
      room = nextRoom;
      const next = nextWidth < MIN_WIDTH ? 0 : nextWidth;
      if (next === width) return;
      const before = width;
      width = next;
      if (before > 0) {
        for (const leaf of [...lying, ...air]) leaf.x *= width / before;
        for (const heap of [pile, bunch]) if (heap) heap.x *= width / before;
      } else strew();
    },
    settle(leaf, fromY) {
      if (width === 0 || fromY >= 0 || leaf.x < ends() || leaf.x > width - ends()) return false;
      if (pile && inHeap(pile, leaf.x)) {
        const top = -moundAt((leaf.x - pile.x) / pile.wide, pile.dent) * pile.high;
        if (leaf.y < top) return false;
        addTo(pile, leaf);
        return true;
      }
      if (leaf.y < -leaf.rest.up || lying.length >= most()) return false;
      leaf.vx = leaf.vx * 0.8 - leaf.tilt * 18;
      lieDown(leaf);
      return true;
    },
    step(seconds, windOn = () => [0, 0]) {
      for (const leaf of [...air]) {
        const before = leaf.y;
        flutter(leaf, seconds, windOn(leaf.x, leaf.y));
        // On its way up it doesn't lie down on anything.
        if (leaf.vy > 0 && leaf.lands && litter.settle(leaf, before)) {
          air = air.filter((one) => one !== leaf);
        }
      }
      // They fall past everything else, behind the page.
      air = air.filter(({ y, x }) => y < 1600 && x > -300 && x < width + 300);

      const blown: Leaf[] = [];
      const tooMany = lying.length - most() * 1.15;
      lying.forEach((leaf, i) => {
        stepLying(leaf, seconds);
        const [wind] = windOn(leaf.x, leaf.y);
        const strong = Math.max(0, Math.abs(wind) - LIFTS);
        // It also takes the ones that there is no room for.
        const crowded = tooMany > 0 ? 0.0018 * tooMany : 0;
        if (random() < (strong * LIFTED_PER_S + crowded) * seconds * 10) {
          blown.push(leaf);
          throwUp(leaf, wind * between(0.5, 1), -between(40, 105));
          leaf.lands = tooMany <= 0 && i % 3 > 0;
        }
      });
      if (blown.length > 0) lying = lying.filter((leaf) => !blown.includes(leaf));
      // What slid off an end falls down there.
      const [off, on] = takeFrom(lying, ({ x }) => x < 2 || x > width - 2);
      lying = on;
      for (const leaf of off) throwUp(leaf, leaf.vx + (leaf.x < 9 ? -24 : 24), -12);

      if (pile) {
        pile.dent += (Number(litter.dug) * 0.7 - pile.dent) * (1 - Math.exp(-3 * seconds));
        stepHeap(pile, seconds, 0);
        pile.age += seconds;
        if (pile.leaves.length < 5 || (pile.age > KEEPS_S && !litter.dug)) flatten();
      }
      undug += seconds;
      if (bunch) {
        stepHeap(bunch, seconds, 0);
        bunch.age += seconds;
        if (bunch.age > RAKED_S) litter.heapUp(bunch.x);
      }
      idle += seconds;
      if (held.length > 0 && idle > LEFT_S) litter.toss(0, -40);
      held.forEach((leaf, i) => {
        // An armful of them.
        const [around, far] = [i * 2.4, 3 + 1.9 * Math.sqrt(i)];
        const soon = 1 - Math.exp(-(15 + (i % 5) * 2) * seconds);
        leaf.x += (hands.x + Math.cos(around) * far * 1.5 - leaf.x) * soon;
        leaf.y += (hands.y - 2 + Math.sin(around) * far * 0.8 - leaf.y) * soon;
        leaf.tilt += (leaf.rest.tilt * 3 - leaf.tilt) * soon;
        leaf.flip += (nearestTo(leaf.flip, 0.5 + 0.09 * i) - leaf.flip) * soon;
        leaf.grown = Math.min(1, leaf.grown + 4 * seconds);
      });
    },
    count: (left, right) => lying.filter(({ x }) => x > left && x < right).length,
    rake(x, way) {
      bunch ??= newHeap(x, true);
      bunch.age = 0;
      // It takes along what it has got to, and what was hidden under that.
      const reached = ({ x: at }: Leaf) => (at - x) * way < 5 && (at - x) * way > -26;
      const [taken, left] = takeFrom(lying, reached);
      lying = left;
      for (const leaf of taken) {
        addTo(bunch, leaf);
        if (random() < TWINS) {
          const twin = { ...makeLeaf(late, random), size: leaf.size, grown: 0 };
          Object.assign(twin, { x: leaf.x, y: -2, flip: leaf.flip });
          addTo(bunch, twin);
        }
      }
      const middle = x + way * bunch.wide * 0.8;
      const moved = (middle - bunch.x) * way > 0 ? middle - bunch.x : 0;
      if (moved === 0) return;
      bunch.x += moved;
      bunch.gone += Math.abs(moved);
      for (const [i, leaf] of bunch.leaves.entries()) {
        leaf.x += moved * 0.94;
        leaf.y -= Math.abs(moved) * 0.55 * Math.abs(Math.sin(bunch.gone * 0.13 + i * 2.4));
        leaf.turn += moved * 0.045 * (i % 2 ? 1 : -1);
        leaf.tilt += moved * 0.03;
      }
      // Now and then one gets away over the top.
      if (random() < Math.abs(moved) * 0.03 && bunch.leaves.length > 8) {
        throwUp(bunch.leaves.pop()!, way * between(20, 90), -between(60, 130));
      }
    },
    reaches: (x) => {
      if (!bunch) return false;
      return Math.abs(bunch.x - x) < (pile ? pile.wide : 0) + bunch.wide * 0.55;
    },
    heapUp(x) {
      if (!bunch) return;
      pile ??= newHeap(x, false);
      for (const leaf of bunch.leaves) addTo(pile, leaf);
      bunch = null;
    },
    splash,
    kick(x, reach, vx, vy, share) {
      const near = (leaf: Leaf) => Math.abs(leaf.x - x) < reach && random() < share;
      const [taken, left] = takeFrom(lying, near);
      lying = left;
      for (const leaf of taken) {
        throwUp(leaf, vx * between(0.5, 1.2) + between(-22, 22), vy * between(0.5, 1.15));
      }
    },
    grab(x, reach, amount) {
      const near = [...lying]
        .filter((leaf) => Math.abs(leaf.x - x) < reach)
        .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
        .slice(0, amount);
      lying = lying.filter((leaf) => !near.includes(leaf));
      if (pile && Math.abs(pile.x - x) < pile.wide + reach) {
        const top = [...pile.leaves].sort((a, b) => a.y - b.y).slice(0, amount - near.length);
        near.push(...takeFromHeap(pile, (leaf) => top.includes(leaf)));
      }
      idle = 0;
      for (const leaf of near) {
        leaf.spot = null;
        held.push(leaf);
        if (held.length >= amount || random() > TWINS) continue;
        const twin = { ...makeLeaf(late, random), size: leaf.size, grown: 0 };
        held.push(Object.assign(twin, { x: leaf.x, y: leaf.y }));
      }
      return held.length;
    },
    hold(x, y) {
      idle = 0;
      hands = { x, y };
    },
    toss(vx, vy) {
      for (const leaf of held) {
        throwUp(leaf, vx + between(-125, 125), vy * between(0.6, 1.1));
        leaf.front = random() < 0.5;
      }
      held = [];
    },
    shed(x, y, vx, vy) {
      const leaf = Object.assign(makeLeaf(late, random), { x, y });
      throwUp(leaf, vx, vy);
      leaf.front = true;
    },
    tend() {
      if (pile) pile.age = 0;
    },
    clear() {
      [lying, air, held, pile, bunch] = [[], [], [], null, null];
      width = 0;
      litter.dug = false;
    },
  };
  return litter;
}

/** Blow some of them away with the pointer, which moved by (dx, dy) in that many seconds. */
export function sweep(
  litter: Litter,
  x: number,
  y: number,
  dx: number,
  dy: number,
  seconds: number,
): void {
  const speed = Math.hypot(dx, dy) / Math.max(0.004, seconds);
  if (speed < 160) return;
  const [vx, vy] = [dx, dy].map((one) => (one / Math.hypot(dx, dy)) * Math.min(330, speed * 0.3));
  const up = -90 - Math.min(150, speed * 0.1) + Math.min(0, vy!);
  if (y > -PUSHES * 1.6 && y < PUSHES) litter.kick(x, PUSHES, vx!, up, 0.5);
  const { pile } = litter;
  if (!pile || Math.abs(x - pile.x) > pile.wide) return;
  const top = -moundAt((x - pile.x) / pile.wide, pile.dent) * pile.high;
  if (y > top - 6 && y < PUSHES) litter.splash(x, 0.035, mix(0.35, 0.8, Math.min(1, speed / 2400)));
}
