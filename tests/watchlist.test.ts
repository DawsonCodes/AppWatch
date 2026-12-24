// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { createWatchlist } from '../src/lib/watchlist.ts';

describe('createWatchlist with working storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('toggles membership and reports state', () => {
    const list = createWatchlist();
    expect(list.persistent).toBe(true);
    expect(list.has('apple:1')).toBe(false);
    expect(list.toggle('apple:1')).toBe(true);
    expect(list.has('apple:1')).toBe(true);
    expect(list.toggle('apple:1')).toBe(false);
    expect(list.has('apple:1')).toBe(false);
  });

  it('persists across instances', () => {
    createWatchlist().toggle('google:org.wikipedia');
    const fresh = createWatchlist();
    expect(fresh.has('google:org.wikipedia')).toBe(true);
    expect([...fresh.ids()]).toEqual(['google:org.wikipedia']);
  });

  it('survives corrupted stored data', () => {
    localStorage.setItem('appwatch:watchlist:v1', '{not json');
    const list = createWatchlist();
    expect(list.ids().size).toBe(0);
    localStorage.setItem('appwatch:watchlist:v1', JSON.stringify([1, 'apple:2', null]));
    const list2 = createWatchlist();
    expect([...list2.ids()]).toEqual(['apple:2']);
  });
});

describe('a watchlist that is open in two tabs', () => {
  beforeEach(() => localStorage.clear());

  it('keeps what each of them added', () => {
    const one = createWatchlist();
    const two = createWatchlist();
    one.toggle('apple:1');
    two.setMany(['google:a', 'google:b'], true);
    one.setMany(['google:a'], false);
    expect([...createWatchlist().ids()]).toEqual(['apple:1', 'google:b']);
  });

  it('takes over the changes of the other tab when asked to', () => {
    const one = createWatchlist();
    const two = createWatchlist();
    two.toggle('apple:1');
    expect(one.has('apple:1')).toBe(false);
    one.reload();
    expect(one.has('apple:1')).toBe(true);
  });
});

describe('createWatchlist without storage', () => {
  it('falls back to a working in-memory list', () => {
    const list = createWatchlist(null);
    expect(list.persistent).toBe(false);
    expect(list.toggle('apple:1')).toBe(true);
    expect(list.has('apple:1')).toBe(true);
  });

  it('handles storage that throws on every access (private browsing)', () => {
    const throwing = new Proxy({} as Storage, {
      get() {
        return () => {
          throw new DOMException('QuotaExceededError');
        };
      },
    });
    const list = createWatchlist(throwing);
    expect(list.persistent).toBe(false);
    expect(list.toggle('apple:1')).toBe(true);
  });

  it('keeps changes that could not be saved because storage is full', () => {
    const values = new Map<string, string>();
    let full = false;
    const list = createWatchlist({
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new DOMException('QuotaExceededError');
        values.set(key, value);
      },
      removeItem: (key: string) => void values.delete(key),
    } as Storage);
    list.toggle('apple:1');
    full = true;
    list.toggle('apple:2');
    list.toggle('apple:3');
    expect([...list.ids()]).toEqual(['apple:1', 'apple:2', 'apple:3']);
    full = false;
    list.toggle('apple:4');
    expect(JSON.parse(values.get('appwatch:watchlist:v1')!)).toHaveLength(4);
  });
});
