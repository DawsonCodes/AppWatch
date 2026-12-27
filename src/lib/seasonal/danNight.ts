/** What Dan has at night: a lantern, and a spyglass to look at the moon. In his own units. */

import { drawJackLantern } from './danSpooks.ts';
import { circle, during, limb, mix } from './drawing.ts';
import type { Point } from './fireworks.ts';

type Ctx = CanvasRenderingContext2D;

/** Where he holds it, ahead of him and up. */
export const LAMP_IN_HAND = [18, -42] as const;
/** Its handle goes up this far from its sides, and all of it is that high when it stands. */
const HANDLE = 8.2;
const TALL = 15.6;
export const LAMP_HIGH = HANDLE + TALL;
/** How far next to him that is. */
export const LAMP_BESIDE = 25;

/** How fast he swings it back and forth: as fast as anything that long swings by itself. */
export const SWINGS = 4.7;
export const SWINGING_S = 5.7;

/** Turned to us, he swings it next to him, and then holds it up to see what is out there. */
export function swinging(time: number): { hand: Point; aside: number; up: number } {
  const swings = during(time, 0, 0.35) * (1 - during(time, 2.7, 3.15));
  const up = during(time, 3.05, 3.6) * (1 - during(time, 4.95, 5.5));
  const aside = swings * Math.sin(time * SWINGS);
  return {
    hand: { x: 17.5 + 6.5 * aside + 7 * up, y: -42 - 1.5 * aside ** 2 - 19 * up },
    // The lantern gets there a bit later than his hand.
    aside: swings * Math.sin(time * SWINGS - 1.2),
    up,
  };
}

export interface Lamp extends Point {
  /** (x, y) is his hand, or where that lets go of it. Its handle swings around that... */
  swing: number;
  /** ...and the rest of it around the ends of its handle. */
  tilt: number;
  /** Whether its handle is up (0), or has fallen over to one side (1 or -1). */
  lies: number;
}

/** That far down from the middle between the ends of its handle. */
const inside = ({ x, y, swing, tilt }: Lamp, down: number): Point => ({
  x: x - Math.sin(swing) * HANDLE - Math.sin(tilt) * down,
  y: y + Math.cos(swing) * HANDLE + Math.cos(tilt) * down,
});
export const flameOf = (lamp: Lamp): Point => inside(lamp, 7.6);

/** A bit brighter and darker all the time. */
const flickers = (clock: number) =>
  1 + 0.045 * Math.sin(clock * 11.3) + 0.03 * Math.sin(clock * 17.9) + 0.02 * Math.sin(clock * 4.1);

/** How far its light goes, if nothing is in the way. */
const GLOW_REACH = 63;
/**
 * It is the brightest around the lantern, and gets darker faster than it gets further. In the
 * middle is its glass, which has a light of its own.
 */
const GLOW = [
  [0, '255, 232, 164', 0],
  [0.07, '255, 232, 164', 0.08],
  [0.14, '255, 226, 150', 0.5],
  [0.25, '255, 216, 134', 0.34],
  [0.42, '255, 206, 118', 0.17],
  [0.62, '255, 196, 104', 0.065],
  [0.82, '255, 188, 94', 0.016],
  [1, '255, 184, 90', 0],
] as const;
/** What is missing in the middle of that, for everything behind the lantern. */
const BEHIND = [
  [0, '255, 232, 164', 0.7],
  [0.4, '255, 230, 160', 0.62],
  [0.7, '255, 226, 150', 0.2],
  [1, '255, 222, 144', 0],
] as const;
const ON_GROUND = [
  [0, '255, 228, 154', 0.62],
  [0.3, '255, 212, 128', 0.36],
  [0.6, '255, 198, 108', 0.1],
  [1, '255, 186, 92', 0],
] as const;
/** On his other side he is in the dark. */
const DARK = [
  [0, '24, 26, 70', 0],
  [0.42, '24, 26, 70', 0],
  [1, '16, 20, 60', 0.27],
] as const;
/** Around the flame there is too much of it to see anything else. */
const GLARE = [
  [0, '255, 250, 226', 0.3],
  [0.3, '255, 236, 170', 0.2],
  [0.62, '255, 224, 150', 0.06],
  [1, '255, 210, 120', 0],
] as const;

type Stops = readonly (readonly [at: number, color: string, much: number])[];
function filled(light: CanvasGradient, stops: Stops, much: number): CanvasGradient {
  for (const [at, color, part] of stops) light.addColorStop(at, `rgba(${color}, ${part * much})`);
  return light;
}

/** In MS Paint its light comes out of the spray can: [x, y] in parts of how far it reaches. */
const SPRAYED = Array.from({ length: 190 }, (_, i) => {
  const far = ((i + 0.5) / 190) ** 0.85;
  return [far * Math.cos(i * 2.4), far * Math.sin(i * 2.4), far < 0.42] as const;
});

/** Its light in MS Paint, which is behind him. */
export function sprayLight(ctx: Ctx, lamp: Lamp, grown: number): void {
  const [{ x, y }, reach] = [flameOf(lamp), 42 * grown];
  for (const [across, down, near] of SPRAYED) {
    ctx.fillStyle = near ? '#ffe97a' : '#ffc233';
    ctx.fillRect(x + across * reach, y + down * reach, 1.2, 1.2);
  }
}

/**
 * Its light on him, once he is there, and then on everything behind him. That goes no further
 * than `room` to the sides, and to `below` him. `ground` is how much of it there is to see.
 */
export function drawLight(
  ctx: Ctx,
  lamp: Lamp,
  clock: number,
  grown: number,
  { room, below, ground }: { room: number; below: number; ground: number },
): void {
  const much = grown * flickers(clock);
  const reach = GLOW_REACH * (0.94 + 0.06 * flickers(clock * 0.7)) * grown;
  if (reach < 1) return;
  const { x, y } = flameOf(lamp);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = filled(ctx.createRadialGradient(0, 0, 3, 0, 0, 84), DARK, Math.min(1, much));
  ctx.fillRect(-260, -260, 520, 520);
  // It makes his colors brighter, but what is black stays black.
  ctx.globalCompositeOperation = 'overlay';
  // It goes less far to where there is no room for all of it.
  const [left, right] = [Math.min(reach, room + x), Math.min(reach, room - x)];
  const under = Math.min(reach, below - y);
  // Nor is there any light to see when he has run off and it is out of reach.
  const wide = Math.max(0, Math.min(left + right, reach + under) / 2);
  const [aside, up] = [Math.max(wide - left, 0) - Math.max(wide - right, 0), under - wide];
  ctx.fillStyle = filled(
    ctx.createRadialGradient(0, 0, Math.min(2, wide), aside, up, wide),
    GLOW,
    much,
  );
  circle(ctx, aside, up, wide);
  ctx.globalCompositeOperation = 'destination-over';
  const middle = 0.2 * reach;
  ctx.fillStyle = filled(ctx.createRadialGradient(0, 0, 0, 0, 0, middle), BEHIND, much);
  circle(ctx, 0, 0, middle);
  if (ground > 0.02) {
    // A strip of it on what he stands on.
    ctx.save();
    ctx.translate(0, -y - 0.5);
    ctx.scale(1, 0.075);
    const long = 38 * grown;
    ctx.fillStyle = filled(ctx.createRadialGradient(0, 0, 1, 0, 0, long), ON_GROUND, much * ground);
    circle(ctx, 0, 0, long);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = filled(ctx.createRadialGradient(0, 0, 0, 0, 0, 17), GLARE, much);
  circle(ctx, 0, 0, 17);
  ctx.restore();
}

const METAL = { color: '#64708c', shade: '#363d50', light: '#9aa7c4' };
const WOOD = { color: '#b9793f', shade: '#6e4220' };

/** It hangs from his hand, or stands somewhere. On Halloween it is a pumpkin. */
export function drawLantern(
  ctx: Ctx,
  lamp: Lamp,
  clock: number,
  grown: number,
  jack = false,
): void {
  const { x, y, swing, tilt, lies } = lamp;
  const top = inside(lamp, 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(grown, grown);
  ctx.translate(top.x - x, top.y - y);
  ctx.lineCap = ctx.lineJoin = 'round';
  // The ends of its handle are at its sides. In between it is a wire, with some wood to hold.
  const turned = swing + 1.42 * lies;
  const up = (across: number, high: number): [number, number] => [
    across * Math.cos(turned) + high * Math.sin(turned),
    across * Math.sin(turned) - high * Math.cos(turned),
  ];
  const end = (side: number): [number, number] => [
    side * 5.6 * Math.cos(tilt) - Math.sin(tilt) * 1.4,
    side * 5.6 * Math.sin(tilt) + Math.cos(tilt) * 1.4,
  ];
  ctx.strokeStyle = METAL.shade;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(...end(-1));
  ctx.bezierCurveTo(...up(-7, 4), ...up(-4.6, HANDLE), ...up(-2.6, HANDLE));
  ctx.lineTo(...up(2.6, HANDLE));
  ctx.bezierCurveTo(...up(4.6, HANDLE), ...up(7, 4), ...end(1));
  ctx.stroke();
  limb(ctx, WOOD.shade, 2.9, up(-2.5, HANDLE), up(2.5, HANDLE));
  limb(ctx, WOOD.color, 1.8, up(-2.5, HANDLE), up(2.5, HANDLE));

  ctx.rotate(tilt);
  if (jack) {
    drawJackLantern(ctx, flickers(clock * 1.4));
    ctx.restore();
    return;
  }
  const shape = (color: string, path: () => void) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    path();
    ctx.fill();
  };
  // Its glass, with light in all of it.
  const flame = ctx.createRadialGradient(0, 8.6, 0.5, 0, 8.6, 7.5);
  flame.addColorStop(0, '#fffbe4');
  flame.addColorStop(0.45, '#ffe59a');
  flame.addColorStop(1, '#f5ae4a');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-4, 2.6);
  ctx.bezierCurveTo(-7, 5.6, -6.6, 10, -4.6, 12.6);
  ctx.lineTo(4.6, 12.6);
  ctx.bezierCurveTo(6.6, 10, 7, 5.6, 4, 2.6);
  ctx.fill();
  // The flame stays behind when the lantern moves.
  const high = 5.6 * flickers(clock * 1.4);
  const leans = 0.7 * Math.sin(clock * 6.1) + 5 * tilt;
  for (const [color, part] of [
    ['#ff8f1f', 1],
    ['#ffd24a', 0.74],
    ['#ffffff', 0.42],
  ] as const) {
    shape(color, () => {
      ctx.moveTo(leans * part, 12 - high * 1.55 * part);
      ctx.bezierCurveTo(1 * part, 9.6, 2.9 * part, 9.4, 2.1 * part, 11.4);
      ctx.quadraticCurveTo(0, 13.4, -2.1 * part, 11.4);
      ctx.bezierCurveTo(-2.9 * part, 9.4, -1 * part, 9.6, leans * part, 12 - high * 1.55 * part);
    });
  }
  // Two bars go around the glass, and it shines on its left.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = METAL.shade;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(side * 2.7, 2.4);
    ctx.quadraticCurveTo(side * 4.6, 7.6, side * 3, 12.8);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-4.7, 5.4);
  ctx.quadraticCurveTo(-5.5, 7.6, -4.9, 9.6);
  ctx.stroke();
  // Its roof with a chimney, and its foot.
  shape(METAL.shade, () => {
    ctx.roundRect(-2.9, -3.2, 5.8, 3.4, 1.2);
    ctx.moveTo(-3.2, -1);
    ctx.lineTo(3.2, -1);
    ctx.lineTo(6.6, 2.4);
    ctx.quadraticCurveTo(6.6, 3.6, 5.6, 3.6);
    ctx.lineTo(-5.6, 3.6);
    ctx.quadraticCurveTo(-6.6, 3.6, -6.6, 2.4);
    ctx.closePath();
    ctx.roundRect(-5.6, 11.8, 11.2, 1.8, 0.8);
    ctx.roundRect(-6.8, 13, 13.6, 2.9, 1.2);
  });
  shape(METAL.color, () => {
    ctx.roundRect(-2.2, -2.6, 4.4, 1.7, 0.8);
    ctx.moveTo(-3, -0.2);
    ctx.lineTo(3, -0.2);
    ctx.lineTo(5.6, 2.3);
    ctx.lineTo(-5.6, 2.3);
    ctx.closePath();
    ctx.roundRect(-6.1, 13.6, 12.2, 1.4, 0.7);
  });
  ctx.strokeStyle = METAL.light;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(-2.6, 0.2);
  ctx.lineTo(-4.4, 1.8);
  ctx.moveTo(-5.4, 14);
  ctx.lineTo(-1.5, 14);
  ctx.stroke();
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
