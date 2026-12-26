// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isOpen, thingsOn } from '../src/lib/seasonal/onScreen.ts';

/** Each box says where something is, and what is written in it is as big as that. */
const boxOf = (element: Element | null) => {
  const [left, top, width, height] = (element?.getAttribute('data-box') ?? '0 0 0 0')
    .split(' ')
    .map(Number) as [number, number, number, number];
  return { left, top, width, height, right: left + width, bottom: top + height };
};

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxOf(this) as DOMRect;
  });
  Object.assign(Range.prototype, {
    getClientRects(this: Range) {
      return [boxOf(this.startContainer.parentElement)];
    },
  });
  Object.assign(window, { innerWidth: 1000, innerHeight: 700 });
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** Where there is something on this page. */
function find(content: string): string[] {
  document.body.innerHTML = `
    <div class="layout" data-box="0 0 1000 2000">
      ${content}
      <div class="dan-stage" data-box="0 0 1000 2000"><a data-box="400 400 90 20">Hi!</a></div>
    </div>`;
  return thingsOn(document.querySelector('.layout')!, document.querySelector('.dan-stage')!).map(
    ({ left, right, top, bottom }) => `${left}-${right} ${top}-${bottom}`,
  );
}

describe('What there is to see on the page', () => {
  it('is its text, pictures, controls and boxes', () => {
    expect(
      find(`
        <main data-box="0 60 1000 900">
          <p data-box="100 100 80 20">Something</p>
          <img data-box="200 100 40 40" />
          <div data-box="300 100 200 40"><button data-box="300 100 90 40"><b>Press</b></button></div>
          <section style="background: #123" data-box="100 300 500 90"><p>In it</p></section>
        </main>`),
    ).toEqual(['94-186 98-122', '200-240 100-140', '300-390 100-140', '100-600 300-390']);
  });

  it('is nothing that is empty, hidden, only for screen readers, or somewhere else', () => {
    expect(
      find(`
        <a class="skip-link" data-box="10 -60 90 30">Skip</a>
        <p class="visually-hidden" data-box="100 100 1 1">Read out</p>
        <p style="opacity: 0" data-box="100 100 80 20">Not yet</p>
        <p style="visibility: hidden" data-box="100 100 80 20">Not now</p>
        <div data-box="0 100 1000 200"><div data-box="50 100 900 90">  </div></div>
        <section style="background: #123" data-box="100 900 500 90"></section>`),
    ).toEqual([]);
  });

  it('is also in something without a box of its own', () => {
    expect(find('<div><span><em data-box="50 50 30 10">word</em></span></div>')).toEqual([
      '44-86 48-62',
    ]);
  });
});

describe('A place on the page', () => {
  const openAt = (content: string, inFront = false) => {
    document.body.innerHTML = `<div class="layout" style="background: #000">${content}</div>`;
    Object.assign(document, { elementFromPoint: () => document.querySelector('#here') });
    return isOpen(5, 5, inFront);
  };

  it('is open when what is behind the page can be seen there', () => {
    expect(openAt('')).toBe(true);
    expect(openAt('<div><p id="here">Text</p></div>')).toBe(true);
    expect(openAt('<div style="background: #123"><p id="here">Text</p></div>')).toBe(false);
    expect(openAt('<button><i id="here"></i></button>')).toBe(false);
  });

  it('is open in front of the page wherever nothing can be pressed', () => {
    expect(openAt('<div style="background: #123"><p id="here">Text</p></div>', true)).toBe(true);
    expect(openAt('<button><i id="here"></i></button>', true)).toBe(false);
  });
});
