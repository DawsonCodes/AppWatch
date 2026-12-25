// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DanScene } from '../src/lib/seasonal/danStage.ts';
import { createDanScene } from '../src/lib/seasonal/danStage.ts';
import type { Tip } from '../src/lib/tips.ts';
import { steadyRandom, TICK } from './danWorld.ts';

/** A page with a section and what he can tell something about. Each box says where it is. */
const PAGE = `
  <div class="layout" data-box="0 0 1000 700">
    <main>
      <section class="section" data-box="100 300 800 300">
        <p class="rank" data-box="120 400 760 40"></p>
      </section>
    </main>
    <div class="dan-stage" data-box="0 0 1000 700">
      <canvas></canvas><canvas></canvas><canvas></canvas>
      <a class="dan-says"><span data-box="0 0 200 20"></span></a>
    </div>
  </div>`;

/** Takes whatever is drawn on it. */
function paper(this: HTMLCanvasElement): object {
  const nothing = () => ({ addColorStop: () => undefined });
  return new Proxy<Record<string | symbol, unknown>>(
    { canvas: this },
    { get: (all, name) => all[name] ?? nothing },
  );
}

function boxOf(this: HTMLElement): DOMRect {
  const [left, top, width, height] = (this.dataset.box ?? '0 0 0 0').split(' ').map(Number);
  const [right, bottom] = [left! + width!, top! + height!];
  return { left, top, width, height, right, bottom } as DOMRect;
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
function onStage(tips: readonly Tip[]) {
  scene?.destroy();
  localStorage.clear();
  vi.spyOn(Math, 'random').mockImplementation(steadyRandom(5));
  now = 0;
  document.body.innerHTML = PAGE;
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
