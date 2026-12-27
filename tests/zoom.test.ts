// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBatScene } from '../src/lib/seasonal/bats.ts';
import { createFireworksScene } from '../src/lib/seasonal/fireworks.ts';
import { createLeafScene } from '../src/lib/seasonal/leaves.ts';
import { createSnowScene } from '../src/lib/seasonal/snow.ts';
import { steadyRandom } from './danWorld.ts';

/**
 * The browser's own zoom makes the page bigger or smaller, and each of its pixels smaller or
 * bigger to match. How many of them the screen has stays the same, and so does the canvas.
 */
const SCREEN = { width: 2000, height: 1000 };
let zoom = 1;
let now = 0;
let nextFrame: FrameRequestCallback | null = null;
/** How much of the canvas the last frame has wiped, 0 to 1, and how far to the right it went. */
let wiped = 0;
let furthest = 0;

type Matrix = [across: number, down: number, x: number, y: number];

function paper(this: HTMLCanvasElement): object {
  let at: Matrix = [1, 1, 0, 0];
  const before: Matrix[] = [];
  const isBack = this.classList.contains('back');
  const known: Record<string | symbol, unknown> = {
    canvas: this,
    save: () => before.push(at),
    restore: () => (at = before.pop() ?? at),
    setTransform: (a: number, b: number, _c: number, _d: number, x: number, y: number) =>
      (at = [Math.hypot(a, b), Math.hypot(a, b), x, y]),
    translate: (x: number, y: number) =>
      (at = [at[0], at[1], at[2] + x * at[0], at[3] + y * at[1]]),
    clearRect: (x: number, y: number, width: number, height: number) => {
      if (!isBack || at[2] + x > 0 || at[3] + y > 0) return;
      const [wide, high] = [(width + x) * at[0], (height + y) * at[1]];
      wiped = Math.max(wiped, Math.min(1, wide / this.width) * Math.min(1, high / this.height));
    },
    drawImage: () => isBack && (furthest = Math.max(furthest, at[2] / this.width)),
    measureText: () => ({ width: 10 }),
    getImageData: (_x: number, _y: number, wide: number, high: number) => ({
      data: new Uint8ClampedArray(wide * high * 4).fill(255),
    }),
  };
  const nothing = () => ({ addColorStop: () => undefined });
  return new Proxy(known, { get: (all, name) => all[name] ?? nothing });
}

function zoomTo(next: number): void {
  zoom = next;
  Object.assign(window, {
    innerWidth: SCREEN.width / zoom,
    innerHeight: SCREEN.height / zoom,
    devicePixelRatio: zoom,
  });
  window.dispatchEvent(new Event('resize'));
}

/** That many frames, and how much of the canvas each of them has wiped at least. */
function run(frames: number): number {
  let least = 1;
  furthest = 0;
  for (let i = 0; i < frames; i++) {
    now += 1000 / 60;
    wiped = 0;
    const frame = nextFrame;
    nextFrame = null;
    frame?.(now);
    least = Math.min(least, wiped);
  }
  return least;
}

beforeEach(() => {
  sessionStorage.clear();
  now = 0;
  document.body.innerHTML = '<canvas class="back"></canvas><canvas></canvas>';
  for (const canvas of document.querySelectorAll('canvas')) {
    Object.defineProperty(canvas, 'clientWidth', { get: () => SCREEN.width / zoom });
    Object.defineProperty(canvas, 'clientHeight', { get: () => SCREEN.height / zoom });
  }
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    nextFrame = frame;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => (nextFrame = null));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(paper as never);
  vi.spyOn(Math, 'random').mockImplementation(steadyRandom(5));
  zoomTo(1);
});

afterEach(() => {
  nextFrame = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Someone who zooms', () => {
  const canvases = () => [...document.querySelectorAll('canvas')] as const;
  const SCENES = {
    snow: () => createSnowScene(canvases()[0]!),
    leaves: () => createLeafScene(canvases()[0]!),
    bats: () => createBatScene(canvases()[0]!, canvases()[1]!, steadyRandom(5)),
    fireworks: () => createFireworksScene(canvases()[0]!, 'new-year'),
    hearts: () => createFireworksScene(canvases()[0]!, 'valentines'),
    balloons: () => createFireworksScene(canvases()[0]!, 'birthday'),
  };

  it.each(Object.keys(SCENES) as (keyof typeof SCENES)[])(
    'leaves nothing behind of the %s',
    (name) => {
      const scene = SCENES[name]()!;
      scene.setActive(true);
      expect(run(5)).toBeCloseTo(1);
      const { width } = canvases()[0]!;
      for (const next of [0.5, 0.25, 0.33, 1, 1.5, 0.25, 1]) {
        zoomTo(next);
        expect(run(5), `at ${next * 100} %`).toBeCloseTo(1);
        expect(canvases()[0]!.width).toBeCloseTo(width, -1);
      }
      scene.destroy();
    },
  );

  it.each(['snow', 'leaves'] as const)('sees the %s everywhere on the bigger page', (name) => {
    const scene = SCENES[name]()!;
    scene.setActive(true);
    run(5);
    expect(furthest).toBeGreaterThan(0.85);
    for (const next of [0.25, 0.5, 1]) {
      zoomTo(next);
      run(5);
      expect(furthest, `at ${next * 100} %`).toBeGreaterThan(0.85);
      expect(furthest, `at ${next * 100} %`).toBeLessThan(1.05);
    }
    scene.destroy();
  });
});
