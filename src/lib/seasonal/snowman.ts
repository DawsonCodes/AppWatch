/**
 * What makes a stack of snowballs a snowman (see snowballs.ts), and can come off
 * him again. On its own, because Dan carries these around too.
 */

import type { Ball } from './snowballs.ts';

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

export const COAL = '#23272e';
/** How long a new one waves for. */
const WAVE_S = 1.8;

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

/** How the tip of a snowman's hat hangs: it swings slowly, and flies up in the wind. */
export function hatFlop({ seconds, flutter, hatSide }: Ball): number {
  const sway = 0.05 * Math.sin(seconds * 1.6);
  const wind = flutter + 0.12 * flutter * Math.sin(seconds * 9);
  return hatSide * (1 + sway - 0.75 * Math.abs(wind));
}
