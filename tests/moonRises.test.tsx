// @vitest-environment jsdom
/** The moon is a surprise: nobody knows when it comes out. */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Moon } from '../src/components/Moon.tsx';
import { steadyRandom } from './danWorld.ts';

let root: HTMLElement;
let out: { current: boolean };
const moon = () => document.querySelector('.moon');
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));
const open = () => act(() => render(<Moon out={out} />, root));

/** After how many seconds it is there, and for how long until it is gone again. */
function watch(): { after: number; lasts: number } {
  const until = (there: boolean) => {
    let seconds = 0;
    for (; (moon() !== null) !== there && seconds < 3600; seconds++) wait(1);
    return seconds;
  };
  return { after: until(true), lasts: until(false) };
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 5, 18, 23) });
  root = document.body.appendChild(document.createElement('div'));
  out = { current: false };
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('The moon as a surprise', () => {
  it('comes out some time after the page opens, goes down again, and comes back later', () => {
    vi.spyOn(Math, 'random').mockImplementation(steadyRandom(5));
    const all: { after: number; lasts: number }[] = [];
    for (let visit = 0; visit < 60; visit++) {
      render(null, root);
      open();
      expect(moon()).toBeNull();
      all.push(watch());
    }
    all.push(watch());
    for (const { after, lasts } of all) {
      expect(after).toBeGreaterThanOrEqual(4);
      expect(after).toBeLessThanOrEqual(9 * 60 + 1);
      expect(lasts).toBeGreaterThan(74);
      expect(lasts).toBeLessThan(157);
    }
    // Some are lucky and see it right away. Most have to stay for a while.
    const soon = all.filter(({ after }) => after < 45).length / all.length;
    expect(soon).toBeGreaterThan(0.1);
    expect(soon).toBeLessThan(0.45);
  });

  it('is full on Halloween, comes out right away, and stays', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    // Two weeks after a full moon there is next to nothing of it to be seen.
    vi.setSystemTime(new Date(2027, 9, 31, 23));
    act(() => render(<Moon out={out} haunted />, root));
    wait(2);
    expect(moon()!.classList).toContain('moon--haunted');
    const lit = () => document.querySelector('#moon-lit path')!.getAttribute('d');
    const full = lit();
    wait(3600);
    expect(out.current).toBe(true);
    expect(lit()).toBe(full);
    render(null, root);
    open();
    wait(9 * 60 + 1);
    expect(moon()).not.toBeNull();
    expect(lit()).not.toBe(full);
  });

  it('lets Dan know while it is there', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    open();
    expect(out.current).toBe(false);
    wait(5.1);
    expect(moon()!.getAttribute('aria-hidden')).toBe('true');
    expect(out.current).toBe(true);
    // It goes down slowly, and isn't worth a look any more.
    wait(75);
    expect(moon()!.classList).toContain('moon--sets');
    expect(out.current).toBe(false);
    wait(4.6);
    expect(moon()).toBeNull();
    wait(5.1);
    expect(out.current).toBe(true);
    act(() => render(null, root));
    expect(out.current).toBe(false);
  });
});
