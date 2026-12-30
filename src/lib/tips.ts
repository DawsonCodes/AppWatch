/**
 * What Dan points out (see lib/seasonal/dan.ts): apps that just got an update,
 * the watched ones first, what the forecast expects, and a few hints for who is
 * new here. All of it is on the page already; he only takes you there. He says
 * nothing twice, which is remembered in the browser.
 */

import type { Cadence, NextRelease } from './cadence.ts';
import { expectedSpan, relativeDay, roughDate, soonWord } from './cadence.ts';
import { isDateOnly, relativeTime, shownDate } from './format.ts';
import type { AppGroup, Listing } from './groups.ts';
import { isGroupWatched } from './groups.ts';
import { readJsonPref, writeJsonPref } from './prefs.ts';
import { appHref, VIEW_HREFS, yearHref } from './route.ts';
import type { UpdateYear } from './year.ts';

export interface Tip {
  /** He says every one of them once. */
  id: string;
  text: string;
  /** What it is about, on the page: a CSS selector. When that is Dan himself, he dances. */
  at: string;
  /** Where pressing his speech bubble goes. */
  href?: string;
  /** The higher, the sooner. From `URGENT` on he doesn't wait as long. */
  worth: number;
  /** He also says it when what it is about is further up or down. */
  far?: true;
}

export const URGENT = 50;
/** An update from the last day is news to everyone. */
const FRESH_MS = 24 * 3_600_000;
const JUST_NOW_MS = 2 * 3_600_000;

const quoted = (value: string) => `"${value.replace(/["\\]/g, '\\$&')}"`;
/** A card, or the first line about it in the Updates view. */
const spotOf = (group: AppGroup, listing: Listing) =>
  `.card[data-key=${quoted(group.key)}], .release[href=${quoted(appHref(listing.id))}]`;

/** The latest update of an app that is news, if there is one. */
function newsOf({ listings }: AppGroup, newIds: ReadonlySet<string>, now: number) {
  let latest: { listing: Listing; time: number } | null = null;
  for (const listing of listings) {
    const time = shownDate(listing.releaseDate)?.getTime();
    if (time === undefined || listing.source !== 'tracked') continue;
    const age = now - time;
    // The first version that AppWatch saw is no news, however new it is.
    const found =
      listing.lastUpdatedAt !== null && listing.lastUpdatedAt !== listing.firstTrackedAt;
    if (!newIds.has(listing.id) && !(found && age < FRESH_MS)) continue;
    if (age < -FRESH_MS || (latest && latest.time >= time)) continue;
    latest = { listing, time };
  }
  return latest;
}

export interface TipSource {
  /** The apps on show. */
  groups: readonly AppGroup[];
  watchedIds: ReadonlySet<string>;
  /** Listings with an update since the last visit. */
  newIds: ReadonlySet<string>;
  /** The listings that are expected to update soonest, if that is known. */
  expected: readonly { group: AppGroup; listing: Listing; cadence: Cadence }[];
  /** What a listing's store is called. */
  storeName: (listing: Listing) => string;
  view: 'apps' | 'updates';
  /** The year in updates that the page has a link to, around the end of it. */
  year: number | null;
  now: Date;
}

/** What there is to say about the list of apps. */
export function listTips(source: TipSource): Tip[] {
  const { groups, watchedIds, newIds, expected, storeName, view, year, now } = source;
  const tips: Tip[] = [];
  for (const group of groups) {
    const news = newsOf(group, newIds, now.getTime());
    if (!news) continue;
    const { listing, time } = news;
    const watched = isGroupWatched(group, watchedIds);
    const age = now.getTime() - time;
    // Some stores only tell the day.
    const justNow = age < JUST_NOW_MS && !isDateOnly(listing.releaseDate!);
    const ago = justNow ? null : relativeTime(listing.releaseDate, now);
    const store = storeName(listing);
    const where =
      group.listings.length > 1 ? ` on ${store === 'App Store' ? 'the App Store' : store}` : '';
    const what = ago
      ? `${group.name} updated ${ago}${where}.`
      : `${group.name} just updated${where}!`;
    tips.push({
      id: `update|${listing.id}|${listing.releaseDate}`,
      text: watched ? `Psst! ${what}` : what,
      at: spotOf(group, listing),
      href: appHref(listing.id),
      // The newest first.
      worth: (watched ? URGENT : 10) + Math.max(0, 10 - Math.max(0, age) / FRESH_MS),
      ...(watched && { far: true }),
    });
  }
  // He only bets on what is more likely than not.
  const bet = expected.find(
    ({ cadence: { next } }) => next && next.likelyChance >= 0.5 && soonWord(next) === 'today',
  );
  if (bet) {
    tips.push({
      id: `today|${bet.listing.id}|${now.toDateString()}`,
      text: `I bet ${bet.group.name} updates today.`,
      at: `.expected__item[href=${quoted(appHref(bet.listing.id))}]`,
      href: appHref(bet.listing.id),
      // What is out already is right there in the list.
      worth: 25,
    });
  }
  if (watchedIds.size === 0 && groups.length > 0) {
    tips.push({
      id: 'hint|watch',
      text: 'Press a star, and I’ll point out that app’s updates.',
      at: '.card .watch',
      // Right after the first news, which shows what he is talking about.
      worth: Math.max(15, ...tips.map(({ worth }) => worth)) - 0.001,
    });
  }
  if (view === 'apps' && groups.length > 0) {
    tips.push({
      id: 'hint|updates',
      text: 'Every release is in Updates, the newest first.',
      at: '.view-tabs [role="tab"]:not([aria-selected="true"])',
      href: VIEW_HREFS.updates,
      worth: 1,
    });
  }
  if (year !== null) {
    tips.push({
      id: `year|${year}`,
      text: `Who shipped the most in ${year}?`,
      at: '.year-link',
      href: yearHref(year),
      // Before any news, as it is only there around the end of the year.
      worth: 30,
    });
  }
  return tips;
}

/** On AppWatch's birthday, as soon as there is a cake on the page. */
export const birthdayTip = (age: number): Tip => ({
  id: `birthday|${age}`,
  text: `AppWatch turns ${age} today!`,
  at: '.dan--cake',
  worth: URGENT,
});

/** On Thanksgiving, once he has dived for his turkey and missed it. Pressing it makes it fly up. */
export const turkeyTip = (year: number): Tip => ({
  id: `turkey|${year}`,
  text: 'Happy Thanksgiving! Can you catch my turkey?',
  at: '.dan',
  worth: URGENT,
});

/** On April Fools' Day, as soon as he is there. The page may just have fallen over. */
export const foolsTip = (year: number): Tip => ({
  id: `april-fools|${year}`,
  text: 'April Fools! I haven’t touched anything. Really.',
  at: '.dan',
  worth: URGENT,
});

/** And later, about the eyes. */
export const eyesTip = (year: number): Tip => ({
  id: `eyes|${year}`,
  text: 'Do you also feel like someone is watching us?',
  at: '.card .googly, .app-hero .googly',
  worth: 12,
});

/** At the bottom of every page in the MS Paint theme. */
export const PAINT_TIP: Tip = {
  id: 'hint|paint',
  text: 'Press a color, and I’ll paint something with it.',
  at: '.paint-palette',
  worth: 3,
};

const monthDay = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' });
/** With fewer updates or apps than this, a year has only just begun. */
const ENOUGH = 5;

/** What there is to say about a year in updates. */
export function yearTips({ year, apps, days, busiest, opening }: UpdateYear, now: Date): Tip[] {
  const tips: Tip[] = [];
  const [first, second] = apps;
  if (first && first.updates >= ENOUGH) {
    const { name, key } = first.group;
    const many = `${first.updates.toLocaleString()} updates`;
    tips.push({
      // Whoever takes the lead is news again.
      id: `most|${year}|${key}`,
      text:
        second?.updates === first.updates
          ? `It’s a tie! ${name} and ${second.group.name} both have ${many}.`
          : year < now.getFullYear()
            ? `And the winner is… ${name}, with ${many}!`
            : `${name} is ahead, with ${many}!`,
      at: `.rank[data-key=${quoted(key)}]`,
      worth: 30,
    });
  }
  if (busiest && busiest.apps.length >= ENOUGH) {
    tips.push({
      id: `busiest|${busiest.key}`,
      text: `Look at ${monthDay.format(busiest.date)}! ${busiest.apps.length} apps got an update.`,
      at: `[data-day="${days.indexOf(busiest)}"]`,
      worth: 25,
    });
  }
  if (opening) {
    tips.push({
      id: `words|${year}`,
      text: `I’ve read “${opening.text}” ${opening.updates} times.`,
      at: '.record__icon',
      worth: 20,
    });
  }
  return tips;
}

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const DAY_MS = 86_400_000;

/** "tomorrow", "any day now", "on Monday", "in 9 days", "around mid-March". */
function whenWords(next: NextRelease, now: Date): string {
  const soon = soonWord(next);
  if (soon === 'soon') return 'any day now';
  if (soon === 'within') return `within ${expectedSpan(next)}`;
  if (soon) return soon;
  if (next.wide) return `around ${roughDate(next.likely)}`;
  const days = (next.likely - now.getTime()) / DAY_MS;
  return days < 6 ? `on ${weekday.format(next.likely)}` : relativeDay(next.likely, now);
}

/** What there is to say on the page of an app. */
export function appTips(
  group: AppGroup,
  listing: Listing,
  cadence: Cadence | null,
  watched: boolean,
  now: Date,
): Tip[] {
  const tips: Tip[] = [];
  const next = cadence?.state === 'expected' ? cadence.next : null;
  if (next) {
    tips.push({
      id: `next|${listing.id}|${new Date(next.likely).toDateString()}`,
      text:
        soonWord(next) === 'out'
          ? 'The next one may be out already.'
          : `My guess for the next one: ${whenWords(next, now)}.`,
      at: '.forecast',
      worth: 20,
    });
  } else if (cadence?.state === 'late') {
    tips.push({
      id: `late|${listing.id}|${cadence.last?.time}`,
      text: 'The next one is later than usual.',
      at: '.forecast',
      worth: 20,
    });
  }
  if (!watched && group.source === 'tracked') {
    tips.push({
      id: 'hint|watch-page',
      text: `Press Watch, and I’ll point out updates of ${group.name}.`,
      at: '.watch--labelled',
      worth: 5,
    });
  }
  return tips;
}

/** When someone has just pressed a star. */
export function watchTip(group: AppGroup): Tip {
  return {
    id: `watch|${group.key}`,
    text: `Got it! I’ll keep an eye on ${group.name}.`,
    at: `.card[data-key=${quoted(group.key)}], .app-hero`,
    worth: 2 * URGENT,
    far: true,
  };
}

// ------------------------------------------------------------------ What he has said

export const SAID_KEY = 'appwatch:dan-said:v1';
/** More than there are updates in a few days. After that, they aren't news any more. */
const REMEMBERS = 200;

export interface Memory {
  has(id: string): boolean;
  add(id: string): void;
}

export function createMemory(): Memory {
  const read = () => {
    const saved = readJsonPref(SAID_KEY);
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [];
  };
  let said = read();
  return {
    has: (id) => said.includes(id),
    add(id) {
      // Another tab may have added something.
      said = [...new Set([...read(), ...said, id])].slice(-REMEMBERS);
      writeJsonPref(SAID_KEY, said);
    },
  };
}
