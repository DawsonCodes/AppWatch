/** Shapes that are drawn on the page and on a canvas, so that one can take over from the other. */

/** Where it starts, and then lines (x, y) and curves (two handles, and where they lead to). */
export type Shape = readonly (readonly number[])[];

const short = (value: number) => Number(value.toFixed(2));

/** The same shape for an SVG. */
export const pathOf = (shape: Shape): string =>
  shape
    .map((to, i) => `${i === 0 ? 'M' : to.length > 2 ? 'C' : 'L'}${to.map(short).join(' ')}`)
    .join('');

/** Go along a shape on a canvas, to fill it or draw its edge. */
export function trace(ctx: CanvasRenderingContext2D, shape: Shape): void {
  ctx.beginPath();
  shape.forEach((to, i) => {
    const [a, b, c, d, x, y] = to as [number, number, number, number, number, number];
    if (i === 0) ctx.moveTo(a, b);
    else if (to.length > 2) ctx.bezierCurveTo(a, b, c, d, x, y);
    else ctx.lineTo(a, b);
  });
}
