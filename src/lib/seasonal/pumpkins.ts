/**
 * The pumpkins that stand around on Halloween: what they look like, and where there are any.
 * Everyone has them at other places. A place is the same as in the egg hunt (see eggHunt.ts).
 */

import type { Tip } from '../tips.ts';
import { randomFor } from './grass.ts';

/** Its ribs, from the back to the front, around the middle of where it stands. */
export const RIBS = [
  { x: -8, wide: 5.4, high: 8, color: '#cf5f12' },
  { x: 8, wide: 5.4, high: 8, color: '#c05409' },
  { x: -4.3, wide: 6, high: 9.2, color: '#ea741b' },
  { x: 4.3, wide: 6, high: 9.2, color: '#dd6a15' },
  { x: 0, wide: 5.2, high: 9.8, color: '#f9892a' },
] as const;
export const RIB_MIDDLE = -9.6;
export const STEM =
  'M-1.9-18.4C-1.5-20.6-2-22.4-3.4-24L.6-25.2C1.6-23 1.7-20.6 2-18.4Q0-17.2-1.9-18.4Z';
export const VINE = 'M1.4-20.2C4.4-23.6 8.6-23.4 8.4-20.8 8.2-19 5.8-19.6 6.8-21.2';

/** What is cut out of them. */
export const FACES = [
  // The one that everybody knows.
  'M-7-9.9-4.4-14.2-1.9-9.9ZM1.9-9.9 4.4-14.2 7-9.9ZM-1.1-8 0-10 1.1-8Z' +
    'M-8.4-7.7Q-6-6.5-3.9-6.2L-3.7-4.7-1.9-4.5-1.8-6Q0-5.9 1.8-6L1.9-4.5 3.7-4.7 3.9-6.2Q6-6.5 8.4-7.7' +
    'Q6.9-2.9 2.1-2L1.9-3.5-.7-3.3-.9-1.8Q-6.6-2.3-8.4-7.7Z',
  // Happy, with a tooth.
  'M-4.4-14.4a1.9 2.4 0 1 0 .01 0ZM4.4-14.4a1.9 2.4 0 1 0 .01 0Z' +
    'M-8.2-8.4Q-7-7.2-5.4-6.8 0-5.6 1.2-5.9L1.3-4.2 3.5-4.5 3.4-6.2Q6.6-6.9 8.2-8.4 6.8-1.9 0-1.8-6.8-1.9-8.2-8.4Z',
  // Up to no good.
  'M-7.8-14.4-1.4-11-2.4-9Q-6.6-8.8-7.8-14.4ZM7.8-14.4 1.4-11 2.4-9Q6.6-8.8 7.8-14.4Z' +
    'M-8.2-4.4-6.2-7.6-4.1-5.4-2-7.8 0-5.6 2-7.8 4.1-5.4 6.2-7.6 8.2-4.4 5.9-2.2 4-4 2-1.6 0-3.7-2-1.6-4-4-5.9-2.2Z',
  // It has seen a ghost.
  'M-4.3-14.9a2.3 2.6 0 1 0 .01 0ZM4.3-14.9a2.3 2.6 0 1 0 .01 0ZM0-7.6a2.4 2.9 0 1 0 .01 0Z',
  // It winks.
  'M-7-10.4Q-4.4-14.8-1.8-10.4-4.4-12.2-7-10.4ZM4.4-14.4a1.9 2.4 0 1 0 .01 0Z' +
    'M-7.6-7.4Q-1-5.2 8.4-8.6 7.6-2.2 1.4-1.9-5-1.9-7.6-7.4Z',
] as const;

export interface Pumpkin {
  /** On a place there can be several. */
  id: string;
  /** Where it stands, in px or percent from the left, and how many px one of its units has. */
  left: string;
  size: number;
  /** How it leans, in degrees, and which face it has at first. */
  lean: number;
  face: number;
  /** For what moves, so that they don't all do the same. */
  late: number;
}

/** How far along something they can be, in percent: clear of what is written there, and of Dan where he starts. */
const SPOTS: { [kind in string]?: readonly [number, number] } = {
  search: [66, 78],
  day: [56, 78],
  app: [34, 66],
};
const ANYWHERE = [10, 62] as const;
/** At the bottom of the page there is a group of them, this far from its left end. */
const GROUP = [
  { x: 27, size: 1.75 },
  { x: 66, size: 1.1 },
  { x: 101, size: 1.45 },
] as const;
export const GROUP_WIDE = 126;

/** Among the first cards there is one for each of these. After that, one card in so many has one. */
const FIRST_CARDS = [
  [0, 3],
  [3, 7],
  [7, 12],
  [12, 18],
] as const;
const ONE_IN = 9;
const OFTEN: { [kind in string]?: number } = { day: 0.4, app: 0.4 };
/** Parts of an app's page that always have one. */
const ALWAYS = ['search', 'footer', 'app:notes'];

const kindOf = (place: string) => place.split(':')[0]!;

/** On which cards there is one. `apps` are the keys of the apps, in the order of the page. */
export function cardsWithPumpkins(seed: string, apps: readonly string[]): ReadonlySet<string> {
  const random = randomFor(`${seed}|cards`);
  const parts: (readonly [number, number])[] = [...FIRST_CARDS];
  for (let from = FIRST_CARDS.at(-1)![1]; from < apps.length; from += ONE_IN) {
    parts.push([from, from + ONE_IN]);
  }
  return new Set(
    parts.flatMap(([from, to]) => {
      const some = apps.slice(from, to);
      return some.length > 0 ? [some[Math.floor(random() * some.length)]!] : [];
    }),
  );
}

/** Which ones stand at a place, if there are any. */
export function pumpkinsAt(seed: string, place: string, cards: ReadonlySet<string>): Pumpkin[] {
  const kind = kindOf(place);
  const random = randomFor(`${seed}|${place}`);
  const often = OFTEN[kind] ?? 0;
  const isThere = kind === 'card' ? cards.has(place.slice('card:'.length)) : ALWAYS.includes(place);
  if (!isThere && random() >= often) return [];
  const between = (least: number, most: number) => least + random() * (most - least);
  const looks = () => ({
    lean: between(-5, 5),
    face: Math.floor(random() * FACES.length),
    late: random(),
  });
  if (kind === 'footer') {
    return GROUP.map(({ x, size }, i) => ({
      ...{ id: `${place}#${i}`, left: `${x}px`, size },
      ...looks(),
    }));
  }
  const [from, to] = SPOTS[kind] ?? ANYWHERE;
  const left = `${between(from, to).toFixed(1)}%`;
  return [{ id: `${place}#0`, left, size: between(0.92, 1.12), ...looks() }];
}

/** Dan knows what they are for. He doesn't have to say that to whoever has found out. */
export const pumpkinTips = (lit: number): Tip[] =>
  lit > 0
    ? []
    : [
        {
          id: `pumpkins|${new Date().getFullYear()}`,
          text: 'Press a pumpkin to light it!',
          at: '.pumpkin:not(.is-lit)',
          worth: 13,
        },
      ];
