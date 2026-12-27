// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type BatScene,
  batCount,
  batStyle,
  createBatScene,
  holeIn,
  placesIn,
  wordBox,
} from '../src/lib/seasonal/bats.ts';
import type { Digit } from '../src/lib/seasonal/digits.ts';
import { steadyRandom } from './danWorld.ts';

const [WIDTH, HEIGHT] = [1280, 800];

/** A ring, like the letter O. */
const RING: Digit = {
  ...{ left: 100, top: 50, width: 200, height: 260 },
  has(x, y) {
    const far = Math.hypot((x - 200) / 90, (y - 180) / 120);
    return far < 1 && far > 0.55;
  },
};
const BLOCK: Digit = { left: 0, top: 0, width: 80, height: 80, has: () => true };

let scene: BatScene | null = null;
let nextFrame: FrameRequestCallback | null = null;
let now = 0;
/** Where something was drawn since the last frame: behind the page, and in front of it. */
let drawings: { back: number[][]; front: number[][] };

/** A canvas that notes where pictures go, and has a solid square for every letter. */
function paper(this: HTMLCanvasElement): object {
  const list = () => (this.classList.contains('front') ? drawings.front : drawings.back);
  const at: number[][] = [[0, 0]];
  const known: Record<string | symbol, unknown> = {
    canvas: this,
    save: () => at.push([...at.at(-1)!]),
    restore: () => at.pop(),
    translate: (x: number, y: number) => (at[at.length - 1] = [x, y]),
    setTransform: (...by: number[]) => (at[at.length - 1] = [by[4]!, by[5]!]),
    drawImage: () => list().push(at.at(-1)!),
    getImageData: (_x: number, _y: number, wide: number, high: number) => ({
      data: new Uint8ClampedArray(wide * high * 4).fill(255),
    }),
  };
  const nothing = () => ({ addColorStop: () => undefined });
  return new Proxy(known, { get: (all, name) => all[name] ?? nothing });
}

function start(seed = 5) {
  document.body.innerHTML = '<canvas></canvas><canvas class="front" hidden></canvas>';
  const [back, front] = document.querySelectorAll('canvas');
  for (const canvas of [back!, front!]) {
    Object.defineProperty(canvas, 'clientWidth', { value: WIDTH });
    Object.defineProperty(canvas, 'clientHeight', { value: HEIGHT });
  }
  scene = createBatScene(back!, front!, steadyRandom(seed))!;
  const run = (seconds: number, each: () => void = () => undefined) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      now += 1000 / 60;
      drawings = { back: [], front: [] };
      const frame = nextFrame;
      nextFrame = null;
      frame?.(now);
      each();
    }
  };
  return { scene, front: front!, run };
}

beforeEach(() => {
  sessionStorage.clear();
  drawings = { back: [], front: [] };
  now = 0;
  Object.assign(window, { innerWidth: WIDTH, innerHeight: HEIGHT });
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
    nextFrame = frame;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => (nextFrame = null));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(paper as never);
});

afterEach(() => {
  scene?.destroy();
  scene = nextFrame = null;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('The word that the bats form', () => {
  it('fits on any screen, a bit above the middle', () => {
    for (const [width, height] of [
      ...([
        [320, 568],
        [390, 844],
      ] as const),
      ...([
        [844, 390],
        [1280, 800],
        [2560, 1440],
      ] as const),
    ]) {
      const { x, cell, middle } = wordBox(width, height);
      expect(x).toBeGreaterThan(0);
      expect(x + cell * 4).toBeLessThan(width);
      expect(middle - cell * 0.75).toBeGreaterThan(0);
      expect(middle + cell * 0.75).toBeLessThan(height);
    }
  });

  it('has a place for a bat all over a letter, and none next to it', () => {
    const places = placesIn(RING, 14, steadyRandom(3));
    expect(places.length).toBeGreaterThan(120);
    for (const { x, y } of places) {
      const near = [-2, 0, 2].some((by) => RING.has(x + by, y) || RING.has(x, y + by));
      expect(near).toBe(true);
    }
  });

  it('has eyes in what is round only', () => {
    const eye = holeIn(RING)!;
    expect(eye.x).toBeCloseTo(200, -1);
    expect(eye.y).toBeCloseTo(180, -1);
    expect(eye.wide).toBeGreaterThan(80);
    expect(holeIn(BLOCK)).toBeNull();
    expect(holeIn({ ...BLOCK, has: () => false })).toBeNull();
  });
});

describe('The bats', () => {
  it('are as many as the screen has room for, and can be told apart from every page', () => {
    expect(batCount(320, 568)).toBe(5);
    expect(batCount(1280, 800)).toBe(12);
    expect(batCount(3840, 2160)).toBe(18);
    for (const theme of ['gray-dark', 'light', 'ms-paint', null]) {
      const { roams, backdrop, tints } = batStyle(theme);
      expect(roams.color).not.toBe(backdrop);
      for (const { color } of tints) expect(color).not.toBe(backdrop);
    }
  });

  it('spell the word once per visit, and are gone from the front of the page after that', () => {
    const { scene, front, run } = start();
    scene.setActive(true);
    expect(scene.spelling).toBe(true);
    run(1);
    expect(front.hidden).toBe(false);
    run(2);
    expect(drawings.front.length).toBeGreaterThan(100);
    run(5);
    expect(scene.spelling).toBe(false);
    run(3);
    expect(drawings.front).toHaveLength(0);
    expect(front.hidden).toBe(true);
    // The others go on behind it.
    expect(drawings.back).toHaveLength(12);
    scene.setActive(false);
    scene.setActive(true);
    expect(scene.spelling).toBe(false);
  });

  it('stay around the page, wherever they fly', () => {
    const { scene, run } = start(9);
    scene.setActive(true);
    run(60, () => {
      for (const [x, y] of drawings.back) {
        expect(x).toBeGreaterThan(-200);
        expect(x).toBeLessThan(WIDTH + 200);
        expect(y).toBeGreaterThan(-200);
        expect(y).toBeLessThan(HEIGHT + 200);
      }
    });
  });

  it('come out of a pumpkin, fly up, and are gone after a while', () => {
    const { scene, front, run } = start();
    scene.setActive(true);
    run(12);
    scene.release(600, 500, 4);
    run(0.5);
    expect(drawings.front).toHaveLength(4);
    for (const [x, y] of drawings.front) {
      expect(Math.abs(x! - 600)).toBeLessThan(150);
      expect(y).toBeLessThan(490);
    }
    run(3);
    expect(drawings.front).toHaveLength(0);
    expect(front.hidden).toBe(true);
  });

  it('follow Dan on his broom, and leave him when he is back on his feet', () => {
    const { scene, run } = start();
    scene.setActive(true);
    run(12);
    const at = { x: 300, y: 400, way: 1 };
    run(3, () => {
      at.x += 3;
      scene.escort({ ...at });
    });
    expect(drawings.front).toHaveLength(5);
    for (const [x, y] of drawings.front) {
      expect(x).toBeLessThan(at.x);
      expect(Math.hypot(x! - at.x, y! - at.y)).toBeLessThan(260);
    }
    scene.escort(null);
    run(3, () => scene.escort(null));
    expect(drawings.front).toHaveLength(0);
  });

  it('stand still while nobody can see them, and stop when they are turned off', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { scene, run } = start();
    let hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    const change = (next: boolean) => {
      hidden = next;
      document.dispatchEvent(new Event('visibilitychange'));
    };
    scene.setActive(true);
    run(1);
    change(true);
    expect(nextFrame).toBeNull();
    change(false);
    expect(nextFrame).not.toBeNull();
    scene.setActive(false);
    vi.advanceTimersByTime(1000);
    expect(nextFrame).toBeNull();
    // Coming back to the page doesn't turn them on again, and nobody comes out of a pumpkin.
    change(true);
    change(false);
    scene.release(100, 100, 4);
    expect(nextFrame).toBeNull();
  });
});
