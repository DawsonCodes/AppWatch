// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ranking } from '../src/components/Ranking.tsx';
import type { AppGroup } from '../src/lib/groups.ts';
import type { AppCount } from '../src/lib/year.ts';

const [WIDTH, ROW, TIP] = [850, 44, 140];

const appWith = (name: string, updates: number): AppCount => ({
  group: { key: name, name, icon: null, listings: [] } as unknown as AppGroup,
  updates,
  on: [
    { platform: 'windows', updates: updates - 10 },
    { platform: 'mac', updates: 10 },
  ],
});
const apps = [appWith('Chess', 400), appWith('Go', 200), appWith('Ludo', 100)];

let root: HTMLElement;

/** Where things are in a ranking this wide, whose longest bar ends right next to its number. */
function layOut(): void {
  const measure = (
    name: 'offsetLeft' | 'offsetTop' | 'offsetWidth' | 'offsetHeight',
    of: (element: HTMLElement, row: number) => number,
  ) =>
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
      return of(this, [...root.querySelectorAll('.rank')].indexOf(this.closest('.rank')!));
    });
  const isNumber = (element: HTMLElement) => element.matches('.rank__count');
  measure('offsetLeft', (element, row) =>
    isNumber(element) ? 300 + 500 * (apps[row]!.updates / apps[0]!.updates) + 8 : 0,
  );
  measure('offsetTop', (element, row) => row * ROW + (isNumber(element) ? 14 : 0));
  measure('offsetHeight', (element) => (isNumber(element) ? 16 : ROW));
  measure('offsetWidth', (element) =>
    isNumber(element) ? 30 : element.matches('.chart-tip') ? TIP : WIDTH,
  );
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(WIDTH);
}

beforeEach(() => {
  root = document.body.appendChild(document.createElement('div'));
  layOut();
  act(() => render(<Ranking apps={apps} all onShowAll={vi.fn()} hrefOf={() => '#'} />, root));
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.restoreAllMocks();
});

const send = (element: Element, type: string) =>
  void act(() => {
    element.dispatchEvent(new MouseEvent(type, { bubbles: true }));
  });

/** Point at an app, and see what comes up there. */
function pointAt(row: number) {
  send(root.querySelectorAll('.rank__link')[row]!, 'pointerover');
  const tip = root.querySelector<HTMLElement>('.chart-tip')!;
  return {
    text: tip.textContent,
    left: parseFloat(tip.style.left),
    top: parseFloat(tip.style.top),
  };
}

describe('What comes up over the ranking', () => {
  it('is next to the number, where the bars below don’t reach', () => {
    const { text, left, top } = pointAt(1);
    expect(text).toContain('200 updates');
    expect(left).toBe(300 + 250 + 8 + 30 + 12);
    // Its first line is level with the number.
    expect(top).toBe(ROW + 14 + 8 - 18);
  });

  it('goes below the bar, all the way to the right, when there is no room next to it', () => {
    const { text, left, top } = pointAt(0);
    expect(text).toContain('400 updates');
    expect(left + TIP).toBe(WIDTH + 12);
    expect(top).toBe(ROW);
  });

  it('goes away with the pointer', () => {
    pointAt(2);
    send(root.querySelector('ol')!, 'pointerleave');
    expect(root.querySelector('.chart-tip')).toBeNull();
  });
});
