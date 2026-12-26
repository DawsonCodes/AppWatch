/**
 * What the eggs of the Easter hunt look like, and the chick that comes out of the
 * last one. The ones in the grass are SVGs (see EggHunt.tsx), and the ones in Dan's
 * hands are drawn on his canvas. Both are made from the same shapes.
 */

/** Where a shape starts, and then every step of it: a line to a spot, or a curve (6 numbers). */
export type Shape = readonly (readonly number[])[];
/** Spots that are connected by straight lines. */
type Line = readonly (readonly [x: number, y: number])[];

/** Something painted on an egg: lines of this width, or without one everything within them. */
interface Mark {
  color: string;
  lines: readonly Line[];
  width?: number;
}

export interface EggLook {
  base: string;
  marks: readonly Mark[];
}

/** An egg, around its middle. */
export const EGG: Shape = [
  [0, -11],
  [4.6, -11, 8, -3.6, 8, 2],
  [8, 7, 4.4, 10, 0, 10],
  [-4.4, 10, -8, 7, -8, 2],
  [-8, -3.6, -4.6, -11, 0, -11],
];
/** The petals that fly around. */
export const PETALS = ['#ff94bd', '#ffe05c', '#8fd0ff', '#a98bff', '#8be0b8', '#ffffff'] as const;

/** How far its middle is above the lower end of its picture, which is this big in the grass, in px (see eggs.css). */
export const EGG_MIDDLE = 11;
export const EGG_PX = 17 / 18;
/** The side of it that is in the shade, and where it shines. */
export const SHADE: Shape = [
  [6.6, -5.2],
  [9, 0, 9.4, 6.4, 5.4, 8.8],
  [2.6, 10.6, -2.8, 10.6, -5.6, 7.8],
  [0.6, 9, 5.6, 4.6, 6.6, -5.2],
];
export const SHINE = { x: -3.1, y: -4.9, wide: 1.5, high: 2.7, angle: 0.42 };
export const EDGE = { color: '#3a2748', alpha: 0.38, width: 0.8 };

/** What goes around an egg hangs down in the middle, as it is round. */
const around = (x: number, y: number): readonly [number, number] => [
  x,
  y + 1.5 * (1 - (x / 8) ** 2),
];
const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** From one side to the other: up and down this many times, with corners or without. */
const zigzag = (y: number, high: number, times: number): Line =>
  steps(times * 2).map((part, i) => around(-9 + 18 * part, y + (i % 2 ? high : -high) / 2));
const wave = (y: number, high: number, times: number): Line =>
  steps(24).map((part) =>
    around(-9 + 18 * part, y + (high / 2) * Math.sin(part * times * Math.PI * 2)),
  );
const band = (y: number): Line => wave(y, 0, 1);
/** A round one is a line that is too short to see, with round ends. */
const spot = (x: number, y: number): Line => [
  [x, y],
  [x + 0.01, y],
];
const dot = (x: number, y: number): Line => spot(...around(x, y));
const row = (y: number, count: number, apart: number): Line[] =>
  Array.from({ length: count }, (_, i) => dot((i - (count - 1) / 2) * apart, y));
/** Around its middle, from a radius for every angle. */
const outline = (x: number, y: number, corners: number, radius: (part: number) => number): Line =>
  steps(corners).map((part) => {
    const [r, angle] = [radius(part), part * Math.PI * 2 - Math.PI / 2];
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
const star = (x: number, y: number, size: number): Line =>
  outline(x, y, 10, (part) => (Math.round(part * 10) % 2 ? 0.45 : 1) * size);
const heart = (x: number, y: number, size: number): Line =>
  steps(20).map((part) => {
    const t = part * Math.PI * 2;
    const high = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return [x + 0.062 * size * 16 * Math.sin(t) ** 3, y - 0.062 * size * high];
  });
const petals = (x: number, y: number, far: number): Line[] =>
  steps(5)
    .slice(1)
    .map((part) => {
      const angle = part * Math.PI * 2 - Math.PI / 2;
      return spot(x + Math.cos(angle) * far, y + Math.sin(angle) * far);
    });

/** A dozen. The last one is the golden egg. */
export const EGG_LOOKS: readonly EggLook[] = [
  {
    base: '#ff94bd',
    marks: [
      { color: '#ffffff', width: 1.7, lines: [zigzag(-3.4, 3, 4), zigzag(4.6, 3, 4)] },
      { color: '#ffe96f', width: 2.3, lines: row(0.4, 5, 3.5) },
    ],
  },
  {
    base: '#69bcff',
    marks: [
      { color: '#ffffff', width: 2.6, lines: [wave(0, 2.4, 2.5)] },
      { color: '#ffe96f', width: 2, lines: [...row(-5, 3, 3.6), ...row(5, 4, 3.6)] },
    ],
  },
  {
    base: '#ffe05c',
    marks: [
      { color: '#ff9340', width: 2.4, lines: [band(-5.4), band(4.4)] },
      { color: '#ff6f91', width: 1.8, lines: [band(-0.6)] },
    ],
  },
  {
    base: '#5fd3a6',
    marks: [
      {
        color: '#ffffff',
        width: 2.5,
        lines: [...row(-6, 2, 4.6), ...row(-2, 3, 4.6), ...row(2, 4, 4.6), ...row(6, 3, 4.6)],
      },
    ],
  },
  {
    base: '#a98bff',
    marks: [
      { color: '#ffffff', width: 7.4, lines: [band(-0.2)] },
      { color: '#ffe05c', width: 5.6, lines: [band(-0.2)] },
      { color: '#7a4fdc', width: 1.6, lines: [zigzag(-0.2, 3.2, 4)] },
    ],
  },
  {
    base: '#ffa266',
    marks: [
      {
        color: '#ffffff',
        width: 2.5,
        lines: [...petals(-2.6, -3, 1.9), ...petals(3.4, 2.6, 1.9), ...petals(-3.6, 5.6, 1.9)],
      },
      {
        color: '#ff5f7e',
        width: 1.9,
        lines: [spot(-2.6, -3), spot(3.4, 2.6), spot(-3.6, 5.6)],
      },
    ],
  },
  {
    base: '#ff7470',
    marks: [
      {
        color: '#fff1dc',
        lines: [
          heart(-3, -2.6, 2.5),
          heart(3.4, -0.4, 2.5),
          heart(-1.4, 4.6, 2.5),
          heart(5, 6, 2.2),
          heart(1.4, -7, 2),
        ],
      },
    ],
  },
  {
    base: '#4fd0d6',
    marks: [
      {
        color: '#ffffff',
        width: 2.1,
        lines: [-10, -4.4, 1.2, 6.8].map((y): Line => [
          [-9, y + 7],
          [9, y - 3],
        ]),
      },
    ],
  },
  {
    base: '#fff4dc',
    marks: [
      { color: '#ff6f91', width: 2.4, lines: [dot(-2, -7), dot(3.6, -0.4), dot(-4.4, 3.4)] },
      { color: '#4fb0ff', width: 2.4, lines: [dot(2.6, -4.6), dot(-1.4, 0.6), dot(3, 6.4)] },
      { color: '#ffb52e', width: 2.4, lines: [dot(-3.8, -3), dot(5.8, 2.8), dot(-1.2, 6.6)] },
      { color: '#54c98f', width: 2.4, lines: [dot(0.4, -3.4), dot(1, 3.4), dot(-6, -0.4)] },
    ],
  },
  {
    base: '#5b7bff',
    marks: [
      {
        color: '#ffe05c',
        lines: [
          star(-2.8, -3.4, 2.9),
          star(3.5, 0.2, 2.9),
          star(-3.2, 4.4, 2.9),
          star(2.6, 7, 2.4),
          star(2.4, -6.6, 2),
        ],
      },
    ],
  },
  {
    base: '#c6ea6a',
    marks: [
      { color: '#38a169', lines: [[...zigzag(1, 3.4, 4), [9, 11], [-9, 11]]] },
      { color: '#ffffff', width: 2.1, lines: [...row(-6, 2, 4), ...row(-2.6, 3, 4)] },
      { color: '#c6ea6a', width: 2.1, lines: row(4.6, 4, 3.8) },
    ],
  },
  {
    base: '#ffc21f',
    marks: [
      {
        color: '#ffe27a',
        width: 4.4,
        lines: [
          [
            [-9, 4.6],
            [9, -7.4],
          ],
        ],
      },
      {
        color: '#fffbe0',
        width: 1.5,
        lines: [
          [
            [-9, 9.4],
            [9, -2.6],
          ],
        ],
      },
      { color: '#e8890c', width: 1.3, lines: [zigzag(-5.6, 2.2, 4), zigzag(6, 2.2, 4)] },
    ],
  },
];
export const GOLDEN = EGG_LOOKS.length - 1;

/** The chick, around its middle. Its other wing is the same on the other side. */
export const CHICK = {
  body: [
    [0, -8.4],
    [5, -8.4, 8, -4.6, 8, 0],
    [8, 4.8, 4.8, 7.6, 0, 7.6],
    [-4.8, 7.6, -8, 4.8, -8, 0],
    [-8, -4.6, -5, -8.4, 0, -8.4],
  ],
  belly: [
    [0, -0.4],
    [3.4, -0.4, 5.2, 1.8, 5.2, 4],
    [4, 6.4, 1.8, 7.4, 0, 7.4],
    [-1.8, 7.4, -4, 6.4, -5.2, 4],
    [-5.2, 1.8, -3.4, -0.4, 0, -0.4],
  ],
  wing: [
    [6.8, -2.4],
    [10, -1.6, 11.4, 1.8, 9.6, 4.4],
    [7.8, 4.6, 6.2, 2.2, 6.8, -2.4],
  ],
  beak: [
    [-2.1, -1.3],
    [-1, -2.6, 1, -2.6, 2.1, -1.3],
    [1.2, 0.5, 0.5, 1.1, 0, 1.1],
    [-0.5, 1.1, -1.2, 0.5, -2.1, -1.3],
  ],
  hair: [
    [0, -8],
    [-0.4, -9.8, -1.2, -10.8, -2.6, -10.9],
    [-1, -10.4, 0, -9.6, 0, -8],
    [0.2, -9.6, 0.4, -11, 1.6, -11.9],
    [1.6, -10.4, 0.9, -9.4, 0, -8],
  ],
} satisfies { [part: string]: Shape };
export const CHICK_EYE = { x: 3.3, y: -3, size: 1.3 };
/** One that sits on top of another one is this much higher. */
export const CHICK_HIGH = 13.4;
export const CHICK_COLORS = {
  ...{ body: '#ffd84a', belly: '#ffeb96', wing: '#f4b52a', beak: '#ff8c2a', hair: '#f4b52a' },
  ...{ eye: '#23272e', cheek: '#ff9b7a' },
};

const short = (value: number) => Number(value.toFixed(2));
/** The same shape for an SVG. */
export const pathOf = (shape: Shape): string =>
  shape
    .map((to, i) => `${i === 0 ? 'M' : to.length > 2 ? 'C' : 'L'}${to.map(short).join(' ')}`)
    .join('');
/** And lines, closed when they have an inside. */
export const linesPath = ({ lines, width }: Mark): string =>
  lines
    .map((line) => `M${line.map((at) => at.map(short).join(' ')).join('L')}${width ? '' : 'Z'}`)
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

/** An egg around this spot, `size` times as big as its shape. */
export function drawEgg(
  ctx: CanvasRenderingContext2D,
  { base, marks }: EggLook,
  { x, y, size, angle = 0 }: { x: number; y: number; size: number; angle?: number },
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  trace(ctx, EGG);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { color, lines, width } of marks) {
    ctx.beginPath();
    for (const line of lines) {
      line.forEach(([left, top], i) => (i === 0 ? ctx.moveTo(left, top) : ctx.lineTo(left, top)));
    }
    if (width) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  trace(ctx, SHADE);
  ctx.fillStyle = '#2a1040';
  ctx.globalAlpha *= 0.16;
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= 0.62;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(SHINE.x, SHINE.y, SHINE.wide, SHINE.high, SHINE.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  trace(ctx, EGG);
  ctx.globalAlpha *= EDGE.alpha;
  ctx.strokeStyle = EDGE.color;
  ctx.lineWidth = EDGE.width;
  ctx.stroke();
  ctx.restore();
}
