// @vitest-environment jsdom
/** The moon on the page: there every night, and what the real one looks like. */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Moon } from '../src/components/Moon.tsx';
import { litShape, moonAt } from '../src/lib/seasonal/moon.ts';

let root: HTMLElement;
const moon = () => document.querySelector('.moon');
const lit = () => document.querySelector('#moon-lit path')!.getAttribute('d');
const real = () => litShape(moonAt(new Date()), 27);
const wait = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));
type Aside = Parameters<typeof Moon>[0]['aside'];
const show = (up: boolean, haunted = false, ready = true, aside: Aside = null) =>
  act(() => render(<Moon {...{ up, ready, haunted, aside }} />, root));

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 5, 18, 23) });
  root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.useRealTimers();
});

describe('The moon on the page', () => {
  it('is up all night, every night, and is as full as the real one', () => {
    const shapes = new Set<string | null>();
    for (let night = 0; night < 30; night++) {
      vi.setSystemTime(new Date(2027, 5, 1 + night, 23));
      render(null, root);
      show(true);
      expect(moon()!.getAttribute('aria-hidden')).toBe('true');
      expect(lit()).toBe(real());
      shapes.add(lit());
      wait(7 * 3600);
      expect(moon()).not.toBeNull();
    }
    expect(shapes.size).toBe(30);
  });

  it('goes down in the morning, and is up to date again the next evening', () => {
    show(true);
    const before = lit();
    show(false);
    expect(moon()!.classList).toContain('moon--sets');
    wait(4.6);
    expect(moon()).toBeNull();
    wait(15 * 3600);
    show(true);
    expect(moon()!.classList).not.toContain('moon--sets');
    expect(lit()).not.toBe(before);
    expect(lit()).toBe(real());
  });

  it('rises where it belongs, once the page has loaded, and moves from there', () => {
    show(true, false, false);
    expect(moon()).toBeNull();
    show(true, false, true, 'left');
    const risen = moon()!;
    expect(risen.classList).toContain('moon--left');
    for (const aside of ['higher', null, 'left'] as const) {
      show(true, false, true, aside);
      // Another one would come up there, instead of this one that glides over.
      expect(moon()).toBe(risen);
      expect([...risen.classList]).toEqual(['moon', ...(aside ? [`moon--${aside}`] : [])]);
    }
    // When the page loads again after an error, it stays up.
    show(true, false, false);
    expect(moon()).toBe(risen);
    expect(risen.classList).not.toContain('moon--sets');
  });

  it('is not there by day', () => {
    show(false);
    expect(moon()).toBeNull();
    wait(60);
    expect(moon()).toBeNull();
  });

  it('is full on Halloween, and what it really is after that', () => {
    // Two weeks after a full moon there is next to nothing of it to be seen.
    vi.setSystemTime(new Date(2027, 9, 31, 23));
    show(true, true);
    expect(moon()!.classList).toContain('moon--haunted');
    expect(lit()).toBe(litShape({ lit: 1, grows: true }, 27));
    show(true);
    expect(moon()!.classList).not.toContain('moon--haunted');
    expect(lit()).toBe(real());
  });
});
