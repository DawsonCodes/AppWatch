/**
 * Snow that settles on top of a box on the page: a row of narrow columns that
 * landing flakes raise, and that slide down where they get steep. A thin even
 * layer forms first, which slowly grows into mounds. The pointer digs through
 * the snow and throws some of it up (the rest becomes snowballs, see
 * snowballs.ts), and the wind blows specks off the top.
 *
 * Positions are relative to the box: x from its left edge, y down from its
 * top edge, so snow above the box has a negative y.
 */

export interface PileStyle {
  color: string;
  /** Loose bits in the air. */
  bits: string;
  /** Darker side of a snowball. */
  shade: string;
  /** Outline for themes where white alone wouldn't show; '' for none. */
  edge: string;
  /** Hard square pixels (MS Paint) instead of smooth shapes. */
  pixels: boolean;
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Share of gravity it feels: blown specks hang in the air. */
  weight: number;
  /** Seconds left before it is gone. */
  life: number;
  /** Snow it adds to the pile where it lands, in square px. */
  snow: number;
}

export const COLUMN_PX = 4;
/** Depth of the first even layer. */
const LAYER = 9;
/** The mounds on top of it: up to this deep on a wide box, less on a phone. */
const MOUNDS = 21;
/** Snow lands this much slower on the mounds than on a bare box. */
const MOUND_PACE = 0.4;
/** Narrower boxes hold no snow. */
const MIN_WIDTH = 80;
/** The pile rounds off over this distance at its ends. */
const SHOULDER = 16;
/** Largest height difference between neighboring columns before snow slides. */
const STEEPEST = 1.8;
/** Share of any smaller difference that evens out each step. */
const SETTLING = 0.002;
/** How far a landed flake spreads to each side, in columns. */
const SPREAD = 9;
const BRUSH_REACH = 13;
/** Half the length of a footprint. */
const FOOT = 6;
const MAX_BITS = 80;
const GRAVITY = 420;
/** Specks per second that a wind of 100 px per second lifts off the pile. */
const BLOWN_PER_S = 22;
/** Leaves room for the bits that sweeping throws up. */
const MAX_BLOWN = 45;

export interface SnowPile {
  readonly width: number;
  /** Height of each column, in px. */
  readonly heights: readonly number[];
  /** How deep it is at `x`. */
  depthAt(x: number): number;
  readonly bits: readonly Bit[];
  /** Follow the box's width and corner radius, and the free space above it. */
  fit(width: number, radius: number, room?: number): void;
  /** Settle a flake that moved from `fromY` to `toY`; true if it landed. */
  catchFlake(x: number, fromY: number, toY: number, amount: number): boolean;
  /** Sweep snow from around a pointer that moved by `dx`; returns how much, in square px. */
  brush(x: number, y: number, dx: number, random?: () => number): number;
  /** Take a share (0 to 1) of the snow within `reach` of `x`; returns how much. */
  take(x: number, reach: number, share: number): number;
  /** Put `area` square px of snow down around `x`. */
  add(x: number, area: number): void;
  /** Step on it: `share` (0 to 1) of what is under a foot is pushed aside. */
  tread(x: number, share: number): void;
  /** Throw loose bits from a spot. */
  scatter(x: number, y: number, vx: number, count: number, random?: () => number): void;
  /** Blow a ball of snow apart: chunks fly out, and pile up again where they land. */
  burst(x: number, y: number, r: number, vx: number, random?: () => number): void;
  /** Let the wind, in px per second at each `x`, lift specks off the high spots. */
  blow(seconds: number, windAt: (x: number) => number, random?: () => number): void;
  step(seconds: number): void;
  draw(ctx: CanvasRenderingContext2D, style: PileStyle): void;
  clear(): void;
}

/**
 * The most snow a column holds: rounded at the ends, in uneven mounds between,
 * and no deeper than the free `room` above the box.
 */
export function pileLimit(column: number, columns: number, room = Infinity): number {
  const width = (columns - 1) * COLUMN_PX;
  const fromEnd = Math.min(column, columns - 1 - column) * COLUMN_PX;
  const rounded = (shoulder: number) => {
    const inward = 1 - Math.min(1, fromEnd / shoulder);
    return Math.sqrt(1 - inward * inward);
  };
  const uneven = 0.91 + 0.06 * Math.sin(column / 11) + 0.03 * Math.sin(column / 4.3 + 1);
  const layer = LAYER * (0.35 + 0.65 * rounded(SHOULDER)) * uneven;
  const along = (column / Math.max(1, columns - 1)) * Math.PI * 2;
  const mound = 0.68 + 0.22 * Math.sin(along * 2.2 - 0.6) + 0.1 * Math.sin(along * 4.7 + 1);
  const deep = Math.min(MOUNDS * Math.max(0.25, Math.min(1, (width - 260) / 260)), room - LAYER);
  return layer + deep * mound * rounded(SHOULDER * 5);
}

export function createSnowPile(): SnowPile {
  let boxWidth = 0;
  let corner = 0;
  let space = Infinity;
  let heights: number[] = [];
  let bits: Bit[] = [];

  const columnAt = (x: number) => Math.round(x / COLUMN_PX);

  /** How far the box's rounded corner lies below its top edge at `x`. */
  function drop(x: number): number {
    const inward = corner - Math.min(x, boxWidth - x);
    if (inward <= 0) return 0;
    return corner - Math.sqrt(Math.max(0, corner * corner - inward * inward));
  }

  function slide(): void {
    for (let column = 1; column < heights.length; column++) {
      const fall = heights[column]! - heights[column - 1]!;
      const extra = Math.max(0, Math.abs(fall) - STEEPEST);
      const moved = (extra / 6) * Math.sign(fall) + fall * SETTLING;
      heights[column]! -= moved;
      heights[column - 1]! += moved;
    }
    heights.forEach((height, column) => {
      heights[column] = Math.min(height, pileLimit(column, heights.length, space));
    });
  }

  function take(x: number, reach: number, share: number): number {
    const middle = columnAt(x);
    const columns = Math.max(1, Math.ceil(reach / COLUMN_PX));
    let area = 0;
    for (let column = middle - columns; column <= middle + columns; column++) {
      const height = heights[column];
      if (!height) continue;
      const near = 1 - Math.abs(column - middle) / (columns + 1);
      const taken = height * Math.min(1, near * share);
      heights[column] = height - taken;
      area += taken * COLUMN_PX;
    }
    return area;
  }

  /** `pace` is the share that stays on snow that is already deep. */
  function add(x: number, area: number, pace = 1): void {
    const middle = columnAt(x);
    for (let offset = -SPREAD; offset <= SPREAD; offset++) {
      const height = heights[middle + offset];
      if (height === undefined) continue;
      const room = pileLimit(middle + offset, heights.length, space) - height;
      if (room <= 0) continue;
      const share = (SPREAD + 1 - Math.abs(offset)) / (SPREAD + 1) ** 2;
      const kept = area * share * (height < LAYER * 0.8 ? 1 : pace);
      heights[middle + offset] = height + Math.min(room, kept / COLUMN_PX);
    }
  }

  function tread(x: number, share: number): void {
    const area = take(x, FOOT, share);
    for (const side of [-1, 1]) {
      const column = columnAt(x + side * FOOT * 2);
      if (heights[column] === undefined) continue;
      const room = pileLimit(column, heights.length, space) + 2 - heights[column];
      heights[column] += Math.min(Math.max(0, room), (area * 0.4) / COLUMN_PX);
    }
  }

  function scatter(x: number, y: number, vx: number, count: number, random = Math.random): void {
    for (let i = 0; i < count && bits.length < MAX_BITS; i++) {
      bits.push({
        x: x + (random() - 0.5) * 10,
        y: y + (random() - 0.5) * 6,
        vx: vx * (0.4 + random() * 0.7) + (random() - 0.5) * 70,
        vy: -30 - random() * 80,
        size: 1.5 + random() * 2,
        weight: 1,
        life: 0.5 + random() * 0.5,
        snow: 0,
      });
    }
  }

  return {
    get width() {
      return boxWidth;
    },
    depthAt: (x) => heights[columnAt(x)] ?? 0,
    get heights() {
      return heights;
    },
    get bits() {
      return bits;
    },

    fit(width, radius, room = Infinity) {
      corner = radius;
      space = room;
      if (width === boxWidth) return;
      boxWidth = width;
      const columns = width < MIN_WIDTH ? 0 : Math.floor(width / COLUMN_PX) + 1;
      // Keep the shape when the box is resized.
      const old = heights;
      heights = Array.from({ length: columns }, (_, column) => {
        const from = Math.round((column / (columns - 1)) * (old.length - 1));
        return Math.min(old[from] ?? 0, pileLimit(column, columns, space));
      });
    },

    catchFlake(x, fromY, toY, amount) {
      const middle = columnAt(x);
      if (middle < 0 || middle >= heights.length) return false;
      const surface = drop(x) - heights[middle]!;
      if (fromY > surface || toY < surface) return false;
      add(x, amount, MOUND_PACE);
      return true;
    },

    brush(x, y, dx, random) {
      const middle = columnAt(x);
      const top = drop(x) - (heights[middle] ?? 0);
      if (y > 8 || y < top - 8) return 0;
      // Dig down to a little below the pointer, with sloping sides.
      const depth = Math.max(0, -y - 7);
      const columns = Math.ceil(BRUSH_REACH / COLUMN_PX);
      let area = 0;
      for (let offset = -columns; offset <= columns; offset++) {
        const height = heights[middle + offset];
        if (!height) continue;
        const cut = Math.max(0, height - depth - (offset * COLUMN_PX) ** 2 / 30) * 0.8;
        heights[middle + offset] = height - cut;
        area += cut * COLUMN_PX;
      }
      const speed = Math.max(-120, Math.min(120, dx * 8));
      if (area > 6) scatter(x, (y + top) / 2, speed, Math.min(4, Math.ceil(area / 30)), random);
      return area;
    },

    add,
    take,
    tread,
    scatter,

    burst(x, y, r, vx, random = Math.random) {
      const chunks = Math.round(10 + r);
      for (let i = 0; i < chunks; i++) {
        const around = random() * Math.PI * 2;
        const out = Math.sqrt(random());
        bits.push({
          x: x + Math.cos(around) * out * r,
          y: y + Math.sin(around) * out * r,
          vx: vx + Math.cos(around) * out * (60 + r * 6),
          vy: -50 - random() * (60 + r * 6),
          size: 2 + random() * (1.5 + r * 0.16),
          weight: 1,
          life: 3,
          snow: (Math.PI * r * r) / chunks,
        });
      }
    },

    blow(seconds, windAt, random = Math.random) {
      if (heights.length === 0 || bits.length >= MAX_BLOWN) return;
      const spots = [0, 1, 2].map(() => Math.floor(random() * heights.length));
      const column = spots.reduce((best, spot) => (heights[spot]! > heights[best]! ? spot : best));
      const x = column * COLUMN_PX;
      const wind = windAt(x);
      if (heights[column]! < 2.5) return;
      if (random() > (Math.abs(wind) / 100) * BLOWN_PER_S * seconds) return;
      bits.push({
        x,
        y: drop(x) - heights[column]! - random() * 2,
        vx: wind * (0.7 + random() * 0.6),
        vy: -6 - random() * 16,
        size: 0.5 + random() * 1.1,
        weight: 0.05,
        life: 0.7 + random() * 0.9,
        snow: 0,
      });
    },

    step(seconds) {
      slide();
      for (const bit of bits) {
        bit.vy += GRAVITY * bit.weight * seconds;
        bit.x += bit.vx * seconds;
        bit.y += bit.vy * seconds;
        bit.life -= seconds;
        const height = heights[columnAt(bit.x)];
        if (!bit.snow || bit.vy < 0 || height === undefined) continue;
        if (bit.y < drop(bit.x) - height || bit.y > 20) continue;
        add(bit.x, bit.snow);
        bit.life = 0;
      }
      bits = bits.filter((bit) => bit.life > 0);
    },

    draw(ctx, { color, bits: bitColor, edge, pixels }) {
      ctx.fillStyle = color;
      if (heights.some((height) => height > 0.3)) {
        if (pixels) {
          heights.forEach((height, column) => {
            const tall = Math.round(height / 2) * 2;
            const x = column * COLUMN_PX;
            if (tall > 0) ctx.fillRect(x, -tall, Math.min(COLUMN_PX, boxWidth - x), tall);
          });
        } else {
          const at = (column: number): [number, number] => {
            const x = Math.min(column * COLUMN_PX, boxWidth);
            return [x, drop(x) - heights[column]!];
          };
          const top = new Path2D();
          top.moveTo(0, drop(0));
          top.lineTo(...at(0));
          for (let column = 1; column < heights.length; column++) {
            // Curve through the midpoints, so the columns never show.
            const [x0, y0] = at(column - 1);
            const [x1, y1] = at(column);
            top.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
          }
          top.lineTo(...at(heights.length - 1));
          const shape = new Path2D(top);
          // Back along the box's edge, tucked 1px behind its border.
          for (let x = boxWidth; x >= 0; x -= x > corner && x <= boxWidth - corner ? 8 : 1) {
            shape.lineTo(x, drop(x) + 1);
          }
          ctx.fill(shape);
          if (edge) {
            ctx.globalAlpha = 0.45;
            ctx.strokeStyle = edge;
            ctx.lineWidth = 1;
            ctx.stroke(top);
            ctx.globalAlpha = 1;
          }
        }
      }
      ctx.fillStyle = bitColor;
      for (const { x, y, size, life } of bits) {
        ctx.globalAlpha = Math.min(1, life * 3);
        if (pixels) {
          ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, y, size / 2 + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },

    clear() {
      heights = heights.map(() => 0);
      bits = [];
    },
  };
}
