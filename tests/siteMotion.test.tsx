// @vitest-environment jsdom
/** What moves on the site, with a stand-in for the animations and the layout that jsdom lacks. */
import { render } from 'preact';
import type { ComponentChild } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppGrid } from '../src/components/AppGrid.tsx';
import { Rolling } from '../src/components/Rolling.tsx';
import { Toast } from '../src/components/Toast.tsx';
import { useFlight } from '../src/lib/flight.ts';
import { starPop } from '../src/lib/motion.ts';

class Moving {
  onfinish: (() => void) | null = null;
  oncancel: (() => void) | null = null;
  constructor(
    readonly target: Element,
    readonly frames: Keyframe[] | PropertyIndexedKeyframes,
  ) {}
  cancel() {
    if (moving.delete(this)) this.oncancel?.();
  }
  finish() {
    if (moving.delete(this)) this.onfinish?.();
  }
  /** The transform it starts from. */
  get from() {
    return Array.isArray(this.frames) ? this.frames[0]!.transform : undefined;
  }
}

/** Everything that moves right now. */
let moving: Set<Moving>;
let root: HTMLElement;
/** Where things are: [left, top, width, height]. */
let layout: (element: Element) => [number, number, number, number];

const box = (element: Element) => new DOMRect(...layout(element));
const show = (what: ComponentChild) => act(() => render(what, root));
const pictures = () => [...document.querySelectorAll<HTMLElement>('body > .picture')];
const movesOf = (element: Element) => [...moving].filter(({ target }) => target === element);
const finishAll = () => act(() => [...moving].forEach((one) => one.finish()));
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const reduceMotion = () => vi.stubGlobal('matchMedia', () => ({ matches: true }));

beforeEach(() => {
  moving = new Set();
  layout = () => [0, 0, 0, 0];
  root = document.body.appendChild(document.createElement('div'));
  vi.stubGlobal('CSSTransition', class {});
  Object.assign(Element.prototype, {
    animate(this: Element, frames: Keyframe[]) {
      const one = new Moving(this, frames);
      moving.add(one);
      return one;
    },
    getAnimations(this: Element, { subtree = false } = {}) {
      return [...moving].filter(
        ({ target }) => target === this || (subtree && this.contains(target)),
      );
    },
  });
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return box(this);
  });
  Range.prototype.getBoundingClientRect = function (this: Range) {
    return box(this.startContainer as Element);
  };
});

afterEach(() => {
  render(null, root);
  root.remove();
  pictures().forEach((picture) => picture.remove());
  Reflect.deleteProperty(Element.prototype, 'animate');
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the cards', () => {
  const cards = (...order: string[]) =>
    show(
      <AppGrid order={order} arrives={false}>
        {order.map((key) => (
          <article class="card" key={key} data-key={key} id={key}>
            {key}
          </article>
        ))}
      </AppGrid>,
    );
  const card = (key: string) => root.querySelector(`[data-key=${key}]`)!;

  beforeEach(() => {
    // Three in a row, and only two rows fit on the screen.
    vi.stubGlobal('innerHeight', 200);
    layout = (element) => {
      const index = [...(element.parentElement?.children ?? [])].indexOf(element);
      return [(index % 3) * 200, Math.floor(index / 3) * 100, 190, 90];
    };
  });

  it('glide to their new places, and the ones that go fade out where they were', () => {
    cards('a', 'b', 'c', 'd');
    expect(moving.size).toBe(0);
    cards('b', 'c', 'd');
    expect(movesOf(card('b')).map(({ from }) => from)).toEqual(['translate(200px, 0px)']);
    expect(movesOf(card('d')).map(({ from }) => from)).toEqual(['translate(-400px, 100px)']);
    const [gone, ...more] = pictures();
    expect(more).toHaveLength(0);
    expect(gone!.textContent).toBe('a');
    // It is only a picture: nothing to find, to read or to press.
    expect(gone!.id).toBe('');
    expect(gone!.dataset.key).toBeUndefined();
    expect(gone!.getAttribute('aria-hidden')).toBe('true');
    finishAll();
    expect(pictures()).toHaveLength(0);
  });

  it('do not pile up when they change again before that is over', () => {
    cards('a', 'b', 'c', 'd');
    cards('b', 'c');
    cards('c');
    cards('a', 'b', 'c', 'd');
    for (const key of ['a', 'b', 'c', 'd']) expect(movesOf(card(key)).length).toBeLessThan(2);
    expect(pictures()).toHaveLength(0);
    finishAll();
    expect(moving.size).toBe(0);
  });

  it('stay where they are when nothing changes, or when it is out of sight', () => {
    const many = 'abcdefghijkl'.split('');
    cards(...many);
    cards(...many);
    expect(moving.size).toBe(0);
    // Only the fourth row changes places.
    cards(...many.slice(0, 9), 'l', 'k', 'j');
    expect(moving.size).toBe(0);
  });

  it('are just there for people who prefer less motion', () => {
    reduceMotion();
    cards('a', 'b', 'c');
    cards('c', 'a');
    expect(moving.size).toBe(0);
    expect(pictures()).toHaveLength(0);
    expect([...root.querySelectorAll('.card')].map((one) => one.textContent)).toEqual(['c', 'a']);
  });
});

describe('an app that opens', () => {
  function Site({ open }: { open: string | null }) {
    useFlight(open);
    return open === null ? (
      <div class="list-page">
        <article class="card" data-key="notes">
          <span class="app-icon">N</span>
          <h3 class="card__name">
            <a class="card__link" style={{ fontSize: '16px' }}>
              Notes
            </a>
          </h3>
        </article>
      </div>
    ) : (
      <div class="app-page">
        <header class="app-hero">
          <span class="app-icon">N</span>
          <h1 class="app-hero__name" style={{ fontSize: '32px' }}>
            Notes
          </h1>
          <p class="app-hero__dev">Someone</p>
        </header>
      </div>
    );
  }
  const real = (selector: string) => root.querySelector(selector)!;

  beforeEach(() => {
    layout = (element) => {
      // Pictures have been halfway for as long as they are there.
      if (element.matches('.picture')) return [20, 200, 60, 60];
      const top = element.closest('.app-hero') ? 100 : 300;
      const size = element.closest('.app-hero') ? 72 : 48;
      if (element.matches('.app-icon')) return [20, top, size, size];
      return element.matches('.card__link, .app-hero__name') ? [100, top, 80, 14] : [0, 0, 0, 0];
    };
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(72);
  });

  it('takes its icon and name along, and shows the real ones when those have landed', () => {
    show(<Site open={null} />);
    show(<Site open="notes" />);
    const [icon, name, ...more] = pictures();
    expect(more).toHaveLength(0);
    expect(icon!.style.cssText).toContain('left: 20px; top: 100px; width: 72px; height: 72px');
    // It starts on the card, as small as it is there.
    expect(movesOf(icon!)[0]!.from).toBe(`translate(0px, 200px) scale(${48 / 72})`);
    expect(name!.textContent).toBe('Notes');
    expect(movesOf(name!)[0]!.from).toContain('scale(0.5)');
    expect(movesOf(real('.app-hero__dev'))).toHaveLength(1);
    expect(movesOf(real('.app-icon'))[0]!.frames).toEqual({ opacity: [0, 0] });
    movesOf(icon!)[0]!.finish();
    movesOf(name!)[0]!.finish();
    expect(pictures()).toHaveLength(0);
    expect(movesOf(real('.app-icon'))).toHaveLength(0);
    expect(movesOf(real('.app-hero__name'))).toHaveLength(0);
  });

  it('turns around in the air when someone goes back right away', () => {
    show(<Site open={null} />);
    show(<Site open="notes" />);
    show(<Site open={null} />);
    const [icon, , ...more] = pictures();
    expect(more).toHaveLength(0);
    // From where it was, not from the top of the page.
    expect(movesOf(icon!)[0]!.from).toContain('translate(0px, -100px)');
    finishAll();
    expect(pictures()).toHaveLength(0);
  });

  it('is just there for people who prefer less motion, or from a link', () => {
    show(<Site open="notes" />);
    expect(moving.size).toBe(0);
    reduceMotion();
    show(<Site open={null} />);
    show(<Site open="notes" />);
    expect(moving.size).toBe(0);
    expect(pictures()).toHaveLength(0);
  });
});

describe('a message', () => {
  it('goes away by itself, and is gone when that is over', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    show(<Toast toast={{ id: 1, text: 'Saved' }} onDone={onDone} />);
    wait(4600);
    expect(moving.size).toBe(1);
    expect(onDone).not.toHaveBeenCalled();
    finishAll();
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('does not take the next one along', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    show(<Toast key={1} toast={{ id: 1, text: 'Saved' }} onDone={onDone} />);
    wait(4600);
    show(<Toast key={2} toast={{ id: 2, text: 'Removed' }} onDone={onDone} />);
    finishAll();
    expect(onDone).not.toHaveBeenCalled();
    expect(root.textContent).toContain('Removed');
  });
});

describe('small things', () => {
  it('a number rolls over when it changes, but not while someone types', () => {
    layout = () => [0, 0, 50, 20];
    show(<Rolling text="102 apps" />);
    show(<Rolling text="102 apps" />);
    expect(moving.size).toBe(0);
    show(<Rolling text="12 apps" />);
    expect(moving.size).toBe(1);
    show(<Rolling text="1 app" />);
    expect(moving.size).toBe(0);
    expect(root.textContent).toBe('1 app');
  });

  it('a star leaves no sparks behind', () => {
    show(
      <button>
        <svg />
      </button>,
    );
    const button = root.querySelector('button')!;
    starPop(button, true);
    expect(button.querySelectorAll('.spark').length).toBeGreaterThan(4);
    // Pressed again right away.
    starPop(button, false);
    expect(button.querySelectorAll('.spark')).toHaveLength(0);
    starPop(button, true);
    finishAll();
    expect(button.querySelectorAll('.spark')).toHaveLength(0);
  });
});
