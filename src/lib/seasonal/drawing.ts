/** What everything about Dan is drawn with (see danLooks.ts). */

export type Spot = readonly [x: number, y: number];

export const mix = (from: number, to: number, part: number) => from + (to - from) * part;

export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A limb or anything else that is a thick line. */
export function limb(
  ctx: CanvasRenderingContext2D,
  color: string,
  size: number,
  ...points: Spot[]
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}
