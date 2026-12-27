/**
 * How Dan looks while he is after the turkey of Thanksgiving (see turkey.ts for what that does,
 * and dan.ts for when he does what). All of it is worked out from how long he has been at it, in
 * his units: ahead of him, and up from the floor below 0.
 */

import type { Face } from './danPlays.ts';
import { during, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';
import { drawFeather, FEATHERS } from './turkeyTail.ts';

type Ctx = CanvasRenderingContext2D;
type Hands = readonly [Point, Point];
const at = (x: number, y: number): Point => ({ x, y });
const bump = (time: number, from: number, to: number) => Math.sin(during(time, from, to) * Math.PI);

/** He runs after it for this long, and how fast he is then: so many times as fast as he walks. */
export const CHASES_S = [6, 10] as const;
export const CHASING = 2.05;
/** This close to it he jumps at it, with this much room ahead of him, and not again before this. */
export const POUNCES_AT = [34, 84] as const;
export const POUNCE_ROOM = 118;
export const POUNCE_AGAIN_S = 1.3;
/** So many times in one go. */
export const MOST_POUNCES = 2;
/** Until he has to do that again. */
export const NEXT_CHASE_S = 9;

// ---------------------------------------------------------------- Down on his belly

/** He jumps, the turkey is gone, he lands, looks up, gets up again, and has a feather in his mouth. */
export const JUMPS_AT = 0.17;
export const MISSES_AT = 0.3;
export const FLOPS_AT = 0.6;
const LOOKS_UP_AT = 1.15;
const GETS_UP_AT = 1.95;
const STANDS_AT = 2.5;
export const SPITS_AT = 3.35;
export const POUNCE_S = 3.7;

/**
 * How flat he lies (1), how high he is off the floor, how fast he goes, and how far he bends his
 * knees and swings his arms.
 */
export function pounceAt(time: number): {
  flat: number;
  hop: number;
  speed: number;
  bent: number;
  fling: number;
} {
  const flies = during(time, JUMPS_AT, FLOPS_AT);
  const slows = Math.min(1, Math.max(0, (time - FLOPS_AT) / 0.55));
  return {
    flat: during(time, JUMPS_AT, JUMPS_AT + 0.3) - during(time, GETS_UP_AT, STANDS_AT),
    // A short bounce when he lands.
    hop:
      25 * Math.sin(flies * Math.PI) +
      3.5 * bump(time, FLOPS_AT, FLOPS_AT + 0.16) +
      9 * bump(time, GETS_UP_AT, STANDS_AT),
    speed: time < JUMPS_AT ? 60 : time < FLOPS_AT ? 172 : 118 * (1 - slows) ** 2,
    bent: 1.3 * (during(time, 0, 0.12) - during(time, JUMPS_AT, 0.26)) + 1.2 * bump(time, 2.1, 2.9),
    fling: time < JUMPS_AT ? -0.7 : 0,
  };
}

/** Both of them stretched out for it, then on the floor in front of him to get up. */
export function pouncingHands(time: number): Hands | null {
  if (time < JUMPS_AT || time > STANDS_AT - 0.1) return time > 2.75 ? spittingHands(time) : null;
  // The far one is above his head when he stands, and the near one goes past his chin.
  const grabs = 3 * bump(time, FLOPS_AT - 0.15, FLOPS_AT + 0.1);
  const pushes = during(time, GETS_UP_AT - 0.35, GETS_UP_AT + 0.1);
  const lies = during(time, FLOPS_AT + 0.05, FLOPS_AT + 0.4);
  const near = at(mix(19 - grabs, 14, lies), mix(-77, -59, lies));
  return [
    at(mix(3 - grabs, 14, pushes), mix(-93, -60, pushes)),
    at(mix(near.x, 17, pushes), mix(near.y, -52, pushes)),
  ];
}

/** One of them picks at his tongue. */
function spittingHands(time: number): Hands | null {
  if (time > SPITS_AT - 0.1) return null;
  return [at(8 + Math.sin(time * 21), -58), at(12, -40)];
}

export function pouncingFace(time: number, facing: number): Partial<Face> {
  if (time < FLOPS_AT) {
    return { look: facing, gaze: 0.6, eyes: 1.2, brows: 0.7, open: 0.8, wide: 1.2, smile: 1.2 };
  }
  if (time < LOOKS_UP_AT) {
    return { look: facing, gaze: 0, eyes: 0, brows: -0.5, frown: 0.8, open: 0.3, smile: -0.6 };
  }
  if (time < GETS_UP_AT + 0.2) {
    // Where is it?
    const around = Math.sin((time - LOOKS_UP_AT) * 7);
    return { look: around, gaze: 0.6, eyes: 1.15, brows: 0.7, open: 0.15, wide: 0.6, smile: -0.4 };
  }
  if (time < SPITS_AT) {
    return { look: 0, gaze: -0.6, eyes: 0.9, brows: 0.3, frown: 0.7, open: 0.15, smile: -0.5 };
  }
  return { look: 0, gaze: 0, eyes: 0.2, brows: -0.3, frown: 0.6, open: 0.55, wide: 0.4, smile: 0 };
}

/** The feather in his mouth, and where that is when he spits it out. */
export const MOUTH = at(4.5, -58.5);
export const MOUTHFUL = FEATHERS[2];
export function drawMouthful(ctx: Ctx, time: number, facing: number): void {
  if (time < LOOKS_UP_AT || time > SPITS_AT) return;
  const wobbles = 0.12 * Math.sin(time * 17) * during(time, STANDS_AT, STANDS_AT + 0.2);
  const lies = 1 - during(time, GETS_UP_AT, STANDS_AT);
  // Lying there, his head is turned with all of him.
  const angle = (1.25 - 1.1 * lies + wobbles) * facing;
  const from = { x: (MOUTH.x + 4.2) * facing, y: MOUTH.y + 1 };
  drawFeather(ctx, { ...from, angle, size: 15, thin: 0.95 }, MOUTHFUL);
}

// ---------------------------------------------------------------- After it, and away from it

/** His hands grab for it, one after the other. */
export function chasingHands(time: number): Hands {
  const [far, near] = [Math.sin(time * 9), Math.sin(time * 9 + 2.4)];
  return [at(21 + 3 * far, -49 - 3 * near), at(24 + 3 * near, -43 - 3 * far)];
}

export const CHASED_S = [4.2, 5.8] as const;
export const FLEEING = 1.95;
/** Out of breath, with his hands on his knees. */
export const PANT_S = 2.5;
export function pantingAt(
  time: number,
  left: number,
): { bent: number; lean: number; open: number } {
  const down = during(time, 0, 0.35) * during(left, 0, 0.35);
  const breath = Math.sin(time * 8.5);
  return { bent: (1.25 + 0.16 * breath) * down, lean: 0.42 * down, open: 0.42 + 0.22 * breath };
}
export const pantingHands: Hands = [at(11.5, -18), at(8, -16)];

// ---------------------------------------------------------------- Corn

/** Once the bag is over there (see cornBag.ts), he waits for so long until it comes. */
export const WAITS_FOR_IT_S = 7;

/** On tiptoe, with his hands ready. How fast, and as close as this. */
export const SNEAKING = 21;
export const HOLDS_AT = 25;
export const sneakingHands = (time: number): Hands => [
  at(15 + 1.2 * Math.sin(time * 5), -50),
  at(18 - 1.2 * Math.sin(time * 5), -43),
];

// ---------------------------------------------------------------- In his arms

/** Got it! It kicks, he strokes it, it gets a ribbon, and he puts it down again. */
const LIFTS_S = 0.45;
export const PARDONS_AT = 2.5;
export const HUG_S = 4.4;
const PUTS_S = 0.5;

/** Where its feet are, and how high: from the floor in front of him into his arms, and back. */
export function heldAt(time: number, lasts: number): Point {
  const up = during(time, 0, LIFTS_S) - during(time, lasts - PUTS_S, lasts);
  return at(mix(HOLDS_AT, 14, up), mix(0, -30, up));
}

/** One of them is under it. The other one strokes it, and pins the ribbon on it. */
export function huggingHands(time: number, lasts: number, tame: boolean): Hands {
  const { x, y } = heldAt(time, lasts);
  const under = at(x + 1.5, y - 8.5);
  const pins = tame ? 0 : during(time, PARDONS_AT - 0.5, PARDONS_AT - 0.2) - during(time, 2.8, 3.1);
  const strokes = during(time, 1, 1.3) - during(time, lasts - 1, lasts - 0.7);
  const along = Math.sin(time * 5);
  const back = at(x - 7 - 4 * along * strokes, y - 25 + 1.5 * along * strokes);
  return [at(mix(back.x, x + 10, pins), mix(back.y, y - 20, pins)), under];
}

/** How far he bends down for it. */
export const hugBends = (time: number, lasts: number): number =>
  1.5 * (1 - during(time, 0, LIFTS_S) + during(time, lasts - PUTS_S, lasts));
