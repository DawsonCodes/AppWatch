// @vitest-environment jsdom
import { render } from 'preact';
import { useRef } from 'preact/hooks';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eyesFor } from '../src/components/GooglyEyes.tsx';
import { Letters } from '../src/components/Letters.tsx';
import { usePranks } from '../src/components/Pranks.tsx';
import { fallOver, mayFallOver } from '../src/lib/seasonal/fallOver.ts';
import type { Pupil } from '../src/lib/seasonal/googly.ts';
import { createStare, lookAt, stepPupil } from '../src/lib/seasonal/googly.ts';
import { createLooseLetters, pickLetters } from '../src/lib/seasonal/looseLetters.ts';
import { createSplat, splash } from '../src/lib/seasonal/splat.ts';
import { linesOf, steadyRandom, TICK } from './danWorld.ts';

afterEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Googly eyes', () => {
  const pupil = (more: Partial<Pupil> = {}): Pupil => ({ x: 0, y: 0, vx: 0, vy: 0, ...more });

  it('look at what moves, and hang down when there is nothing', () => {
    const icon = { x: 100, y: 100 };
    expect(lookAt(icon, 40, { x: 500, y: 100 }).x).toBeCloseTo(0.94);
    expect(lookAt(icon, 40, { x: 100, y: -300 }).y).toBeCloseTo(-0.94);
    // Right in front of them, they look straight at it.
    expect(lookAt(icon, 40, { x: 100, y: 100 })).toEqual({ x: 0, y: 0 });
    expect(lookAt(icon, 40, { x: 104, y: 100 }).x).toBeLessThan(0.2);
    expect(lookAt(icon, 40, null).y).toBeGreaterThan(0.8);
  });

  it('get there, wobble a bit, and never leave the eye', () => {
    for (const to of [
      lookAt({ x: 0, y: 0 }, 40, { x: 300, y: -200 }),
      lookAt({ x: 0, y: 0 }, 40, null),
    ]) {
      const one = pupil();
      let past = 0;
      for (let time = 0; time < 3; time += TICK) {
        // It is shaken for the first second.
        const jolt = time < 1 ? { x: Math.sin(time * 40), y: Math.cos(time * 33) } : { x: 0, y: 0 };
        stepPupil(one, to, jolt, TICK);
        expect(Math.hypot(one.x, one.y)).toBeLessThanOrEqual(1.000001);
        past = Math.max(past, Math.hypot(one.x - to.x, one.y - to.y));
      }
      expect(past).toBeGreaterThan(0.3);
      expect(Math.hypot(one.x - to.x, one.y - to.y)).toBeLessThan(0.01);
    }
  });

  it('are always stuck on in the same way for an app, and inside its icon', () => {
    const looks = ['Discord', 'Spotify', 'Steam', 'Notion', 'X'].map((name) => {
      const eyes = eyesFor(name);
      expect(eyesFor(name)).toEqual(eyes);
      for (const { x, y, size } of eyes) {
        expect(x - size / 2).toBeGreaterThan(-3);
        expect(x + size / 2).toBeLessThan(103);
        expect(y - size / 2).toBeGreaterThan(0);
        expect(y + size / 2).toBeLessThan(80);
      }
      return JSON.stringify(eyes);
    });
    expect(new Set(looks).size).toBe(looks.length);
  });

  it('only move while someone can see them', () => {
    let next: FrameRequestCallback | null = null;
    let seen: IntersectionObserverCallback = () => undefined;
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => {
      next = frame;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => (next = null));
    vi.stubGlobal('IntersectionObserver', function (callback: IntersectionObserverCallback) {
      seen = callback;
      return { observe() {}, unobserve() {}, disconnect() {} };
    });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      ...{ left: 80, top: 80, width: 40, height: 40 },
    } as DOMRect);
    const stare = createStare(() => ({ x: 600, y: 100 }));
    const [icon, one] = [document.createElement('span'), document.createElement('span')];
    const stop = stare.add(icon, [one]);
    expect(next).toBeNull();
    const show = (isIntersecting: boolean) =>
      seen([{ target: icon, isIntersecting }] as never, {} as never);
    show(true);
    for (let time = 0; time < 2000; time += 40) next!(time);
    expect(one.style.transform).toMatch(/^translate\(94%, [01]%\)$/);
    show(false);
    expect(next).toBeNull();
    stop();
    stare.destroy();
  });
});

describe('The page that falls over', () => {
  const moves = (reduced: boolean) => vi.stubGlobal('matchMedia', () => ({ matches: reduced }));

  it('does that once a year, and never for someone who wants nothing to move', async () => {
    const page = document.body
      .appendChild(document.createElement('div'))
      .appendChild(document.createElement('div'));
    const made: { onfinish: (() => void) | null; cancel(): void }[] = [];
    page.animate = vi.fn(() => {
      const one = { onfinish: null, cancel: () => undefined };
      made.push(one);
      return one as never;
    });
    moves(false);
    expect(mayFallOver(new Date(2027, 3, 1))).toBe(true);
    const done = fallOver(page, 2027);
    expect(page.parentElement!.className).toBe('is-falling');
    expect(mayFallOver(new Date(2027, 3, 1, 12))).toBe(false);
    made[0]!.onfinish!();
    await done;
    expect(page.parentElement!.className).toBe('');
    expect(page.style.transformOrigin).toBe('');
    expect(mayFallOver(new Date(2028, 3, 1))).toBe(true);
    moves(true);
    expect(mayFallOver(new Date(2028, 3, 1))).toBe(false);
  });

  it('also does that when the day begins while it is open, and Dan is away meanwhile', async () => {
    moves(false);
    vi.useFakeTimers({ now: new Date(2027, 3, 1, 0, 0, 5), toFake: ['Date'] });
    vi.stubGlobal('IntersectionObserver', function () {
      return { observe() {}, unobserve() {}, disconnect() {} };
    });
    const made: { onfinish: (() => void) | null }[] = [];
    HTMLElement.prototype.animate = vi.fn(() => {
      const one = { onfinish: null, cancel: () => undefined };
      made.push(one);
      return one as never;
    });
    const seen: boolean[] = [];
    function Page({ on }: { on: boolean }) {
      const page = useRef<HTMLDivElement>(null);
      const { upright } = usePranks({ on, ready: true, page, dan: useRef(null) });
      seen.push(upright);
      return <div ref={page} />;
    }
    const root = document.body.appendChild(document.createElement('div'));
    act(() => render(<Page on={false} />, root));
    expect(seen).toEqual([true]);
    act(() => render(<Page on />, root));
    await vi.waitFor(() => expect(made).toHaveLength(1), 5000);
    await vi.waitFor(() => expect(seen.at(-1)).toBe(false));
    made[0]!.onfinish!();
    await vi.waitFor(() => expect(seen.at(-1)).toBe(true));
    act(() => render(null, root));
    vi.useRealTimers();
  });

  it('is the right way up at once when someone does something', async () => {
    const page = document.body
      .appendChild(document.createElement('div'))
      .appendChild(document.createElement('div'));
    const made: { onfinish: (() => void) | null; frames: Keyframe[]; time: number }[] = [];
    page.animate = vi.fn((frames, { duration }) => {
      const one = { onfinish: null, frames, time: duration, cancel: () => undefined };
      made.push(one);
      return one as never;
    }) as never;
    moves(false);
    const done = fallOver(page, 2027);
    window.dispatchEvent(new Event('keydown'));
    window.dispatchEvent(new Event('pointerdown'));
    expect(made).toHaveLength(2);
    expect(made[1]!.time).toBeLessThan(400);
    expect(['0deg', '360deg']).toContain(made[1]!.frames.at(-1)!.rotate);
    made[1]!.onfinish!();
    await done;
  });
});

describe('Loose letters', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
      ...{ left: 10, right: 30, top: 5, bottom: 45, width: 20, height: 40 },
    } as DOMRect);
  });
  const edges = { left: 10, right: 30, top: 5, bottom: 45 };
  const onPage = () => {
    const title = document.body.appendChild(document.createElement('h1'));
    act(() => render(<Letters text="App updates" />, title));
    return [...document.querySelectorAll<HTMLElement>('.letter')];
  };
  const turned = (letters: HTMLElement[]) =>
    letters.flatMap(({ style }, index) => (style.transform ? [index] : []));

  it('turns some of them over: near him, not under his feet, and never a gap', () => {
    const word = [...'App updates, 2027'];
    const all = new Set<number>();
    for (let seed = 1; seed < 60; seed++) {
      const picked = pickLetters(word, 5, steadyRandom(seed * 77));
      expect(picked.length).toBeGreaterThan(1);
      expect(picked.length).toBeLessThan(5);
      expect(new Set(picked).size).toBe(picked.length);
      for (const index of picked) {
        all.add(index);
        expect(word[index]).toMatch(/[A-Za-z0-9]/);
        expect(Math.abs(index - 5)).toBeGreaterThan(1);
      }
    }
    expect(all.size).toBeGreaterThan(7);
    expect(pickLetters(['X'], 0, () => 0.5)).toEqual([]);
  });

  it('puts them back after a while, and leaves nothing behind', () => {
    const letters = onPage();
    const loose = createLooseLetters(
      () => 24,
      () => edges,
      steadyRandom(4),
    );
    loose.knock(letters[4]!);
    const over = turned(letters);
    expect(over.length).toBeGreaterThan(1);
    expect(letters[over[0]!]!.style.transform).toMatch(/^rotate\(-?180deg\)$/);
    expect(letters[over[0]!]!.style.transformOrigin).toMatch(/^50% 24(\.0+)?px$/);
    // He still walks on them where they would be.
    expect(loose.homeOf(letters[over[0]!]!)).toEqual(edges);
    expect(loose.homeOf(letters[4]!)).toBeNull();
    for (let time = 0; time < 14; time += TICK) loose.step(TICK);
    expect(turned(letters)).toEqual([]);
    expect(letters.some((letter) => letter.getAttribute('style'))).toBe(false);
    expect(loose.homeOf(letters[over[0]!]!)).toBeNull();
  });

  it('puts all of them back at once when he is gone', () => {
    const letters = onPage();
    HTMLElement.prototype.getAnimations ??= () => [];
    const loose = createLooseLetters(
      () => 24,
      () => edges,
      steadyRandom(9),
    );
    loose.knock(letters[2]!);
    loose.knock(letters[8]!);
    expect(turned(letters).length).toBeGreaterThan(2);
    loose.reset();
    expect(letters.some((letter) => letter.getAttribute('style'))).toBe(false);
    // What isn't a letter is nothing to knock over.
    loose.knock(document.body);
    expect(turned(letters)).toEqual([]);
  });
});

describe('The pie on the screen', () => {
  const pie = (seed = 3) =>
    createSplat(
      { x: 200, y: 300 },
      { to: { x: 500, y: 260 }, size: 0.94, radius: 120 },
      steadyRandom(seed),
    );

  it('comes closer, sticks to it, runs down, and is gone after a few seconds', () => {
    for (const seed of [1, 2, 3]) {
      const splat = pie(seed);
      let time = 0;
      let before = 1;
      for (; splat.box && time < 10; time += TICK) {
        const { left, right, top, bottom } = splat.box;
        expect(right - left).toBeGreaterThan(100);
        expect(bottom - top).toBeGreaterThan(100);
        expect(splat.opacity).toBeLessThanOrEqual(before);
        before = splat.opacity;
        // A browser can't draw a circle that is smaller than nothing.
        linesOf((ctx) => splat.draw(ctx));
        splat.step(TICK);
      }
      expect(time).toBeGreaterThan(4);
      expect(time).toBeLessThan(6);
      expect(before).toBeLessThan(0.05);
    }
  });

  it('is wiped away when someone wants to do something, but not in the air', () => {
    const splat = pie();
    splat.wipe();
    for (let i = 0; i < 40; i++) splat.step(TICK);
    expect(splat.opacity).toBe(1);
    splat.wipe();
    for (let i = 0; i < 25; i++) splat.step(TICK);
    expect(splat.box).toBeNull();
  });

  it('looks like another one every time', () => {
    const { arms, drops } = splash(steadyRandom(5));
    expect(splash(steadyRandom(6)).arms).not.toEqual(arms);
    for (const { far, size } of [...arms, ...drops]) {
      expect(far * (1 + size)).toBeLessThan(1.6);
      expect(size).toBeGreaterThan(0);
    }
    expect(arms.some(({ runs }) => runs > 0)).toBe(true);
  });
});
