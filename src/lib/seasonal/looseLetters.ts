/**
 * April Fools' Day: the letters of a title are loose. When Dan lands on one of them, some of the
 * others hop up and come down upside down. A while later they turn back again.
 *
 * Every letter turns around the middle of its shape, so the top of it stays as high as it was,
 * and he can walk on it as before.
 */

import { eased, mayAnimate } from '../motion.ts';

export interface Edges {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Turned {
  /** Where it would be if it was the right way up, from the corner of its word. */
  home: Edges;
  /** Which way it went over, and when it goes back, in seconds. */
  way: number;
  left: number;
  isBack: boolean;
}

const TURN_MS = 520;
/** One after the other, from where he is. */
const LATER_MS = 45;
/** So long they stay like that. */
const [SHORTEST_S, LONGEST_S] = [7, 13] as const;
/** The next one in the same word is under his other foot, and nobody could read more than these. */
const NEAREST = 2;
const FURTHEST = 9;
const MOST = 4;

/** Which letters of a word this long turn over when he lands on this one. */
export function pickLetters(
  letters: readonly string[],
  under: number,
  random: () => number,
): number[] {
  const near = letters
    .map((letter, index) => ({ letter, index, far: Math.abs(index - under) }))
    .filter(({ letter, far }) => /[^\s·.,:;'’-]/.test(letter) && far >= NEAREST && far <= FURTHEST);
  const count = Math.min(MOST, Math.ceil(near.length / 2));
  return near
    .map((one) => ({ ...one, order: random() + one.far * 0.05 }))
    .sort((a, b) => a.order - b.order)
    .slice(0, count)
    .map(({ index }) => index);
}

function turn(element: HTMLElement, way: number, back: boolean, delay: number): void {
  const ends = [0, 180 * way] as const;
  const [from, to] = back ? [ends[1], ends[1] * 2] : ends;
  const { style } = element;
  style.transform = back ? '' : `rotate(${to}deg)`;
  if (!mayAnimate(element)) return;
  const at = (part: number) => from + (to - from) * part;
  element.animate(
    [
      { transform: `translateY(0) rotate(${from}deg)`, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
      {
        transform: `translateY(-0.5em) rotate(${at(0.55)}deg)`,
        ...{ offset: 0.42, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
      },
      { transform: `translateY(0) rotate(${at(1.06)}deg)`, offset: 0.76 },
      { transform: `translateY(-0.05em) rotate(${at(0.98)}deg)`, offset: 0.88 },
      { transform: `translateY(0) rotate(${to}deg)` },
    ],
    { duration: TURN_MS, delay, fill: 'backwards', easing: eased('linear', 8) },
  );
}

export interface LooseLetters {
  /** Where a letter belongs on the screen, if it isn't the right way up. */
  homeOf(letter: Element): Edges | null;
  /** He has landed on this one. */
  knock(letter: Element): void;
  step(seconds: number): void;
  /** All of them are as they were, at once. */
  reset(): void;
}

/**
 * @param middleOf - How far below the top of its box the middle of a letter's shape is.
 * @param edgesOf - Where a letter is on the screen when nobody stands on it.
 */
export function createLooseLetters(
  middleOf: (letter: HTMLElement) => number,
  edgesOf: (letter: Element) => Edges,
  random: () => number = Math.random,
): LooseLetters {
  const turned = new Map<HTMLElement, Turned>();

  const settle = (letter: HTMLElement) => {
    letter.style.transform = letter.style.transformOrigin = '';
    turned.delete(letter);
  };
  const goBack = (letter: HTMLElement, one: Turned, delay = 0) => {
    turn(letter, one.way, true, delay);
    Object.assign(one, { isBack: true, left: (TURN_MS + delay) / 1000 });
  };

  return {
    homeOf(letter) {
      const home = turned.get(letter as HTMLElement)?.home;
      if (!home) return null;
      const { left, top } = letter.parentElement!.getBoundingClientRect();
      return {
        ...{ left: home.left + left, right: home.right + left },
        ...{ top: home.top + top, bottom: home.bottom + top },
      };
    },
    knock(letter) {
      const all = [...(letter.closest('.letters')?.querySelectorAll<HTMLElement>('.letter') ?? [])];
      const under = all.indexOf(letter as HTMLElement);
      if (under < 0) return;
      const texts = all.map(({ textContent }) => textContent);
      for (const index of pickLetters(texts, under, random)) {
        const one = all[index]!;
        const delay = LATER_MS * Math.abs(index - under);
        const known = turned.get(one);
        if (known) {
          if (!known.isBack) goBack(one, known, delay);
          continue;
        }
        const { left, right, top, bottom } = edgesOf(one);
        const word = one.parentElement!.getBoundingClientRect();
        turned.set(one, {
          home: {
            ...{ left: left - word.left, right: right - word.left },
            ...{ top: top - word.top, bottom: bottom - word.top },
          },
          way: Math.sign(index - under),
          left: SHORTEST_S + random() * (LONGEST_S - SHORTEST_S),
          isBack: false,
        });
        one.style.transformOrigin = `50% ${middleOf(one).toFixed(2)}px`;
        turn(one, Math.sign(index - under), false, delay);
      }
    },
    step(seconds) {
      for (const [letter, one] of turned) {
        one.left -= seconds;
        if (!letter.isConnected) turned.delete(letter);
        else if (one.left > 0) continue;
        else if (one.isBack) settle(letter);
        else goBack(letter, one);
      }
    },
    reset() {
      for (const letter of [...turned.keys()]) {
        for (const animation of letter.getAnimations()) animation.cancel();
        settle(letter);
      }
    },
  };
}
