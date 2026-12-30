/** The hat of April Fools' Day, with a propeller on it: for the logo (see Icons.tsx) and for Dan. */

import type { Ctx } from './hatParts.ts';
import { around, SAGS, shine, solid, TURNS, WHOLE } from './hatParts.ts';
import { circle, limb } from './drawing.ts';

export const BEANIE = {
  half: 9.9,
  high: 11.2,
  /** Its colors, all the way around, each with its shade. */
  panels: [
    ['#ef4444', '#a92533'],
    ['#ffcf3a', '#c18a12'],
    ['#3b82f6', '#2456b4'],
    ['#38b777', '#217a4d'],
  ],
  /** How far the propeller is above it, and how long each of its blades is. */
  up: 3.6,
  blade: 10.6,
  blades: [
    ['#ffcf3a', '#b27c0c'],
    ['#ef4444', '#9c2130'],
  ],
  post: '#8792a5',
  knob: '#3b82f6',
} as const;

/** Its propeller: how far that has turned, and how much we only see a blur of it. */
export interface Spin {
  angle: number;
  blur: number;
}

const PANELS = 8;

/** The edge of a panel, from the top down to the edge of the hat. */
function seam(ctx: Ctx, side: number, near: number, way: 'down' | 'up'): void {
  const { half, high } = BEANIE;
  const [x, low] = [side * half, near * SAGS];
  if (way === 'down') ctx.bezierCurveTo(x * 0.6, -high, x, -high * 0.9, x, low);
  else ctx.bezierCurveTo(x, -high * 0.9, x * 0.6, -high, 0, -high);
}

export function drawBeanie(ctx: Ctx, turn: number, bob: number, spin: Spin): void {
  const { half, high, panels } = BEANIE;
  const outline = () => {
    ctx.moveTo(-half, 0);
    ctx.bezierCurveTo(-half, -high * 0.95, -half * 0.6, -high, 0, -high);
    ctx.bezierCurveTo(half * 0.6, -high, half, -high * 0.95, half, 0);
    ctx.quadraticCurveTo(0, 2 * SAGS, -half, 0);
  };
  const [first] = panels;
  solid(ctx, outline, first[0], first[1], 0, () => {
    for (let i = 0; i < PANELS; i++) {
      const middle = ((i + 0.5) / PANELS) * WHOLE;
      const edges = [i, i + 1].map((at) => (at / PANELS) * WHOLE + TURNS * turn);
      if (around(middle, turn).near < -0.4) continue;
      // Of one that goes on behind it, only what is in front.
      const [from, to] = edges.map((at) => {
        const back = Math.cos(at) < 0;
        return back ? { side: Math.sign(Math.sin(at)), near: 0 } : around(at, 0);
      }) as [ReturnType<typeof around>, ReturnType<typeof around>];
      const [color, shade] = panels[i % panels.length]!;
      ctx.beginPath();
      ctx.moveTo(0, -high);
      seam(ctx, from.side, from.near, 'down');
      ctx.lineTo(to.side * half, to.near * SAGS + 1.5);
      seam(ctx, to.side, to.near, 'up');
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = shade;
      ctx.lineWidth = 0.55;
      ctx.stroke();
    }
    // All around its lower edge, and on the side away from the light.
    ctx.strokeStyle = '#1f2940';
    ctx.globalAlpha *= 0.22;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-half, -0.2);
    ctx.quadraticCurveTo(0, 2 * SAGS - 0.2, half, -0.2);
    ctx.bezierCurveTo(half, -high * 0.95, half * 0.6, -high, 0, -high);
    ctx.stroke();
    ctx.globalAlpha /= 0.22;
    shine(ctx, -5.4, -8, 2.2, 0.75);
  });
  ctx.save();
  // It wobbles on its post.
  ctx.translate(0, -high + 0.4);
  ctx.rotate(0.35 * bob);
  drawPropeller(ctx, spin);
  ctx.restore();
}

function drawPropeller(ctx: Ctx, { angle, blur }: Spin): void {
  const { up, blade, blades, post, knob } = BEANIE;
  limb(ctx, post, 1.7, [0, 0], [0, -up]);
  const whole = ctx.globalAlpha;
  const drawBlade = (which: 0 | 1) => {
    const at = angle + which * Math.PI;
    const [x, y] = [Math.sin(at) * blade, -up + Math.cos(at) * 1.5];
    const [color, shade] = blades[which];
    ctx.globalAlpha = whole * (1 - 0.72 * blur);
    limb(ctx, shade, 3.1, [x * 0.12, -up], [x, y]);
    limb(ctx, color, 2, [x * 0.12, -up - 0.3], [x, y - 0.3]);
  };
  const front = Math.cos(angle) > 0 ? 0 : 1;
  drawBlade(front === 0 ? 1 : 0);
  if (blur > 0.02) {
    for (const [index, [color]] of blades.entries()) {
      ctx.globalAlpha = whole * blur * (index === 0 ? 0.5 : 0.34);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, -up, blade * (1.08 - 0.34 * index), 2.3 - 0.8 * index, 0, 0, WHOLE);
      ctx.fill();
    }
  }
  drawBlade(front);
  ctx.globalAlpha = whole;
  ctx.fillStyle = '#2456b4';
  circle(ctx, 0, -up - 0.5, 1.75);
  ctx.fillStyle = knob;
  circle(ctx, -0.2, -up - 0.7, 1.35);
}
