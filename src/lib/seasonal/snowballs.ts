/**
 * Snowballs made from the snow on a ledge. Sweeping the pointer through
 * the snow rolls up a small ball that stays just ahead of it and grows. Balls
 * can be picked up, thrown and stacked: two make a snowman, a third gives them
 * a scarf, and a fourth is too much. A ball that gets too big bursts, too.
 *
 * Positions are relative to the box, like the pile's (y is negative above it).
 */

import { ARMS_OUT } from './danPlays.ts';
import type { Point } from './fireworks.ts';
import type { PileStyle, SnowPile } from './snowPile.ts';
import { COLUMN_PX } from './snowPile.ts';
import { drawHat, FLAT, LIES, OUTFITS } from './danLooks.ts';

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  /** The ball this one sits on, if it's part of a stack. */
  on: Ball | null;
  /** In the air: dropped, thrown, or over the side of the box. */
  falling: boolean;
  /** How far off center it came down on the ball below, in radians, and how long ago. */
  lean: number;
  seconds: number;
  /** How much it still rocks from side to side: 1 at first, down to 0. */
  rock: number;
  /** Where a snowman looks: -1 to 1 each way. */
  gazeX: number;
  gazeY: number;
  /** How far the wind lifts their scarf: -1 to 1, to the left or right. */
  flutter: number;
  /** Someone is rolling or carrying it, who decides where it goes (see dan.ts). */
  kept: boolean;
  /** On its way to where Dan threw it. */
  thrown: boolean;
  /** What has come off a snowman, and whether he was given a hat. */
  missing: Bit | null;
  hat: boolean;
  /** The side its tip hangs on: 1 is the right. */
  hatSide: number;
}

/** What can come off a snowman who is still standing. */
export type Bit = 'nose' | 'left eye' | 'right eye' | 'left arm' | 'right arm';
export const BITS: readonly Bit[] = ['nose', 'left eye', 'right eye', 'left arm', 'right arm'];

/** What it looks like: from where it is stuck in the snow to its tip. An eye is just a dot. */
export interface Shape {
  kind: 'nose' | 'eye' | 'arm';
  x: number;
  y: number;
  /** From there. */
  tipX: number;
  tipY: number;
  thick: number;
  /** The side of an arm that its little twig is on: -1 is up when it points right. */
  bend: number;
}

/** One that fell off. */
export interface Loose extends Shape {
  vx: number;
  vy: number;
  angle: number;
  /** How long it is now, and when it is seen from the side. */
  long: number;
  full: number;
  head: Ball;
  lying: boolean;
}

/** Where someone has lain down in the snow, and swept it aside with his arms and legs. */
export interface Angel {
  /** His feet, which way his head is (1 is right), and how big he is. */
  x: number;
  y: number;
  way: number;
  size: number;
  /** How far his arms have gone up and down, from 0 to 1. */
  up: number;
  down: number;
  /** How much of it there is, and how long since he made it. */
  deep: number;
  age: number;
}

/** What falls off a snowman who is knocked over. */
interface Part {
  kind: 'twig' | 'carrot' | 'scarf' | 'hat';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  /** 1 on a small snowman, more on a big one. */
  size: number;
  /** Seconds left before it is gone. */
  life: number;
  /** For a hat: the side its tip hangs on. */
  hangs?: number;
}

const MIN_R = 4.5;
/** A ball this big bursts. */
export const MAX_R = 20;
/** On boxes narrower than this, where there is less room above. */
const NARROW = 480;
export const NARROW_MAX_R = 14;
const MAX_BALLS = 10;
const MAX_STACK = 3;
/**
 * A stack's lowest ball is at least this big, and each next one this much
 * smaller, so a bigger base makes a bigger snowman.
 */
const BASE_R = 9.5;
const TAPER = 0.79;
const GRAVITY = 900;
/** Share of the swept snow that ends up in a ball; the rest flies off. */
const PACKED = 0.33;
/** Swept snow only starts a new ball this far from the edge of the others. */
const ELBOW_ROOM = 16;
/** A ball swallows one with less than this share of its size. */
const SWALLOW = 0.35;
const MAX_PUSH = 900;
const MAX_THROW = 800;
/** Landing or being thrown faster than this breaks a ball. */
const SPLAT_SPEED = 620;
/** A ball flying faster than this breaks on what it hits, and knocks it over. */
const KNOCK_SPEED = 260;
const WAVE_S = 1.8;
/** How long a snow angel stays. */
const ANGEL_STAYS_S = 50;
const BLINK_EVERY_S = 4.3;
/** Which way a snowman looks when the pointer is far away. */
const REST_GAZE = 0.55;
/** The wind, in px per second, that lifts a scarf as far as it goes. */
const SCARF_WIND = 90;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
/** Share of the way to go in one step, to get close within about 1 / `rate` seconds. */
const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

export interface Snowballs {
  readonly all: readonly Ball[];
  readonly holding: boolean;
  readonly parts: readonly Part[];
  /** The balls that aren't part of a snowman. */
  readonly strays: readonly Ball[];
  /** The heads of the snowmen. */
  readonly heads: readonly Ball[];
  readonly loose: Loose | null;
  readonly angel: Readonly<Angel> | null;
  /** The biggest ball that doesn't burst. */
  readonly largest: number;
  /** Start a ball for someone to roll, or null if there are too many already. */
  start(x: number): Ball | null;
  /** Roll a kept ball over the snow to `x`, or carry it to `y` too. */
  carry(ball: Ball, x: number, y?: number): void;
  /** Throw a kept ball. It bursts on whatever it hits. */
  hurl(ball: Ball, vx: number, vy: number): void;
  /** Let go of a kept ball: it drops, or stays where it is on the snow. */
  leave(ball: Ball): void;
  /** Make something of a snowman drop off, to the side `way` (-1 or 1). */
  lose(head: Ball, bit: Bit, way: number): void;
  /** Someone picks it up, and puts it back. */
  take(): void;
  mend(head: Ball): void;
  /** Someone lies in the snow, with his arms this far down (-1) or up (1). */
  imprint(at: Point, way: number, size: number, sweep: number): void;
  /** Roll `area` square px of swept-up snow into the pushed ball, or into a new one. */
  gather(x: number, direction: number, area: number): void;
  /** The pointer moved by (dx, dy) to (x, y): keep pushing a ball, or start to. */
  push(x: number, y: number, dx: number, dy: number): void;
  /** The ball that a pointer here could pick up; `slack` widens it for fingers. */
  under(x: number, y: number, slack?: number): Ball | null;
  grab(ball: Ball, x: number, y: number): void;
  drag(x: number, y: number, seconds: number): void;
  drop(): void;
  /** Make the snowmen wobble their heads. */
  nudge(): void;
  /**
   * Move everything; balls that pass `floor` or the sides are gone. The wind, in
   * px per second at each `x`, blows the scarves about.
   */
  step(
    seconds: number,
    bounds: { left: number; right: number; floor: number },
    windAt?: (x: number) => number,
  ): void;
  draw(ctx: CanvasRenderingContext2D, style: PileStyle): void;
  clear(): void;
}

/** How many balls are stacked up to and including this one. */
export function stackHeight(ball: Ball): number {
  return ball.on ? stackHeight(ball.on) + 1 : 1;
}

export function createSnowballs(pile: SnowPile): Snowballs {
  let balls: Ball[] = [];
  let held: Ball | null = null;
  let pushed: Ball | null = null;
  let parts: Part[] = [];
  let dropped: Loose | null = null;
  let angel: Angel | null = null;
  let pushWay = 1;
  /** Where the pointer is. */
  let hand = { x: 0, y: -1000 };
  /** Swept snow that isn't enough for a ball yet, and the way it was going. */
  let loose = 0;
  let looseWay = 0;

  const overBox = (ball: Ball) => ball.x >= 0 && ball.x <= pile.width;
  const above = (ball: Ball) => balls.find((other) => other.on === ball);
  const isResting = (ball: Ball) => ball !== held && !ball.kept && !ball.on && !ball.falling;
  /** Rolls freely: on the snow, with nothing on top. */
  const isFree = (ball: Ball) => isResting(ball) && !above(ball);
  /** Balls sink a little into the snow, instead of being buried by it. */
  const groundY = (ball: Ball) => {
    const depth = pile.heights[Math.round(ball.x / COLUMN_PX)] ?? 0;
    return -ball.r * 0.94 - depth + Math.min(depth * 0.45, ball.r * 0.6);
  };
  const seat = (ball: Ball, below: Ball) => (ball.r + below.r) * 0.84;

  /** Whatever goes through an angel wipes it out. */
  function trample(x: number): void {
    if (!angel || angel.age < 1) return;
    const along = ((x - angel.x) * angel.way) / angel.size;
    if (along > -10 && along < 95) angel.age = Math.max(angel.age, ANGEL_STAYS_S);
  }

  const maxR = () => (pile.width < NARROW ? NARROW_MAX_R : MAX_R);

  function grow(ball: Ball, area: number): void {
    ball.r = Math.max(ball.r, Math.min(maxR(), Math.sqrt(ball.r ** 2 + area / Math.PI)));
  }

  /** Roll swept snow into a ball; the bigger it is, the less sticks. */
  const pack = (ball: Ball, area: number) =>
    grow(ball, area * PACKED * Math.max(0, 1 - (0.8 * ball.r) / maxR()));

  /** Stop pushing; the ball rolls on a little. */
  function release(): void {
    if (pushed) pushed.vx = clamp(pushed.vx, 140);
    pushed = null;
  }

  /** Drop a snowman's face, arms and scarf. */
  function shed(head: Ball, body: Ball, vx: number): void {
    const { missing } = head;
    const kinds: Part['kind'][] = ['twig', 'carrot', 'twig'];
    if (body.on) kinds.push('scarf');
    if (head.hat) kinds.push('hat');
    if (dropped?.head === head) dropped = null;
    Object.assign(head, { hat: false, missing: null });
    kinds.forEach((kind, index) => {
      const side = kind === 'twig' ? index - 1 : 0;
      const from = kind === 'twig' ? body : head;
      if (kind === 'carrot' && missing === 'nose') return;
      if (kind === 'twig' && missing === (side < 0 ? 'left arm' : 'right arm')) return;
      parts.push({
        kind,
        x: from.x + side * (from.r + 3),
        y: from.y,
        vx: vx + side * 45 + (Math.random() - 0.5) * 50,
        vy: -90 - Math.random() * 70,
        angle: side * 0.6,
        spin: (Math.random() - 0.5) * 16,
        size: Math.max(1, head.r / 7),
        life: 1.3,
        hangs: head.hatSide,
      });
    });
  }

  /** Let everything on top of a ball come down. */
  function topple(below: Ball, vx = 0): void {
    const ball = above(below);
    if (!ball) return;
    if (!above(ball)) shed(ball, below, vx);
    topple(ball, vx * 1.3);
    Object.assign(ball, { on: null, falling: true, vx, vy: -50 });
  }

  /** Blow a ball apart; its snow goes back to the pile. */
  function burst(ball: Ball): void {
    topple(ball);
    pile.burst(ball.x, ball.y, ball.r, clamp(ball.vx * 0.5, 120));
    balls = balls.filter((other) => other !== ball);
    if (pushed === ball) pushed = null;
  }

  /** Blow up a whole snowman, from the head down. */
  function burstStack(head: Ball): void {
    if (head.on) shed(head, head.on, 0);
    for (let ball: Ball | null = head; ball; ball = ball.on) burst(ball);
  }

  function roll(ball: Ball, seconds: number): void {
    const before = ball.x;
    if (ball === pushed) {
      const behind = (hand.x - ball.x) * pushWay + ball.r + 2;
      const speed = pushWay * Math.min(MAX_PUSH, Math.max(0, behind) * 18);
      ball.vx += (speed - ball.vx) * ease(22, seconds);
    } else ball.vx *= Math.exp(-2.2 * seconds);
    if (Math.abs(ball.vx) < 3) ball.vx = 0;
    if (above(ball)) ball.vx = 0;
    ball.x += ball.vx * seconds;
    ball.angle += (ball.x - before) / ball.r;
    if (ball.vx !== 0) pack(ball, pile.take(ball.x, ball.r, ease(9, seconds)));
    ball.y += (groundY(ball) - ball.y) * ease(16, seconds);
    if (overBox(ball)) return;
    topple(ball, ball.vx);
    if (ball === pushed) release();
    Object.assign(ball, { falling: true, vy: 0 });
  }

  function fall(ball: Ball, seconds: number): void {
    const before = ball.y;
    ball.vy += GRAVITY * seconds;
    ball.x += ball.vx * seconds;
    ball.y += ball.vy * seconds;
    ball.angle += (ball.vx / ball.r / 2) * seconds;
    const speed = Math.hypot(ball.vx, ball.vy);
    const target = balls.find((other) => other !== ball && other !== held && touches(ball, other));
    if (target) {
      if (landsOn(ball, target) && stackHeight(target) >= MAX_STACK) {
        burstStack(target);
        return burst(ball);
      }
      if (Math.abs(ball.vx) > KNOCK_SPEED || speed > SPLAT_SPEED || ball.thrown) {
        // A thrown one takes a ball that just lies there with it.
        if (ball.thrown && isFree(target)) burst(target);
        const vx = clamp(ball.vx * 0.35, 150);
        topple(target, vx);
        if (target.on && !above(target)) shed(target, target.on, vx);
        if (target.on) Object.assign(target, { on: null, falling: true, vx, vy: -50 });
        return burst(ball);
      }
      if (landsOn(ball, target)) {
        const lean = Math.atan2(ball.x - target.x, target.y - ball.y);
        Object.assign(ball, {
          on: target,
          falling: false,
          vx: 0,
          vy: 0,
          lean,
          seconds: 0,
          rock: 1,
        });
        if (pushed === target) release();
        return;
      }
    }
    const ground = groundY(ball);
    if (!overBox(ball) || ball.y < ground || before > ground + ball.r) return;
    if (speed > SPLAT_SPEED || ball.thrown) return burst(ball);
    ball.y = ground;
    if (ball.vy > 120) ball.vy *= -0.25;
    else Object.assign(ball, { falling: false, vy: 0 });
  }

  /** Put a new little ball down. */
  function make(x: number, more: Partial<Ball>): Ball {
    return {
      x,
      y: -MIN_R,
      vx: 0,
      vy: 0,
      r: MIN_R,
      angle: Math.random() * 6,
      on: null,
      falling: false,
      lean: 0,
      seconds: 0,
      rock: 0,
      gazeX: 0,
      gazeY: 0,
      flutter: 0,
      kept: false,
      thrown: false,
      missing: null,
      hat: false,
      hatSide: 1,
      ...more,
    };
  }

  function dropLoose(seconds: number): void {
    if (!dropped) return;
    if (!balls.includes(dropped.head)) {
      dropped = null;
      return;
    }
    const bit = dropped;
    if (!bit.lying) {
      bit.vy += GRAVITY * 0.6 * seconds;
      bit.x = Math.max(4, Math.min(pile.width - 4, bit.x + bit.vx * seconds));
      bit.y += bit.vy * seconds;
      bit.angle += bit.vx * 0.12 * seconds;
    } else {
      // It comes to rest flat on the snow.
      const flat = Math.round(bit.angle / Math.PI) * Math.PI;
      bit.angle += (flat - bit.angle) * ease(14, seconds);
    }
    bit.long += (bit.full - bit.long) * ease(12, seconds);
    bit.tipX = Math.cos(bit.angle) * bit.long;
    bit.tipY = Math.sin(bit.angle) * bit.long;
    const depth = pile.heights[Math.round(bit.x / COLUMN_PX)] ?? 0;
    const ground = -depth - Math.max(1, bit.thick);
    if (bit.y >= ground || bit.lying) Object.assign(bit, { y: ground, lying: true });
  }

  const touches = (a: Ball, b: Ball) => Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.92;

  /** Whether a ball comes down on top of `below`. */
  function landsOn(ball: Ball, below: Ball): boolean {
    if (below.falling || above(below) || ball.vy < 0) return false;
    return Math.abs(ball.x - below.x) < below.r && below.y - ball.y > below.r * 0.4;
  }

  /** Keep a stacked ball in its place; it rocks a little after it was put there. */
  function sit(ball: Ball, below: Ball, seconds: number): void {
    ball.seconds += seconds;
    ball.r += (below.r * TAPER - ball.r) * ease(6, seconds);
    ball.rock *= Math.exp(-3 * seconds);
    if (ball.rock < 0.01) ball.rock = 0;
    // The logarithm turns what is left of the rocking back into time.
    const lean = ball.rock && ball.lean * ball.rock * Math.cos(-4 * Math.log(ball.rock));
    ball.x = below.x + Math.sin(lean) * seat(ball, below);
    ball.y = below.y - Math.cos(lean) * seat(ball, below);
    ball.angle *= Math.exp(-6 * seconds);
    const away = Math.hypot(hand.x - ball.x, hand.y - ball.y) || 1;
    // Look at nothing in particular once the pointer is far away.
    const interest = Math.min(1, away / 40) * Math.max(0, 1 - Math.max(0, away - 250) / 250);
    const lookX = ((hand.x - ball.x) / away) * interest + REST_GAZE * (1 - interest);
    ball.gazeX += (lookX - ball.gazeX) * ease(7, seconds);
    ball.gazeY += (((hand.y - ball.y) / away) * interest - ball.gazeY) * ease(7, seconds);
  }

  /** Two balls that roll into each other: the bigger swallows a tiny one, or they bump. */
  function meet(a: Ball, b: Ball): void {
    const apart = b.x - a.x;
    const overlap = (a.r + b.r) * 0.96 - Math.abs(apart);
    if (overlap <= 0) return;
    const side = Math.sign(apart) || 1;
    const [big, small] = a.r >= b.r ? [a, b] : [b, a];
    if (isFree(big) && isFree(small) && small.r ** 2 < big.r ** 2 * SWALLOW) {
      grow(big, small.r ** 2 * Math.PI);
      pile.scatter(small.x, small.y, clamp(big.vx, 80), 4);
      balls = balls.filter((ball) => ball !== small);
      if (pushed === small) pushed = null;
      return;
    }
    // A snowman doesn't budge, and nor does the ball being pushed.
    const firm = (ball: Ball) => (above(ball) ? 2 : ball === pushed ? 1 : 0);
    const share = firm(a) === firm(b) ? 0.5 : firm(a) > firm(b) ? 0 : 1;
    a.x -= side * overlap * share;
    b.x += side * overlap * (1 - share);
    if ((a.vx - b.vx) * side <= 0) return;
    if (above(a) || above(b)) {
      a.vx = b.vx = 0;
    } else [a.vx, b.vx] = [b.vx * 0.7, a.vx * 0.7];
  }

  return {
    get all() {
      return balls;
    },
    get holding() {
      return held !== null;
    },
    get parts() {
      return parts;
    },

    get strays() {
      return balls.filter(isFree);
    },
    get heads() {
      return balls.filter((ball) => ball.on && !above(ball));
    },
    get loose() {
      return dropped;
    },
    get angel() {
      return angel;
    },
    get largest() {
      return maxR() * 0.86;
    },

    start(x) {
      if (balls.length >= MAX_BALLS) return null;
      const ball = make(x, { kept: true });
      balls.push(ball);
      return ball;
    },

    carry(ball, x, y) {
      if (y === undefined) {
        ball.angle += (x - ball.x) / ball.r;
        // It leaves a track, which it is made of.
        if (x !== ball.x) pile.take(x, ball.r * 0.7, 0.12);
        trample(x);
        ball.x = x;
        ball.y += (groundY(ball) - ball.y) * 0.3;
      } else Object.assign(ball, { x, y });
      Object.assign(ball, { vx: 0, vy: 0 });
    },

    hurl(ball, vx, vy) {
      Object.assign(ball, { kept: false, falling: true, thrown: true, vx, vy });
    },

    leave(ball) {
      if (!ball.kept) return;
      Object.assign(ball, { kept: false, falling: ball.y < groundY(ball) - 3 });
    },

    lose(head, bit, way) {
      if (head.missing || dropped || !head.on) return;
      const shape = shapeOf(head, bit);
      head.missing = bit;
      const long = Math.hypot(shape.tipX, shape.tipY);
      const full = { nose: head.r * 0.95, eye: 0, arm: long }[shape.kind];
      const angle = Math.atan2(shape.tipY, shape.tipX);
      dropped = { ...shape, vx: way * 60, vy: -110, angle, long, full, head, lying: false };
    },
    take() {
      dropped = null;
    },
    mend(head) {
      head.missing = null;
    },
    imprint({ x, y }, way, size, sweep) {
      if (!angel || angel.x !== x || angel.age > 1) {
        angel = { x, y, way, size, up: 0, down: 0, deep: 0, age: 0 };
        // Down he comes.
        for (let along = 0; along < 90; along += 12) {
          pile.scatter(x + way * along * size, y - 6, way * (along - 40) * 2, 3);
        }
      }
      angel.up = Math.max(angel.up, sweep);
      angel.down = Math.max(angel.down, -sweep);
      Object.assign(angel, { y, age: 0 });
    },

    gather(x, direction, area) {
      trample(x);
      if (held) return;
      if (pushed) return pack(pushed, area);
      if (direction !== looseWay) loose = 0;
      looseWay = direction;
      // All of it, so a ball also starts in thin snow.
      loose += area;
      if (loose < Math.PI * MIN_R ** 2 || balls.length >= MAX_BALLS) return;
      if (balls.some((ball) => Math.abs(ball.x - x) < ball.r + ELBOW_ROOM)) return;
      const ball = make(x + direction * MIN_R, { vx: direction * 40 });
      loose = 0;
      if (!overBox(ball)) return;
      balls.push(ball);
      pushed = ball;
      pushWay = direction;
    },

    push(x, y, dx, dy) {
      hand = { x, y };
      if (held) return;
      if (pushed) {
        const ahead = (pushed.x - x) * pushWay;
        const lifted = y > 10 || y < pushed.y - pushed.r - 12;
        if (lifted || !isFree(pushed) || ahead > pushed.r + 12 || ahead < -160) release();
      }
      if (pushed || y > 10 || Math.abs(dx) <= Math.abs(dy)) return;
      const way = Math.sign(dx);
      const hit = balls.find((ball) => {
        const ahead = (ball.x - x) * way;
        const near = ahead > -Math.abs(dx) && ahead < ball.r + 3;
        return isFree(ball) && near && y > ball.y - ball.r - 3;
      });
      if (!hit) return;
      pushed = hit;
      pushWay = way;
    },

    under(x, y, slack = 4) {
      const near = balls
        .map((ball) => ({ ball, distance: Math.hypot(ball.x - x, ball.y - y) - ball.r }))
        .filter(({ ball, distance }) => distance <= (ball === pushed ? slack + 6 : slack))
        .sort((a, b) => a.distance - b.distance);
      return near[0]?.ball ?? null;
    },

    grab(ball, x, y) {
      pushed = null;
      if (ball.on && !above(ball)) shed(ball, ball.on, 0);
      topple(ball, 20);
      held = ball;
      hand = { x, y };
      Object.assign(ball, { vx: 0, vy: 0, on: null, falling: true, kept: false, thrown: false });
    },

    drag(x, y, seconds) {
      hand = { x, y };
      if (!held) return;
      // Over the box, a held ball stays on top of it.
      const top = x >= 0 && x <= pile.width ? Math.min(y, groundY(held)) : y;
      const step = Math.max(seconds, 0.008);
      held.vx = clamp((held.vx + (x - held.x) / step) / 2, MAX_THROW);
      held.vy = clamp((held.vy + (top - held.y) / step) / 2, MAX_THROW);
      held.x = x;
      held.y = top;
    },

    drop() {
      held = null;
    },

    nudge() {
      for (const ball of balls) {
        if (!ball.on || above(ball) || ball.rock > 0.5) continue;
        ball.rock = 1;
        ball.lean = ball.lean < 0 ? 0.22 : -0.22;
      }
    },

    step(seconds, { left, right, floor }, windAt = () => 0) {
      loose *= Math.exp(-1.2 * seconds);
      // From the bottom of each stack up, so the upper balls follow the lower.
      for (const ball of [...balls].sort((a, b) => stackHeight(a) - stackHeight(b))) {
        if (!balls.includes(ball)) continue;
        if (above(ball) && !ball.on) {
          ball.r += Math.max(0, BASE_R - ball.r) * ease(6, seconds);
        }
        if (ball.kept) continue;
        if (ball === held) {
          // Holding still takes the speed out, so letting go just drops it.
          ball.vx *= Math.exp(-14 * seconds);
          ball.vy *= Math.exp(-14 * seconds);
        } else if (ball.on) {
          sit(ball, ball.on, seconds);
          const wind = clamp(windAt(ball.x) / SCARF_WIND, 1);
          ball.flutter += (wind - ball.flutter) * ease(4, seconds);
        } else if (ball.falling) fall(ball, seconds);
        else roll(ball, seconds);
      }
      for (const a of balls) {
        for (const b of balls) {
          if (a.x > b.x || a === b || !balls.includes(a) || !balls.includes(b)) continue;
          if (isResting(a) && isResting(b)) meet(a, b);
        }
      }
      for (const ball of balls) if (isFree(ball) && ball.r >= maxR()) burst(ball);
      dropLoose(seconds);
      if (angel) {
        angel.age += seconds;
        // New snow fills it up.
        const goal = Number(angel.age < ANGEL_STAYS_S);
        angel.deep += (goal - angel.deep) * ease(goal ? 7 : 0.8, seconds);
        if (!goal && angel.deep < 0.03) angel = null;
      }
      for (const part of parts) {
        part.vy += GRAVITY * 0.6 * seconds;
        part.x += part.vx * seconds;
        part.y += part.vy * seconds;
        part.angle += part.spin * seconds;
        part.life -= seconds;
      }
      parts = parts.filter((part) => part.life > 0);
      balls = balls.filter(
        (ball) =>
          ball === held ||
          ball.kept ||
          !ball.falling ||
          (ball.y - ball.r < floor && ball.x > left - 60 && ball.x < right + 60),
      );
    },

    draw(ctx, style) {
      if (angel) drawAngel(ctx, angel, style);
      for (const ball of balls) drawBall(ctx, ball, style);
      for (const head of balls) if (head.on && !above(head)) drawSnowman(ctx, head, head.on, style);
      for (const part of parts) drawPart(ctx, part, style);
      if (dropped) drawShape(ctx, dropped, style.pixels);
    },

    clear() {
      balls = [];
      held = null;
      pushed = null;
      parts = [];
      dropped = null;
      angel = null;
      loose = 0;
    },
  };
}

/** What his arms and legs have swept: the angles of his wings, and half of that of his gown. */
const sweptBy = ({ up, down }: Angel) => ({
  low: ARMS_OUT - 0.12 - 0.68 * down,
  high: ARMS_OUT + 0.12 + 0.62 * up,
  gown: 0.16 + 0.34 * Math.max(up, down),
});
const [ANGEL_HEAD, ANGEL_NECK, ANGEL_HIPS] = [67, 46, 40];

/** Whether this spot is in it: this far from his feet to his head, and from his middle. */
function isSwept(along: number, side: number, angel: Angel): boolean {
  const { low, high, gown } = sweptBy(angel);
  if (Math.hypot(along - ANGEL_HEAD, side) < 11.5) return true;
  if (along > 30 && along < 60 && side < 7) return true;
  // His arms went around his shoulders, and his legs around his hips.
  const arm = Math.atan2(side - 3, ANGEL_NECK - along);
  if (side > 3 && Math.hypot(side - 3, along - ANGEL_NECK) < 35 && arm > low && arm < high) {
    return true;
  }
  return Math.hypot(side, ANGEL_HIPS - along) < 42 && Math.atan2(side, ANGEL_HIPS - along) < gown;
}

/** The same, as a path. */
function outline(ctx: CanvasRenderingContext2D, angel: Angel): void {
  const around = (along: number, side: number, r: number, from: number, to: number) => {
    ctx.moveTo(along, side);
    for (let i = 0; i <= 12; i++) {
      const angle = from + ((to - from) * i) / 12;
      ctx.lineTo(along - r * Math.cos(angle), side + r * Math.sin(angle));
    }
    ctx.closePath();
  };
  const { low, high, gown } = sweptBy(angel);
  // All of them the same way around, so that they add up.
  ctx.beginPath();
  around(ANGEL_HEAD, 0, 11.5, 0, Math.PI * 2);
  around(ANGEL_HIPS, 0, 42, -gown, gown);
  around(ANGEL_NECK, 3, 35, low, high);
  around(ANGEL_NECK, -3, 35, -high, -low);
  ctx.moveTo(30, -7);
  ctx.lineTo(30, 7);
  ctx.lineTo(60, 7);
  ctx.lineTo(60, -7);
  ctx.closePath();
}

/** On a bank of snow that he has pushed up, seen at an angle. */
function drawAngel(ctx: CanvasRenderingContext2D, angel: Angel, style: PileStyle): void {
  const { x, y, way, size, deep } = angel;
  const [from, to] = [-13, 101];
  const bank = (at: number) => {
    const part = Math.min(1, Math.max(0, (((at - x) * way) / size - from) / (to - from)));
    const lumps = 1 + 0.03 * Math.sin(part * 19) + 0.02 * Math.sin(part * 31);
    return y - deep * size * 27 * Math.min(1, 1.35 * Math.sin(part * Math.PI) ** 0.75) * lumps;
  };
  const [left, right] = [x + way * from * size, x + way * to * size].sort((a, b) => a - b) as [
    number,
    number,
  ];
  ctx.save();
  if (style.pixels) {
    ctx.fillStyle = style.color;
    for (let at = Math.round(left / 2) * 2; at < right; at += 2) {
      const top = Math.round(bank(at + 1) / 2) * 2;
      ctx.fillRect(at, top, 2, Math.max(0, Math.round(y) + 2 - top));
    }
    ctx.fillStyle = style.shade;
    if (deep < 0.5) return ctx.restore();
    const middle = Math.round((y - LIES * size) / 2) * 2;
    for (let down = -16; down < 16; down += 2) {
      for (let at = Math.round(left / 2) * 2; at < right; at += 2) {
        const along = ((at + 1 - x) * way) / size;
        const side = Math.abs(down + 1) / size / FLAT;
        if (isSwept(along, side, angel)) ctx.fillRect(at, middle + down, 2, 2);
      }
    }
    return ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(left, y + 2);
  for (let at = left; at < right; at += 3) ctx.lineTo(at, bank(at));
  ctx.lineTo(right, y + 2);
  if (style.edge) {
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45 * deep;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = style.color;
  ctx.fill();
  ctx.globalAlpha = Math.max(0, deep * 1.3 - 0.3);
  ctx.translate(x, y - LIES * size);
  ctx.scale(way * size, size * FLAT);
  outline(ctx, angel);
  ctx.fillStyle = style.shade;
  ctx.fill();
  // Its upper edge is in the shade.
  ctx.clip();
  ctx.translate(0, 3.5);
  outline(ctx, angel);
  ctx.globalAlpha *= 0.35;
  ctx.fillStyle = style.color;
  ctx.fill();
  ctx.restore();
}

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball, style: PileStyle): void {
  const { x, y, r, angle } = ball;
  if (style.pixels) {
    // Rows of 2px squares, with a gray shadow on the lower right.
    for (let row = -Math.floor(r / 2) * 2; row < r; row += 2) {
      const half = Math.round(Math.sqrt(Math.max(0, r * r - (row + 1) ** 2)) / 2) * 2;
      if (half === 0) continue;
      const left = Math.round(x) - half;
      const top = Math.round(y) + row;
      ctx.fillStyle = style.color;
      ctx.fillRect(left, top, half * 2, 2);
      ctx.fillStyle = style.shade;
      ctx.fillRect(left + half * 2 - 2, top, 2, 2);
    }
    return;
  }
  const light = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.3, x, y, r * 1.1);
  light.addColorStop(0, style.color);
  light.addColorStop(0.55, style.color);
  light.addColorStop(1, style.shade);
  ctx.fillStyle = light;
  ctx.beginPath();
  // Slightly lumpy, and the lumps turn with the ball.
  for (let point = 0; point < 28; point++) {
    const around = (point / 28) * Math.PI * 2;
    const lump = 1 + 0.03 * Math.sin(3 * around + 1) + 0.02 * Math.sin(5 * around);
    ctx.lineTo(x + Math.cos(around + angle) * r * lump, y + Math.sin(around + angle) * r * lump);
  }
  ctx.closePath();
  ctx.fill();
  if (style.edge) {
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** How the tip of a snowman's hat hangs: it swings slowly, and flies up in the wind. */
export function hatFlop({ seconds, flutter, hatSide }: Ball): number {
  const sway = 0.05 * Math.sin(seconds * 1.6);
  const wind = flutter + 0.12 * flutter * Math.sin(seconds * 9);
  return hatSide * (1 + sway - 0.75 * Math.abs(wind));
}

/** What turns a stack into a snowman: arms, buttons, a scarf on a tall one, and a face. */
function drawSnowman(
  ctx: CanvasRenderingContext2D,
  head: Ball,
  body: Ball,
  { pixels }: PileStyle,
): void {
  const { r, gazeX, seconds } = head;
  // Face and arms spring into place.
  const since = Math.max(0, seconds - 0.2);
  const pop = pixels ? Number(since > 0) : 1 - Math.exp(-6 * since) * Math.cos(12 * since);
  if (pop <= 0) return;
  const dot = (x: number, y: number, size: number) => {
    if (pixels) {
      const side = Math.max(1, Math.round(size));
      ctx.fillRect(Math.round(x) - side, Math.round(y) - side, side * 2, side * 2);
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, size * pop, 0, Math.PI * 2);
    ctx.fill();
  };

  for (const bit of ['left arm', 'right arm'] as const) {
    if (head.missing !== bit) drawShape(ctx, shapeOf(head, bit, pop), pixels);
  }

  ctx.fillStyle = '#23272e';
  const button = Math.max(0.85, body.r * 0.1);
  dot(body.x + 0.5, body.y - body.r * 0.05, button);
  dot(body.x + 0.5, body.y + body.r * 0.45, button);

  if (body.on) {
    const [x, y] = [head.x, head.y + r * 0.86];
    ctx.fillStyle = scarfColor(pixels);
    if (pixels) {
      ctx.fillRect(Math.round(x - r * 0.8), Math.round(y) - 1, Math.round(r * 1.6), 3);
    } else {
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y - r * 0.28);
      ctx.quadraticCurveTo(x, y + r * 0.2, x + r * 0.85, y - r * 0.28);
      ctx.lineTo(x + r * 0.9, y + r * 0.1);
      ctx.quadraticCurveTo(x, y + r * 0.62, x - r * 0.9, y + r * 0.1);
      ctx.fill();
    }
    drawScarfEnd(ctx, x + r * 0.36, y + r * 0.15, head, pixels);
  }

  for (const bit of ['left eye', 'right eye'] as const) {
    if (head.missing === bit) continue;
    const { x, y, thick, ...eye } = shapeOf(head, bit, pop);
    if (seconds % BLINK_EVERY_S > BLINK_EVERY_S - 0.13) {
      const lid = Math.max(1.1, r * 0.17);
      ctx.fillStyle = COAL;
      ctx.fillRect(x - lid, y, lid * 2, 0.8);
    } else drawShape(ctx, { x, y, thick, ...eye }, pixels);
  }
  if (head.hat) {
    ctx.save();
    ctx.translate(head.x - gazeX * r * 0.05, head.y - r * 0.82);
    ctx.scale(r / 10, r / 10);
    drawHat(ctx, OUTFITS['new-year'], hatFlop(head));
    ctx.restore();
  }
  if (head.missing !== 'nose') drawShape(ctx, shapeOf(head, 'nose', pop), pixels);
}

const COAL = '#23272e';

/** Where a snowman wears something, and how. `pop` is how far it has grown out of him. */
export function shapeOf(head: Ball, bit: Bit, pop = 1): Shape {
  const { r, gazeX, gazeY, seconds } = head;
  if (bit === 'left arm' || bit === 'right arm') {
    const body = head.on ?? head;
    const side = bit === 'left arm' ? -1 : 1;
    // One waves hello at first.
    const hello = Math.max(0, 1 - seconds / WAVE_S);
    const wave = hello > 0 ? Math.min(1, hello * 3) * (0.55 + 0.35 * Math.sin(seconds * 14)) : 0;
    const angle = 0.55 + (side > 0 ? wave : 0);
    const reach = (2.5 + body.r * 0.55) * pop;
    return {
      kind: 'arm',
      x: body.x + side * body.r * 0.85,
      y: body.y - body.r * 0.2,
      tipX: side * Math.cos(angle) * reach,
      tipY: -Math.sin(angle) * reach,
      thick: 0.8 + body.r * 0.06,
      bend: -side,
    };
  }
  // The whole face turns toward the pointer.
  const [x, y] = [head.x + gazeX * r * 0.22, head.y + gazeY * r * 0.16];
  if (bit === 'nose') {
    // The carrot is longer the more they look aside.
    const [tipX, tipY] = [gazeX * r * pop, (0.06 + gazeY * 0.3) * r * pop];
    return { kind: 'nose', x, y: y + r * 0.13, tipX, tipY, thick: r * 0.17 * pop, bend: 0 };
  }
  const aside = r * 0.34 * (bit === 'left eye' ? -1 : 1);
  const thick = Math.max(0.8, r * 0.13) * pop;
  return { kind: 'eye', x: x + aside, y: y - r * 0.24, tipX: 0, tipY: 0, thick, bend: 0 };
}

export function drawShape(ctx: CanvasRenderingContext2D, shape: Shape, pixels = false): void {
  const { kind, x, y, tipX, tipY, thick, bend } = shape;
  if (kind === 'arm') {
    ctx.strokeStyle = '#8a5a3a';
    ctx.lineWidth = pixels ? 2 : thick;
    ctx.lineCap = pixels ? 'butt' : 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + tipX, y + tipY);
    if (!pixels) {
      const [cos, sin] = [Math.cos(0.55), Math.sin(0.55) * bend];
      ctx.moveTo(x + tipX * 0.62, y + tipY * 0.62);
      ctx.lineTo(x + (tipX * cos - tipY * sin) * 0.95, y + (tipX * sin + tipY * cos) * 0.95);
    }
    ctx.stroke();
    return;
  }
  ctx.fillStyle = kind === 'eye' ? COAL : '#f0862e';
  if (pixels) {
    const side = Math.max(1, Math.round(thick));
    ctx.fillRect(Math.round(x) - side, Math.round(y) - side, side * 2, side * 2);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, thick, 0, Math.PI * 2);
    ctx.fill();
  }
  if (kind === 'eye') return;
  // The carrot is a cone: round from the front.
  const long = Math.hypot(tipX, tipY) || 1;
  const [acrossX, acrossY] = [(-tipY / long) * thick, (tipX / long) * thick];
  ctx.beginPath();
  ctx.moveTo(x + acrossX, y + acrossY);
  ctx.lineTo(x + tipX, y + tipY);
  ctx.lineTo(x - acrossX, y - acrossY);
  ctx.fill();
}

/** The loose end of a scarf: hangs down, or streams and ripples in the wind. */
function drawScarfEnd(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  { r, seconds, flutter }: Ball,
  pixels: boolean,
): void {
  const pieces = 6;
  const piece = (r * 1.1) / pieces;
  let [x, y] = [fromX, fromY];
  ctx.strokeStyle = scarfColor(pixels);
  ctx.lineWidth = r * 0.42;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let i = 1; i <= pieces; i++) {
    // The wave runs down the scarf, and the tip swings the most.
    const wave = Math.sin(seconds * 11 - i * 0.9) * 0.45 * Math.abs(flutter);
    const angle = (flutter * 1.1 + wave) * (0.5 + (0.5 * i) / pieces);
    x += Math.sin(angle) * piece;
    y += Math.cos(angle) * piece;
    if (pixels) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
    else ctx.lineTo(x, y);
  }
  if (!pixels) ctx.stroke();
}

const scarfColor = (pixels: boolean) => (pixels ? '#0000ff' : '#3f86ee');

function drawCarrot(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#f0862e';
  ctx.beginPath();
  ctx.moveTo(-3, -1.4);
  ctx.lineTo(4, 0);
  ctx.lineTo(-3, 1.4);
  ctx.fill();
}

function drawPart(ctx: CanvasRenderingContext2D, part: Part, { pixels }: PileStyle): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, part.life * 3);
  ctx.translate(part.x, part.y);
  if (!pixels) ctx.rotate(part.angle);
  ctx.scale(part.size, part.size);
  if (part.kind === 'carrot') drawCarrot(ctx);
  else if (part.kind === 'hat') drawHat(ctx, OUTFITS['new-year'], part.hangs ?? 1);
  else {
    ctx.fillStyle = part.kind === 'scarf' ? scarfColor(pixels) : '#8a5a3a';
    if (part.kind === 'scarf') ctx.fillRect(-5, -1.5, 10, 3);
    else ctx.fillRect(-3.5, -0.6, 7, pixels ? 2 : 1.2);
  }
  ctx.restore();
}
