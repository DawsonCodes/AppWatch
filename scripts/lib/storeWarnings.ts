/**
 * Tells the owner of the repository when a store can't be read anymore, most
 * likely because it changed something. The site keeps the last known versions
 * then, so nobody would notice for a long time. One issue per store is opened
 * after a few days, and closed again once the store can be read.
 */

import type { AppRecord } from '../../src/shared/types.ts';
import { desktopSourceFor } from '../../src/shared/desktop.ts';
import { fetchJson } from './net.ts';

const DAY_MS = 24 * 3_600_000;
/** Stores have bad hours, and some a bad day. Those are not worth an issue. */
export const WARN_AFTER_DAYS = 3;
/** What GitHub Actions is called when it opens an issue with its own token. */
const BOT = 'github-actions[bot]';

export interface StoreOutage {
  /** Names the store in the issue, so that it is found again. */
  key: string;
  name: string;
  /** When it was last read, or null if it never was. */
  readAt: string | null;
  /** Its listings that can't be read, and how many it has. */
  unread: AppRecord[];
  total: number;
}

const storeName = { apple: 'App Store', google: 'Google Play', windows: 'Windows', mac: 'Mac' };

/** Every release feed counts on its own, because each has its own page to read. */
function storeOf({ platform, storeId }: AppRecord): { key: string; name: string } {
  const source = desktopSourceFor(platform, storeId);
  if (!source) return { key: platform, name: storeName[platform] };
  return { key: source.kind === 'feed' ? source.feed.id : source.kind, name: source.label };
}

/**
 * The stores of which most listings could not be read for days. Not all of
 * them have to fail: a few pages of a store often still work after a change.
 * Single listings don't count, since those are usually gone from their store.
 */
export function findOutages(apps: AppRecord[], now: Date): StoreOutage[] {
  const stores = new Map<string, { name: string; listings: AppRecord[] }>();
  for (const app of apps) {
    const { key, name } = storeOf(app);
    if (!stores.has(key)) stores.set(key, { name, listings: [] });
    stores.get(key)!.listings.push(app);
  }
  const since = now.getTime() - WARN_AFTER_DAYS * DAY_MS;
  const outages: StoreOutage[] = [];
  for (const [key, { name, listings }] of stores) {
    const unread = listings.filter(
      (app) =>
        app.checkStatus === 'error' && Date.parse(app.lastCheckedAt ?? app.firstTrackedAt) <= since,
    );
    if (unread.length * 2 <= listings.length) continue;
    const readAt = unread.map((app) => app.lastCheckedAt ?? '').sort();
    outages.push({ key, name, readAt: readAt.at(-1) || null, unread, total: listings.length });
  }
  return outages;
}

const dayOf = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));

const markerOf = (key: string) => `<!-- appwatch-store: ${key} -->`;

/** Names and errors come from the stores, so they are shown as they are, in a block of code. */
function codeBlock(lines: string[]): string {
  const text = lines.map((line) => line.replace(/`/g, "'").replace(/\s+/g, ' ').trim());
  return ['```text', ...text, '```'].join('\n');
}

/** The first few of them, and how many more there are. */
function firstOf(items: string[], count: number): string[] {
  const more = items.length - count;
  return more > 0 ? [...items.slice(0, count), `… and ${more} more`] : items;
}

export function issueFor(outage: StoreOutage, runUrl: string): { title: string; body: string } {
  const { key, name, readAt, unread, total } = outage;
  const counts = new Map<string, number>();
  for (const { checkError } of unread) {
    const error = checkError ?? 'Unknown error';
    counts.set(error, (counts.get(error) ?? 0) + 1);
  }
  const errors = [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([text, count]) => `${count}× ${text}`);
  const names = unread.map((app) => app.name).sort((a, b) => a.localeCompare(b));
  const since = readAt ? `since ${dayOf(readAt)}` : 'since they were added';
  const body = [
    markerOf(key),
    `**${unread.length} of ${total}** listings from **${name}** couldn't be read ${since}. ` +
      'The site goes on showing the last versions that it knows, so nothing is lost, but it misses new ones.',
    'What went wrong:',
    codeBlock(firstOf(errors, 5)),
    'Listings:',
    codeBlock(firstOf(names, 10)),
    'The store has probably changed something. ' +
      `[The latest check](${runUrl}) has the details, and the code that reads the stores is in \`scripts/lib/providers\`.`,
    'This issue closes by itself once the store can be read again. ' +
      'If you close it before that, there is no new one for the same problem.',
  ].join('\n\n');
  return { title: readAt ? `${name} can't be read ${since}` : `${name} could never be read`, body };
}

export interface WarnOptions {
  apps: AppRecord[];
  /** "owner/name" */
  repository: string;
  token: string;
  runUrl: string;
  now?: Date;
  apiUrl?: string;
  fetchFn?: typeof fetch;
  log?: (message: string) => void;
}

interface Issue {
  number: number;
  state: string;
  body: string | null;
  created_at: string;
  user: { login: string } | null;
  pull_request?: unknown;
}

/** Opens an issue for each store that can't be read, and closes those that are over. */
export async function warnAboutStores(options: WarnOptions): Promise<void> {
  const { apps, repository, token, runUrl, now = new Date(), log = () => {} } = options;
  const { apiUrl = 'https://api.github.com', fetchFn } = options;
  const api = `${apiUrl}/repos/${repository}/issues`;
  const headers = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
    authorization: `Bearer ${token}`,
  };
  const send = (method: 'POST' | 'PATCH', url: string, body: unknown) =>
    fetchJson(url, { headers, fetchFn, method, body });

  const outages = findOutages(apps, now);
  const query = `creator=${encodeURIComponent(BOT)}&state=all&per_page=100`;
  const found = (await fetchJson(`${api}?${query}`, { headers, fetchFn })) as Issue[];
  // Anyone can open an issue, so only its own count.
  const issues = found.filter(
    ({ user, body, pull_request }) =>
      user?.login === BOT && !pull_request && body?.includes('<!-- appwatch-store: '),
  );
  const issuesOf = (key: string) => issues.filter(({ body }) => body!.includes(markerOf(key)));

  for (const outage of outages) {
    const { key, name, readAt } = outage;
    // Also when the owner has closed it: the store hasn't worked since, so that is known.
    const isKnown = issuesOf(key).some(
      ({ state, created_at }) => state === 'open' || !readAt || created_at > readAt,
    );
    if (isKnown) {
      log(`${name}: still can't be read, and there is an issue for it`);
      continue;
    }
    const [owner] = repository.split('/');
    await send('POST', api, { ...issueFor(outage, runUrl), assignees: [owner] });
    log(`${name}: can't be read, opened an issue`);
  }

  const over = issues.filter(
    ({ state, body }) =>
      state === 'open' && !outages.some(({ key }) => body!.includes(markerOf(key))),
  );
  for (const { number, body } of over) {
    const isTracked = apps.some((app) => body!.includes(markerOf(storeOf(app).key)));
    const text = isTracked
      ? `It can be read again since ${dayOf(now.toISOString())}. The site is up to date.`
      : 'No listing is read from there anymore.';
    await send('POST', `${api}/${number}/comments`, { body: text });
    await send('PATCH', `${api}/${number}`, { state: 'closed', state_reason: 'completed' });
    log(`#${number}: closed. ${text}`);
  }
  if (outages.length === 0 && over.length === 0) log('Every store can be read.');
}
