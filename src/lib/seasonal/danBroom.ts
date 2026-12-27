/** What Dan rides on at Halloween (see danBoard.ts). */

import { limb, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';

type Ctx = CanvasRenderingContext2D;

/** How long it is, how much of that are its bristles, and how thick its handle is to each side. */
export const BROOM = 66;
const BRISTLES = 21;
export const HANDLE = 1.8;

const WOOD = { color: '#b47a43', shade: '#7b4a22', light: '#d9a36a' };
const STRAW = { color: '#e3b04b', shade: '#a8741f', light: '#f6d27e' };
const STRING = '#d5632a';

/** The far end of each bunch of its bristles: how far to the side, and how much shorter it is. */
const BUNCHES = [
  [-6.6, 2.6],
  [-4.4, 0.6],
  [-2, 1.6],
  [0.4, 0],
  [2.6, 1.3],
  [4.7, 0.3],
  [6.4, 3],
] as const;

/**
 * The end of its handle is where we are, and its bristles are to the right of that. When it
 * flies (`power`), they are blown together, and flutter.
 */
export function drawBroom(
  ctx: Ctx,
  { lean, power, clock }: { lean: number; power: number; clock: number },
): void {
  // The light comes from the upper left, whichever way it is turned.
  const lit = Math.max(-1, Math.min(1, -1.13 * Math.sin(lean) - 0.65 * Math.cos(lean)));
  const neck = BROOM - BRISTLES;
  /** It has grown a bit crooked. */
  const bent = (x: number): Spot => [x, 0.9 * Math.sin((x / neck) * Math.PI * 1.35)];
  const handle = (color: string, wide: number, up = 0) => {
    const spots = [0, 9, 18, 27, 36, neck + 3].map((x): Spot => {
      const [at, y] = bent(x);
      return [at, y + up];
    });
    limb(ctx, color, wide, ...spots);
  };
  handle(WOOD.shade, 2 * HANDLE + 0.5);
  handle(WOOD.color, 2 * HANDLE - 0.7, 0.3 * lit);
  handle(WOOD.light, 0.8, 0.75 * lit);
  // Where a twig once was.
  limb(ctx, WOOD.shade, 1.1, [31.5, 1.1], [32.6, 1.3]);

  const tip = ([side, less]: readonly [number, number], index: number): Spot => {
    const sways = Math.sin(clock * 23 + index * 1.7) * 0.9 * power;
    return [BROOM - less + 2.6 * power, side * (1 - 0.34 * power) + sways];
  };
  const tips = BUNCHES.map(tip);
  const straw = (more: number) => {
    ctx.beginPath();
    ctx.moveTo(neck - 0.5, -2.3 - more);
    ctx.bezierCurveTo(neck + 5, -3.4 - more, neck + 7, -7.4 - more, ...tips[0]!);
    for (const [i, [x, y]] of tips.entries()) {
      const next = tips[i + 1];
      if (!next) break;
      // They are frayed at the end.
      ctx.lineTo(mix(x, next[0], 0.5) - 2.6, mix(y, next[1], 0.5));
      ctx.lineTo(next[0] + more, next[1]);
    }
    ctx.bezierCurveTo(neck + 7, 7.4 + more, neck + 5, 3.4 + more, neck - 0.5, 2.3 + more);
    ctx.closePath();
  };
  straw(0.7);
  ctx.fillStyle = STRAW.shade;
  ctx.fill();
  ctx.save();
  straw(0);
  ctx.clip();
  ctx.fillStyle = STRAW.color;
  ctx.translate(0, 1.7 * lit);
  straw(0);
  ctx.fill();
  ctx.translate(0, -1.7 * lit);
  for (const [i, [x, y]] of tips.entries()) {
    ctx.strokeStyle = i % 2 ? STRAW.light : STRAW.shade;
    ctx.lineWidth = i % 2 ? 1 : 0.8;
    ctx.beginPath();
    ctx.moveTo(neck, y * 0.24);
    ctx.quadraticCurveTo(neck + 8, y * 0.9, x - 2, y);
    ctx.stroke();
  }
  ctx.restore();
  // The string that holds them together.
  for (const [at, half] of [
    [neck + 1.2, 2.9],
    [neck + 4.2, 3.9],
  ] as const) {
    limb(ctx, STRING, 1.6, [at, -half], [at + 0.5, half]);
  }
}
