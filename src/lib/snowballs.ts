/**
 * Snowballs made from the pile on the search box. Sweeping the pointer
 * through the snow rolls it into a ball, which grows as it rolls on. Balls can
 * be picked up, thrown and stacked; three in a stack make a snowman.
 *
 * Positions are relative to the box, like the pile's (y is negative above it).
 */

import type { PileStyle, SnowPile } from './snowPile.ts';

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  angle: number;
  /** The ball this one rests on, if it's part of a stack. */
  on: Ball | null;
}

const MIN_R = 6;
export const MAX_R = 16;
const MAX_BALLS = 6;
const MAX_STACK = 3;
const GRAVITY = 900;
/** Below this height above the box the pointer sweeps snow; above it, it can grab. */
const SWEEP_ZONE = 7;
/** Landing or being thrown faster than this breaks a ball. */
const SPLAT_SPEED = 620;
const MAX_THROW = 800;
/** A stack falls over when its lowest ball rolls faster than this. */
const TUMBLE_SPEED = 130;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export interface Snowballs {
  readonly all: readonly Ball[];
  readonly holding: boolean;
  /** Roll `area` square px of swept-up snow into the ball ahead, or into a new one. */
  gather(x: number, direction: number, area: number): void;
  /** Push the ball in front of a pointer sweeping along the box at `vx`. */
  push(x: number, y: number, vx: number): void;
  /** The ball that a pointer here could pick up; `slack` widens it for fingers. */
  under(x: number, y: number, slack?: number): Ball | null;
  grab(ball: Ball, x: number, y: number): void;
  drag(x: number, y: number, seconds: number): void;
  drop(): void;
  /** Move everything; balls that pass `floor` or the sides are gone. */
  step(seconds: number, bounds: { left: number; right: number; floor: number }): void;
  draw(ctx: CanvasRenderingContext2D, style: PileStyle): void;
  clear(): void;
}

/** How many balls are stacked up to and including this one. */
export function stackHeight(ball: Ball): number {
  return ball.on ? stackHeight(ball.on) + 1 : 1;
}

export function createSnowballs(pile: SnowPile): Snowballs {
  let balls: Ball[] = [];
  let held: Ball | null = null;
  /** Swept snow that isn't enough for a ball yet, and the way it was going. */
  let loose = 0;
  let looseDirection = 0;

  const restY = (ball: Ball) => -ball.r * 0.94;
  const overBox = (ball: Ball) => ball.x >= 0 && ball.x <= pile.width;
  const isResting = (ball: Ball) =>
    ball !== held && !ball.on && overBox(ball) && ball.vy === 0 && ball.y === restY(ball);
  const isCovered = (ball: Ball) => balls.some((other) => other.on === ball);

  function grow(ball: Ball, area: number): void {
    const resting = isResting(ball);
    ball.r = Math.min(MAX_R, Math.sqrt(ball.r ** 2 + area / Math.PI));
    if (resting) ball.y = restY(ball);
  }

  function letGo(below: Ball, vx = 0): void {
    for (const ball of balls) {
      if (ball.on !== below) continue;
      ball.on = null;
      ball.vx = vx;
      ball.vy = -40;
    }
  }

  function smash(ball: Ball): void {
    letGo(ball);
    pile.scatter(ball.x, ball.y, clamp(ball.vx, 160), Math.round(ball.r * 1.3));
    balls = balls.filter((other) => other !== ball);
  }

  function roll(ball: Ball, seconds: number): void {
    ball.x += ball.vx * seconds;
    ball.angle += (ball.vx / ball.r) * seconds;
    ball.vx *= Math.exp(-1.5 * seconds);
    if (Math.abs(ball.vx) < 4) ball.vx = 0;
    else if (ball.r < MAX_R) {
      grow(ball, pile.take(ball.x + Math.sign(ball.vx) * ball.r * 0.5, ball.r * 0.7, seconds * 12));
    }
    if (!overBox(ball)) letGo(ball, ball.vx);
  }

  function fall(ball: Ball, seconds: number): void {
    const before = ball.y;
    ball.vy += GRAVITY * seconds;
    ball.x += ball.vx * seconds;
    ball.y += ball.vy * seconds;
    ball.angle += (ball.vx / ball.r / 2) * seconds;
    const base = balls.find((other) => canStack(ball, other));
    if (base) {
      if (ball.vy > SPLAT_SPEED) return smash(ball);
      Object.assign(ball, { on: base, vx: 0, vy: 0 });
      return;
    }
    const rest = restY(ball);
    if (!overBox(ball) || ball.y < rest || before > rest + 1) return;
    if (Math.hypot(ball.vx, ball.vy) > SPLAT_SPEED) return smash(ball);
    ball.vy = ball.vy > 120 ? -ball.vy * 0.25 : 0;
    ball.y = rest;
  }

  /** Whether a falling ball has come down on top of `base`. */
  function canStack(ball: Ball, base: Ball): boolean {
    if (base === ball || base === held || isCovered(base)) return false;
    if (!base.on && !isResting(base)) return false;
    if (stackHeight(base) >= MAX_STACK || ball.vy < 0) return false;
    const up = base.y - ball.y;
    return (
      Math.abs(ball.x - base.x) < base.r * 0.95 &&
      up > base.r * 0.4 &&
      Math.hypot(ball.x - base.x, up) < (ball.r + base.r) * 0.95
    );
  }

  /** Balls side by side on the box bump into each other instead of overlapping. */
  function bump(): void {
    const resting = balls.filter(isResting);
    resting.forEach((a, index) => {
      for (const b of resting.slice(index + 1)) {
        const apart = b.x - a.x;
        const overlap = (a.r + b.r) * 0.96 - Math.abs(apart);
        if (overlap <= 0) continue;
        const side = Math.sign(apart) || 1;
        a.x -= (side * overlap) / 2;
        b.x += (side * overlap) / 2;
        if ((a.vx - b.vx) * side > 0) [a.vx, b.vx] = [b.vx * 0.8, a.vx * 0.8];
      }
    });
  }

  return {
    get all() {
      return balls;
    },
    get holding() {
      return held !== null;
    },

    gather(x, direction, area) {
      const ahead = balls.find((ball) => {
        const distance = (ball.x - x) * direction;
        return isResting(ball) && distance > -ball.r && distance < ball.r + 18;
      });
      if (ahead) return grow(ahead, area * 0.6);
      if (direction !== looseDirection) loose = 0;
      looseDirection = direction;
      loose += area * 0.6;
      if (loose < Math.PI * MIN_R ** 2 || balls.length >= MAX_BALLS) return;
      const ball: Ball = {
        x: x + direction * MIN_R * 1.5,
        y: -MIN_R * 0.94,
        vx: direction * 40,
        vy: 0,
        r: MIN_R,
        angle: Math.random() * 6,
        on: null,
      };
      loose = 0;
      if (overBox(ball)) balls.push(ball);
    },

    push(x, y, vx) {
      if (held || y < -SWEEP_ZONE || y > 8 || Math.abs(vx) < 40) return;
      const direction = Math.sign(vx);
      for (const ball of balls) {
        const ahead = (ball.x - x) * direction;
        if (!isResting(ball) || ahead < -ball.r || ahead > ball.r + 3) continue;
        ball.vx = clamp(vx * 0.7, 260);
        if (Math.abs(ball.vx) > TUMBLE_SPEED) letGo(ball, ball.vx * 0.5);
      }
    },

    under(x, y, slack = 2) {
      if (!slack || (slack < 5 && y > -SWEEP_ZONE && x >= 0 && x <= pile.width)) return null;
      const near = balls
        .map((ball) => ({ ball, distance: Math.hypot(ball.x - x, ball.y - y) - ball.r }))
        .filter(({ distance }) => distance <= slack)
        .sort((a, b) => a.distance - b.distance);
      return near[0]?.ball ?? null;
    },

    grab(ball, x, y) {
      letGo(ball);
      held = ball;
      Object.assign(ball, { x, y, vx: 0, vy: 0, on: null });
    },

    drag(x, y, seconds) {
      if (!held) return;
      // Over the box, a held ball stays on top of it.
      const top = x >= 0 && x <= pile.width ? Math.min(y, restY(held)) : y;
      const step = Math.max(seconds, 0.008);
      held.vx = clamp((held.vx + (x - held.x) / step) / 2, MAX_THROW);
      held.vy = clamp((held.vy + (top - held.y) / step) / 2, MAX_THROW);
      held.x = x;
      held.y = top;
    },

    drop() {
      held = null;
    },

    step(seconds, { left, right, floor }) {
      loose *= Math.exp(-1.2 * seconds);
      // From the bottom of each stack up, so the upper balls follow the lower.
      for (const ball of [...balls].sort((a, b) => stackHeight(a) - stackHeight(b))) {
        if (ball === held) {
          // Holding still takes the speed out, so letting go just drops it.
          ball.vx *= Math.exp(-14 * seconds);
          ball.vy *= Math.exp(-14 * seconds);
        } else if (ball.on) {
          ball.x = ball.on.x;
          ball.y = ball.on.y - (ball.on.r + ball.r) * 0.85;
        } else if (isResting(ball)) roll(ball, seconds);
        else if (balls.includes(ball)) fall(ball, seconds);
      }
      bump();
      const gone = (ball: Ball) =>
        ball !== held && (ball.y - ball.r > floor || ball.x < left - 60 || ball.x > right + 60);
      balls.filter(gone).forEach((ball) => letGo(ball));
      balls = balls.filter((ball) => !gone(ball));
    },

    draw(ctx, style) {
      for (const ball of balls) drawBall(ctx, ball, style);
      for (const head of balls) if (stackHeight(head) === MAX_STACK) drawFace(ctx, head, style);
    },

    clear() {
      balls = [];
      held = null;
      loose = 0;
    },
  };
}

function drawBall(ctx: CanvasRenderingContext2D, ball: Ball, style: PileStyle): void {
  const { x, y, r, angle } = ball;
  if (style.pixels) {
    // Rows of 2px squares, with a gray shadow on the lower right.
    for (let row = -Math.floor(r / 2) * 2; row < r; row += 2) {
      const half = Math.round(Math.sqrt(Math.max(0, r * r - (row + 1) ** 2)) / 2) * 2;
      if (half === 0) continue;
      const left = Math.round(x) - half;
      const top = Math.round(y) + row;
      ctx.fillStyle = style.color;
      ctx.fillRect(left, top, half * 2, 2);
      ctx.fillStyle = style.shade;
      const shadow = row > 0 ? 4 : 2;
      ctx.fillRect(left + half * 2 - shadow, top, shadow, 2);
    }
    return;
  }
  const light = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.3, x, y, r * 1.1);
  light.addColorStop(0, style.color);
  light.addColorStop(0.55, style.color);
  light.addColorStop(1, style.shade);
  ctx.fillStyle = light;
  ctx.beginPath();
  // Slightly lumpy, and the lumps turn with the ball.
  for (let point = 0; point < 28; point++) {
    const around = (point / 28) * Math.PI * 2;
    const lump = 1 + 0.03 * Math.sin(3 * around + 1) + 0.02 * Math.sin(5 * around);
    ctx.lineTo(x + Math.cos(around + angle) * r * lump, y + Math.sin(around + angle) * r * lump);
  }
  ctx.closePath();
  ctx.fill();
  if (style.edge) {
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = style.edge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** Eyes, a carrot, buttons and arms for the top of a full stack. */
function drawFace(ctx: CanvasRenderingContext2D, head: Ball, { pixels }: PileStyle): void {
  const body = head.on!;
  const dot = (x: number, y: number, size: number) => {
    if (pixels) {
      const side = Math.max(2, Math.round(size) * 2);
      ctx.fillRect(Math.round(x - side / 2), Math.round(y - side / 2), side, side);
      return;
    }
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = pixels ? 2 : 1.5;
  ctx.lineCap = pixels ? 'butt' : 'round';
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(body.x + side * body.r * 0.85, body.y - body.r * 0.2);
    ctx.lineTo(body.x + side * (body.r + 9), body.y - body.r * 0.2 - 7);
  }
  ctx.stroke();
  ctx.fillStyle = '#23272e';
  const size = Math.max(1, head.r * 0.12);
  dot(head.x - head.r * 0.32, head.y - head.r * 0.22, size);
  dot(head.x + head.r * 0.32, head.y - head.r * 0.22, size);
  dot(body.x, body.y - body.r * 0.3, size);
  dot(body.x, body.y + body.r * 0.2, size);
  ctx.fillStyle = '#f0862e';
  ctx.beginPath();
  ctx.moveTo(head.x, head.y - head.r * 0.08);
  ctx.lineTo(head.x + head.r * 0.95, head.y + head.r * 0.14);
  ctx.lineTo(head.x, head.y + head.r * 0.24);
  ctx.fill();
}
