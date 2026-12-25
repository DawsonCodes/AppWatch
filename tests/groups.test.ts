import { describe, expect, it } from 'vitest';
import { parseCatalog } from '../src/shared/catalog.ts';
import type { AppRecord } from '../src/shared/types.ts';
import {
  buildGroups,
  DEFAULT_GROUP_FILTERS,
  filterGroups,
  findByListingId,
  isGroupWatched,
  primaryListing,
  visibleCollections,
} from '../src/lib/groups.ts';
import type { Listing } from '../src/lib/groups.ts';

const NOW = new Date('2026-09-24T12:00:00.000Z');

function listing(id: string, overrides: Partial<AppRecord> = {}): Listing {
  const [platform, storeId] = id.split(':') as ['apple' | 'google', string];
  return {
    id,
    platform,
    storeId,
    name: `Store name ${storeId}`,
    developer: 'Dev Co',
    iconUrl: `https://icons.example/${storeId}.png`,
    storeUrl: 'https://example.com',
    currentVersion: '1.0',
    previousVersion: null,
    releaseDate: '2026-09-01T00:00:00.000Z',
    releaseNotes: null,
    category: null,
    bundleId: null,
    firstTrackedAt: '2026-08-01T00:00:00.000Z',
    lastCheckedAt: '2026-09-24T10:00:00.000Z',
    lastUpdatedAt: null,
    checkStatus: 'ok',
    checkError: null,
    updateDetected: false,
    ...overrides,
    source: 'tracked',
  };
}

const catalog = parseCatalog({
  collections: [
    {
      id: 'ai',
      label: 'AI',
      apps: [
        { name: 'ChatGPT', appStore: '6448311069', googlePlay: 'com.openai.chatgpt' },
        { name: 'Grok', appStore: '6670324846', googlePlay: 'ai.x.grok' },
      ],
    },
    {
      id: 'social',
      label: 'Social',
      apps: [{ name: 'Snapchat', appStore: '447188370', googlePlay: 'com.snapchat.android' }],
    },
    { id: 'empty', label: 'Nothing yet', apps: [{ name: 'Pending', appStore: '1234567' }] },
  ],
});

const tracked: Listing[] = [
  listing('apple:6448311069', { name: 'ChatGPT', lastUpdatedAt: '2026-09-23T00:00:00.000Z' }),
  listing('google:com.openai.chatgpt', { name: 'ChatGPT', iconUrl: 'https://play/icon' }),
  listing('google:ai.x.grok', { name: 'Grok', releaseDate: '2026-09-20T00:00:00.000Z' }),
  listing('apple:447188370', { name: 'Snapchat', developer: 'Snap, Inc.' }),
  listing('google:com.snapchat.android', { name: 'Snapchat', currentVersion: null }),
  // Never resolved: must not produce a card.
  listing('apple:6670324846', {
    name: '6670324846',
    checkStatus: 'error',
    currentVersion: null,
    lastCheckedAt: null,
  }),
  // Tracked but not in the catalog (removed from the config, still in the data).
  listing('apple:999999', { name: 'Leftover' }),
];

describe('buildGroups', () => {
  const groups = buildGroups(catalog, tracked);

  it('merges each app across stores into one group, App Store first', () => {
    const chatgpt = groups.find((g) => g.key === 'chatgpt')!;
    expect(chatgpt.name).toBe('ChatGPT');
    expect(chatgpt.collection).toBe('ai');
    expect(chatgpt.listings.map((l) => l.id)).toEqual([
      'apple:6448311069',
      'google:com.openai.chatgpt',
    ]);
  });

  it('skips unresolved listings and apps without any data yet', () => {
    const grok = groups.find((g) => g.key === 'grok')!;
    expect(grok.listings.map((l) => l.id)).toEqual(['google:ai.x.grok']);
    expect(groups.some((g) => g.key === 'pending')).toBe(false);
  });

  it('skips listings the catalog no longer mentions', () => {
    expect(groups.some((g) => g.name === 'Leftover')).toBe(false);
  });

  it('shows every tracked listing under Other when there is no catalog', () => {
    const all = buildGroups({ collections: [], apps: [] } as unknown as typeof catalog, tracked);
    expect(all.map((g) => g.name)).toContain('Leftover');
    expect(all.every((g) => g.collection === 'other')).toBe(true);
  });

  it('adds browser-local apps as their own group in "Your watches"', () => {
    const local: Listing = { ...listing('apple:5555555', { name: 'Local App' }), source: 'local' };
    const withLocal = buildGroups(catalog, tracked, [local]);
    const group = withLocal.find((g) => g.name === 'Local App')!;
    expect(group.collection).toBe('local');
    expect(group.source).toBe('local');
  });

  it('reports only non-empty collections, with counts', () => {
    expect(visibleCollections(catalog, groups)).toEqual([
      { id: 'ai', label: 'AI', count: 2 },
      { id: 'social', label: 'Social', count: 1 },
    ]);
  });
});

describe('group helpers', () => {
  const groups = buildGroups(catalog, tracked);
  const chatgpt = groups.find((g) => g.key === 'chatgpt')!;

  it('picks the listing with the most recent activity as primary', () => {
    expect(primaryListing(chatgpt).id).toBe('apple:6448311069');
  });

  it('prefers the App Store icon', () => {
    expect(chatgpt.icon).toBe('https://icons.example/6448311069.png');
  });

  it('falls back to the catalog icon when no listing has one', () => {
    const plain = tracked.map((l) => ({ ...l, iconUrl: null }));
    const icon = 'https://avatars.githubusercontent.com/x?s=192';
    const withIcon = { ...catalog, apps: catalog.apps.map((app) => ({ ...app, icon })) };
    expect(buildGroups(catalog, plain)[0]!.icon).toBeNull();
    expect(buildGroups(withIcon, plain)[0]!.icon).toBe(icon);
    expect(buildGroups(withIcon, tracked)[0]!.icon).toBe('https://icons.example/6448311069.png');
  });

  it('keeps the icon of an app when only a listing without one is left', () => {
    const plain = tracked.map((l) => (l.platform === 'google' ? { ...l, iconUrl: null } : l));
    const [narrowed] = filterGroups(
      buildGroups(catalog, plain),
      { ...DEFAULT_GROUP_FILTERS, platform: 'google', query: 'chatgpt' },
      new Set(),
    );
    expect(narrowed!.listings.map((l) => l.platform)).toEqual(['google']);
    expect(narrowed!.icon).toBe('https://icons.example/6448311069.png');
  });

  it('treats a group as watched when any of its listings is watched', () => {
    expect(isGroupWatched(chatgpt, new Set(['google:com.openai.chatgpt']))).toBe(true);
    expect(isGroupWatched(chatgpt, new Set())).toBe(false);
  });

  it('finds the group behind a listing deep link', () => {
    expect(findByListingId(groups, 'google:com.snapchat.android')?.group.name).toBe('Snapchat');
    expect(findByListingId(groups, 'apple:0')).toBeNull();
  });
});

describe('filterGroups', () => {
  const groups = buildGroups(catalog, tracked);
  const run = (patch: Partial<typeof DEFAULT_GROUP_FILTERS>, watched = new Set<string>()) =>
    filterGroups(groups, { ...DEFAULT_GROUP_FILTERS, ...patch }, watched, ['ai', 'social'], NOW);

  it('filters by collection tab', () => {
    // Newest release first: Grok came out Sep 20; ChatGPT's App Store
    // version was only found Sep 23 but came out Sep 1.
    expect(run({ collection: 'ai' }).map((g) => g.name)).toEqual(['Grok', 'ChatGPT']);
  });

  it('narrows cards to the selected store', () => {
    const result = run({ platform: 'google', collection: 'ai' });
    expect(result.find((g) => g.name === 'ChatGPT')?.listings.map((l) => l.platform)).toEqual([
      'google',
    ]);
    expect(run({ platform: 'apple' }).some((g) => g.name === 'Grok')).toBe(false);
  });

  it('searches by app name, store name, developer, and pasted store links', () => {
    expect(run({ query: 'snap' }).map((g) => g.name)).toEqual(['Snapchat']);
    expect(run({ query: 'snap, inc' }).map((g) => g.name)).toEqual(['Snapchat']);
    expect(
      run({ query: 'https://play.google.com/store/apps/details?id=ai.x.grok' }).map((g) => g.name),
    ).toEqual(['Grok']);
  });

  it('finds a name however it is typed', () => {
    const named = (name: string): (typeof groups)[number] => ({
      ...groups[0]!,
      key: name,
      name,
      listings: [{ ...groups[0]!.listings[0]!, name, developer: 'Studio', bundleId: null }],
    });
    const list = ["Baldur's Gate 3", 'Counter-Strike 2', 'Disney+', 'YouTube', 'X', 'Perplexity'];
    const find = (query: string) =>
      filterGroups(list.map(named), { ...DEFAULT_GROUP_FILTERS, query, sort: 'name' }, new Set())
        .map((g) => g.name)
        .join(', ');
    expect(find('baldurs gate')).toBe("Baldur's Gate 3");
    expect(find('counter strike')).toBe('Counter-Strike 2');
    expect(find('strike counter')).toBe('Counter-Strike 2');
    expect(find('cs2')).toBe('Counter-Strike 2');
    expect(find('disney plus')).toBe('Disney+');
    expect(find('you tube')).toBe('YouTube');
    expect(find('tube')).toBe('YouTube');
    // One letter is the start of a word, not any letter.
    expect(find('x')).toBe('X');
    expect(find('?!')).toBe('');
  });

  it('filters recently updated and watched apps', () => {
    // "This week" goes by release date, not by when AppWatch noticed.
    expect(run({ recentOnly: true }).map((g) => g.name)).toEqual(['Grok']);
    expect(run({ watchedOnly: true }, new Set(['apple:447188370'])).map((g) => g.name)).toEqual([
      'Snapchat',
    ]);
  });

  it('sorts by newest release, name, or collection order', () => {
    expect(run({}).map((g) => g.name)[0]).toBe('Grok');
    expect(run({ sort: 'name' }).map((g) => g.name)).toEqual(['ChatGPT', 'Grok', 'Snapchat']);
    expect(run({ sort: 'collection' }).map((g) => g.collection)).toEqual(['ai', 'ai', 'social']);
  });
});

describe('filterGroups — next expected update sort', () => {
  it('orders by the expected time, unknown last', () => {
    const groups = buildGroups(catalog, tracked);
    const keys = groups.map((g) => g.key);
    const nextTimes = new Map([
      [groups[groups.length - 1]!.listings[0]!.id, 100],
      [groups[0]!.listings[0]!.id, 200],
    ]);
    const sorted = filterGroups(
      groups,
      { ...DEFAULT_GROUP_FILTERS, sort: 'next' },
      new Set(),
      [],
      new Date(),
      nextTimes,
    );
    expect(sorted[0]?.key).toBe(keys[keys.length - 1]);
    expect(sorted[1]?.key).toBe(keys[0]);
  });
  it("uses only the shown platform's forecast", () => {
    const groups = buildGroups(catalog, tracked);
    const chatgpt = groups.find((g) => g.key === 'chatgpt')!;
    const apple = chatgpt.listings.find((l) => l.platform === 'apple')!;
    const google = chatgpt.listings.find((l) => l.platform === 'google')!;
    const others = groups.filter(
      (g) => g.key !== 'chatgpt' && g.listings.some((l) => l.platform === 'google'),
    );
    const nextTimes = new Map([
      [apple.id, 1],
      [google.id, 1000],
      ...others.map((g) => [g.listings.find((l) => l.platform === 'google')!.id, 500] as const),
    ]);
    const filters = { ...DEFAULT_GROUP_FILTERS, sort: 'next' as const };
    expect(filterGroups(groups, filters, new Set(), [], new Date(), nextTimes)[0]?.key).toBe(
      'chatgpt',
    );
    const googleOnly = filterGroups(
      groups,
      { ...filters, platform: 'google' },
      new Set(),
      [],
      new Date(),
      nextTimes,
    );
    expect(googleOnly[googleOnly.length - 1]?.key).toBe('chatgpt');
  });
});
