import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cadenceOf } from '../src/lib/cadence.ts';
import type { Cadence } from '../src/lib/cadence.ts';
import type { AppGroup, Listing } from '../src/lib/groups.ts';
import { appTips, createMemory, listTips, SAID_KEY, URGENT, watchTip } from '../src/lib/tips.ts';
import type { TipSource } from '../src/lib/tips.ts';
import type { VersionHistoryEntry } from '../src/shared/types.ts';

const NOW = new Date('2026-09-24T12:00:00.000Z');
const before = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

const listing = (id: string, hoursAgo: number, more: Partial<Listing> = {}) =>
  ({
    ...{ id, platform: id.split(':')[0], storeId: id.split(':')[1], name: id, source: 'tracked' },
    ...{ releaseDate: before(hoursAgo), firstTrackedAt: before(2000) },
    ...{ lastUpdatedAt: before(hoursAgo - 1), ...more },
  }) as Listing;
const group = (key: string, ...listings: Listing[]): AppGroup => ({
  ...{ key, name: key.toUpperCase(), collection: 'x', listings, source: listings[0]!.source },
});

const from = (groups: AppGroup[], more: Partial<TipSource> = {}) =>
  listTips({
    ...{ groups, watchedIds: new Set(['other']), newIds: new Set<string>(), expected: [] },
    ...{ storeName: () => 'App Store', view: 'apps', now: NOW, ...more },
  });
const updates = (groups: AppGroup[], more: Partial<TipSource> = {}) =>
  from(groups, more).filter(({ id }) => id.startsWith('update|'));

describe('what Dan points out', () => {
  it('is an update from the last day, with when it came out', () => {
    const groups = [
      group('new', listing('apple:1', 3)),
      group('now', listing('apple:2', 1)),
      group('old', listing('apple:3', 30)),
    ];
    const tips = updates(groups);
    expect(tips.map(({ text }) => text)).toEqual(['NEW updated 3 hours ago.', 'NOW just updated!']);
    expect(tips[0]!.href).toBeTruthy();
    // The newest is the first he tells about.
    expect(tips[1]!.worth).toBeGreaterThan(tips[0]!.worth);
  });

  it('is never "just" out when the store only tells the day', () => {
    const today = new Date(NOW.getTime() - NOW.getTimezoneOffset() * 60_000).toISOString();
    const noon = `${today.slice(0, 10)}T12:00:00.000Z`;
    const app = group('dated', listing('apple:1', 0, { releaseDate: noon }));
    expect(updates([app])[0]!.text).toBe('DATED updated today.');
  });

  it('is an older one that came out since the last visit', () => {
    // Three days on every calendar, and not at noon sharp, which stands for "some time that day".
    const groups = [group('old', listing('apple:3', 72 - 1 / 60))];
    expect(updates(groups)).toEqual([]);
    expect(updates(groups, { newIds: new Set(['apple:3']) })[0]!.text).toBe(
      'OLD updated 3 days ago.',
    );
  });

  it('comes first when someone watches the app', () => {
    const groups = [
      group('new', listing('apple:1', 1)),
      group('mine', listing('apple:2', 20), listing('google:2', 50)),
    ];
    const [other, mine] = updates(groups, { watchedIds: new Set(['apple:2', 'google:2']) });
    expect(mine!.text).toBe('Psst! MINE updated 20 hours ago on the App Store.');
    expect(mine!.worth).toBeGreaterThan(URGENT);
    expect(mine!.worth).toBeGreaterThan(other!.worth);
    expect(mine!.far).toBe(true);
  });

  it('is never the first version of an app that was just added, or something saved here only', () => {
    const at = before(2);
    const added = listing('apple:1', 5, { firstTrackedAt: at, lastUpdatedAt: at });
    const saved = listing('apple:2', 5, { source: 'local' });
    expect(updates([group('added', added), group('saved', saved)])).toEqual([]);
  });

  it('has hints for who is new here', () => {
    const groups = [group('old', listing('apple:3', 300))];
    const ids = (more?: Partial<TipSource>) => from(groups, more).map(({ id }) => id);
    expect(ids()).toEqual(['hint|updates']);
    expect(ids({ watchedIds: new Set() })).toEqual(['hint|watch', 'hint|updates']);
    expect(ids({ view: 'updates' })).toEqual([]);
    // Nothing while the apps are still on their way, or couldn't be loaded.
    expect(from([], { watchedIds: new Set() })).toEqual([]);
  });

  it('tells about the stars right after the first news', () => {
    const groups = [3, 1, 2].map((hours) => group(`g${hours}`, listing(`apple:${hours}`, hours)));
    const order = from(groups, { watchedIds: new Set() })
      .sort((a, b) => b.worth - a.worth)
      .map(({ id }) => id.split('|').slice(0, 2).join('|'));
    expect(order).toEqual([
      'update|apple:1',
      'hint|watch',
      'update|apple:2',
      'update|apple:3',
      'hint|updates',
    ]);
  });

  it('is what the forecast expects today, in the Updates view', () => {
    const app = group('soon', listing('apple:1', 5));
    const days = [
      { start: 0, chance: 0.6 },
      { start: 86_400_000, chance: 0.2 },
    ];
    const next = { days, out: 0.1, later: 0.2, likely: 0, likelyChance: 0.6, wide: false };
    const first = (change: Partial<typeof next>) => {
      const cadence = { next: { ...next, ...change } } as Cadence;
      const expected = [{ group: app, listing: app.listings[0]!, cadence }];
      return from([app], { view: 'updates', expected }).sort((a, b) => b.worth - a.worth)[0]!;
    };
    expect(first({}).text).toBe('I bet SOON updates today.');
    expect(first({}).at).toContain('.expected__item[href=');
    // Not when it comes later, may be out already, or isn't sure enough for a bet.
    const news = 'SOON updated 5 hours ago.';
    expect(first({ likely: 86_400_000 }).text).toBe(news);
    expect(first({ out: 0.5 }).text).toBe(news);
    expect(first({ likelyChance: 0.4 }).text).toBe(news);
  });

  it('is found on the page by the app and by its release', () => {
    const { at } = updates([group('we"ird', listing('apple:1', 3))])[0]!;
    expect(at).toContain('.card[data-key="we\\"ird"]');
    expect(at).toContain('.release[href="#');
    expect(watchTip(group('mine', listing('apple:1', 3))).at).toContain('.card[data-key="mine"]');
  });

  it('is the forecast on the page of an app, and how to watch it', () => {
    const entries = Array.from({ length: 12 }, (_, i) => ({
      version: `${i}`,
      releaseDate: before(24 * 7 * (12 - i) - 72),
      detectedAt: before(24 * 7 * (12 - i) - 72),
    })) as VersionHistoryEntry[];
    const cadence = cadenceOf('apple:1', { 'apple:1': entries }, NOW, null);
    expect(cadence.state).toBe('expected');
    const app = group('new', listing('apple:1', 96));
    const [next, watch] = appTips(app, app.listings[0]!, cadence, false, NOW);
    expect(next!.text).toMatch(/^My guess for the next one: \S/);
    expect(next!.at).toBe('.forecast');
    expect(watch!.text).toContain('NEW');
    expect(appTips(app, app.listings[0]!, null, true, NOW)).toEqual([]);
    const later = new Date(NOW.getTime() + 24 * 13 * 3_600_000);
    const late = cadenceOf('apple:1', { 'apple:1': entries }, later, null);
    expect(late.state).toBe('late');
    const [tip, ...more] = appTips(app, app.listings[0]!, late, true, later);
    expect(tip!.text).toContain('later than usual');
    expect(more).toEqual([]);
  });
});

describe('what Dan has said', () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    stored.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
  });

  it('is remembered on the next visit, in every tab, and not forever', () => {
    const [here, there] = [createMemory(), createMemory()];
    here.add('a');
    there.add('b');
    const next = createMemory();
    expect([next.has('a'), next.has('b'), next.has('c')]).toEqual([true, true, false]);
    for (let i = 0; i < 400; i++) next.add(`more ${i}`);
    expect(createMemory().has('a')).toBe(false);
    expect(createMemory().has('more 399')).toBe(true);
    expect((JSON.parse(stored.get(SAID_KEY)!) as string[]).length).toBeLessThan(300);
  });

  it('copes with anything that is stored, and with no storage at all', () => {
    stored.set(SAID_KEY, '{"a":1}');
    expect(createMemory().has('a')).toBe(false);
    stored.set(SAID_KEY, '["a",3,null]');
    expect(createMemory().has('a')).toBe(true);
    vi.stubGlobal('localStorage', undefined);
    const memory = createMemory();
    memory.add('x');
    expect(memory.has('x')).toBe(true);
  });
});
