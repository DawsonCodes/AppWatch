/**
 * The cake that Dan brings on AppWatch's birthday (see dan.ts), with one candle for every
 * year. The more of them there are, the more tiers it has. It is drawn around the middle of
 * its foot, in his units, so what is above it has a negative y.
 */

import { circle, during, limb, mix } from './drawing.ts';
import type { Spot } from './drawing.ts';

interface Tier {
  /** From its middle to its side, and where its upper and lower end are. */
  wide: number;
  top: number;
  bottom: number;
}

interface Candle {
  /** Where it stands. */
  x: number;
  y: number;
  /** On which tier, and whether that is in front of the next one. */
  tier: number;
  front: boolean;
  /** Which of the colors it has. */
  color: number;
  /** Where in its flicker its flame is. */
  phase: number;
}

export interface Cake {
  tiers: readonly Tier[];
  /** Those that are further away come first. */
  candles: readonly Candle[];
  /** How thick and how long they are. */
  thick: number;
  long: number;
  /** From its middle to the edge of the plate, and to the outermost candle. */
  wide: number;
  spread: number;
  /** From its foot to the tips of the flames. */
  high: number;
}

/** How high the plate is on its stand. */
export const STAND = 10;
/** How much of a circle can be seen from the side. */
const SQUASH = 0.24;
/** From this age on it has another tier. The sizes are from the middle to the side, and up. */
const SIZES: readonly {
  from: number;
  tiers: readonly (readonly [wide: number, high: number])[];
}[] = [
  {
    from: 30,
    tiers: [
      [26, 12],
      [18.5, 10.5],
      [11, 9.5],
    ],
  },
  {
    from: 10,
    tiers: [
      [21.5, 12.5],
      [13, 11],
    ],
  },
  { from: 0, tiers: [[15.5, 14]] },
];
/** How far the plate sticks out. */
const RIM = 4.5;

/** Split it up in proportion to the weights, without losing any. */
function shared(count: number, weights: readonly number[]): number[] {
  const all = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (count * weight) / all);
  const shares = exact.map(Math.floor);
  const left = count - shares.reduce((sum, share) => sum + share, 0);
  const most = exact.map((part, index) => ({ index, rest: part - shares[index]! }));
  most.sort((a, b) => b.rest - a.rest);
  for (const { index } of most.slice(0, left)) shares[index]!++;
  return shares;
}

/** A cake with exactly this many candles. */
export function bake(count: number): Cake {
  const sizes = SIZES.find(({ from }) => count >= from)!.tiers;
  let bottom = -STAND;
  const tiers = sizes.map(([wide, high]) => {
    const tier = { wide, bottom, top: bottom - high };
    bottom = tier.top;
    return tier;
  });
  // In a ring on every step, and on top.
  const rings = tiers.map(({ wide }, index) => {
    const next = tiers[index + 1];
    return next ? (wide + next.wide) / 2 + 0.4 : wide * (tiers.length > 1 ? 0.66 : 0.6);
  });
  const shares = shared(count, rings);
  // The closer they are, the thinner. The first one is a big one.
  const closest = Math.min(
    ...rings.map((ring, index) =>
      shares[index]! > 1 ? (2 * Math.PI * ring) / shares[index]! : 99,
    ),
  );
  const thick = Math.min(count === 1 ? 3.4 : count < 10 ? 2.5 : 2.2, closest * 0.5);
  const long = count === 1 ? 13 : Math.min(11, Math.max(6, thick * 4.4));

  const candles = tiers.flatMap(({ top }, tier) => {
    const many = shares[tier]!;
    const ring = many === 1 ? 0 : rings[tier]!;
    // Turned so that none of them is right behind another one.
    const first = many === 2 ? 0 : many % 2 === 1 ? Math.PI / 2 : Math.PI / 2 / many;
    return Array.from({ length: many }, (_, index): Candle => {
      const angle = first + (index / many) * Math.PI * 2;
      const [x, near] = [Math.cos(angle) * ring, Math.sin(angle)];
      return {
        ...{ x, y: top + near * ring * SQUASH, tier, front: near > -0.01 },
        color: (index + tier * 2) % CANDLES.length,
        phase: (index * 2.4 + tier * 1.7) % (Math.PI * 2),
      };
    });
  });
  // The last one shouldn't look like the first one next to it.
  candles.sort((a, b) => a.y - b.y);
  return {
    ...{ tiers, candles, thick, long },
    wide: sizes[0]![0] + RIM,
    spread: Math.max(...candles.map(({ x }) => Math.abs(x))),
    high: -tiers.at(-1)!.top + long + flameOf(thick).high,
  };
}

const flameOf = (thick: number) => ({ wide: 0.9 * thick + 0.15, high: 2.4 * thick + 1.6 });

// ------------------------------------------------------------------ The flames

interface Flame {
  /** How big it is: 0 when it is out. */
  size: number;
  lit: boolean;
  /** Seconds until it goes on or out, and since it went out. */
  wait: number;
  out: number;
}

export interface Flames {
  readonly all: readonly Readonly<Flame>[];
  /** How many of them burn. */
  readonly burning: number;
  /** Which way they lean, in radians to the right. */
  readonly lean: number;
  /** Every one of them goes on again, all within this time. */
  light(seconds: number): void;
  /** Blow from that side (-1 is the left): this many go out within this time, the closest ones first. */
  blow(side: number, count: number, seconds: number): void;
  /** `lean` is what the air does to them. */
  step(seconds: number, lean: number): void;
}

/** So long there is some smoke after one went out. */
const SMOKES_S = 2.6;

export function createFlames({ candles }: Cake): Flames {
  const all = candles.map((): Flame => ({ size: 1, lit: true, wait: 0, out: SMOKES_S }));
  let lean = 0;
  let sways = 0;
  /** Which way someone blows, and for how long. */
  let breath = { side: 0, left: 0 };
  return {
    all,
    get burning() {
      return all.filter(({ lit }) => lit).length;
    },
    get lean() {
      return lean;
    },
    light(seconds) {
      const off = all.filter(({ lit }) => !lit);
      off.forEach((flame, index) => {
        flame.wait = 0.01 + (index / off.length) * seconds;
      });
    },
    blow(side, count, seconds) {
      breath = { side, left: seconds };
      const near = all
        .map((flame, index) => ({ flame, far: candles[index]!.x * -side }))
        .filter(({ flame }) => flame.lit)
        .sort((a, b) => a.far - b.far)
        .slice(0, count);
      near.forEach(({ flame }, index) => {
        flame.wait = seconds * (0.3 + (0.6 * (index + 1)) / near.length);
      });
    },
    step(seconds, air) {
      breath.left -= seconds;
      const goal = breath.left > 0 ? -1.15 * breath.side : air;
      sways += ((goal - lean) * 160 - sways * 15) * seconds;
      lean = Math.max(-1.35, Math.min(1.35, lean + sways * seconds));
      for (const flame of all) {
        flame.out += seconds;
        if (flame.wait > 0) {
          flame.wait -= seconds;
          if (flame.wait <= 0) {
            flame.lit = !flame.lit;
            flame.out = flame.lit ? SMOKES_S : 0;
          }
        }
        const rate = flame.lit ? 9 : 22;
        flame.size += (Number(flame.lit) - flame.size) * (1 - Math.exp(-rate * seconds));
        if (flame.size < 0.01 && !flame.lit) flame.size = 0;
      }
    },
  };
}

// ------------------------------------------------------------------ How it looks

const PLATE = '#f3f7fc';
const PLATE_SHADE = '#b9c6d8';
const DOUGH = '#8d5533';
const DOUGH_SHADE = '#6f3f24';
const ICING = '#ff8fc0';
const ICING_SHADE = '#e0679f';
const CREAM = '#fff1dc';
const CREAM_SHADE = '#dfc49c';
const WICK = '#4b3a32';
const SMOKE = '#aab2bd';
/** Every candle has one of these, with stripes. */
const CANDLES = ['#38b6ff', '#ffd23f', '#8f6bff', '#2fd6a5', '#ff7a45', '#ff5fa2'];
/** How far the icing runs down, here and there. */
const DRIPS = [3.4, 6.4, 3, 5.2, 2.6, 6.8, 3.6, 5.6, 2.8];

/** Along the front of a circle, from the left (0) to the right (1). */
const around = (wide: number, y: number, part: number): Spot => {
  const angle = Math.PI * (1 - part);
  return [Math.cos(angle) * wide, y + Math.sin(angle) * wide * SQUASH];
};

function oval(
  ctx: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  wide: number,
  high: number,
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, wide, high, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStand(ctx: CanvasRenderingContext2D, wide: number): void {
  const foot = Math.min(11, wide * 0.5);
  oval(ctx, PLATE_SHADE, 0, -1.4, foot, 1.9);
  oval(ctx, PLATE, 0, -2.2, foot - 0.4, 1.7);
  // Its stem gets wider at both ends.
  ctx.fillStyle = PLATE_SHADE;
  ctx.beginPath();
  ctx.moveTo(-foot * 0.5, -2.4);
  ctx.quadraticCurveTo(-1.6, -4, -1.7, -STAND + 3);
  ctx.quadraticCurveTo(-2.2, -STAND + 1, -6, -STAND);
  ctx.lineTo(6, -STAND);
  ctx.quadraticCurveTo(2.2, -STAND + 1, 1.7, -STAND + 3);
  ctx.quadraticCurveTo(1.6, -4, foot * 0.5, -2.4);
  ctx.fill();
  oval(ctx, PLATE_SHADE, 0, -STAND + 1.1, wide, wide * 0.15);
  oval(ctx, PLATE, 0, -STAND + 0.1, wide, wide * 0.15);
}

function drawTier(ctx: CanvasRenderingContext2D, { wide, top, bottom }: Tier, index: number): void {
  const round = wide * SQUASH;
  const side = (color: string, from: number, to: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(from, top);
    ctx.lineTo(to, top);
    const [first, last] = [Math.acos(to / wide), Math.acos(from / wide)];
    ctx.lineTo(to, bottom);
    ctx.ellipse(0, bottom, wide, round, 0, first, last);
    ctx.closePath();
    ctx.fill();
  };
  side(DOUGH, -wide, wide);
  // The light comes from the left.
  side(DOUGH_SHADE, wide * 0.55, wide);
  // Between its two halves there is some cream.
  const layer = mix(top, bottom, 0.58);
  const cream = Math.min(1.7, (bottom - top) * 0.13);
  ctx.lineCap = 'butt';
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = cream;
  ctx.beginPath();
  ctx.ellipse(0, layer, wide - cream / 2, round, 0, 0, Math.PI);
  ctx.stroke();

  // The icing on top has run down a bit all around.
  const drops = wide < 14 ? 7 : wide < 20 ? 9 : 11;
  const drip = (color: string, more: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, top, wide, round, 0, Math.PI, Math.PI * 2);
    for (let i = drops; i >= 0; i--) {
      const [x, y] = around(wide, top, i / drops);
      const long = (i % 2 === 0 ? 1.4 : 0) + DRIPS[(i + index * 4) % DRIPS.length]! * 0.92 + more;
      const [nextX, nextY] = around(wide, top, Math.max(0, i - 0.5) / drops);
      if (i === drops) ctx.lineTo(x, y + long * 0.6);
      else ctx.quadraticCurveTo(x + (wide * 0.9) / drops, y + long, x, y + long);
      if (i > 0)
        ctx.quadraticCurveTo(x - (wide * 0.7) / drops, y + long, nextX, nextY + 1.6 + more);
    }
    ctx.closePath();
    ctx.fill();
  };
  drip(ICING_SHADE, 0.9);
  drip(ICING, 0);
  oval(ctx, '#ffa9cf', -wide * 0.04, top - 0.1, wide * 0.93, round * 0.86);

  // Pearls of cream along its lower edge.
  const pearls = Math.round(wide * 0.62);
  for (const [color, size, up] of [
    [CREAM_SHADE, 1.75, 0],
    [CREAM, 1.5, 0.35],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i <= pearls; i++) {
      const [x, y] = around(wide, bottom, i / pearls);
      circle(ctx, x, y - 0.4 - up, size);
    }
  }
}

function drawCandle(
  ctx: CanvasRenderingContext2D,
  { x, y, color }: Candle,
  { thick, long }: Cake,
): void {
  const half = thick / 2;
  ctx.fillStyle = CANDLES[color]!;
  ctx.beginPath();
  ctx.moveTo(x - half, y - long);
  ctx.lineTo(x + half, y - long);
  ctx.lineTo(x + half, y);
  ctx.ellipse(x, y, half, half * 0.45, 0, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  // A stripe winds up around it.
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = thick * 0.36;
  ctx.beginPath();
  const turns = Math.max(2, Math.round(long / (thick * 1.35)));
  for (let i = 0; i < turns; i++) {
    const at = y - (long * (i + 0.42)) / turns;
    ctx.moveTo(x - half, at + thick * 0.3);
    ctx.lineTo(x + half, at - thick * 0.3);
  }
  ctx.stroke();
}

/** Its wick, and what is on that: a flame, or smoke. */
function drawFlame(
  ctx: CanvasRenderingContext2D,
  { x, y, phase }: Candle,
  { thick, long }: Cake,
  { size, out }: Flame,
  lean: number,
  clock: number,
): void {
  const top = y - long;
  const wick = Math.min(1.9, thick * 0.7);
  limb(ctx, WICK, Math.min(0.8, thick * 0.3), [x, top], [x + lean * 0.3, top - wick]);
  const flicker = 1 + 0.1 * Math.sin(clock * 11 + phase) + 0.06 * Math.sin(clock * 23 + phase * 2);
  const { wide, high } = flameOf(thick);
  if (size > 0.02) {
    const angle = lean + 0.09 * Math.sin(clock * 5.3 + phase * 3);
    // Leaning over, it is blown out long and thin.
    const long = high * size * flicker * (1 + 0.25 * Math.abs(lean));
    const thin = 1 - 0.3 * Math.min(1, Math.abs(lean));
    ctx.save();
    ctx.translate(x + lean * 0.3, top - wick * 0.35);
    ctx.rotate(angle);
    for (const [color, part, up] of [
      ['#ff9436', 1, 0],
      ['#ffd45c', 0.7, 0.03],
      ['#fffbe8', 0.36, 0.07],
    ] as const) {
      const [half, tall] = [wide * part * size * thin, long * part];
      const from = -long * up;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, from);
      ctx.bezierCurveTo(-half * 1.25, from, -half * 1.15, from - tall * 0.5, 0, from - tall);
      ctx.bezierCurveTo(half * 1.15, from - tall * 0.5, half * 1.25, from, 0, from);
      ctx.fill();
    }
    ctx.restore();
  }
  if (out >= SMOKES_S) return;
  // It curls up from there, and gets lost.
  const [rises, gone] = [during(out, 0, 1.1), during(out, 0.7, SMOKES_S)];
  const far = 13 * rises;
  ctx.globalAlpha = 0.75 * (1 - gone);
  ctx.strokeStyle = SMOKE;
  ctx.lineWidth = 0.7 + 0.8 * rises;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const part = i / 8;
    const at = gone * 9 + part * far;
    const aside = Math.sin(at * 0.55 - clock * 3 + phase) * (0.3 + at * 0.1) + lean * at * 0.4;
    if (i === 0) ctx.moveTo(x + aside, top - wick - at);
    else ctx.lineTo(x + aside, top - wick - at);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The light of all of them, behind the cake. */
function drawGlow(
  ctx: CanvasRenderingContext2D,
  { candles, thick, long }: Cake,
  all: Flames['all'],
  clock: number,
): void {
  const { high } = flameOf(thick);
  const far = 9 + high * 1.6;
  // With lots of them, it doesn't take every single one.
  const every = Math.ceil(candles.length / 12);
  const light = 0.3 / Math.sqrt(Math.ceil(candles.length / every));
  candles.forEach(({ x, y, phase }, index) => {
    const { size } = all[index]!;
    if (index % every !== 0 || size < 0.02) return;
    const middle = y - long - high * 0.45;
    const glow = ctx.createRadialGradient(x, middle, 0, x, middle, far);
    for (const [at, part] of [
      [0, 1],
      [0.3, 0.52],
      [0.65, 0.13],
      [1, 0],
    ] as const) {
      glow.addColorStop(at, `rgb(255 186 84 / ${part})`);
    }
    ctx.globalAlpha = light * size * (1 + 0.12 * Math.sin(clock * 9 + phase));
    ctx.fillStyle = glow;
    circle(ctx, x, middle, far);
  });
  ctx.globalAlpha = 1;
}

/** All of it. Every candle that is behind a tier is drawn before that. */
export function drawCake(
  ctx: CanvasRenderingContext2D,
  cake: Cake,
  { all, lean }: Pick<Flames, 'all' | 'lean'>,
  clock: number,
): void {
  const { tiers, candles } = cake;
  const drawSome = (tier: number, front: boolean) => {
    candles.forEach((candle, index) => {
      if (candle.tier !== tier || candle.front !== front) return;
      drawCandle(ctx, candle, cake);
      drawFlame(ctx, candle, cake, all[index]!, lean, clock);
    });
  };
  drawGlow(ctx, cake, all, clock);
  drawStand(ctx, cake.wide);
  tiers.forEach((tier, index) => {
    drawTier(ctx, tier, index);
    drawSome(index, false);
  });
  for (let index = tiers.length - 1; index >= 0; index--) drawSome(index, true);
}

/** A piece of it on a small plate, around the middle of that. `left` is how much of it is still there. */
export function drawPiece(ctx: CanvasRenderingContext2D, left: number): void {
  oval(ctx, PLATE_SHADE, 0, 1, 8.4, 2);
  oval(ctx, PLATE, 0, 0.2, 8.4, 2);
  if (left <= 0) return;
  // From the side, with its tip on the right: that is where he starts.
  const [back, tip] = [-5.4, -5.4 + 10.8 * left];
  const [top, bottom] = [-8.4, -0.2];
  const slab = (color: string, from: number, to: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(back, from);
    ctx.lineTo(tip, from);
    ctx.lineTo(tip, to);
    ctx.lineTo(back, to);
    ctx.fill();
  };
  slab(DOUGH, top, bottom);
  slab(CREAM, -4.6, -3.4);
  slab(ICING, top, top + 1.9);
  // The icing at its back goes all the way down.
  ctx.fillStyle = ICING;
  ctx.fillRect(back, top, Math.min(1.7, tip - back), bottom - top);
  ctx.fillStyle = CREAM;
  if (left > 0.3) circle(ctx, back + 1.6, top - 0.5, 1.5);
}
