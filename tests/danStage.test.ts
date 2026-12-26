// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DanScene } from '../src/lib/seasonal/danStage.ts';
import { createDanScene, without } from '../src/lib/seasonal/danStage.ts';
import type { Tip } from '../src/lib/tips.ts';
import { steadyRandom, TICK } from './danWorld.ts';

/** A page with him on it. Each box says where something is. */
const pageOf = (content: string) => `
  <div class="layout" data-box="0 0 1000 700">
    <main>${content}</main>
    <div class="dan-stage" data-box="0 0 1000 700">
      <canvas></canvas><canvas></canvas><canvas></canvas>
      <a class="dan-says"><span data-box="0 0 200 20"></span></a>
    </div>
  </div>`;

/** A section with something to tell about. */
const PAGE = pageOf(`
  <section class="section" data-box="100 300 800 300">
    <p class="rank" data-box="120 400 760 40"></p>
  </section>`);

/** A ranking, next to a chart. */
const YEAR = pageOf(`
  <div class="year-page">
    <section class="section" data-box="20 300 500 200">
      <p class="rank" data-box="40 340 460 44"><i class="rank__bar" data-box="200 356 280 12"></i></p>
      <p class="rank" data-box="40 384 460 44"><i class="rank__bar" data-box="200 400 90 12"></i></p>
    </section>
    <section class="section" data-box="540 300 400 200">
      <div class="chart__plot" data-box="560 340 300 140">
        <svg>
          <line class="chart__axis" data-box="560 460 300 0" />
          <path class="chart__bar" data-box="600 380 24 80" />
          <path class="chart__bar" data-box="640 420 24 40" />
          <path class="chart__bar" data-box="680 390 24 70" />
        </svg>
      </div>
    </section>
  </div>`);

/** Takes whatever is drawn on it. */
function paper(this: HTMLCanvasElement): object {
  const nothing = () => ({ addColorStop: () => undefined });
  return new Proxy<Record<string | symbol, unknown>>(
    { canvas: this },
    { get: (all, name) => all[name] ?? nothing },
  );
}

/** Where it says, and wherever he pushes it: down, or shorter from its lower end. */
function boxOf(this: HTMLElement): DOMRect {
  const [left, y, width, tall] = (this.dataset.box ?? '0 0 0 0').split(' ').map(Number);
  const [down, part] = [this.style.translate, this.style.scale].map((by) => by?.split(' ')[1]);
  const height = tall! * parseFloat(part ?? '1');
  const [right, bottom] = [left! + width!, y! + tall! + parseFloat(down ?? '0')];
  return { left, top: bottom - height, width, height, right, bottom } as DOMRect;
}

let now = 0;
let nextFrame: FrameRequestCallback = () => undefined;
let scene: DanScene | null = null;

beforeEach(() => {
  const observer = { observe: () => undefined, disconnect: () => undefined };
  vi.stubGlobal('ResizeObserver', function () {
    return observer;
  });
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => (nextFrame = frame));
  vi.stubGlobal('cancelAnimationFrame', () => (nextFrame = () => undefined));
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(paper as never);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(boxOf as never);
  Object.assign(document, { fonts: { ready: Promise.resolve() } });
  Object.assign(Range.prototype, { getClientRects: () => [] });
});

afterEach(() => {
  scene?.destroy();
  scene = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Him on that page, always with the same luck, and nothing said before. */
function onStage(tips: readonly Tip[], page = PAGE) {
  scene?.destroy();
  localStorage.clear();
  vi.spyOn(Math, 'random').mockImplementation(steadyRandom(5));
  now = 0;
  document.body.innerHTML = page;
  const stage = document.querySelector<HTMLElement>('.dan-stage')!;
  const [sky, left, canvas] = stage.querySelectorAll('canvas');
  const bubble = stage.querySelector('a')!;
  Object.defineProperty(stage, 'clientWidth', { value: 1000 });
  const nobody = () => null;
  scene = createDanScene(
    { stage, canvas: canvas!, left: left!, sky: sky!, bubble },
    {
      ...{ visit: 'everyday', findShow: nobody, findSnow: nobody, onCrown: nobody },
      findTips: () => tips,
    },
  );
  /** What he says in the meantime, and for how long. */
  const run = (seconds: number, until: (says: string | null) => boolean = () => false) => {
    const said = new Map<string, number>();
    const end = now + seconds * 1000;
    while (now < end) {
      now += TICK * 1000;
      nextFrame(now);
      const says = bubble.classList.contains('is-on') ? bubble.textContent : null;
      if (says) said.set(says, (said.get(says) ?? 0) + TICK);
      if (until(says)) break;
    }
    return said;
  };
  return { run, offer: (next: readonly Tip[]) => (tips = next) };
}

describe('Where nothing is above the snow', () => {
  const snow = { left: 100, right: 900 };

  it('is all of it, or what is left between what is there', () => {
    expect(without(snow, [])).toEqual([snow]);
    expect(
      without(snow, [
        { left: 60, right: 300 },
        { left: 500, right: 550 },
        { left: 850, right: 1000 },
      ]),
    ).toEqual([
      { left: 300, right: 500 },
      { left: 550, right: 850 },
    ]);
  });

  it('can be nowhere', () => {
    expect(without(snow, [{ left: 100, right: 900 }])).toEqual([]);
    expect(without(snow, [snow, { left: 0, right: 50 }])).toEqual([]);
  });
});

const about = (text: string): Tip => ({ id: 'most|2026', text, at: '.rank', worth: 30 });

describe('What Dan says', () => {
  it('is what there is to say on the page, once', () => {
    const { run } = onStage([about('Chess is ahead!')]);
    const said = run(90);
    expect([...said.keys()]).toEqual(['Chess is ahead!']);
    expect(said.get('Chess is ahead!')).toBeGreaterThan(3);
    expect(said.get('Chess is ahead!')).toBeLessThan(8);
  });

  it('is left unsaid when it isn’t so any more by the time he gets there', () => {
    const first = onStage([about('Chess is ahead!')]);
    first.run(90, (says) => says !== null);
    const almostThere = now / 1000 - 0.2;

    const { run, offer } = onStage([about('Chess is ahead!')]);
    expect(run(almostThere).size).toBe(0);
    offer([]);
    expect(run(20).size).toBe(0);
    // It still counts as news.
    offer([about('Chess is ahead!')]);
    expect(run(20).size).toBe(1);
  });

  it('is the way it is by then', () => {
    const first = onStage([about('Chess is ahead!')]);
    first.run(90, (says) => says !== null);
    const almostThere = now / 1000 - 0.2;

    const { run, offer } = onStage([about('Chess is ahead!')]);
    run(almostThere);
    offer([about('Go is ahead!')]);
    expect([...run(20).keys()]).toEqual(['Go is ahead!']);
  });

  it('goes away together with what it is about', () => {
    const { run, offer } = onStage([about('Chess is ahead!')]);
    run(90, (says) => says !== null);
    run(1);
    offer([]);
    expect(run(20).size).toBe(0);
  });
});

describe('What Dan stands on', () => {
  const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
  /** How far down each of them is pushed. */
  const pushed = (elements: HTMLElement[]) =>
    elements.map(({ style }) => parseFloat(style.translate.split(' ')[1] ?? '0'));

  it('is the bar of an app, not all of its row', () => {
    const { run } = onStage([], YEAR);
    const lowest = [0, 0];
    run(600, () => {
      const down = pushed(all('.rank__bar'));
      down.forEach((by, index) => (lowest[index] = Math.max(lowest[index]!, by)));
      expect(pushed(all('.rank'))).toEqual([0, 0]);
      return Math.min(...lowest) > 2;
    });
    expect(lowest[0]).toBeGreaterThan(2);
    expect(lowest[1]).toBeGreaterThan(2);
  });

  it('gets shorter when it is a column, and stays on its axis', () => {
    const { run } = onStage([], YEAR);
    const least = [1, 1, 1];
    run(120, () => {
      all('.chart__bar').forEach(({ style }, index) => {
        least[index] = Math.min(least[index]!, parseFloat(style.scale?.split(' ')[1] ?? '1'));
        expect(style.translate || style.rotate || '').toBe('');
      });
      return false;
    });
    for (const part of least) {
      expect(part).toBeLessThan(0.98);
      expect(part).toBeGreaterThan(0.5);
    }
  });

  it('is the bar of the app that he tells something about, if that is all there is room for', () => {
    const scrolled = pageOf(`
      <section class="section" data-box="20 80 500 200">
        <p class="rank" data-box="40 124 460 44"><i class="rank__bar" data-box="200 140 280 12"></i></p>
      </section>`);
    const { run } = onStage([about('Chess is ahead!')], scrolled);
    run(90, (says) => says !== null);
    const { transform } = document.querySelector<HTMLElement>('.dan-says')!.style;
    const [x, y] = transform.match(/-?\d+/g)!.map(Number);
    expect(x).toBeGreaterThan(200);
    expect(x).toBeLessThan(480);
    // Above his head.
    expect(140 - y!).toBeGreaterThan(80);
    expect(140 - y!).toBeLessThan(110);
  });
});
