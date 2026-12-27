/**
 * The bag of corn on Thanksgiving: a sack with an ear of corn on it. Dan throws two handfuls
 * out of it to the turkey, looks into it, and then all of it flies over there (see dan.ts for
 * when, and turkey.ts for what becomes of it). Everything here is in his units.
 */

import { circle, during, limb, mix, smooth } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

export const FEED_S = 4.15;
/** When a handful leaves his hand, and when the bag does. */
export const HANDFULS_AT = [1.12, 2.02] as const;
export const BAG_FLIES_AT = 3.45;
/** So far ahead of him those land, and the bag. */
export const HANDFULS_TO = [86, 56] as const;
export const CORN_AT = 72;
/** Half of how wide it is, and how high. */
export const BAG = { half: 8.8, high: 11 } as const;

/** It comes from behind his back, and swings back before it flies. */
const OUT_S = 0.4;
const LOOKS_AT = [2.3, 2.85] as const;
const [BACK_AT, SWUNG_AT] = [2.9, 3.2] as const;

/** Where its middle is, ahead of him and up, how it is turned, and how much of it is out. */
export function bagAt(time: number): (Point & { angle: number; grown: number }) | null {
  if (time >= BAG_FLIES_AT) return null;
  const out = smooth(during(time, 0, OUT_S));
  const back = smooth(during(time, BACK_AT, SWUNG_AT));
  const flies = during(time, SWUNG_AT, BAG_FLIES_AT) ** 2;
  const looks = during(time, LOOKS_AT[0], LOOKS_AT[0] + 0.2) - during(time, 2.75, BACK_AT);
  // It sinks a bit whenever his hand goes in.
  const dug = HANDFULS_AT.reduce(
    (sum, at) => sum + Math.sin(during(time, at - 0.62, at - 0.22) * Math.PI),
    0,
  );
  const x = mix(mix(-7, 13.5, out), 1, back);
  const y = mix(-34, -31, out) - 9 * looks + 1.6 * dug + 5 * back;
  return {
    x: mix(x, 25, flies),
    y: mix(y, -52, flies),
    angle: 0.05 * Math.sin(time * 15) * dug + 0.32 * looks - 0.75 * back + 1.2 * flies,
    grown: mix(0.4, 1, Math.min(1, out * 1.4)),
  };
}

/** The upper edge of it, where that is on him: `along` goes from its back (-1) to its front. */
function rimOf(bag: NonNullable<ReturnType<typeof bagAt>>, along: number, down = 0): Point {
  const [dx, dy] = [along * BAG.half * 0.86 * bag.grown, (down - BAG.high + 1.5) * bag.grown];
  const { angle } = bag;
  return {
    x: bag.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: bag.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

/** The far one, which holds it, and the near one, which goes into it. */
export function feedingHands(time: number): [Point, Point | null] | null {
  const bag = bagAt(time);
  if (!bag) {
    // After it, and down again.
    if (time > BAG_FLIES_AT + 0.4) return null;
    const down = during(time, BAG_FLIES_AT, BAG_FLIES_AT + 0.4);
    return [
      { x: 27 - 5 * down, y: -60 + 18 * down },
      { x: 28 - 5 * down, y: -53 + 15 * down },
    ];
  }
  const holds = rimOf(bag, 0.95, 0.4);
  const both = during(time, 2.65, BACK_AT);
  // It takes hold of the other side of it, lower down.
  const other = rimOf(bag, -0.95, 9);
  const at = HANDFULS_AT.find((one) => time < one + 0.3);
  if (at === undefined || time < OUT_S * 0.6) {
    const rests = { x: 3, y: -31 };
    if (time < 1) return [holds, null];
    return [holds, { x: mix(rests.x, other.x, both), y: mix(rests.y, other.y, both) }];
  }
  /** Above the bag, deep in it, out again, back over his shoulder, and gone. */
  const inside = rimOf(bag, -0.05, 8);
  const above = rimOf(bag, -0.1, -5);
  const spots: readonly (readonly [number, Point])[] = [
    [at - 0.75, { x: 4, y: -42 }],
    [at - 0.58, above],
    [at - 0.42, inside],
    [at - 0.24, above],
    [at - 0.1, { x: -9, y: -52 }],
    [at, { x: 21, y: -56 }],
    [at + 0.3, { x: 19, y: -42 }],
  ];
  const next = Math.max(
    1,
    spots.findIndex(([when]) => when >= time),
  );
  const [[since, from], [until, to]] = [spots[next - 1]!, spots[next]!];
  const part = during(time, since, until);
  return [holds, { x: mix(from.x, to.x, part), y: mix(from.y, to.y, part) }];
}

/** Whether he has some of it in his hand right now. */
export const hasHandful = (time: number): boolean =>
  HANDFULS_AT.some((at) => time > at - 0.4 && time < at);

const leansFor = (time: number, at: number) =>
  during(time, at - 0.3, at - 0.12) - during(time, at - 0.12, at);
/** How far he leans ahead: back before every throw, and into it. */
export const feedingLean = (time: number): number =>
  [...HANDFULS_AT, BAG_FLIES_AT].reduce(
    (sum, at) =>
      sum -
      0.13 * leansFor(time, at) +
      0.2 * (during(time, at - 0.1, at + 0.03) - during(time, at + 0.1, at + 0.45)),
    0,
  );

export function feedingLook(time: number): { gaze: number; open: number; brows: number } {
  const looks = during(time, LOOKS_AT[0], LOOKS_AT[0] + 0.15) - during(time, ...LOOKS_AT);
  const digs = HANDFULS_AT.some((at) => time > at - 0.62 && time < at - 0.25);
  if (looks > 0.4) return { gaze: -1, open: 0.12, brows: 0.15 };
  return digs ? { gaze: -0.8, open: 0.1, brows: 0.4 } : { gaze: -0.2, open: 0.45, brows: 0.85 };
}

// ---------------------------------------------------------------- What it looks like

const SACK = { light: '#d8ae73', shade: '#a87c46', inside: '#5b3f22', seam: '#8a6335' };
export const CORN = { color: '#ffcf3f', shade: '#c98412' };
const HUSK = { color: '#7fae4a', shade: '#557d2c' };

/** An ear of corn, upright, by its middle. */
function drawEar(ctx: Ctx, long: number): void {
  const wide = long * 0.36;
  ctx.fillStyle = CORN.shade;
  ctx.beginPath();
  ctx.ellipse(0, 0, wide / 2 + 0.5, long / 2 + 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CORN.color;
  for (let row = -2; row <= 2; row++) {
    for (const side of [-1, 0, 1]) {
      const y = row * long * 0.17;
      const x = side * wide * 0.3 * Math.sqrt(Math.max(0.2, 1 - (y / (long / 2)) ** 2));
      circle(ctx, x, y, long * 0.075);
    }
  }
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? HUSK.shade : HUSK.color;
    ctx.beginPath();
    ctx.moveTo(0, long * 0.62);
    ctx.quadraticCurveTo(side * wide * 1.25, long * 0.45, side * wide * 0.85, -long * 0.1);
    ctx.quadraticCurveTo(side * wide * 0.4, long * 0.25, 0, long * 0.62);
    ctx.fill();
  }
}

/** What is behind his hand when that is in it: its inside, and the corn. */
export function drawBagInside(ctx: Ctx, full = 1): void {
  const { half, high } = BAG;
  const top = 1.5 - high;
  ctx.fillStyle = SACK.shade;
  ctx.beginPath();
  ctx.ellipse(0, top, half * 0.94, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = SACK.inside;
  ctx.beginPath();
  ctx.ellipse(0, top + 0.3, half * 0.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (full <= 0) return;
  const spots = [-0.55, -0.22, 0.12, 0.45, -0.38, -0.05, 0.3];
  spots.forEach((along, i) => {
    const y = top + (i < 4 ? 0.1 : -0.9) + 1.2 * (1 - full);
    ctx.fillStyle = i % 2 ? CORN.color : CORN.shade;
    circle(ctx, along * half, y, 1.7);
    ctx.fillStyle = CORN.color;
    circle(ctx, along * half - 0.2, y - 0.3, 1.25);
  });
}

/** All of it that is in front of that. */
export function drawBagFront(ctx: Ctx): void {
  const { half, high } = BAG;
  const top = 1.5 - high;
  const outline = (room: number) => {
    const [side, low] = [half + room, high + room];
    ctx.beginPath();
    ctx.moveTo(-side * 0.92, top);
    ctx.bezierCurveTo(-side * 0.86, -4, -side * 1.12, 1, -side, low * 0.72);
    // Its lower corners stick out.
    ctx.quadraticCurveTo(-side * 1.06, low, -side * 0.84, low);
    ctx.quadraticCurveTo(0, low * 0.9, side * 0.84, low);
    ctx.quadraticCurveTo(side * 1.06, low, side, low * 0.72);
    ctx.bezierCurveTo(side * 1.12, 1, side * 0.86, -4, side * 0.92, top);
    ctx.quadraticCurveTo(0, top + 5.4, -side * 0.92, top);
    ctx.closePath();
  };
  ctx.fillStyle = SACK.shade;
  outline(0.7);
  ctx.fill();
  ctx.fillStyle = SACK.light;
  outline(-0.3);
  ctx.fill();
  // Rolled down along its edge, a few folds, and the ear of corn.
  ctx.lineCap = 'round';
  ctx.strokeStyle = SACK.seam;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-half * 0.88, top + 2.4);
  ctx.quadraticCurveTo(0, top + 7.6, half * 0.88, top + 2.4);
  ctx.stroke();
  for (const side of [-1, 1]) {
    limb(ctx, SACK.shade, 0.8, [side * half * 0.72, 3.5], [side * half * 0.86, high * 0.74]);
  }
  ctx.save();
  ctx.translate(0, 2.4);
  ctx.rotate(0.28);
  drawEar(ctx, 10.5);
  ctx.restore();
}

/** By itself, with whatever is left in it. */
export function drawBag(ctx: Ctx, full = 1): void {
  drawBagInside(ctx, full);
  drawBagFront(ctx);
}

/** What he has in his hand. */
export function drawHandful(ctx: Ctx, { x, y }: Point): void {
  for (const [dx, dy] of [
    [-1.8, -2.6],
    [0.9, -3.4],
    [2.6, -1.9],
  ] as const) {
    ctx.fillStyle = CORN.shade;
    circle(ctx, x + dx, y + dy, 1.7);
    ctx.fillStyle = CORN.color;
    circle(ctx, x + dx - 0.2, y + dy - 0.3, 1.25);
  }
}
