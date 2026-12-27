/** What hats are drawn with (see danHats.ts and danCostumes.ts). */

export type Ctx = CanvasRenderingContext2D;
export const WHOLE = Math.PI * 2;

/** How far around him the front of a hat is when he is turned all the way. We still see all of his face. */
export const TURNS = 1.05;
/** How much lower than at his ears a hat is in front. */
export const SAGS = 1.2;

/** Something on a hat, that far around from its front: how far to our right it is, and how close to us. */
export function around(angle: number, turn: number): { side: number; near: number } {
  const at = angle + TURNS * turn;
  return { side: Math.sin(at), near: Math.cos(at) };
}

/** What is on it in so many places, with the same distance between them. Only what we see. */
export function* spaced(
  count: number,
  turn: number,
  from = 0,
): Generator<{ side: number; near: number }> {
  for (let i = 0; i < count; i++) {
    const spot = around(((i + from) / count) * WHOLE, turn);
    if (spot.near > 0) yield spot;
  }
}

/**
 * Something round: in its shade first, and on that in its color, a bit closer to the light.
 * That can be drawn a little smaller (`less`), for an edge all around. Whatever is `on` it
 * doesn't go over its edge.
 */
export function solid(
  ctx: Ctx,
  outline: (less: number) => void,
  color: string,
  shade: string,
  depth: number,
  on: () => void = () => undefined,
): void {
  ctx.save();
  ctx.beginPath();
  outline(0);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.clip();
  ctx.save();
  ctx.translate(-depth, -depth * 0.45);
  ctx.beginPath();
  outline(EDGE);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  on();
  ctx.restore();
}

const EDGE = 0.65;

/** One of several circles that become one shape. */
export function disc(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.moveTo(x + r, y);
  ctx.arc(x, y, r, 0, WHOLE);
}

/** Where the light falls on it. */
export function shine(ctx: Ctx, x: number, y: number, long: number, lean: number): void {
  const { globalAlpha } = ctx;
  ctx.globalAlpha = globalAlpha * 0.24;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, y, long * 0.4, long, lean, 0, WHOLE);
  ctx.fill();
  ctx.globalAlpha = globalAlpha;
}
