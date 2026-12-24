/**
 * Snow that settles on top of the search box. The pile is a row of narrow
 * columns: flakes raise the ones they land on, steep spots slide down to
 * their neighbors, and the pointer brushes snow off as loose bits that fall.
 */

export interface Ledge {
  /** Top-left corner and width, in px on the page's visible area. */
  x: number;
  y: number;
  width: number;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Seconds left before it is gone. */
  life: number;
}

export const COLUMN_PX = 4;
const MAX_HEIGHT = 11;
/** The pile starts this far in from the box's rounded corners. */
const INSET = 5;
/** ...and reaches its full height this much further in. */
const SHOULDER = 34;
/** Largest height difference between neighboring columns before snow slides. */
const STEEPEST = 1.6;
/** How far a landed flake spreads to each side, in columns. */
const SPREAD = 5;
const BRUSH_REACH = 15;
const MAX_BITS = 70;
const GRAVITY = 420;

export interface SnowPile {
  /** Height of each column, in px. */
  readonly heights: readonly number[];
  readonly bits: readonly Bit[];
  /** Follow the box as it scrolls or changes size; null while it isn't shown. */
  moveTo(ledge: Ledge | null): void;
  /** Settle a flake that moved from `fromY` to `toY`; true if it landed. */
  catchFlake(x: number, fromY: number, toY: number, size: number): boolean;
  /** Brush off the snow around the pointer, which moved by `dx`. */
  brush(x: number, y: number, dx: number, random?: () => number): void;
  step(seconds: number): void;
  draw(ctx: CanvasRenderingContext2D, style: PileStyle): void;
  clear(): void;
}

export interface PileStyle {
  color: string;
  /** Outline for themes where white alone wouldn't show; '' for none. */
  edge: string;
  /** Hard square steps (MS Paint) instead of a smooth outline. */
  pixels: boolean;
}

/** The most snow a column holds: rounded at the ends, slightly uneven between. */
export function pileLimit(column: number, columns: number): number {
  const fromEnd = Math.min(column, columns - 1 - column) * COLUMN_PX;
  const shoulder = Math.min(1, fromEnd / SHOULDER);
  const uneven = 0.84 + 0.1 * Math.sin(column / 7) + 0.06 * Math.sin(column / 3.1 + 1);
  return MAX_HEIGHT * Math.sin((shoulder * Math.PI) / 2) * uneven;
}

export function createSnowPile(): SnowPile {
  let ledge: Ledge | null = null;
  let heights: number[] = [];
  let bits: Bit[] = [];

  const left = () => ledge!.x + INSET;
  const columnAt = (x: number) => Math.round((x - left()) / COLUMN_PX);

  function moveTo(next: Ledge | null): void {
    ledge = next && next.width > SHOULDER * 2 ? next : null;
    if (!ledge) return;
    const columns = Math.floor((ledge.width - INSET * 2) / COLUMN_PX) + 1;
    if (columns === heights.length) return;
    // Keep the shape when the box is resized.
    const old = heights;
    heights = Array.from({ length: columns }, (_, column) => {
      const from = Math.round((column / (columns - 1)) * (old.length - 1));
      return Math.min(old[from] ?? 0, pileLimit(column, columns));
    });
  }

  function slide(): void {
    for (let column = 1; column < heights.length; column++) {
      const drop = heights[column]! - heights[column - 1]!;
      const extra = Math.abs(drop) - STEEPEST;
      if (extra <= 0) continue;
      const moved = (extra / 2) * 0.5 * Math.sign(drop);
      heights[column]! -= moved;
      heights[column - 1]! += moved;
    }
  }

  return {
    get heights() {
      return heights;
    },
    get bits() {
      return bits;
    },
    moveTo,

    catchFlake(x, fromY, toY, size) {
      if (!ledge) return false;
      const middle = columnAt(x);
      if (middle < 0 || middle >= heights.length) return false;
      const surface = ledge.y - heights[middle]!;
      if (fromY > surface || toY < surface) return false;
      for (let offset = -SPREAD; offset <= SPREAD; offset++) {
        const column = middle + offset;
        if (column < 0 || column >= heights.length) continue;
        const room = pileLimit(column, heights.length) - heights[column]!;
        if (room <= 0) continue;
        const share = 1 - Math.abs(offset) / (SPREAD + 1);
        heights[column]! += Math.min(room, size * 0.3 * share);
      }
      return true;
    },

    brush(x, y, dx, random = Math.random) {
      if (!ledge || y < ledge.y - MAX_HEIGHT - 8 || y > ledge.y + 8) return;
      const middle = columnAt(x);
      const reach = Math.ceil(BRUSH_REACH / COLUMN_PX);
      const throwX = Math.max(-140, Math.min(140, dx * 9));
      for (let column = middle - reach; column <= middle + reach; column++) {
        const height = heights[column];
        if (!height || height < 0.4) continue;
        const near = 1 - Math.abs(column - middle) / (reach + 1);
        const taken = height * near * 0.75;
        heights[column] = height - taken;
        if (taken < 0.8 || bits.length >= MAX_BITS) continue;
        bits.push({
          x: left() + column * COLUMN_PX,
          y: ledge.y - height,
          vx: throwX * (0.5 + random() * 0.7) + (random() - 0.5) * 40,
          vy: -30 - random() * 70,
          size: 1.5 + random() * 2.5,
          life: 0.6 + random() * 0.5,
        });
      }
    },

    step(seconds) {
      if (ledge) slide();
      for (const bit of bits) {
        bit.vy += GRAVITY * seconds;
        bit.x += bit.vx * seconds;
        bit.y += bit.vy * seconds;
        bit.life -= seconds;
      }
      bits = bits.filter((bit) => bit.life > 0);
    },

    draw(ctx, { color, edge, pixels }) {
      ctx.fillStyle = color;
      if (ledge && heights.some((height) => height > 0.3)) {
        const start = left();
        // One px lower, tucked behind the box's own border.
        const floor = ledge.y + 1;
        if (pixels) {
          heights.forEach((height, column) => {
            const step = Math.round(height / 2) * 2;
            if (step > 0) {
              const x = Math.round(start + column * COLUMN_PX);
              ctx.fillRect(x, Math.round(floor) - step, COLUMN_PX, step);
            }
          });
        } else {
          const top = new Path2D();
          top.moveTo(start, floor);
          for (let column = 1; column < heights.length; column++) {
            // Curve through the midpoints, so the columns never show.
            const x = start + column * COLUMN_PX;
            const before = floor - heights[column - 1]!;
            const middle = (before + floor - heights[column]!) / 2;
            top.quadraticCurveTo(x - COLUMN_PX, before, x - COLUMN_PX / 2, middle);
          }
          top.lineTo(start + (heights.length - 1) * COLUMN_PX, floor);
          ctx.fill(top);
          if (edge) {
            ctx.save();
            ctx.globalAlpha = 0.45;
            ctx.strokeStyle = edge;
            ctx.lineWidth = 1;
            ctx.stroke(top);
            ctx.restore();
          }
        }
      }
      for (const { x, y, size, life } of bits) {
        ctx.globalAlpha = Math.min(1, life * 3);
        if (pixels) {
          ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(size), Math.ceil(size));
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, y, size / 2 + 0.4, 0, Math.PI * 2);
        ctx.fill();
        if (edge) {
          ctx.globalAlpha *= 0.5;
          ctx.strokeStyle = edge;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      heights = heights.map(() => 0);
      bits = [];
    },
  };
}
