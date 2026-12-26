/** What Dan has at night: a lantern, and a spyglass to look at the moon. In his own units. */

import { circle, limb, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

/** Where he holds it, ahead of him and up, and how high its ring is when it stands somewhere. */
export const LAMP_IN_HAND = [14.5, -41] as const;
export const LAMP_HIGH = 22;
/** How far next to him that is. */
export const LAMP_BESIDE = 25;

const [GLOW_REACH, METAL, METAL_SHADE] = [46, '#6b7488', '#434a5a'];

/** A bit brighter and darker all the time. */
const flickers = (clock: number) =>
  1 + 0.05 * Math.sin(clock * 11.3) + 0.035 * Math.sin(clock * 17.9);

/** In MS Paint its light comes out of the spray can: [x, y] in parts of how far it reaches. */
const SPRAYED = Array.from({ length: 130 }, (_, i) => {
  const far = ((i + 0.5) / 130) ** 0.72;
  return [far * Math.cos(i * 2.4), far * Math.sin(i * 2.4)] as const;
});

/** Its light on everything around it. (x, y) is its ring. */
export function drawGlow(
  ctx: Ctx,
  { x, y }: Point,
  clock: number,
  grown: number,
  sprays = false,
): void {
  const reach = GLOW_REACH * (sprays ? 0.85 : flickers(clock)) * grown;
  if (reach < 1) return;
  ctx.save();
  ctx.translate(x, y + 13);
  if (sprays) {
    ctx.fillStyle = '#ffc233';
    for (const [across, down] of SPRAYED) ctx.fillRect(across * reach, down * reach, 1.2, 1.2);
    ctx.restore();
    return;
  }
  const light = ctx.createRadialGradient(0, 0, 2, 0, 0, reach);
  light.addColorStop(0, 'rgba(255, 201, 98, 0.36)');
  light.addColorStop(0.35, 'rgba(255, 184, 82, 0.17)');
  light.addColorStop(1, 'rgba(255, 170, 70, 0)');
  ctx.fillStyle = light;
  circle(ctx, 0, 0, reach);
  ctx.fill();
  ctx.restore();
}

/** It hangs from its ring at (x, y), and swings around that. */
export function drawLantern(
  ctx: Ctx,
  { x, y }: Point,
  swing: number,
  clock: number,
  grown: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.scale(grown, grown);
  ctx.lineCap = ctx.lineJoin = 'round';
  // The handle, and the roof under it.
  ctx.strokeStyle = METAL_SHADE;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-4.6, 8);
  ctx.quadraticCurveTo(-4.6, 0, 0, 0);
  ctx.quadraticCurveTo(4.6, 0, 4.6, 8);
  ctx.stroke();
  // The glass, and the flame in it.
  ctx.fillStyle = '#ffdf8e';
  ctx.beginPath();
  ctx.moveTo(-4.4, 8.5);
  ctx.quadraticCurveTo(-6.2, 13.5, -4.4, 18.5);
  ctx.lineTo(4.4, 18.5);
  ctx.quadraticCurveTo(6.2, 13.5, 4.4, 8.5);
  ctx.fill();
  const high = 4.6 * flickers(clock * 1.4);
  const leans = 0.7 * Math.sin(clock * 6.1) - 3 * swing;
  for (const [color, part] of [
    ['#ff9a2e', 1],
    ['#fff6d8', 0.55],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(leans * part, 17.6 - high * 1.7 * part);
    ctx.quadraticCurveTo(2.6 * part, 15.4, 1.9 * part, 17);
    ctx.quadraticCurveTo(0, 18.8, -1.9 * part, 17);
    ctx.quadraticCurveTo(-2.6 * part, 15.4, leans * part, 17.6 - high * 1.7 * part);
    ctx.fill();
  }
  // Two bars in front of it.
  limb(ctx, METAL_SHADE, 0.9, [-2.7, 9], [-3.3, 18]);
  limb(ctx, METAL_SHADE, 0.9, [2.7, 9], [3.3, 18]);
  for (const [color, less] of [
    [METAL_SHADE, 0],
    [METAL, 0.7],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-5.9 + less, 9);
    ctx.lineTo(-2.4 + less * 0.5, 5.2 + less * 0.6);
    ctx.lineTo(2.4 - less, 5.2 + less * 0.6);
    ctx.lineTo(5.9 - less * 1.8, 9 - less * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-5.8 + less * 0.4, 18, 11.6 - less * 1.6, 4 - less, 1);
    ctx.fill();
  }
  ctx.restore();
}

/** Where he looks through it, and how far from there his hand holds it. */
const EYE = { x: 4.7, y: -66.4 };
const GRIP = 11.5;

/** Up to his eye and down again: from 0 to 1. `up` is how far above the ground it points. */
export function spyglassAt(raised: number, up: number): { hand: Point; angle: number } {
  const angle = mix(1.2, up, raised);
  const [atX, atY] = [EYE.x + GRIP * Math.cos(angle), EYE.y - GRIP * Math.sin(angle)];
  return { hand: { x: mix(15.5, atX, raised), y: mix(-43, atY, raised) }, angle };
}

export function drawSpyglass(ctx: Ctx, { x, y }: Point, angle: number, grown: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angle);
  ctx.scale(grown, grown);
  for (const [from, long, wide] of [
    [-GRIP + 1, 9, 4],
    [-3.4, 9.6, 5.4],
    [5.4, 10.5, 7],
  ] as const) {
    ctx.fillStyle = '#a8741f';
    ctx.fillRect(from, -wide / 2, long, wide);
    ctx.fillStyle = '#e4b04a';
    ctx.fillRect(from, -wide / 2, long, wide * 0.62);
    ctx.fillStyle = '#7b5314';
    ctx.fillRect(from + long - 1.7, -wide / 2 - 0.5, 1.7, wide + 1);
  }
  ctx.fillStyle = '#c9ecff';
  ctx.beginPath();
  ctx.ellipse(16.2, 0, 1.1, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
