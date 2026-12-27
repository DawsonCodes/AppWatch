/**
 * What Dan rides on (see dan.ts): his launcher on the day that he has his bow, as there
 * is no room for it on his back next to the quiver, a giant carrot at Easter, or a broom on
 * Halloween. It waits for him on the title of the page. When he whistles it comes flying, he
 * stands on it like on a surfboard, or sits on the broom, and when he hops off it goes back up
 * there by itself. The carrot and the broom can also be on his back: he swings it off for a
 * ride, and may sling it onto his back again after it.
 */

import { BROOM } from './danBroom.ts';
import { CARROT } from './danEggs.ts';
import { BARREL } from './danLooks.ts';
import { during, smooth } from './drawing.ts';
import type { Point } from './fireworks.ts';

/**
 * From its middle to either end, and up to where he stands or sits on it. A carrot is thinner
 * in front, so its tip is a bit up then. It `hovers` this far above the ground for him to get on.
 */
const SHAPES = {
  launcher: { half: BARREL / 2, thick: 5.6, tilt: 0, hovers: 9 },
  carrot: { half: CARROT / 2, thick: 6.5, tilt: 0.11, hovers: 9 },
  broom: { half: BROOM / 2, thick: 2, tilt: 0.05, hovers: 23 },
};
/** The tip of a carrot is this deep in the ground, and it takes so long to wiggle itself free. */
const DEEP = 11;
const PULLS_S = 0.45;

export type Ride = keyof typeof SHAPES;

export interface Home extends Point {
  size: number;
  /** It has come down there with some weight. */
  press(weight: number): void;
}

export interface Board {
  /** How far his feet are above its middle, or his seat, and how far that is above the ground at first. */
  readonly thick: number;
  readonly hovers: number;
  /** The middle of its lower end, like when he has put it down: see `drawLeft`. */
  readonly at: Readonly<
    Point & { size: number; turn: number; lean: number; power: number; clock: number }
  >;
  /** Which way its flames go. */
  readonly blows: Readonly<Point>;
  /** Where the ground is that its tip is in. We don't see what is below that. */
  readonly ground: number | null;
  /** It is somewhere to be seen. */
  readonly out: boolean;
  /** It is next to him, for him to get on. */
  readonly ready: boolean;
  /** Come to him, to go that way: 1 is to the right. */
  come(way: number, him: Point, view: { top: number; bottom: number }): void;
  /** He stands on it with his feet there, and it points up by `pitch` ahead of him. */
  carry(feet: Point, pitch: number, size: number): void;
  /** He takes it off his back, and holds it next to him, to go that way. */
  offer(way: number, him: Point & { size: number }): void;
  /** It stays where it is after the ride, for him to put it on his back. */
  stay(): void;
  /** It is on his back now. */
  wear(): void;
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
/** This much closer to an angle, the short way around. */
function turned(from: number, to: number, part: number): number {
  const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
  return wrap(from + wrap(to - from) * part);
}
const FLAT = Math.PI / 2;

export function createBoard(kind: Ride): Board {
  /** It goes into the ground with its tip first, and doesn't stand on its flames. */
  const digs = kind === 'carrot';
  const { half, thick, hovers, tilt: tipUp } = SHAPES[kind];
  const level = FLAT - tipUp;
  const at = { x: 0, y: 0, size: 1, turn: 1, lean: 0, power: 0, clock: 0 };
  const blows = { x: 0, y: 1 };
  let state: 'waits' | 'pulls' | 'comes' | 'hovers' | 'carries' | 'leaves' | 'worn' = 'waits';
  let out = false;
  /** How much it goes up and down in the air by now. */
  let bobs = 0;
  let ground: number | null = null;
  /** For how long it has been in the ground, or has tried to get out of it. */
  let stuck = 9;
  let crooked = 0;
  /** Its middle, which it turns around. */
  let middle: Point = { x: 0, y: 0 };
  let way = 1;
  let trip = { from: middle, to: middle, since: 0, time: 1 };

  /** Everything follows from where its middle is, and how it is turned. */
  function place(next: Point, lean: number): void {
    middle = next;
    at.lean = lean;
    const [ahead, up] = [Math.sin(lean), Math.cos(lean)];
    at.x = middle.x - ahead * half * at.size;
    at.y = middle.y + up * half * at.size;
    [blows.x, blows.y] = [-ahead, up];
  }

  /** In the ground, tilted by that much. */
  function plant({ x, y, size }: Home, tilt: number, deep = DEEP): void {
    at.size = size;
    const lean = Math.PI + tilt;
    const up = (half - deep) * size;
    place({ x: x - Math.sin(lean) * up, y: y + Math.cos(lean) * up }, lean);
    ground = y;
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
    // A carrot pops out of the ground, and dives into it.
    const done = !digs ? smooth(part) : lands ? part ** 1.6 : 1 - (1 - part) ** 1.7;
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
    // It goes where its nose is, but the launcher comes down with its flames first, and a
    // carrot has to turn over once it is out of the ground.
    const heading = Math.atan2(x.speed, -y.speed);
    const goal = digs
      ? turned(Math.PI, heading, lands ? 1 : during(done, 0.06, 0.34))
      : heading * (lands ? 1 - during(done, 0.45, 0.8) : 1);
    const quick = digs && lands ? 14 : lands ? 9 : 12;
    place({ x: x.at, y: y.at }, turned(at.lean, goal, ease(quick, seconds)));
    return part;
  }

  /** How high its nose is. */
  const noseAt = () => middle.y - Math.cos(at.lean) * half * at.size;

  /** While it turns around next to him, its ends stay out of the ground that he stands on. */
  function lift(him: Point & { size: number }, part = 1): void {
    const lowest = middle.y + Math.abs(Math.cos(at.lean)) * half * at.size;
    const deep = Math.max(0, lowest - (him.y + hovers * him.size));
    if (deep > 0) place({ x: middle.x, y: middle.y - deep * part }, at.lean);
  }

  return {
    thick,
    hovers,
    at,
    blows,
    get out() {
      return out;
    },
    get ground() {
      return ground;
    },
    get ready() {
      return state === 'hovers';
    },
    come(next, him, view) {
      if (state !== 'waits' && state !== 'leaves') return;
      const planted = digs && state === 'waits' && out;
      way = next;
      at.turn = next;
      // From just out of view, if it is further away than that.
      const from = {
        x: out ? middle.x : him.x - way * 160,
        y: out ? Math.max(view.top - 90, Math.min(view.bottom + 90, middle.y)) : view.top - 90,
      };
      state = planted && from.y === middle.y ? 'pulls' : 'comes';
      place(from, out ? at.lean : 0);
      out = true;
      trip = { from, to: from, since: 0, time: 1 };
      stuck = 0;
      if (state === 'comes') ground = null;
    },

    carry(feet, pitch, size) {
      state = 'carries';
      at.size = size;
      const lean = way * (level - pitch);
      const below = thick * size;
      place(
        { x: feet.x + Math.sin(pitch) * way * below, y: feet.y + Math.cos(pitch) * below },
        lean,
      );
    },

    offer(next, him) {
      state = 'hovers';
      way = at.turn = next;
      at.size = him.size;
      out = true;
      ground = null;
      bobs = 0;
      place(him, way * level);
    },

    stay() {
      state = 'hovers';
      bobs = 0;
    },

    wear() {
      state = 'worn';
      out = false;
      ground = null;
      at.power = 0;
    },

    leave() {
      if (state === 'waits' || state === 'leaves' || state === 'worn') return;
      trip = { from: middle, to: middle, since: 0, time: 1 };
      state = state === 'pulls' ? 'waits' : 'leaves';
    },

    step(seconds, home, him, view) {
      at.clock += seconds;
      if (state === 'worn') return;
      const strength = {
        waits: 0,
        pulls: 0.2,
        comes: 0.9,
        hovers: 0.42,
        carries: 0.8,
        leaves: 0.9,
      }[state];
      at.power += (strength - at.power) * ease(state === 'waits' ? 16 : 7, seconds);
      if (at.power < 0.01) at.power = 0;
      if (state === 'waits') {
        out = home !== null;
        if (!home) {
          [stuck, crooked] = [9, 0];
          return;
        }
        // It rocks a little after it has come down. A carrot wobbles for longer.
        stuck += seconds;
        crooked *= 1 - ease(12, seconds);
        if (digs) {
          plant(home, crooked + 0.2 * way * Math.exp(-3.6 * stuck) * Math.sin(stuck * 25));
        } else {
          at.size = home.size;
          place({ x: home.x, y: home.y - half * home.size }, crooked);
        }
        home.press(0.35);
        return;
      }
      if (state === 'pulls') {
        if (home && stuck < PULLS_S) {
          stuck += seconds;
          const part = Math.min(1, stuck / PULLS_S);
          plant(home, 0.15 * part * Math.sin(stuck * 44), DEEP * (1 - 0.35 * part ** 2));
          home.press(-1.2 * part);
          return;
        }
        trip = { from: middle, to: middle, since: 0, time: 1 };
        state = 'comes';
      }
      if (state === 'carries') return;
      const { size } = him;
      if (state !== 'leaves') at.size += (size - at.size) * ease(4, seconds);
      if (state === 'hovers') {
        bobs += (1 - bobs) * ease(5, seconds);
        const bob = Math.sin(at.clock * 5) * 1.2 * bobs * size;
        const lean = turned(at.lean, way * level, ease(12, seconds));
        place({ x: him.x, y: him.y + bob }, lean);
        lift(him);
        return;
      }
      if (state === 'comes') {
        // Straight up from where it stands, and to him from behind.
        const long = Math.hypot(him.x - trip.from.x, him.y - trip.from.y);
        const first = { x: 0, y: -Math.min(120, 40 + long * 0.2) * size };
        const last = { x: way * Math.min(260, 90 + long * 0.35) * size, y: 14 * size };
        if (trip.since === 0) trip.time = Math.min(2.1, 0.95 + long / 560);
        const part = fly(seconds, him, first, last, false);
        lift(him, during(part, 0.4, 0.62));
        if (part === 1) [state, bobs] = ['hovers', 0];
        if (ground !== null) ground = home && noseAt() > home.y ? home.y : null;
        return;
      }
      // Up and away, and down again where it belongs. Or just away, if that is too far.
      const to = home
        ? { x: home.x, y: home.y - (half - (digs ? DEEP : 0)) * home.size }
        : { x: trip.from.x + way * 160, y: view.top - 160 };
      const long = Math.hypot(to.x - trip.from.x, to.y - trip.from.y);
      const first = { x: way * Math.min(300, 110 + long * 0.3), y: -20 };
      const last = { x: 0, y: home ? Math.min(150, 70 + long * 0.2) : -60 };
      if (trip.since === 0) trip.time = Math.min(2.6, 1.25 + long / 520);
      at.size += ((home?.size ?? at.size) - at.size) * ease(3, seconds);
      const part = fly(seconds, to, first, last, home !== null);
      ground = digs && home && part > 0.75 ? home.y : null;
      if (part < 1) return;
      state = 'waits';
      stuck = 0;
      crooked = turned(0, at.lean - (digs ? Math.PI : 0), 1);
      home?.press(digs ? 8 : 6);
    },
  };
}
