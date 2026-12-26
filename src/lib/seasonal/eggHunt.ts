/**
 * The egg hunt at Easter: where a dozen eggs are hidden, and which ones have been
 * found. Everyone gets other hiding places, and other ones every year. The browser
 * remembers them, so that a hunt goes on where someone has left it.
 *
 * A place is something that grass can grow on (see Nest.tsx): `search` is the search
 * box, `card:<key>` the card of an app, `day:<n>` a day in the Updates view, `app:<part>`
 * a part of every app's page, and `footer` the bottom of every page. `golden` is on the
 * search box as well, but only there while someone searches for eggs.
 */

import { readJsonPref, writeJsonPref } from '../prefs.ts';
import { VIEW_HREFS } from '../route.ts';
import type { Tip } from '../tips.ts';
import { URGENT } from '../tips.ts';
import { EGG_LOOKS, GOLDEN } from './eggs.ts';
import { randomFor } from './grass.ts';

export const HUNT_KEY = 'appwatch:egg-hunt:v1';

export interface HiddenEgg {
  /** Which one it is (see eggs.ts). There is only one of each. */
  look: number;
  place: string;
  /** Dan still has it with him, and hides it when someone is there to see that. */
  held: boolean;
}

export interface Hunt {
  year: number;
  /** After the first one of an Easter, someone may want another. */
  round: number;
  /** What grows where, and how it looks. */
  seed: string;
  /** There is always grass at these, also when Dan takes the egg that was meant to be there somewhere else. */
  grass: readonly string[];
  eggs: readonly HiddenEgg[];
  /** The ones that have been found, in that order. */
  found: readonly number[];
}

/** There are this many on the cards, among the first ones of the list. */
const ON_CARDS = 7;
const CARDS = 56;
/** And these of them, from the top, are the ones that Dan hides somewhere else. */
const HELD = [1, 3, 5];
const DAYS = 3;
/** Among these there is always one more with grass, so that he finds a place for each of them. */
const MORE_GRASS = [
  [0, 2],
  [2, 7],
  [7, 14],
] as const;
/** Parts of an app's page that are always there. */
const APP_PARTS = ['notes', 'details'];
/** How often there is grass where no egg is. */
const GROWS: { [kind in string]?: number } = { card: 0.14, day: 0.3, app: 0.35 };

const kindOf = (place: string) => place.split(':')[0]!;

/** Hide them all. `apps` are the keys of the apps, in the order of the page. */
export function startHunt(
  year: number,
  apps: readonly string[],
  round = 1,
  random: () => number = Math.random,
): Hunt {
  const pick = (count: number) => Math.floor(random() * count);
  const reach = Math.min(apps.length, CARDS);
  const count = Math.min(reach, ON_CARDS);
  // One in every part of the list, so that nobody has to look for long.
  const cards = Array.from({ length: count }, (_, i) => {
    const [from, to] = [i, i + 1].map((part) => Math.floor((reach * part) / count));
    return { place: `card:${apps[from! + pick(to! - from!)]}`, held: HELD.includes(i) };
  });
  const others = ['search', 'footer', `day:${pick(DAYS)}`, `app:${APP_PARTS[pick(2)]}`];
  const places = [...cards, ...others.map((place) => ({ place, held: false }))];
  const looks = EGG_LOOKS.map((_, look) => look).filter((look) => look !== GOLDEN);
  const eggs = places.map((one) => ({ ...one, look: looks.splice(pick(looks.length), 1)[0]! }));
  const grass = places.map(({ place }) => place);
  for (const [from, to] of MORE_GRASS) {
    const free = apps.slice(from, to).map((key) => `card:${key}`);
    const more = free.filter((place) => !grass.includes(place));
    if (more.length > 0) grass.push(more[pick(more.length)]!);
  }
  return {
    ...{ year, round, found: [], grass, seed: random().toString(36).slice(2, 10) },
    eggs: [...eggs, { look: GOLDEN, place: 'golden', held: false }],
  };
}

export const isFound = ({ found }: Hunt, look: number): boolean => found.includes(look);
export const isOver = ({ eggs, found }: Hunt): boolean => found.length >= eggs.length;

/** The egg that can be found there, if there is one. */
export function eggAt(hunt: Hunt, place: string): HiddenEgg | null {
  const isThere = (egg: HiddenEgg) => egg.place === place && !egg.held;
  return hunt.eggs.find((egg) => isThere(egg) && !isFound(hunt, egg.look)) ?? null;
}

/** Whether there is grass. An egg doesn't have to be in it. */
export function growsAt({ seed, grass, eggs }: Hunt, place: string): boolean {
  const often = GROWS[kindOf(place)] ?? 1;
  const isNeeded = grass.includes(place) || eggs.some((egg) => egg.place === place);
  return isNeeded || randomFor(`${seed}|${place}`)() < often;
}

export function find(hunt: Hunt, look: number): Hunt {
  return isFound(hunt, look) ? hunt : { ...hunt, found: [...hunt.found, look] };
}

/** Whether there is anything to find right now. */
export const hasMore = (hunt: Hunt): boolean =>
  hunt.eggs.some(({ look, held }) => !held && !isFound(hunt, look));

/** The next one that Dan is going to hide. */
export const nextHeld = ({ eggs }: Hunt): HiddenEgg | null => eggs.find(({ held }) => held) ?? null;

/** He has put it there. */
export function hide(hunt: Hunt, look: number, place: string): Hunt {
  const one = hunt.eggs.find((egg) => egg.look === look);
  if (!one?.held) return hunt;
  return {
    ...hunt,
    eggs: hunt.eggs.map((egg) => {
      if (egg === one) return { ...egg, place, held: false };
      // Another one was meant to be there. They swap.
      return egg.place === place ? { ...egg, place: one.place } : egg;
    }),
  };
}

/** Without him, the ones that he still has are where they would have been. */
export function hideAll(hunt: Hunt): Hunt {
  if (!nextHeld(hunt)) return hunt;
  return { ...hunt, eggs: hunt.eggs.map((egg) => ({ ...egg, held: false })) };
}

/** An app that isn't on the page any more can't have an egg on its card. */
export function keepUp(hunt: Hunt, apps: readonly string[]): Hunt {
  const there = new Set(apps.map((key) => `card:${key}`));
  const isLost = ({ place, look }: HiddenEgg) =>
    kindOf(place) === 'card' && !there.has(place) && !isFound(hunt, look);
  if (!hunt.eggs.some(isLost)) return hunt;
  const taken = new Set(hunt.eggs.map(({ place }) => place));
  const free = [...there].filter((place) => !taken.has(place));
  return {
    ...hunt,
    eggs: hunt.eggs.map((egg) => (isLost(egg) ? { ...egg, place: free.shift() ?? 'golden' } : egg)),
  };
}

/** What Dan says when someone has found the last one. */
export const doneTip = ({ year, round, eggs }: Hunt): Tip => ({
  id: `eggs|${year}|${round}|done`,
  text: `All ${eggs.length}! You’re good at this.`,
  at: '.dan',
  worth: URGENT + 30,
});

/** What he says about it before that: what this is about, and where to look once someone has begun. */
export function huntTips(hunt: Hunt): Tip[] {
  const { year, round, eggs, found } = hunt;
  const id = (what: string) => `eggs|${year}|${round}|${what}`;
  const left = eggs.filter(({ look }) => !isFound(hunt, look));
  const isLeft = (kind: string) => left.some(({ place }) => kindOf(place) === kind);
  if (left.length === 0) {
    return [
      {
        id: id('again'),
        text: 'Turn the eggs off and on again, and I’ll hide new ones.',
        at: '.season-toggle--eggs',
        worth: 14,
        far: true,
      },
    ];
  }
  if (found.length === 0) {
    return [
      {
        id: id('start'),
        text: `I’m hiding ${eggs.length} eggs today. Can you find them all?`,
        at: '.nest',
        worth: URGENT + 20,
      },
    ];
  }
  const tips: Tip[] = [];
  // The more of them someone has, the more they want the others.
  const worth = 9 + found.length;
  if (isLeft('day')) {
    tips.push({
      id: id('updates'),
      text: 'I hid one in Updates, too.',
      at: `.view-tabs [href="${VIEW_HREFS.updates}"]:not([aria-selected="true"])`,
      href: VIEW_HREFS.updates,
      worth: worth + 0.3,
    });
  }
  if (isLeft('app')) {
    tips.push({
      id: id('app'),
      text: 'Open an app! There’s an egg on its page.',
      at: '.card__link',
      worth: worth + 0.2,
    });
  }
  if (isLeft('footer')) {
    tips.push({
      id: id('footer'),
      text: 'One of the eggs is at the very bottom of the page.',
      at: '.site-footer',
      worth: worth + 0.1,
      far: true,
    });
  }
  if (isLeft('golden') && left.length < 5) {
    tips.push({
      id: id('golden'),
      text: 'The golden egg is well hidden. Try to search for it!',
      at: '.search',
      worth: worth + 0.4,
    });
  }
  return tips;
}

function isHunt(value: unknown): value is Hunt {
  if (typeof value !== 'object' || value === null) return false;
  const { year, round, seed, grass, eggs, found } = value as { [key in keyof Hunt]?: unknown };
  const isLook = (look: unknown) => typeof look === 'number' && look in EGG_LOOKS;
  return (
    typeof year === 'number' &&
    typeof round === 'number' &&
    typeof seed === 'string' &&
    Array.isArray(grass) &&
    Array.isArray(eggs) &&
    eggs.length > 0 &&
    eggs.every(
      (egg: Partial<HiddenEgg> | null) =>
        isLook(egg?.look) && typeof egg?.place === 'string' && typeof egg.held === 'boolean',
    ) &&
    Array.isArray(found) &&
    found.every(isLook)
  );
}

/** The one from before, if there is one from this Easter. */
export function readHunt(year: number): Hunt | null {
  const saved = readJsonPref(HUNT_KEY);
  return isHunt(saved) && saved.year === year ? saved : null;
}

export function saveHunt(hunt: Hunt): void {
  writeJsonPref(HUNT_KEY, hunt);
}
