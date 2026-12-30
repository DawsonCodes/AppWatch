/**
 * April Fools' Day: Dan throws a cream pie, and it hits the screen. It comes closer and closer,
 * its cream sticks to the glass, the tin slides off, and what is left runs down and is gone.
 */

import { circle, during, mix, smooth } from './drawing.ts';
import type { Point } from './fireworks.ts';
import type { Edges } from './looseLetters.ts';

type Ctx = CanvasRenderingContext2D;

const FLIES_S = 0.62;
/** From when it is there: the tin comes off, the cream runs down, and it is all gone. */
const [DROPS_AT, RUNS_AT, FADES_AT, GONE_AT] = [0.75, 0.9, 3.4, 4.4] as const;
/** How fast it goes away when someone wants to do something. */
const WIPED_S = 0.3;
const CREAM = { edge: '#d8cab4', shade: '#efe6d6', light: '#fffdf8' };
const TIN = { edge: '#7f8a9b', rim: '#c3ccd8', bottom: '#aab4c2' };
const CRUST = '#c98d4b';

/** Something that has splashed away from the middle: `far` as a part of how big the splat is. */
interface Splash {
  angle: number;
  far: number;
  size: number;
  /** How far it runs down, if it does. */
  runs: number;
}

/** What it looks like is another one every time: its arms, and the drops around them. */
export function splash(random: () => number): { arms: Splash[]; drops: Splash[] } {
  const between = (low: number, high: number) => low + random() * (high - low);
  const start = random() * Math.PI * 2;
  const COUNT = 17;
  const arms = Array.from({ length: COUNT }, (_, index) => {
    const angle = start + ((index + between(-0.3, 0.3)) / COUNT) * Math.PI * 2;
    return {
      ...{ angle, far: index % 2 ? between(0.62, 0.78) : between(0.82, 1.08) },
      size: between(0.055, 0.1),
      runs: Math.sin(angle) > 0.15 ? between(0.2, 0.9) : 0,
    };
  });
  const drops = Array.from({ length: 12 }, () => {
    const far = between(1.05, 1.42);
    return {
      ...{ angle: between(0, Math.PI * 2), far, size: between(0.02, 0.055) },
      runs: random() < 0.35 ? between(0.05, 0.25) : 0,
    };
  });
  return { arms, drops };
}

/** The pie from the side of its cream: `flat` is 1 when we look right at it. */
function drawPie(ctx: Ctx, radius: number, flat: number): void {
  ctx.save();
  ctx.scale(1, mix(0.32, 1, flat));
  for (const [color, part] of [
    [TIN.edge, 1.04],
    [TIN.rim, 1],
    [CRUST, 0.9],
    ['#e2ab68', 0.86],
  ] as const) {
    ctx.fillStyle = color;
    circle(ctx, 0, 0, radius * part);
  }
  for (const [color, room] of [
    [CREAM.edge, 0.035],
    [CREAM.light, 0],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const [x, y] = [Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52];
      circle(ctx, x, y, radius * (0.25 + room));
    }
    circle(ctx, 0, 0, radius * (0.5 + room));
  }
  ctx.strokeStyle = CREAM.shade;
  ctx.lineWidth = radius * 0.06;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const part = i / 40;
    const [angle, far] = [part * Math.PI * 4.4, radius * (0.62 - 0.46 * part)];
    ctx.lineTo(Math.cos(angle) * far, Math.sin(angle) * far);
  }
  ctx.stroke();
  ctx.fillStyle = '#d8283f';
  circle(ctx, 0, 0, radius * 0.13);
  ctx.fillStyle = '#ffffffb0';
  circle(ctx, -radius * 0.045, -radius * 0.05, radius * 0.04);
  ctx.restore();
}

/** From behind, once it hangs there. */
function drawTin(ctx: Ctx, radius: number): void {
  for (const [color, part] of [
    [TIN.edge, 1.04],
    [TIN.rim, 1],
    [TIN.edge, 0.77],
    [TIN.bottom, 0.74],
  ] as const) {
    ctx.fillStyle = color;
    circle(ctx, 0, 0, radius * part);
  }
}

export interface Splat {
  step(seconds: number): void;
  draw(ctx: Ctx): void;
  /** What of the screen it covers, or null when it is gone. */
  readonly box: Edges | null;
  /** How much of it is still there. All of it fades at once, or one would see what it is made of. */
  readonly opacity: number;
  /** Someone wants to see what is behind it. */
  wipe(): void;
}

/**
 * @param from - Where he lets go of it, on the screen.
 * @param to - Where it hits the glass.
 * @param radius - How big the cream is there.
 */
export function createSplat(
  from: Point,
  { to, size, radius }: { to: Point; size: number; radius: number },
  random: () => number = Math.random,
): Splat {
  const { arms, drops } = splash(random);
  const spin = (random() - 0.5) * 5;
  const falls = random() < 0.5 ? -1 : 1;
  let time = 0;
  /** How much of it is still there after someone has done something. */
  let left = 1;
  let wiped = false;
  const since = () => time - FLIES_S;

  /** How far down everything has slid, and each of its drops. */
  const slid = () => radius * 0.3 * Math.max(0, since() - RUNS_AT) ** 1.5 * 0.35;
  const ranAt = (runs: number) =>
    runs * radius * smooth(Math.min(1, Math.max(0, since() - 0.35) / 3));

  /** All of its shape at once, so that one that is a bit bigger gives it an edge. */
  const spread = (ctx: Ctx, color: string, room: number, grown: number) => {
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    circle(ctx, 0, 0, radius * 0.56 * grown + room);
    const line = (wide: number, ...[from, over]: [Point, Point]) => {
      ctx.lineWidth = wide + 2 * room;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(over.x, over.y);
      ctx.stroke();
    };
    for (const { angle, far, size: big, runs } of arms) {
      const at = (part: number): Point => ({
        x: Math.cos(angle) * radius * grown * part,
        y: Math.sin(angle) * radius * grown * part,
      });
      // Wide where it comes from, then thinner, with a drop at its end.
      line(radius * 0.3, at(0.2), at(Math.min(0.52, far * 0.66)));
      line(radius * 0.17, at(0.4), at(far * 0.82));
      line(radius * big * 1.75, at(0.5), at(far));
      const end = at(far);
      circle(ctx, end.x, end.y, radius * big + room);
      const down = ranAt(runs);
      if (down < 1) continue;
      const low = { x: end.x, y: end.y + down };
      line(radius * big * mix(1.8, 1.25, runs), end, low);
      circle(ctx, low.x, low.y, radius * big * mix(0.95, 0.8, runs) + room);
    }
    for (const { angle, far, size: big, runs } of drops) {
      ctx.save();
      const away = radius * grown * far;
      ctx.translate(Math.cos(angle) * away, Math.sin(angle) * away + ranAt(runs));
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * big * 1.7 + room, radius * big + room, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  /** Smeared from the middle to its edge, with crumbs of the crust in it. */
  const smear = (ctx: Ctx, grown: number) => {
    ctx.strokeStyle = CREAM.shade;
    ctx.lineCap = 'round';
    for (const [index, { angle, far }] of arms.entries()) {
      if (index % 3 === 1) continue;
      ctx.lineWidth = radius * (index % 2 ? 0.028 : 0.042);
      const at = (part: number, turn: number) =>
        [
          Math.cos(angle + turn) * radius * grown * part,
          Math.sin(angle + turn) * radius * grown * part,
        ] as const;
      ctx.beginPath();
      ctx.moveTo(...at(0.24, -0.35));
      ctx.quadraticCurveTo(...at(0.42, -0.2), ...at(far * 0.72, 0.02));
      ctx.stroke();
    }
    for (const [index, { angle, far }] of arms.entries()) {
      if (index % 4 > 0) continue;
      ctx.save();
      ctx.rotate(angle);
      ctx.translate(radius * far * 0.55, 0);
      ctx.rotate(index * 1.7);
      ctx.fillStyle = '#a86a2c';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.06, radius * 0.045);
      ctx.lineTo(radius * 0.068, radius * 0.036);
      ctx.lineTo(radius * 0.012, -radius * 0.062);
      ctx.fill();
      ctx.fillStyle = CRUST;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.045, radius * 0.027);
      ctx.lineTo(radius * 0.05, radius * 0.02);
      ctx.lineTo(radius * 0.01, -radius * 0.05);
      ctx.fill();
      ctx.restore();
    }
  };

  function drawSplash(ctx: Ctx): void {
    const at = since();
    // It spreads at once, and gives way a little.
    const grown = 0.55 + 0.5 * during(at, 0, 0.1) - 0.05 * during(at, 0.1, 0.3);
    const drop = Math.max(0, at - DROPS_AT);
    if (drop < 1.2) {
      ctx.save();
      ctx.translate(falls * 26 * drop, 40 * drop + 900 * drop * drop);
      ctx.rotate(falls * 0.5 * drop);
      drawTin(ctx, radius * 0.72);
      ctx.restore();
    }
    ctx.translate(0, slid());
    spread(ctx, CREAM.edge, 2.2, grown);
    spread(ctx, CREAM.light, 0, grown);
    smear(ctx, grown);
    // The cherry has left a trail of its own.
    const cherry = { x: radius * 0.05, y: radius * 0.02 + 0.6 * slid() };
    ctx.fillStyle = '#e8909a';
    ctx.beginPath();
    ctx.ellipse(
      cherry.x,
      cherry.y - 0.3 * slid(),
      radius * 0.13,
      radius * 0.1 + 0.3 * slid(),
      0,
      0,
      7,
    );
    ctx.fill();
    ctx.fillStyle = '#a3182c';
    circle(ctx, cherry.x, cherry.y, radius * 0.096);
    ctx.fillStyle = '#d8283f';
    circle(ctx, cherry.x, cherry.y, radius * 0.082);
    ctx.fillStyle = '#ffffffb0';
    circle(ctx, cherry.x - radius * 0.03, cherry.y - radius * 0.035, radius * 0.024);
  }

  return {
    step(seconds) {
      time += seconds;
      if (wiped) left = Math.max(0, left - seconds / WIPED_S);
    },
    draw(ctx) {
      ctx.save();
      const at = since();
      if (at < 0) {
        const part = time / FLIES_S;
        // It hardly moves at first, and then it is right here.
        const near = part ** 2.6;
        const high = Math.sin(part * Math.PI) * radius * 0.35;
        ctx.translate(mix(from.x, to.x, part), mix(from.y, to.y, part) - high);
        ctx.rotate(spin * part);
        drawPie(ctx, mix(11 * size, radius * 0.8, near), smooth(Math.min(1, part * 1.5)));
      } else {
        ctx.translate(to.x, to.y);
        drawSplash(ctx);
      }
      ctx.restore();
    },
    get box() {
      const at = since();
      if (at > GONE_AT || left === 0) return null;
      if (at < 0) {
        const around = radius * 1.3;
        return {
          ...{ left: Math.min(from.x, to.x) - around, right: Math.max(from.x, to.x) + around },
          ...{ top: Math.min(from.y, to.y) - around, bottom: Math.max(from.y, to.y) + around },
        };
      }
      const around = radius * 1.6;
      // The tin falls off the screen, however far down that is.
      const drops = at > DROPS_AT && at < DROPS_AT + 1.3 ? 1600 : radius;
      return {
        ...{ left: to.x - around, right: to.x + around },
        ...{ top: to.y - around, bottom: to.y + around + drops },
      };
    },
    get opacity() {
      return left * (1 - during(since(), FADES_AT, GONE_AT));
    },
    wipe() {
      if (since() > 0) wiped = true;
    },
  };
}
