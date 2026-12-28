// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAYS } from '../src/lib/seasonal/danDays.ts';
import { OUTFITS } from '../src/lib/seasonal/danLooks.ts';
import type { Visit } from '../src/lib/seasonal/danLooks.ts';
import type { DanScene } from '../src/lib/seasonal/danStage.ts';
import { createDanScene, without } from '../src/lib/seasonal/danStage.ts';
import { EGG_LOOKS } from '../src/lib/seasonal/eggs.ts';
import type { FireworksScene } from '../src/lib/seasonal/fireworks.ts';
import { createLitter } from '../src/lib/seasonal/leafLitter.ts';
import type { LeafScene } from '../src/lib/seasonal/leaves.ts';
import type { SnowScene } from '../src/lib/seasonal/snow.ts';
import { PAINT_COLORS } from '../src/lib/paintColors.ts';
import type { Tip } from '../src/lib/tips.ts';
import { steadyRandom, TICK } from './danWorld.ts';

/** What he is drawn on (see Dan.tsx). */
const STAGE = `
  <div class="dan-stage" data-box="0 0 1000 700">
    <canvas class="dan-sky"></canvas>
    <canvas class="dan dan--launcher" hidden></canvas>
    <canvas class="dan dan--cake" hidden></canvas>
    <canvas class="dan dan--turkey" hidden></canvas>
    <canvas class="dan" hidden></canvas>
    <a class="dan-says"><span data-box="0 0 200 20"></span></a>
  </div>`;

/** A page with him on it. Each box says where something is. */
const pageOf = (content: string) => `
  <div class="layout" data-box="0 0 1000 700">
    <main>${content}</main>
    ${STAGE}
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

/** The bottom of the page, with the colors of the MS Paint theme. */
const COLORS = PAINT_COLORS.map(
  (_, index) => `<i class="paint-palette__chip" data-box="${340 + index * 27} 650 25 20"></i>`,
);
const FOOTER = `
  <div class="layout" data-box="0 0 1000 700">
    <main data-box="0 0 1000 480"></main>
    <footer class="site-footer" data-box="0 530 1000 170">
      <canvas class="paint-wall" data-box="0 430 1000 270"></canvas>
      <div class="site-footer__inner" data-box="0 530 1000 110">
        <p class="site-footer__brand" data-box="30 560 300 20"></p>
        <p class="site-footer__links"><a data-box="30 590 60 20"></a></p>
      </div>
      <div class="paint-palette" data-box="336 646 330 32">${COLORS.join('')}</div>
    </footer>
    ${STAGE}
  </div>`;

/** Takes whatever is drawn on it. */
function paper(this: HTMLCanvasElement): object {
  const nothing = () => ({ addColorStop: () => undefined, data: [] });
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
  Object.assign(document, { fonts: { ready: Promise.resolve() }, elementFromPoint: () => null });
  Object.assign(Range.prototype, { getClientRects: () => [] });
});

afterEach(() => {
  scene?.destroy();
  scene = null;
  document.documentElement.removeAttribute('data-theme');
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

type Surroundings = Parameters<typeof createDanScene>[1];

/** Him on that page, always with the same luck, and nothing said before. */
function onStage(tips: readonly Tip[], page = PAGE, around: Partial<Surroundings> = {}) {
  scene?.destroy();
  localStorage.clear();
  vi.spyOn(Math, 'random').mockImplementation(steadyRandom(5));
  now = 0;
  document.body.innerHTML = page;
  const stage = document.querySelector<HTMLElement>('.dan-stage')!;
  const [sky, left, cake, bird, canvas] = stage.querySelectorAll('canvas');
  const bubble = stage.querySelector('a')!;
  Object.defineProperty(stage, 'clientWidth', { value: 1000 });
  const nobody = () => null;
  scene = createDanScene(
    { stage, canvas: canvas!, left: left!, sky: sky!, cake: cake!, bird: bird!, bubble },
    {
      ...{ visit: 'everyday', findShow: nobody, findSnow: nobody, findGarden: nobody },
      ...{ findBats: nobody, findPumpkins: nobody },
      ...{ findLeaves: nobody, findNight: () => false, onCrown: nobody },
      findTips: () => tips,
      ...around,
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

describe('What is there on another day only', () => {
  /** Some grass on the section, for an egg that everyone waits for. It doesn't give way with it here. */
  const GRASS = pageOf(`
    <section class="section" data-box="100 300 800 300"></section>
    <span class="nest" data-place="day:grass" data-egg="20 6 10" data-box="400 284 40 20"></span>`);
  const garden = () => {
    const hide = vi.fn(() => Object.assign(all, { next: null }));
    const all: ReturnType<Surroundings['findGarden']> & object = {
      ...{ next: EGG_LOOKS[0]!, waits: true, basket: [], chicks: 0, hide },
    };
    return all;
  };

  it('is an egg, which he only hides at Easter', () => {
    const [today, tomorrow] = [garden(), garden()];
    onStage([], GRASS, { visit: 'easter', findGarden: () => today }).run(60);
    expect(today.hide).toHaveBeenCalledWith('day:grass');
    onStage([], GRASS, { visit: 'everyday', findGarden: () => tomorrow }).run(60);
    expect(tomorrow.hide).not.toHaveBeenCalled();
    expect(document.querySelector('.is-rustling')).toBeNull();
  });

  it('is the snow, which he only looks for when it snows, and the sky, when he has something for it', () => {
    const shoot = vi.fn();
    const show = { shoot, spelling: false, near: null } as unknown as FireworksScene;
    for (const visit of ['everyday', 'easter'] as const) {
      let yards = 0;
      const snow = {
        get yard() {
          yards++;
          return null;
        },
      } as unknown as SnowScene;
      onStage([], PAGE, { visit, findSnow: () => snow, findShow: () => show }).run(40);
      expect(yards, visit).toBe(0);
    }
    expect(shoot).not.toHaveBeenCalled();
    onStage([], PAGE, { visit: 'fourth-of-july', findShow: () => show }).run(40);
    expect(shoot).toHaveBeenCalled();
  });
});

describe('What lies on the box in the fall', () => {
  const [left, top, width] = [100, 300, 800];
  /** Leaves on that section, which come along while he is on the stage. */
  function inTheFall(visit: Visit = 'fall') {
    const leaves = createLitter(0.5, steadyRandom(8));
    leaves.fit(width, 12, 200);
    let looks = 0;
    const yard = { x: left, y: top, width, leaves, under: 'h1' } as unknown as LeafScene['yard'];
    const drawFront = vi.fn();
    const scene = {
      get yard() {
        looks++;
        leaves.step(TICK);
        return yard;
      },
      drawFront,
    } as unknown as LeafScene;
    const stage = onStage([], PAGE, { visit, findLeaves: () => scene });
    return { ...stage, leaves, drawFront, looks: () => looks };
  }

  it('is raked together by him, and he is drawn with the pile in front of him', () => {
    const { run, leaves, drawFront } = inTheFall();
    let piles = 0;
    for (let i = 0; i < 240; i++) {
      run(1);
      if (leaves.pile && leaves.pile.leaves.length > 20) piles++;
    }
    expect(piles).toBeGreaterThan(5);
    expect(drawFront).toHaveBeenCalled();
  });

  it('is nothing to him on any other day', () => {
    const { run, leaves, looks } = inTheFall('everyday');
    const { length } = leaves.lying;
    run(40);
    expect(looks()).toBe(0);
    expect(leaves.lying).toHaveLength(length);
  });
});

describe('The turkey on the page', () => {
  it('is only there on Thanksgiving, and nothing of it is left behind', async () => {
    const { run } = onStage([], PAGE, { visit: 'thanksgiving' });
    // It comes with a file of its own.
    await vi.dynamicImportSettled();
    const [sky, bird] = ['.dan-sky', '.dan--turkey'].map((one) =>
      document.querySelector<HTMLCanvasElement>(one)!,
    );
    let seen = false;
    for (let i = 0; i < 30 && !seen; i++) {
      run(1);
      seen = !bird!.hidden;
    }
    expect(seen).toBe(true);
    sky!.width = 1000;
    scene!.destroy();
    scene = null;
    expect(bird!.hidden).toBe(true);
    // That wipes it.
    expect(sky!.width).toBe(0);
    const fall = onStage([], PAGE, { visit: 'fall' });
    await vi.dynamicImportSettled();
    fall.run(30);
    expect(document.querySelector<HTMLCanvasElement>('.dan--turkey')!.hidden).toBe(true);
  });

  it('is something to talk about, once he has missed it', async () => {
    const { run } = onStage([], PAGE, { visit: 'thanksgiving' });
    await vi.dynamicImportSettled();
    const said = run(120);
    expect([...said.keys()]).toEqual(['Happy Thanksgiving! Can you catch my turkey?']);
    // Long enough to read it.
    expect([...said.values()][0]).toBeGreaterThan(3);
  });
});

describe('The hat on the logo', () => {
  const HEADER = PAGE.replace(
    '<main>',
    '<header class="site-header"><i class="logo" data-box="100 180 32 32"></i></header><main>',
  );
  /** When he puts it on that day, in seconds. */
  const crownedAt = (visit: Visit, show: FireworksScene | null = null) => {
    let at: number | null = null;
    const onCrown = () => {
      at ??= now / 1000;
      document.querySelector('.logo')!.innerHTML = '<i class="logo__hat"></i>';
    };
    onStage([], HEADER, { visit, onCrown, findShow: () => show }).run(40);
    return at;
  };

  it('comes from him on the days that have one', () => {
    for (const visit of Object.keys(DAYS) as Visit[]) {
      const hat = DAYS[visit].logo;
      if (hat) expect(crownedAt(visit), visit).not.toBeNull();
      else expect(crownedAt(visit), visit).toBeNull();
      // It is the same as he wears.
      if (hat) expect(OUTFITS[visit].hat).toBe(hat);
    }
  });

  it('is put there from in front of the header', () => {
    let [above, crowns] = [0, 0];
    const onCrown = () => {
      crowns++;
      document.querySelector('.logo')!.innerHTML = '<i class="logo__hat"></i>';
    };
    const { run } = onStage([], HEADER, { visit: 'birthday', onCrown });
    const isAbove = () => document.querySelector('.dan-stage')!.classList.contains('is-above');
    run(40, () => {
      if (isAbove()) above += TICK;
      return false;
    });
    expect(crowns).toBe(1);
    // For the hat, and not for longer than that.
    expect(above).toBeGreaterThan(0.8);
    expect(above).toBeLessThan(4);
    expect(isAbove()).toBe(false);
  });

  it('waits until the number is no longer in the sky', () => {
    const show = {
      shoot: vi.fn(),
      near: null,
      get spelling() {
        return now < 15_000;
      },
    } as unknown as FireworksScene;
    expect(crownedAt('fourth-of-july', show)).toBeGreaterThan(15);
    expect(crownedAt('birthday', show)).toBeGreaterThan(15);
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

describe('The colors of MS Paint', () => {
  const chips = () => [...document.querySelectorAll<HTMLElement>('.paint-palette__chip')];
  const isDown = ({ style }: HTMLElement) => parseFloat(style.translate.split(' ')[1] ?? '0') > 1;
  /** The big squares on the wall, by their color. */
  function watchWall(): Map<string, number> {
    const painted = new Map<string, number>();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      if (!this.matches('.paint-wall')) return paper.call(this) as never;
      const target = {
        fillStyle: '',
        clearRect: () => painted.clear(),
        fillRect: (_x: number, _y: number, wide: number) => {
          if (wide > 3) painted.set(target.fillStyle, (painted.get(target.fillStyle) ?? 0) + 1);
        },
      };
      return target as never;
    });
    return painted;
  }

  it('are something to walk on, and to paint with', () => {
    document.documentElement.dataset.theme = 'ms-paint';
    const painted = watchWall();
    const { run } = onStage([], FOOTER);
    const pressed = new Set<number>();
    let most = 0;
    run(120, () => {
      chips().forEach((chip, index) => isDown(chip) && pressed.add(index));
      most = Math.max(most, ...painted.values());
      return pressed.size > 5 && most > 20;
    });
    expect(pressed.size).toBeGreaterThan(5);
    expect(most).toBeGreaterThan(20);
    const { width, height } = document.querySelector<HTMLCanvasElement>('.paint-wall')!;
    expect([width, height]).toEqual([1000, 270]);
    // Another theme has none of it.
    document.documentElement.dataset.theme = 'light';
    scene!.refreshTheme();
    run(1);
    expect(painted.size).toBe(0);
    for (const { style } of chips()) expect(style.translate).toBe('');
  });

  it('are for him to use when someone presses one', () => {
    document.documentElement.dataset.theme = 'ms-paint';
    const painted = watchWall();
    const { run } = onStage([], FOOTER);
    run(3);
    const purple = PAINT_COLORS.indexOf('#800080');
    chips()[purple]!.click();
    let wentDown = false;
    run(0.1, () => (wentDown ||= isDown(chips()[purple]!)));
    expect(wentDown).toBe(true);
    run(60, () => (painted.get('#800080') ?? 0) > 10);
    expect(painted.get('#800080')).toBeGreaterThan(10);
  });

  it('are nothing special in the other themes', () => {
    const painted = watchWall();
    for (const theme of ['gray-dark', 'light']) {
      document.documentElement.dataset.theme = theme;
      const { run } = onStage([], FOOTER);
      chips()[3]!.click();
      run(90, () => {
        expect(chips().some(isDown)).toBe(false);
        return false;
      });
      expect(painted.size).toBe(0);
    }
  });
});

describe('The cake on AppWatch’s birthday', () => {
  const cake = () => document.querySelector<HTMLCanvasElement>('.dan--cake')!;
  /** The sky while the number is in it, and after that. */
  const sky = { spelling: false, near: null, shoot: () => undefined };
  /** How often the light of its candles has been drawn. */
  let light = 0;

  function onBirthday(page = PAGE) {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2031, 6, 14, 12) });
    light = 0;
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockImplementation(function (
      this: HTMLCanvasElement,
    ) {
      const all = paper.call(this) as Record<string, unknown>;
      const isCake = this.matches('.dan--cake');
      return new Proxy(all, {
        get(target, name: string) {
          if (isCake && name === 'createRadialGradient') light++;
          return target[name];
        },
      }) as never;
    });
    const findShow = () => sky as unknown as FireworksScene;
    return onStage([], page, { visit: 'birthday', findShow });
  }
  /** Something happens on the page there. */
  const point = (type: string, x: number, y: number) =>
    document
      .querySelector('main')!
      .dispatchEvent(
        Object.assign(
          new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }),
          type === 'pointermove' && { pointerType: 'mouse' },
        ),
      );
  /** Where its foot is, from how its canvas is placed. */
  function whereIsIt() {
    const { transform, width } = cake().style;
    const [left] = transform.match(/-?\d+/g)!.map(Number);
    return left! + parseFloat(width) / 2;
  }

  it('comes after the number, and he says whose it is', () => {
    sky.spelling = true;
    const { run } = onBirthday();
    run(5);
    expect(document.querySelectorAll('.dan:not([hidden])')).toHaveLength(0);
    sky.spelling = false;
    const said = run(40);
    expect([...said.keys()]).toEqual(['AppWatch turns 5 today!']);
    expect(cake().hidden).toBe(false);
    expect(whereIsIt()).toBeGreaterThan(100);
    expect(whereIsIt()).toBeLessThan(900);
  });

  it('comes without a sky, too', () => {
    const { run } = onBirthday();
    scene!.destroy();
    const { run: later } = onStage([], PAGE, { visit: 'birthday' });
    run(1);
    later(30);
    expect(cake().hidden).toBe(false);
  });

  it('is never in front of any text', () => {
    // The left half of the box has some above it.
    const lines = [{ left: 90, right: 520, top: 180, bottom: 299 }];
    Object.assign(Range.prototype, { getClientRects: () => lines });
    const text = '<p data-box="90 180 860 119">Something to read</p>';
    const { run } = onBirthday(PAGE.replace('<section', `${text}<section`));
    run(20, () => !cake().hidden);
    expect(cake().hidden).toBe(false);
    expect(whereIsIt()).toBeGreaterThan(540);
  });

  it('has candles that go on again when someone presses it', () => {
    const { run } = onBirthday();
    run(20, () => !cake().hidden);
    const at = whereIsIt();
    point('pointermove', at, 285);
    expect(document.documentElement.hasAttribute('data-cake')).toBe(true);
    point('pointermove', at + 60, 285);
    expect(document.documentElement.hasAttribute('data-cake')).toBe(false);
    /** Whether any of them burns now. */
    const burns = () => {
      const before = light;
      run(TICK);
      return light > before;
    };
    expect(burns()).toBe(true);
    for (let i = 0; i < 400 && burns(); i++) run(0.1);
    expect(burns()).toBe(false);
    point('click', at + 60, 285);
    run(0.3);
    expect(burns()).toBe(false);
    point('click', at, 285);
    run(0.3);
    expect(burns()).toBe(true);
    point('pointermove', at, 285);
    scene!.destroy();
    expect(document.documentElement.hasAttribute('data-cake')).toBe(false);
  });

  it('is only there on that day', () => {
    const { run } = onStage([]);
    run(30, () => {
      expect(cake().hidden).toBe(true);
      return false;
    });
  });
});

describe('A page that gets another size', () => {
  const dan = () =>
    document.querySelector<HTMLCanvasElement>('.dan-stage > .dan:not([class*="--"])')!;
  /** The middle of him on the page, and how far down his feet are. */
  const whereIsHe = () => {
    const [x = NaN, y = NaN] = (dan().style.transform.match(/-?[\d.]+/g) ?? []).map(Number);
    return { x: x + parseFloat(dan().style.width) / 2, y };
  };

  afterEach(() => {
    Object.assign(window, { innerWidth: 1024, innerHeight: 768, devicePixelRatio: 1 });
  });

  /** The page is this much further to the right and down, like when someone zooms out. */
  function resize(right: number, down: number, ratio: number): void {
    for (const element of document.querySelectorAll<HTMLElement>('main [data-box]')) {
      const [x, y, ...size] = element.dataset.box!.split(' ').map(Number);
      element.dataset.box = [x! + right, y! + down, ...size].join(' ');
    }
    for (const element of document.querySelectorAll<HTMLElement>('.layout, .dan-stage')) {
      element.dataset.box = `0 0 ${1000 / ratio} ${700 / ratio}`;
    }
    Object.assign(window, { innerWidth: 1000 / ratio, innerHeight: 700 / ratio });
    Object.assign(window, { devicePixelRatio: ratio });
    window.dispatchEvent(new Event('resize'));
  }

  it('takes him along', () => {
    const { run } = onStage([]);
    run(12);
    for (const [right, down, ratio] of [
      [1500, 0, 0.25],
      [-1000, 90, 0.5],
      [-500, -90, 1],
    ] as const) {
      run(TICK);
      const before = whereIsHe();
      resize(right, down, ratio);
      run(TICK);
      expect(Math.abs(whereIsHe().x - before.x - right), `at ${ratio * 100} %`).toBeLessThan(8);
      expect(Math.abs(whereIsHe().y - before.y - down), `at ${ratio * 100} %`).toBeLessThan(8);
      // And he goes on there, instead of falling.
      run(3, () => {
        const [left] = document.querySelector<HTMLElement>('.section')!.dataset.box!.split(' ');
        expect(whereIsHe().x).toBeGreaterThan(Number(left) - 30);
        expect(whereIsHe().x).toBeLessThan(Number(left) + 830);
        return false;
      });
    }
  });
});
