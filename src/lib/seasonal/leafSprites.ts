/** Draws many leaves at once (see leafLitter.ts), from small pictures of them that are made once. */

import type { Heap, Leaf } from './leafLitter.ts';
import { moundAt } from './leafLitter.ts';
import { drawLeaf, TINTS } from './leafShapes.ts';

type Ctx = CanvasRenderingContext2D;

/** The size of a picture, and how much of it a leaf takes up to each side: its stem sticks out. */
const PICTURE_PX = 44;
const REACH = 1.24;
/** Seen from the side it is still this thick. */
const THINNEST = 0.13;
/** For MS Paint there is one for every few degrees that it is turned, and for how flat it looks. */
const TURNS = 16;
const FLATS = 4;
/** Under the leaves of a heap. */
const GROUND = '#5d3417';
/** How much of the heap that is, when there are so many of them. */
const filled = (leaves: number) => 0.3 + 0.5 * Math.min(1, leaves / 45);

/** What counts for how a leaf looks. */
type Look = Pick<
  Leaf,
  'x' | 'y' | 'size' | 'grown' | 'turn' | 'tilt' | 'flip' | 'kind' | 'tint' | 'front'
>;

/** Old brown ones at the bottom, for where others don't cover it: `x` in parts of its width. */
const OLD_ONES: readonly Look[] = Array.from({ length: 15 }, (_, i) => ({
  x: ((0.5 + i * 0.618) % 1) * 1.7 - 0.85,
  y: 0,
  size: 8 + ((i * 5) % 4),
  grown: 1,
  turn: i * 2.4,
  tilt: 0,
  flip: 0.5 * Math.sin(i * 1.7),
  kind: i % 3,
  tint: 5,
  front: false,
}));

const blank = (size: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
};

const rgb = (color: string) =>
  [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)) as [number, number, number];

/** Every pixel is either solid and in one of these colors, or empty. */
function harden(ctx: Ctx, size: number, colors: readonly string[]): void {
  const image = ctx.getImageData(0, 0, size, size);
  const { data } = image;
  const all = colors.map(rgb);
  for (let i = 0; i < data.length; i += 4) {
    const solid = data[i + 3]! > 100;
    data[i + 3] = solid ? 255 : 0;
    if (!solid) continue;
    const away = ([r, g, b]: [number, number, number]) =>
      Math.abs(r - data[i]!) + Math.abs(g - data[i + 1]!) + Math.abs(b - data[i + 2]!);
    const nearest = [...all].sort((one, other) => away(one) - away(other))[0]!;
    [data[i], data[i + 1], data[i + 2]] = nearest;
  }
  ctx.putImageData(image, 0, 0);
}

export interface LeafPainter {
  /** `pixels` are the big ones of MS Paint. */
  draw(ctx: Ctx, leaves: readonly Leaf[], pixels: boolean): void;
  heap(ctx: Ctx, heap: Heap, pixels: boolean): void;
}

export function createLeafPainter(): LeafPainter {
  const soft = new Map<number, HTMLCanvasElement>();
  const hard = new Map<string, HTMLCanvasElement>();

  function softOf(kind: number, tint: number, back: boolean): HTMLCanvasElement {
    const key = (kind * TINTS.length + tint) * 2 + Number(back);
    const made = soft.get(key);
    if (made) return made;
    const { canvas, ctx } = blank(PICTURE_PX);
    if (ctx) {
      ctx.translate(PICTURE_PX / 2, PICTURE_PX / 2);
      ctx.scale(PICTURE_PX / 2 / REACH, PICTURE_PX / 2 / REACH);
      drawLeaf(ctx, kind, tint, back);
    }
    soft.set(key, canvas);
    return canvas;
  }

  function hardOf({ kind, tint, size, turn, tilt }: Look, flat: number): HTMLCanvasElement {
    const back = flat < 0;
    const turned = ((Math.round((turn / Math.PI / 2) * TURNS) % TURNS) + TURNS) % TURNS;
    const steps = Math.max(1, Math.round(Math.abs(flat) * FLATS));
    const [radius, tips] = [Math.round(size), Math.round(tilt * 3)];
    const key = [kind, tint, Number(back), turned, steps, radius, tips].join();
    const made = hard.get(key);
    if (made) return made;
    const width = 2 * Math.ceil(radius * REACH) + 2;
    const { canvas, ctx } = blank(width);
    if (ctx) {
      ctx.translate(width / 2, width / 2);
      ctx.rotate(tips / 3);
      ctx.scale(1, steps / FLATS);
      ctx.rotate((turned / TURNS) * Math.PI * 2);
      ctx.scale(radius, radius);
      drawLeaf(ctx, kind, tint, back);
      const { face, edge, back: other } = TINTS[tint]!;
      harden(ctx, width, back ? [other, face] : [face, edge]);
    }
    hard.set(key, canvas);
    return canvas;
  }

  function draw(ctx: Ctx, leaves: readonly Look[], pixels: boolean): void {
    ctx.save();
    if (pixels) ctx.imageSmoothingEnabled = false;
    for (const leaf of leaves) {
      const { x, y, size, grown, turn, tilt, flip, kind, tint } = leaf;
      if (grown < 0.05) continue;
      const seen = Math.cos(flip);
      const flat = Math.sign(seen || 1) * Math.max(THINNEST, Math.abs(seen));
      if (pixels) {
        if (grown < 0.5) continue;
        const picture = hardOf(leaf, flat);
        ctx.drawImage(
          picture,
          Math.round(x - picture.width / 2),
          Math.round(y - picture.width / 2),
        );
        continue;
      }
      const wide = size * REACH * grown;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ctx.scale(1, flat);
      ctx.rotate(turn);
      ctx.drawImage(softOf(kind, tint, seen < 0), -wide, -wide, 2 * wide, 2 * wide);
      ctx.restore();
    }
    ctx.restore();
  }

  return {
    draw,
    heap(ctx, heap, pixels) {
      const { x, wide, high, dent, leaves } = heap;
      // Nothing can be seen through it.
      if (leaves.length > 9) {
        const part = filled(leaves.length);
        ctx.fillStyle = GROUND;
        ctx.beginPath();
        ctx.moveTo(x - wide * part, 0);
        for (let at = -1; at <= 1.001; at += 1 / 12) {
          const [atX, atY] = [x + at * wide * part, -moundAt(at, dent) * high * part];
          if (pixels) ctx.lineTo(Math.round(atX), Math.round(atY));
          else ctx.lineTo(atX, atY);
        }
        ctx.lineTo(x + wide * part, 0);
        ctx.fill();
        const spread = wide * Math.min(1, part + 0.1);
        draw(
          ctx,
          OLD_ONES.map((leaf) => ({
            ...leaf,
            x: x + leaf.x * spread,
            y: -Math.max(leaf.size * 0.95, moundAt(leaf.x, dent) * high * part * 0.7),
          })),
          pixels,
        );
      }
      for (const front of [false, true]) {
        draw(
          ctx,
          leaves.filter((leaf) => leaf.front === front),
          pixels,
        );
      }
    },
  };
}
