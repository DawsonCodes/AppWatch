/**
 * Falling snow on a canvas behind the page: plain white dots. Flakes are just
 * numbers moved a little each frame and drawn from one small pre-rendered
 * dot, so a full screen of snow costs next to nothing. The wind wanders from
 * side to side, moving the pointer stirs the flakes around it, and snow piles
 * up on the search box (see snowPile.ts). Nothing
 * runs while the tab is hidden or the snow is off.
 */

import { createSnowPile } from './snowPile.ts';
import type { Ledge } from './snowPile.ts';

export interface Flake {
  x: number;
  y: number;
  /** 0 (far: small, slow, faint) to 1 (near: large, fast, bright). */
  depth: number;
  /** Position in its side-to-side sway, in radians. */
  phase: number;
  /** Sway speed, in radians per second. */
  swaySpeed: number;
  /** Speed picked up from the pointer's breeze, in px per second. */
  pushX: number;
  pushY: number;
}

/** What moves the flakes besides falling. Speeds are in px per second. */
export interface Air {
  wind: number;
  /** The breeze around the pointer: where it is and how fast it blows. */
  x: number;
  y: number;
  breezeX: number;
  breezeY: number;
}

export const STILL_AIR: Readonly<Air> = { wind: 4, x: 0, y: 0, breezeX: 0, breezeY: 0 };

/** One flake per this many square pixels, up to MAX_FLAKES. */
const AREA_PER_FLAKE = 8500;
const MAX_FLAKES = 190;
const MIN_FLAKES = 36;
/** Flakes leave and re-enter this far outside the edges, so none pop in. */
const MARGIN = 16;
/** After a pause (hidden tab, slow frame) the snow continues, not jumps. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;
/** The pointer's breeze: how far it reaches, its top speed, how soon it dies down. */
const BREEZE_REACH = 150;
const BREEZE_MAX = 420;
const BREEZE_FADE_S = 0.35;
/** A pointer that paused this long starts a new breeze. */
const BREEZE_PAUSE_MS = 120;

export function flakeCount(width: number, height: number): number {
  return Math.round(Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, (width * height) / AREA_PER_FLAKE)));
}

export function makeFlake(
  width: number,
  height: number,
  random: () => number = Math.random,
): Flake {
  return {
    x: random() * width,
    y: random() * height,
    // Squared, so most flakes are far away and only a few are close.
    depth: random() ** 2,
    phase: random() * Math.PI * 2,
    swaySpeed: 0.4 + random() * 0.8,
    pushX: 0,
    pushY: 0,
  };
}

/** A light wind that slowly changes strength and direction. */
export function windAt(seconds: number): number {
  return 3 + 9 * Math.sin(seconds / 7) + 5 * Math.sin(seconds / 17 + 2);
}

/** The breeze after the pointer moved by (dx, dy) in `ms`. */
export function stirAir(air: Air, x: number, y: number, ms: number): void {
  const fresh = ms > BREEZE_PAUSE_MS;
  const speed = (to: number, from: number, current: number) => {
    if (fresh) return 0;
    const moved = ((to - from) / Math.max(ms, 4)) * 1000;
    const next = current + (moved - current) / 2;
    return Math.max(-BREEZE_MAX, Math.min(BREEZE_MAX, next));
  };
  air.breezeX = speed(x, air.x, air.breezeX);
  air.breezeY = speed(y, air.y, air.breezeY);
  air.x = x;
  air.y = y;
}

/** Move a flake forward by `seconds`, wrapping around the edges. */
export function stepFlake(
  flake: Flake,
  seconds: number,
  width: number,
  height: number,
  air: Readonly<Air> = STILL_AIR,
): void {
  // Full strength at the pointer, nothing at the edge of its reach.
  const distance = Math.hypot(flake.x - air.x, flake.y - air.y) / BREEZE_REACH;
  const grip = distance < 1 ? (1 - distance) * (0.35 + flake.depth * 0.45) : 0;
  // Quick to catch the breeze, slow to settle.
  const follow = Math.min(1, seconds * (grip > 0 ? 7 : 1.6));
  flake.pushX += (air.breezeX * grip - flake.pushX) * follow;
  flake.pushY += (air.breezeY * grip - flake.pushY) * follow;

  flake.phase += flake.swaySpeed * seconds;
  flake.y += (14 + flake.depth * 32 + flake.pushY) * seconds;
  flake.x +=
    (air.wind * (0.5 + flake.depth) +
      Math.sin(flake.phase) * (7 + flake.depth * 13) +
      flake.pushX) *
    seconds;
  flake.y = Math.max(flake.y, -MARGIN);
  if (flake.y > height + MARGIN) flake.y -= height + MARGIN * 2;
  if (flake.x > width + MARGIN) flake.x -= width + MARGIN * 2;
  else if (flake.x < -MARGIN) flake.x += width + MARGIN * 2;
}

const flakeSize = (flake: Flake) => 3 + flake.depth * 6;

const DOT_PX = 48;

/** A soft round dot, with a faint edge where white alone wouldn't show (Light). */
function dotSprite(color: string, edge: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = DOT_PX;
  canvas.height = DOT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  const center = DOT_PX / 2;
  if (edge) {
    ctx.shadowColor = edge;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(center, center, center - 8, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export interface SnowScene {
  /** Start (or keep) snowing, or stop after the fade-out. */
  setActive(on: boolean): void;
  /** Re-read the theme's snow color and style. */
  refreshTheme(): void;
  destroy(): void;
}

/** `findLedge` tells where snow can settle right now, if anywhere. */
export function createSnowScene(
  canvas: HTMLCanvasElement,
  findLedge: () => Ledge | null = () => null,
): SnowScene | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let dot: HTMLCanvasElement | null = null;
  let color = '#fff';
  let edge = '';
  /** MS Paint draws hard square pixels instead of soft dots. */
  let pixels = false;
  let active = false;
  let frame = 0;
  let last = 0;
  let clock = Math.random() * 100;
  let movedAt = 0;
  const air: Air = { ...STILL_AIR };
  const pile = createSnowPile();
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  function draw(): void {
    ctx!.clearRect(0, 0, width, height);
    ctx!.fillStyle = color;
    for (const flake of flakes) {
      const { x, y, depth } = flake;
      // Bright enough to see, faint enough to read text over.
      ctx!.globalAlpha = 0.4 + depth * 0.4;
      if (pixels) {
        const size = 2 + Math.round(depth * 3);
        ctx!.fillRect(Math.round(x), Math.round(y), size, size);
      } else if (dot) {
        const size = flakeSize(flake);
        ctx!.drawImage(dot, x - size / 2, y - size / 2, size, size);
      }
    }
    ctx!.globalAlpha = 1;
    pile.draw(ctx!, { color, edge, pixels });
  }

  function refreshTheme(): void {
    const style = getComputedStyle(canvas);
    color = style.color || '#fff';
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    edge = pixels ? '' : style.getPropertyValue('--snow-edge').trim();
    dot = pixels ? null : dotSprite(color, edge);
    if (frame) draw();
  }

  function resize(): void {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (nextWidth === 0 || nextHeight === 0) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pxWidth = Math.round(nextWidth * ratio);
    const pxHeight = Math.round(nextHeight * ratio);
    if (canvas.width === pxWidth && canvas.height === pxHeight && flakes.length > 0) return;
    // Keep the flakes where they are, relative to the new size.
    if (width > 0 && height > 0) {
      for (const flake of flakes) {
        flake.x *= nextWidth / width;
        flake.y *= nextHeight / height;
      }
    }
    width = nextWidth;
    height = nextHeight;
    canvas.width = pxWidth;
    canvas.height = pxHeight;
    // Sizing a canvas resets its drawing state.
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.imageSmoothingQuality = 'high';
    const count = flakeCount(width, height);
    while (flakes.length < count) flakes.push(makeFlake(width, height));
    flakes = flakes.slice(0, count);
    if (frame) draw();
  }

  function tick(time: number): void {
    const seconds = Math.min(MAX_STEP_S, Math.max(0, (time - last) / 1000));
    last = time;
    clock += seconds;
    air.wind = windAt(clock);
    const fade = Math.exp(-seconds / BREEZE_FADE_S);
    air.breezeX *= fade;
    air.breezeY *= fade;
    pile.moveTo(findLedge());
    for (const flake of flakes) {
      const before = flake.y;
      stepFlake(flake, seconds, width, height, air);
      if (pile.catchFlake(flake.x, before, flake.y, flakeSize(flake))) {
        flake.x = Math.random() * width;
        flake.y = -MARGIN;
        flake.pushX = 0;
        flake.pushY = 0;
      }
    }
    pile.step(seconds);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function run(): void {
    if (frame || document.hidden) return;
    resize();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function halt(): void {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  const onVisibility = () => {
    if (document.hidden) halt();
    else if (active) run();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const onResize = () => {
    if (active) resize();
  };
  window.addEventListener('resize', onResize);
  const onPointerMove = (event: PointerEvent) => {
    if (!frame) return;
    if (event.timeStamp - movedAt < BREEZE_PAUSE_MS) {
      pile.brush(event.clientX, event.clientY, event.clientX - air.x);
    }
    stirAir(air, event.clientX, event.clientY, event.timeStamp - movedAt);
    movedAt = event.timeStamp;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  refreshTheme();

  return {
    setActive(on) {
      active = on;
      clearTimeout(stopTimer);
      if (on) {
        run();
        return;
      }
      // Keep falling while the canvas fades out (see .snow in motion.css).
      stopTimer = setTimeout(() => {
        halt();
        pile.clear();
        ctx.clearRect(0, 0, width, height);
      }, FADE_OUT_MS);
    },
    refreshTheme,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
    },
  };
}
