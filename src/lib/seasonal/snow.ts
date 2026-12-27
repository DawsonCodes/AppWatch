/**
 * Falling snow on a canvas behind the page: small white specks. Flakes are
 * just numbers moved a little each frame and drawn from a few tiny pre-rendered
 * specks, so a full screen of snow costs next to nothing. The wind wanders
 * from side to side, a moving pointer leaves a breeze that carries the flakes
 * along, and snow settles on the search box, an app's Next update card or the
 * calendar of a year, where it can be rolled into snowballs (see snowPile.ts
 * and snowballs.ts).
 * Nothing runs while the tab is hidden or the snow is off.
 */

import { BREEZE_PAUSE_MS, breezeAt, calmAir, gustAt, stillAir, stirAir, windAt } from './air.ts';
import type { Air } from './air.ts';
import { wipe } from './drawing.ts';
import type { Light } from './fireworks.ts';
import type { Ledge } from './ledges.ts';
import { CONTROLS } from './onScreen.ts';
import { createSnowPile } from './snowPile.ts';
import type { SnowPile } from './snowPile.ts';
import { createSnowballs } from './snowballs.ts';
import type { Snowballs } from './snowballs.ts';

/** The snow lying on one ledge. */
interface Drift {
  pile: SnowPile;
  balls: Snowballs;
  /** The ledge's corner radius, in px. */
  radius: number;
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
  /** Speed picked up from the pointer's breezes, in px per second. */
  pushX: number;
  pushY: number;
}

/** One flake per this many square pixels, up to MAX_FLAKES. */
const AREA_PER_FLAKE = 4200;
const MAX_FLAKES = 420;
const MIN_FLAKES = 70;
/** Flakes leave and re-enter this far outside the edges, so none pop in. */
const MARGIN = 16;
/** After a pause (hidden tab, slow frame) the snow continues, not jumps. */
const MAX_STEP_S = 0.05;
const FADE_OUT_MS = 450;
/** They get smaller when someone zooms out, but only down to this, or nobody could see them. */
const LEAST_ZOOM = 0.75;
/** How far away a firework still lights up the snow. */
const LIGHT_REACH = 460;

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

/** Move a flake forward by `seconds`, wrapping around the edges. */
export function stepFlake(
  flake: Flake,
  seconds: number,
  width: number,
  height: number,
  air: Readonly<Air> = stillAir(),
): void {
  const [breezeX, breezeY] = breezeAt(air.breezes, flake.x, flake.y);
  // Near flakes are carried further than far ones, which gives the snow depth.
  const carried = 0.55 + flake.depth * 0.45;
  // Quick to catch a breeze, slower to settle.
  const follow = Math.min(1, seconds * (breezeX || breezeY ? 7 : 2.5));
  flake.pushX += (breezeX * carried - flake.pushX) * follow;
  flake.pushY += (breezeY * carried - flake.pushY) * follow;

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

/** The snow someone can play in: where its box is on the visible page, and what is on it. */
export interface Yard extends Ledge {
  pile: SnowPile;
  balls: Snowballs;
}

export interface SnowScene {
  /** The snow that is lying around, if any can. */
  readonly yard: Yard | null;
  /** Start (or keep) snowing, or stop after the fade-out. */
  setActive(on: boolean): void;
  /** Re-read the theme's snow color and style. */
  refreshTheme(): void;
  destroy(): void;
}

/**
 * `findLedge` tells where snow can settle right now, if anywhere, and
 * `findLights` which fireworks light it up.
 */
export function createSnowScene(
  canvas: HTMLCanvasElement,
  findLedge: () => Ledge | null = () => null,
  findLights: () => readonly Light[] = () => [],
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
  let ratio = 1;
  /** MS Paint draws hard square pixels instead of soft dots. */
  let pixels = false;
  let active = false;
  let frame = 0;
  let last = 0;
  let clock = Math.random() * 100;
  let movedAt = 0;
  let movedFrom = { x: 0, y: 0 };
  const air = stillAir();
  const drifts = new Map<string, Drift>();
  let { pile, balls, radius } = driftOn('');
  let ledge: Ledge | null = null;
  let stopTimer: ReturnType<typeof setTimeout> | undefined;

  /** The snow lying on a ledge, kept for when it is back on the page. */
  function driftOn(name: string, corner = ''): Drift {
    let drift = drifts.get(name);
    if (!drift) {
      const pile = createSnowPile();
      drift = { pile, balls: createSnowballs(pile), radius: 0 };
      drifts.set(name, drift);
    }
    drift.radius = parseFloat(getComputedStyle(canvas).getPropertyValue(corner)) || 0;
    return drift;
  }

  function moveTo(next: Ledge | null): void {
    if (next && next.name !== ledge?.name) {
      putDown();
      ({ pile, balls, radius } = driftOn(next.name, next.corner));
    }
    ledge = next;
  }

  function draw(): void {
    wipe(ctx!);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.fillStyle = flakeColor;
    const larger = Math.max(1, LEAST_ZOOM / ratio);
    flakes.forEach((flake, index) => {
      const { x, y, depth, phase } = flake;
      // Bright enough to see, faint enough to read text over.
      ctx!.globalAlpha = 0.45 + depth * 0.5;
      if (pixels) {
        const size = (1 + Math.round(depth * 2)) * larger;
        ctx!.fillRect(Math.round(x), Math.round(y), size, size);
        return;
      }
      const speck = specks[index % SPECK_SHAPES];
      if (!speck) return;
      const size = (flakeSize(flake) * larger) / SPECK_FILL;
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
      const style = { color, bits: flakeColor, shade, edge, pixels };
      pile.draw(ctx!, style);
      balls.draw(ctx!, style);
    }
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (!pixels) for (const light of findLights()) shine(light);
  }

  /** Tint the snow around a light; everything else stays see-through. */
  function shine({ x, y, color: tint, strength }: Light): void {
    const glow = ctx!.createRadialGradient(x, y, 0, x, y, LIGHT_REACH);
    glow.addColorStop(0, `rgb(${tint.join(' ')} / ${0.85 * strength})`);
    glow.addColorStop(1, `rgb(${tint.join(' ')} / 0)`);
    ctx!.globalCompositeOperation = 'source-atop';
    ctx!.fillStyle = glow;
    ctx!.fillRect(x - LIGHT_REACH, y - LIGHT_REACH, LIGHT_REACH * 2, LIGHT_REACH * 2);
    ctx!.globalCompositeOperation = 'source-over';
  }

  function refreshTheme(): void {
    const style = getComputedStyle(canvas);
    color = style.color || '#fff';
    pixels = document.documentElement.getAttribute('data-theme') === 'ms-paint';
    edge = pixels ? '' : style.getPropertyValue('--snow-edge').trim();
    flakeColor = style.getPropertyValue('--snow-flake').trim() || color;
    shade = style.getPropertyValue('--snow-shade').trim() || shade;
    if (ledge) ({ radius } = driftOn(ledge.name, ledge.corner));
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
    // Zooming changes the size of the page, but not how many pixels the screen has.
    const same = width === nextWidth && height === nextHeight;
    if (same && canvas.width === pxWidth && canvas.height === pxHeight) return;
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
    calmAir(air, seconds);
    moveTo(findLedge());
    if (ledge) pile.fit(ledge.width, radius, ledge.room);
    for (const flake of flakes) {
      const before = flake.y;
      stepFlake(flake, seconds, width, height, air);
      if (!ledge) continue;
      const { x, y } = ledge;
      // Bigger flakes add more snow, in square px. They all fall on behind the
      // box, so the snow around it stays even, also once the pile is full.
      pile.catchFlake(flake.x - x, before - y, flake.y - y, 30 + flake.depth * 40);
    }
    if (ledge) {
      const { x, y } = ledge;
      const gust = gustAt(clock);
      const windOn = (at: number) => gust + breezeAt(air.breezes, x + at, y)[0];
      pile.blow(seconds, windOn);
      pile.step(seconds);
      const bounds = { left: -x, right: width - x, floor: height - y };
      balls.step(seconds, bounds, windOn);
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
    const [dx, dy] = [x - movedFrom.x, y - movedFrom.y];
    if (ledge) {
      const [boxX, boxY] = [x - ledge.x, y - ledge.y];
      if (balls.holding) balls.drag(boxX, boxY, ms / 1000);
      else if (ms < BREEZE_PAUSE_MS) {
        balls.push(boxX, boxY, dx, dy);
        const area = dx === 0 ? 0 : pile.brush(boxX, boxY, dx);
        if (area > 0) balls.gather(boxX, Math.sign(dx), area);
      }
      setCursor(balls.holding ? 'grabbing' : balls.under(boxX, boxY) ? 'grab' : '');
    }
    stirAir(air, x, y, ms);
    movedAt = time;
    movedFrom = { x, y };
  }

  /** Pick up the ball here, unless the press is meant for something on the page. */
  function pickUp(x: number, y: number, slack?: number): boolean {
    if (!frame || !ledge) return false;
    // Not the event's target: phones pass a touch near a control on to it.
    if (document.elementFromPoint(x, y)?.closest(CONTROLS)) return false;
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
    if (event.button !== 0 || !pickUp(event.clientX, event.clientY)) return;
    event.preventDefault(); // don't select text while carrying a ball
    setCursor('grabbing');
  };
  const onTouchStart = (event: TouchEvent) => {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || !touch) return putDown();
    if (event.cancelable && pickUp(touch.clientX, touch.clientY, 10)) {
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
    for (const drift of drifts.values()) {
      drift.pile.clear();
      drift.balls.clear();
    }
    watchTouches();
  }

  const listening = new AbortController();
  const quietly = { passive: true, signal: listening.signal };
  window.addEventListener('pointermove', onPointerMove, quietly);
  window.addEventListener('touchmove', onTouchMove, quietly);
  // Typing in the search box shakes the snowman on it.
  window.addEventListener('input', () => balls.nudge(), quietly);
  window.addEventListener('mousedown', onMouseDown, { signal: listening.signal });
  for (const end of ['mouseup', 'touchend', 'touchcancel', 'blur']) {
    window.addEventListener(end, putDown, quietly);
  }

  refreshTheme();

  return {
    get yard() {
      return frame && ledge ? { ...ledge, pile, balls } : null;
    },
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
        wipe(ctx);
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
