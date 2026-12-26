/**
 * Dan and the leaves of the fall (see leafLitter.ts): his rake, how he swings it, and what he
 * does in the pile. He faces right for all of it: x is ahead of him and y down, in his own
 * units, from the ground that he stands on.
 */

import { during, limb, mix, smooth } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

/** How long it is, and where his hands are on it: that far from the tips of its tines. */
const LONG = 61;
const HIGHER = 54;
const LOWER = 39;

/** By his higher hand, at (x, y). */
export interface RakeAt extends Point {
  /** Which way its tines are from there: 0 is up, and above 0 ahead of him. */
  angle: number;
  /** How far they are from that. */
  far: number;
  /** How far apart its tines seem to be, and whether their tips point down (1) or up (-1). */
  spread?: number;
  hooks?: number;
}

/** Over his shoulder, with its tines behind his head. That leans along with him. */
export const CARRIED_RAKE: RakeAt = { x: 12.5, y: -39, angle: -0.92, far: 47 };

/** Once out with the rake, and pulling it back: how long that takes, and all of it. */
const REACHES_S = 0.5;
const PULLS_S = 0.82;
export const STROKE_S = REACHES_S + PULLS_S;
/** How far ahead of him its tines come down, where he lifts them, and how far he steps back. */
export const RAKES_FROM = 60;
export const RAKES_TO = 38;
const STEPS_BACK = 46;

export interface Stroke {
  rake: RakeAt;
  /** How far ahead of him the tines are, and whether they are on the ground. */
  tips: number;
  pulls: boolean;
  /** How fast he goes back, in his units per second. */
  back: number;
  lean: number;
  bent: number;
}

/** What he does at that time of one stroke. */
export function strokeAt(time: number): Stroke {
  const out = smooth(Math.min(1, time / REACHES_S));
  const part = Math.min(1, Math.max(0, (time - REACHES_S) / PULLS_S));
  const pulled = smooth(part);
  const tips = mix(mix(RAKES_TO, RAKES_FROM, out), RAKES_TO, pulled);
  // The handle gets steeper the closer it is. On the way out he lifts the tines over the leaves.
  const steep = mix(mix(0.9, 0.6, out), 0.9, pulled);
  const lifted = 11 * Math.sin(out * Math.PI);
  return {
    rake: {
      x: tips - HIGHER * Math.cos(steep),
      y: -lifted - HIGHER * Math.sin(steep),
      angle: Math.PI / 2 + steep,
      far: HIGHER,
    },
    tips,
    pulls: part > 0 && part < 1,
    back: part > 0 && part < 1 ? (STEPS_BACK / PULLS_S) * 6 * part * (1 - part) : 0,
    lean: mix(mix(-0.05, 0.3, out), -0.1, pulled),
    bent: 0.35 + 0.35 * Math.sin(pulled * Math.PI) + 0.12 * out,
  };
}

/** On its way from one to the other its tines go over his head. */
export const betweenRakes = (from: RakeAt, to: RakeAt, part: number): RakeAt => ({
  x: mix(from.x, to.x, part),
  y: mix(from.y, to.y, part),
  angle: mix(from.angle, to.angle, part),
  far: mix(from.far, to.far, part),
  spread: mix(from.spread ?? 1, to.spread ?? 1, part),
  hooks: mix(from.hooks ?? 1, to.hooks ?? 1, part),
});

/** Where his other hand is, if he is turned that far to the right (1) or to the left (-1). */
export const lowerHand = ({ x, y, angle, far }: RakeAt, turn: number): Point => ({
  x: x + Math.sin(angle) * (far - LOWER) * turn,
  y: y - Math.cos(angle) * (far - LOWER),
});

const WOOD = { color: '#d9a566', shade: '#8f5f31' };
const FAN = { color: '#38b6d8', shade: '#187a98' };
/** How many tines it has to each side of the middle one, how wide they get, and how long they are. */
const TINES = 3;
const WIDE = 9.5;
const FERRULE = 14.5;

/** It grows from his hand. */
export function drawRake(ctx: Ctx, rake: RakeAt, turn: number, grown: number): void {
  const { x, y, angle, far, spread = 1, hooks = 1 } = rake;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(grown, grown);
  const [aheadX, aheadY] = [Math.sin(angle) * turn, -Math.cos(angle)];
  const at = (from: number): [number, number] => [aheadX * (far - from), aheadY * (far - from)];
  const [end, ferrule] = [at(LONG), at(FERRULE)];
  // We see it a bit from the side. On the ground all of its tips are next to each other.
  const flat = angle + smooth(Math.min(1, Math.max(0, (angle + 0.92) / 2.9))) * (Math.PI - angle);
  const side = turn < 0 ? -1 : 1;
  const [acrossX, acrossY] = [Math.cos(flat) * side * spread, Math.sin(flat) * spread];
  // The ends of the tines are bent down, or to his back when he carries it.
  const [hookX, hookY] = [Math.cos(angle) * side * hooks, Math.sin(angle) * hooks];
  const tip = at(0);
  const tines = Array.from({ length: 2 * TINES + 1 }, (_, i) => {
    const out = ((i - TINES) / TINES) * WIDE;
    // The outer ones aren't as long.
    const less = 1.6 * (out / WIDE) ** 2;
    return {
      x: tip[0] - acrossX * out - aheadX * less,
      y: tip[1] - acrossY * out - (Math.abs(acrossY) > 0.2 ? aheadY * less : 0),
    };
  });
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [color, wide] of [
    [FAN.shade, 2.6],
    [FAN.color, 1.5],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (const { x: tipX, y: tipY } of tines) {
      const [midX, midY] = [tipX + hookX * 5.2 + aheadX * 0.6, tipY + hookY * 5.2 + aheadY * 0.6];
      ctx.moveTo(ferrule[0], ferrule[1]);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
    }
    ctx.stroke();
    // What holds them together.
    const [first, last] = [tines[0]!, tines.at(-1)!];
    const over = (one: Point): [number, number] => [
      mix(ferrule[0], one.x + hookX * 3, 0.55),
      mix(ferrule[1], one.y + hookY * 3, 0.55),
    ];
    const middle = over({ x: tip[0] + aheadX * 3, y: tip[1] + aheadY * 3 });
    ctx.beginPath();
    ctx.moveTo(...over(first));
    ctx.quadraticCurveTo(...middle, ...over(last));
    ctx.stroke();
  }
  limb(ctx, WOOD.shade, 3.5, end, at(FERRULE - 1));
  limb(ctx, WOOD.color, 2.3, end, at(FERRULE - 1));
  limb(ctx, FAN.shade, 4, at(FERRULE + 2.5), at(FERRULE - 1));
  ctx.restore();
}

// ---------------------------------------------------------------- In the pile

/** He wiggles before he runs: his hips swing, faster and faster. */
export const READY_S = 0.95;
export const wiggles = (time: number) =>
  Math.sin(2.2 * time * Math.PI * 2 * (0.7 + 0.5 * time)) * during(time, 0.12, 0.35);

/** How deep he sinks in until nothing of him is left, in his units. */
export const SUNK = 92;
/** When his head comes out, when he throws leaves up, and when he has had enough. */
const POPS_AT = 1.5;
const THROWS_AT = [2.95, 3.85] as const;
export const IN_PILE_S = 5;
/** While nothing is to be seen of him it moves in there. */
export const RUSTLES_AT = [0.55, 0.85, 1.18] as const;

/** Whether one of those is right now. */
export const isTimeFor = (moments: readonly number[], since: number, seconds: number) =>
  moments.some((at) => since >= at && since - seconds < at);

/** How far down he is at that time, if the leaves are `high`, in his units. */
export function sunkAt(time: number, high: number): number {
  // His chin is on the leaves then.
  const peeks = Math.min(56, Math.max(4, 51.5 - high));
  const out = during(time, POPS_AT, POPS_AT + 0.16);
  const settles = 4 * Math.sin(Math.min(1, Math.max(0, time - POPS_AT) / 0.45) * Math.PI);
  const jumps = THROWS_AT.reduce((sum, at) => sum + throwing(time - at), 0);
  return mix(SUNK, peeks - settles, out) - 9 * jumps;
}

/** He throws his arms up out of the leaves, and lets them go down again: from 0 to 1 and back. */
const throwing = (time: number) => during(time, 0, 0.16) * (1 - during(time, 0.42, 0.75));
/** When the leaves leave his hands. */
export const TOSSES_AT = THROWS_AT.map((at) => at + 0.09);
export const PEEKS_AT = POPS_AT;

/** Where his hands are then, from where he stands, or null while they are down in there. */
export function handsInPile(time: number): [Point, Point] | null {
  const at = THROWS_AT.find((one) => time > one - 0.25 && time < one + 0.8);
  if (at === undefined) return null;
  const up = throwing(time - at);
  const spot = (side: number): Point => ({
    x: side * mix(15, 18.5, up),
    y: mix(-32, -76, up),
  });
  return [spot(-1), spot(1)];
}

/** Which way he looks: to one side, to the other, and at us. Then up, at what he has thrown. */
export function looksInPile(time: number): { look: number; gaze: number; laughs: number } {
  const since = time - POPS_AT;
  const look = 0.95 * (during(since, 0.12, 0.22) - 2 * during(since, 0.6, 0.72));
  const up = THROWS_AT.reduce((sum, at) => sum + throwing(time - at - 0.08), 0);
  return {
    look: look + 0.95 * during(since, 1.05, 1.15),
    gaze: Math.min(1, up),
    laughs: during(since, 1.05, 1.25),
  };
}

/** Then he shakes all of the leaves off, like a dog. */
export const SHAKE_S = 1.15;
export const shaken = (time: number) =>
  Math.sin(time * 34) * during(time, 0.12, 0.3) * (1 - during(time, 0.72, 0.95));

// ---------------------------------------------------------------- An armful of them

/** Down for some leaves, up with them, and into the air. */
export const TOSS_S = 2.6;
export const PICKS_UP_AT = 0.5;
const UP_AT = 0.95;
export const LETS_GO_AT = 1.22;

export function tossAt(time: number): { hands: [Point, Point] | null; bent: number; lean: number } {
  const down = during(time, 0, 0.32) * (1 - during(time, PICKS_UP_AT, UP_AT));
  const swings = during(time, UP_AT + 0.05, LETS_GO_AT + 0.06);
  // He enjoys it for a while, with his arms up in the air.
  const ends = during(time, TOSS_S - 0.6, TOSS_S - 0.25);
  // His arms close around them.
  const wide = mix(13, 8.5, during(time, 0.36, PICKS_UP_AT));
  const high = mix(mix(-37, -9, down), -77, swings);
  const spot = (side: number): Point => ({ x: side * mix(wide, 17.5, swings), y: high });
  return {
    hands: ends >= 1 ? null : [spot(-1), spot(1)],
    bent: 2.35 * down - 0.1 * swings,
    lean: 0,
  };
}

// ---------------------------------------------------------------- Stepping on it

/** He throws it down that far ahead of him, and steps on its tines when they are this close. */
export const THROWN_TO = 27;
export const STEPS_ON = 6;
/** When he lets go of it, and when it lies there. Then he dusts off his hands, and goes on. */
export const LETS_FALL_AT = 0.28;
export const LIES_AT = 0.66;
export const GOES_ON_AT = 1.75;
/** From the step on: when its handle gets to his nose, and when he has it back. */
export const HITS_AT = 0.17;
const BENDS_AT = 2.35;
const TAKES_AT = 2.72;
export const CLONK_S = 3.3;

/** How far up its handle is, from the ground (0) to his nose (1). */
const handleUp = (time: number) =>
  Math.min(1, Math.max(0, time / HITS_AT)) ** 1.8 *
  (1 - Math.min(1, Math.max(0, (time - HITS_AT - 0.04) / 0.5)) ** 2);

/** On the ground, with the tips of its tines up. He gets hold of it further down. */
function lyingRake(ahead: number, up: number, far: number): RakeAt {
  const above = mix(-0.09, 1.44, up);
  const [x, y] = [ahead + Math.cos(above) * far, mix(-7, -2, up) - Math.sin(above) * far];
  return { x, y, angle: -Math.PI / 2 - above, far, spread: mix(0.3, 1, up), hooks: -1 };
}

/** Where it is `time` after he starts to throw it down, `step` after he has stepped on it. */
export function thrownRake(carried: RakeAt, ahead: number, time: number, step: number): RakeAt {
  if (time < LETS_FALL_AT) return carried;
  if (time < LIES_AT) {
    const part = (time - LETS_FALL_AT) / (LIES_AT - LETS_FALL_AT);
    const flies = betweenRakes(carried, lyingRake(ahead, 0, HIGHER), part);
    return { ...flies, y: flies.y - 13 * Math.sin(part * Math.PI) };
  }
  // It bounces once.
  const bounces = 0.05 * Math.abs(Math.sin(during(time, LIES_AT, LIES_AT + 0.25) * Math.PI));
  const lies = lyingRake(ahead, Math.max(bounces, handleUp(step)), step < 1 ? HIGHER : 13);
  return step < TAKES_AT ? lies : betweenRakes(lies, carried, during(step, TAKES_AT, CLONK_S));
}

/** Where his hands are then, which are measured from where he stands, or on the rake. */
export function clonkedHands(
  time: number,
  step: number,
): [Point | 'rake' | null, Point | 'rake' | null] {
  if (time < LETS_FALL_AT) return [null, 'rake'];
  if (time < LIES_AT) return [null, { x: 25, y: -37 }];
  if (time < GOES_ON_AT - 0.1) {
    // That was that.
    const rubs = 3.6 * Math.sin((time - LIES_AT) * 15);
    return [
      { x: 14, y: -39 + rubs },
      { x: 15.5, y: -38.5 - rubs },
    ];
  }
  if (step < 0.08) return [null, null];
  if (step < 0.5) {
    return [
      { x: 13, y: -70 },
      { x: -21, y: -62 },
    ];
  }
  // His nose!
  if (step < BENDS_AT) return [{ x: 9.5, y: -58.5 }, step < 1.5 ? { x: 11.5, y: -60 } : null];
  return [null, 'rake'];
}

/** How he stands then: he flinches, sways with stars around his head, and bends down for it. */
export function clonkedPose(time: number, step: number): { bent: number; lean: number } {
  const winds = during(time, 0, 0.2) * (1 - during(time, LETS_FALL_AT, LIES_AT));
  const hit = during(step, HITS_AT - 0.03, HITS_AT + 0.08) * (1 - during(step, 0.55, 1.1));
  const dizzy = during(step, 0.5, 0.9) * (1 - during(step, 1.9, 2.3));
  const down = during(step, BENDS_AT, TAKES_AT) * (1 - during(step, TAKES_AT + 0.05, CLONK_S));
  return {
    bent: 0.35 * winds + 0.55 * hit + 0.25 * dizzy + 2.3 * down,
    lean: 0.2 * winds - 0.42 * hit + 0.12 * Math.sin(step * 5) * dizzy + 0.55 * down,
  };
}

/** How many stars are there, from none (0) to all of them (1). */
export const starsAt = (step: number) => during(step, HITS_AT, 0.4) * (1 - during(step, 1.95, 2.3));

/** They go around his head, which is at (0, 0): some behind it, and some in front. */
export function drawStars(ctx: Ctx, time: number, seen: number, front: boolean): void {
  for (let i = 0; i < 4; i++) {
    const at = time * 5 + (i / 4) * Math.PI * 2;
    if (Math.sin(at) > 0 !== front) continue;
    const size = (1.7 + 0.5 * Math.sin(at)) * seen;
    ctx.save();
    ctx.translate(Math.cos(at) * 19, Math.sin(at) * 5);
    ctx.rotate(at * 0.8);
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#a86a00';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const [r, turn] = [k % 2 ? size : size * 2.2, (k / 10) * Math.PI * 2];
      ctx.lineTo(Math.sin(turn) * r, -Math.cos(turn) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
