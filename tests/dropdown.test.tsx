// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dropdown } from '../src/components/Dropdown.tsx';

const options = [
  { value: 'a', label: 'First' },
  { value: 'b', label: 'Second' },
];

let root: HTMLElement;
const button = () => root.querySelector<HTMLElement>('.dropdown__button')!;
const extra = () => root.querySelector<HTMLElement>('.extra')!;
const isOpen = () => button().getAttribute('aria-expanded') === 'true';
const focused = () => document.activeElement?.textContent;
const press = (key: string) =>
  act(() => {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
  });
const focus = (element: HTMLElement) => act(() => element.focus());

beforeEach(() => {
  root = document.body.appendChild(document.createElement('div'));
});

afterEach(() => {
  render(null, root);
  root.remove();
});

function show(onChange = vi.fn()) {
  act(() =>
    render(
      <>
        <Dropdown
          label="Theme"
          options={options}
          value="b"
          onChange={onChange}
          footer={
            <>
              <button class="extra">Snow</button>
              <button>Dan</button>
            </>
          }
        />
        <button id="after">After</button>
      </>,
      root,
    ),
  );
  act(() => button().click());
  return onChange;
}

describe('Dropdown', () => {
  it('opens on the chosen option, and arrows move from there', () => {
    show();
    expect(focused()).toBe('Second');
    press('ArrowUp');
    expect(focused()).toBe('First');
    press('End');
    expect(focused()).toBe('Second');
  });

  it('stays open while Tab goes through the extra controls', () => {
    show();
    press('Tab');
    expect(isOpen()).toBe(true);
    focus(extra());
    press('Tab');
    expect(isOpen()).toBe(true);
    focus(root.querySelectorAll<HTMLElement>('.dropdown__footer button')[1]!);
    expect(isOpen()).toBe(true);
  });

  it('leaves the options out of the Tab order: arrows are for those', () => {
    show();
    for (const option of root.querySelectorAll<HTMLElement>('[role="option"]')) {
      expect(option.tabIndex).toBe(-1);
    }
  });

  it('closes when the focus leaves it', () => {
    show();
    focus(root.querySelector<HTMLElement>('#after')!);
    expect(isOpen()).toBe(false);
    expect(focused()).toBe('After');
  });

  it('closes with Escape from anywhere in it, back on its button', () => {
    show();
    focus(extra());
    press('Escape');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button());
  });

  it('reports a new choice only', () => {
    const onChange = show();
    act(() => root.querySelectorAll<HTMLElement>('[role="option"]')[1]!.click());
    expect(onChange).not.toHaveBeenCalled();
    act(() => button().click());
    act(() => root.querySelectorAll<HTMLElement>('[role="option"]')[0]!.click());
    expect(onChange).toHaveBeenCalledWith('a', button());
  });
});
