/** What everything about Dan is drawn with (see danLooks.ts). */

export type Spot = readonly [x: number, y: number];

export const mix = (from: number, to: number, part: number) => from + (to - from) * part;
/** From 0 to 1, with a soft start and end. */
export const smooth = (part: number) => part * part * (3 - 2 * part);
/** The same between these two points in time. */
export const during = (time: number, from: number, to: number) =>
  smooth(Math.min(1, Math.max(0, (time - from) / (to - from))));

/**
 * Take everything off a canvas, however many of its pixels there are to one of the page. That is
 * less than one when someone zooms out.
 */
export function wipe(ctx: CanvasRenderingContext2D): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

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

/** The outline of a star with four rays. */
export function traceSparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const far = i % 2 ? size * 0.32 : size;
    ctx.lineTo(x + Math.sin((i * Math.PI) / 4) * far, y - Math.cos((i * Math.PI) / 4) * far);
  }
  ctx.closePath();
}
