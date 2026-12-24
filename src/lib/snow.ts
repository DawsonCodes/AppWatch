/**
 * Falling snow on a canvas behind the page: small white specks. Flakes are
 * just numbers moved a little each frame and drawn from a few tiny pre-rendered
 * specks, so a full screen of snow costs next to nothing. The wind wanders
 * from side to side, the pointer stirs the flakes around it a little, and snow
 * settles on the search box, where it can be rolled into snowballs (see
 * snowPile.ts and snowballs.ts). Nothing runs while the tab is hidden or the
 * snow is off.
 */

import { createSnowPile } from './snowPile.ts';
import { createSnowballs } from './snowballs.ts';

/** Where snow can settle: the top edge of a box, in px on the visible page. */
export interface Ledge {
  x: number;
  y: number;
  width: number;
}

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
const AREA_PER_FLAKE = 6500;
const MAX_FLAKES = 280;
const MIN_FLAKES = 48;
/** Flakes leave and re-enter this far outside the edges, so none pop in. */
const MARGIN = 16;
/** After a pause (hidden tab, slow frame) the snow continues, not jumps. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;
/** The pointer's breeze: how far it reaches, its top speed, how soon it dies down. */
const BREEZE_REACH = 110;
const BREEZE_MAX = 260;
const BREEZE_FADE_S = 0.35;
/** Pressing one of these is never about a snowball behind it. */
const CONTROLS =
  'a, button, input, select, textarea, label, summary, [role=radio], [role=tab], [role=menuitemradio], [tabindex="0"]';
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
  const grip = distance < 1 ? (1 - distance) * (0.15 + flake.depth * 0.25) : 0;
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

/** Diameter in px: specks, not blobs. */
const flakeSize = (flake: Flake) => 1.6 + flake.depth * 2.2;

const SPECK_PX = 32;
/** The speck fills this much of its sprite, so its rim stays smooth. */
const SPECK_FILL = 0.9;
const SPECK_SHAPES = 4;

/** Uneven little specks, so the flakes don't look stamped out. */
function speckSprites(color: string): HTMLCanvasElement[] {
  return Array.from({ length: SPECK_SHAPES }, (_, shape) => {
    const canvas = document.createElement('canvas');
    canvas.width = SPECK_PX;
    canvas.height = SPECK_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    ctx.fillStyle = color;
    ctx.translate(SPECK_PX / 2, SPECK_PX / 2);
    ctx.scale(1, 0.72 + shape * 0.07);
    ctx.beginPath();
    for (let point = 0; point < 16; point++) {
      const around = (point / 16) * Math.PI * 2;
      const reach =
        ((SPECK_PX * SPECK_FILL) / 2) *
        (0.88 + 0.12 * Math.sin(around * (2 + (shape % 3)) + shape));
      ctx.lineTo(Math.cos(around) * reach, Math.sin(around) * reach);
    }
    ctx.fill();
    return canvas;
  });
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
  let specks: HTMLCanvasElement[] = [];
  let color = '#fff';
  let flakeColor = color;
  let shade = '#ccc';
  let edge = '';
  let radius = 0;
  let ratio = 1;
  /** MS Paint draws hard square pixels instead of soft dots. */
  let pixels = false;
  let active = false;
  let frame = 0;
  let last = 0;
  let clock = Math.random() * 100;
  let movedAt = 0;
  const air: Air = { ...STILL_AIR };
  const pile = createSnowPile();
  const balls = createSnowballs(pile);
  let ledge: Ledge | null = null;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  function draw(): void {
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    ctx!.fillStyle = flakeColor;
    flakes.forEach((flake, index) => {
      const { x, y, depth, phase } = flake;
      // Bright enough to see, faint enough to read text over.
      ctx!.globalAlpha = 0.45 + depth * 0.5;
      if (pixels) {
        const size = 1 + Math.round(depth * 2);
        ctx!.fillRect(Math.round(x), Math.round(y), size, size);
        return;
      }
      const speck = specks[index % SPECK_SHAPES];
      if (!speck) return;
      const size = flakeSize(flake) / SPECK_FILL;
      const cos = Math.cos(phase) * ratio;
      const sin = Math.sin(phase) * ratio;
      ctx!.setTransform(cos, sin, -sin, cos, x * ratio, y * ratio);
      ctx!.drawImage(speck, -size / 2, -size / 2, size, size);
    });
    ctx!.globalAlpha = 1;
    if (ledge) {
      // On whole pixels, so MS Paint's squares have no seams.
      const [x, y] = [Math.round(ledge.x * ratio), Math.round(ledge.y * ratio)];
      ctx!.setTransform(ratio, 0, 0, ratio, x, y);
      const style = { color, shade, edge, pixels };
      pile.draw(ctx!, style);
      balls.draw(ctx!, style);
    }
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function refreshTheme(): void {
    const style = getComputedStyle(canvas);
    color = style.color || '#fff';
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    edge = pixels ? '' : style.getPropertyValue('--snow-edge').trim();
    flakeColor = style.getPropertyValue('--snow-flake').trim() || color;
    shade = style.getPropertyValue('--snow-shade').trim() || shade;
    radius = parseFloat(style.getPropertyValue('--radius-sm')) || 0;
    specks = pixels ? [] : speckSprites(flakeColor);
    if (frame) draw();
  }

  function resize(): void {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    if (nextWidth === 0 || nextHeight === 0) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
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
    ledge = findLedge();
    if (ledge) pile.fit(ledge.width, radius);
    for (const flake of flakes) {
      const before = flake.y;
      stepFlake(flake, seconds, width, height, air);
      if (!ledge) continue;
      const { x, y } = ledge;
      // Bigger flakes add more snow, in square px.
      const amount = 30 + flake.depth * 40;
      if (pile.catchFlake(flake.x - x, before - y, flake.y - y, amount)) {
        flake.x = Math.random() * width;
        flake.y = -MARGIN;
        flake.pushX = 0;
        flake.pushY = 0;
      }
    }
    if (ledge) {
      pile.step(seconds);
      balls.step(seconds, { left: -ledge.x, right: width - ledge.x, floor: height - ledge.y });
    }
    watchTouches();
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

  /** The pointer moved: sweep and push snow, carry a held ball, stir the air. */
  function movePointer(x: number, y: number, time: number): void {
    if (!frame) return;
    const ms = time - movedAt;
    const dx = x - air.x;
    if (ledge) {
      const [boxX, boxY] = [x - ledge.x, y - ledge.y];
      if (balls.holding) balls.drag(boxX, boxY, ms / 1000);
      else if (ms < BREEZE_PAUSE_MS && dx !== 0) {
        const area = pile.brush(boxX, boxY, dx);
        if (area > 0) balls.gather(boxX, Math.sign(dx), area);
        balls.push(boxX, boxY, (dx / Math.max(ms, 8)) * 1000);
      }
      setCursor(balls.holding ? 'grabbing' : balls.under(boxX, boxY) ? 'grab' : '');
    }
    stirAir(air, x, y, ms);
    movedAt = time;
  }

  /** Pick up the ball here, unless the press is meant for something on the page. */
  function pickUp(x: number, y: number, target: EventTarget | null, slack?: number): boolean {
    if (!frame || !ledge) return false;
    if (target instanceof Element && target.closest(CONTROLS)) return false;
    const [boxX, boxY] = [x - ledge.x, y - ledge.y];
    const ball = balls.under(boxX, boxY, slack);
    if (!ball) return false;
    balls.grab(ball, boxX, boxY);
    return true;
  }

  function putDown(): void {
    balls.drop();
    setCursor('');
  }

  function setCursor(cursor: '' | 'grab' | 'grabbing'): void {
    const root = document.documentElement;
    if (cursor) root.dataset.snowball = cursor;
    else delete root.dataset.snowball;
  }

  const onPointerMove = (event: PointerEvent) => {
    // Fingers are followed by touch events, which keep coming while scrolling.
    if (event.pointerType === 'touch') return;
    if (balls.holding && event.buttons === 0) putDown();
    movePointer(event.clientX, event.clientY, event.timeStamp);
  };
  const onMouseDown = (event: MouseEvent) => {
    if (event.button !== 0 || !pickUp(event.clientX, event.clientY, event.target)) return;
    event.preventDefault(); // don't select text while carrying a ball
    setCursor('grabbing');
  };
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch) return putDown();
    if (event.cancelable && pickUp(touch.clientX, touch.clientY, event.target, 10)) {
      event.preventDefault(); // carry the ball instead of scrolling
    }
  };
  const onTouchMove = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (touch) movePointer(touch.clientX, touch.clientY, event.timeStamp);
  };
  /** Only listen for ball pick-ups by touch while there are balls: it can hold up scrolling. */
  let watchingTouches = false;
  function watchTouches(): void {
    const wanted = balls.all.length > 0;
    if (wanted === watchingTouches) return;
    watchingTouches = wanted;
    if (wanted) window.addEventListener('touchstart', onTouchStart, { passive: false });
    else window.removeEventListener('touchstart', onTouchStart);
  }
  function clearSnow(): void {
    putDown();
    pile.clear();
    balls.clear();
    watchTouches();
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  window.addEventListener('pointermove', onPointerMove, quietly);
  window.addEventListener('touchmove', onTouchMove, quietly);
  window.addEventListener('mousedown', onMouseDown, { signal: listening.signal });
  for (const end of ['mouseup', 'touchend', 'touchcancel', 'blur']) {
    window.addEventListener(end, putDown, quietly);
  }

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
        clearSnow();
        ctx.clearRect(0, 0, width, height);
      }, FADE_OUT_MS);
    },
    refreshTheme,
    destroy() {
      clearTimeout(stopTimer);
      halt();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      listening.abort();
      clearSnow();
    },
  };
}
