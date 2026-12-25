/**
 * Dan's launcher on the day that he has his bow (see dan.ts). With the quiver on
 * his back there is no room for it there, so it waits for him on the title of the
 * page. When he whistles it comes flying, he rides on it like on a surfboard, and
 * when he hops off it goes back up there by itself.
 */

import { BARREL } from './danLooks.ts';
import type { Point } from './fireworks.ts';

/** From its middle to either end. */
const HALF = BARREL / 2;
/** From its middle up to where his feet are when he stands on it. */
export const THICK = 5.6;
/** How far above the ground it stops for him to get on. */
export const HOVERS = 9;

export interface Home extends Point {
  size: number;
  /** It has come down there with some weight. */
  press(weight: number): void;
}

export interface Board {
  /** The middle of its lower end, like when he has put it down: see `drawLeft`. */
  readonly at: Readonly<
    Point & { size: number; turn: number; lean: number; power: number; clock: number }
  >;
  /** Which way its flames go. */
  readonly blows: Readonly<Point>;
  /** It is somewhere to be seen. */
  readonly out: boolean;
  /** It is next to him, for him to get on. */
  readonly ready: boolean;
  /** Come to him, to go that way: 1 is to the right. */
  come(way: number, him: Point, view: { top: number; bottom: number }): void;
  /** He stands on it with his feet there, and it points up by `pitch` ahead of him. */
  carry(feet: Point, pitch: number, size: number): void;
  /** Thanks, that's it. */
  leave(): void;
  /** `him` is where it has to wait for him to get on. */
  step(
    seconds: number,
    home: Home | null,
    him: Point & { size: number },
    view: { top: number; bottom: number },
  ): void;
}

const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);
const smooth = (part: number) => part * part * (3 - 2 * part);
/** This much closer to an angle, the short way around. */
function turned(from: number, to: number, part: number): number {
  const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
  return wrap(from + wrap(to - from) * part);
}
const FLAT = Math.PI / 2;

export function createBoard(): Board {
  const at = { x: 0, y: 0, size: 1, turn: 1, lean: 0, power: 0, clock: 0 };
  const blows = { x: 0, y: 1 };
  let state: 'waits' | 'comes' | 'hovers' | 'carries' | 'leaves' = 'waits';
  let out = false;
  /** Its middle, which it turns around. */
  let middle: Point = { x: 0, y: 0 };
  let way = 1;
  let trip = { from: middle, to: middle, since: 0, time: 1 };

  /** Everything follows from where its middle is, and how it is turned. */
  function place(next: Point, lean: number): void {
    middle = next;
    at.lean = lean;
    const [ahead, up] = [Math.sin(lean), Math.cos(lean)];
    at.x = middle.x - ahead * HALF * at.size;
    at.y = middle.y + up * HALF * at.size;
    [blows.x, blows.y] = [-ahead, up];
  }

  /** Along a curve that starts and ends in these directions. Gives how far it has got, from 0 to 1. */
  function fly(seconds: number, to: Point, first: Point, last: Point, lands: boolean): number {
    if (trip.since === 0) trip.to = to;
    trip.since += seconds;
    // Where it has to be may move on while it is on its way.
    trip.to = {
      x: trip.to.x + (to.x - trip.to.x) * ease(9, seconds),
      y: trip.to.y + (to.y - trip.to.y) * ease(9, seconds),
    };
    const part = Math.min(1, trip.since / trip.time);
    const done = smooth(part);
    const { from } = trip;
    const curve = (axis: 'x' | 'y') => {
      const [a, d] = [from[axis], trip.to[axis]];
      const [b, c] = [a + first[axis], d - last[axis]];
      const left = 1 - done;
      return {
        at: a * left ** 3 + 3 * b * done * left ** 2 + 3 * c * done ** 2 * left + d * done ** 3,
        speed: 3 * ((b - a) * left ** 2 + 2 * (c - b) * done * left + (d - c) * done ** 2),
      };
    };
    const [x, y] = [curve('x'), curve('y')];
    // It goes where its nose is, but comes down with its flames first.
    const heading = Math.atan2(x.speed, -y.speed);
    const upright = lands ? smooth(Math.min(1, Math.max(0, (done - 0.45) / 0.35))) : 0;
    const goal = heading * (1 - upright);
    place({ x: x.at, y: y.at }, turned(at.lean, goal, ease(lands ? 9 : 12, seconds)));
    return part;
  }

  return {
    at,
    blows,
    get out() {
      return out;
    },
    get ready() {
      return state === 'hovers';
    },
    come(next, him, view) {
      if (state !== 'waits' && state !== 'leaves') return;
      way = next;
      at.turn = next;
      // From just out of view, if it is further away than that.
      const from = {
        x: out ? middle.x : him.x - way * 160,
        y: out ? Math.max(view.top - 90, Math.min(view.bottom + 90, middle.y)) : view.top - 90,
      };
      place(from, out ? at.lean : 0);
      out = true;
      trip = { from, to: from, since: 0, time: 1 };
      state = 'comes';
    },

    carry(feet, pitch, size) {
      state = 'carries';
      at.size = size;
      const lean = way * (FLAT - pitch);
      const below = THICK * size;
      place(
        { x: feet.x + Math.sin(pitch) * way * below, y: feet.y + Math.cos(pitch) * below },
        lean,
      );
    },

    leave() {
      if (state === 'waits' || state === 'leaves') return;
      trip = { from: middle, to: middle, since: 0, time: 1 };
      state = 'leaves';
    },

    step(seconds, home, him, view) {
      at.clock += seconds;
      const strength = { waits: 0, comes: 0.9, hovers: 0.42, carries: 0.8, leaves: 0.9 }[state];
      at.power += (strength - at.power) * ease(state === 'waits' ? 16 : 7, seconds);
      if (at.power < 0.01) at.power = 0;
      if (state === 'waits') {
        out = home !== null;
        if (!home) return;
        at.size = home.size;
        // It rocks a little after it has come down.
        place({ x: home.x, y: home.y - HALF * home.size }, at.lean * (1 - ease(12, seconds)));
        home.press(0.35);
        return;
      }
      if (state === 'carries') return;
      const { size } = him;
      if (state !== 'leaves') at.size += (size - at.size) * ease(4, seconds);
      if (state === 'hovers') {
        const bob = Math.sin(at.clock * 5) * 1.2 * size;
        const lean = turned(at.lean, way * FLAT, ease(12, seconds));
        place({ x: him.x, y: him.y + bob }, lean);
        return;
      }
      if (state === 'comes') {
        // Straight up from where it stands, and to him from behind.
        const long = Math.hypot(him.x - trip.from.x, him.y - trip.from.y);
        const first = { x: 0, y: -Math.min(120, 40 + long * 0.2) * size };
        const last = { x: way * Math.min(260, 90 + long * 0.35) * size, y: 14 * size };
        if (trip.since === 0) trip.time = Math.min(2.1, 0.95 + long / 560);
        if (fly(seconds, him, first, last, false) === 1) state = 'hovers';
        return;
      }
      // Up and away, and down again where it belongs. Or just away, if that is too far.
      const to = home
        ? { x: home.x, y: home.y - HALF * home.size }
        : { x: trip.from.x + way * 160, y: view.top - 160 };
      const long = Math.hypot(to.x - trip.from.x, to.y - trip.from.y);
      const first = { x: way * Math.min(300, 110 + long * 0.3), y: -20 };
      const last = { x: 0, y: home ? Math.min(150, 70 + long * 0.2) : -60 };
      if (trip.since === 0) trip.time = Math.min(2.6, 1.25 + long / 520);
      at.size += ((home?.size ?? at.size) - at.size) * ease(3, seconds);
      if (fly(seconds, to, first, last, home !== null) < 1) return;
      state = 'waits';
      home?.press(6);
    },
  };
}
