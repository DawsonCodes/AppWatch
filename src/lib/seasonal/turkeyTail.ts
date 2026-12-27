/** The feathers of the turkey: on itself, on Dan's hat, and on that of the logo. */

import { mix } from './drawing.ts';
import type { Shape } from './shapes.ts';
import { trace } from './shapes.ts';

type Ctx = CanvasRenderingContext2D;

/** A feather that points up from here, with its round end there. */
export function featherShape(long: number, wide: number, root = 0.3): Shape {
  const half = wide / 2;
  return [
    [-half * root, 0],
    [-half * 0.8, -long * 0.34, -half * 1.12, -long * 0.56, -half, -long * 0.8],
    [-half * 0.86, -long * 1.06, half * 0.86, -long * 1.06, half, -long * 0.8],
    [half * 1.12, -long * 0.56, half * 0.8, -long * 0.34, half * root, 0],
  ];
}

/** One of its tail, from its tip to where it grows: how long and how wide each part of it is. */
export const BANDS = [
  { color: '#6b3d22', long: 25, wide: 8.6 },
  { color: '#f4dfb2', long: 24.2, wide: 7.4 },
  { color: '#cf4f36', long: 20.4, wide: 6.9 },
  { color: '#ee9a3c', long: 17, wide: 6.4 },
  { color: '#8a5230', long: 13.6, wide: 5.8 },
] as const;

/** What is around the head of whoever has it on. */
export const domeShape = (half: number, high: number): Shape => [
  [-half, 0],
  [-half, -high * 0.95, -half * 0.6, -high, 0, -high],
  [half * 0.6, -high, half, -high * 0.95, half, 0],
  [half / 3, 1.6, -half / 3, 1.6, -half, 0],
];

/** Which ones are drawn first: from both sides to the middle, which is in front. */
export function fromTheSides(count: number): number[] {
  const middle = (count - 1) / 2;
  return Array.from({ length: count }, (_, i) => i - middle).sort(
    (a, b) => Math.abs(b) - Math.abs(a),
  );
}

/**
 * The wheel of its tail around where that grows. `turn` is as in the pose of the turkey. Shut, it
 * lies behind it, and is hardly there when it faces us.
 */
export function drawTail(ctx: Ctx, turn: number, fan: number, count = 9): void {
  const side = Math.abs(turn);
  const points = mix(-1.82 * turn, -0.86 * turn, fan);
  const spread = mix(0.16, mix(1.78, 1.02, side), fan);
  const long = mix(mix(0.42, 0.86, side), 1, fan);
  const thin = mix(0.8, 1, fan);
  for (const step of fromTheSides(count)) {
    ctx.save();
    ctx.rotate(points + (step * spread * 2) / (count - 1));
    ctx.scale(thin, long * (1 - 0.03 * Math.abs(step)));
    for (const { color, long: high, wide } of BANDS) {
      trace(ctx, featherShape(high, wide));
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }
}

/** What flies off when it gets away. */
export const FEATHERS = ['#cf4f36', '#ee9a3c', '#f4dfb2', '#99603a', '#b87a49'] as const;

/** One of its own, by its middle: `size` long, and `thin` when we see it from the side. */
export function drawFeather(
  ctx: Ctx,
  at: { x: number; y: number; angle: number; size: number; thin: number },
  color: string,
): void {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(at.angle);
  ctx.scale(at.thin, 1);
  ctx.translate(0, at.size / 2);
  trace(ctx, featherShape(at.size, at.size * 0.46, 0.2));
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#00000038';
  ctx.lineWidth = at.size * 0.07;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, at.size * 0.14);
  ctx.lineTo(0, -at.size * 0.74);
  ctx.stroke();
  ctx.restore();
}

/** The hat with its face on it, for Dan and for the logo. */
export const TURKEY_HAT = {
  color: '#a5683f',
  shade: '#6b3f24',
  beak: '#f7b733',
  beakShade: '#b87a14',
  red: '#e2403c',
  redShade: '#a32328',
  /** The wheel behind it: how many feathers, how far around, how big, and how far up its middle is. */
  tail: { count: 7, spread: 1.42, size: 0.68, up: 4.5 },
  half: 8.9,
  high: 11,
  eyes: { aside: 3.3, up: 6.6, r: 2.5 },
} as const;
