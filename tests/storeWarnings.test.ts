import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { TrackTarget } from '../scripts/lib/config.ts';
import type { ProviderFetch } from '../scripts/lib/providers/types.ts';
import { runCheck } from '../scripts/lib/run.ts';
import { findOutages, issueFor, warnAboutStores } from '../scripts/lib/storeWarnings.ts';
import type { AppRecord, AppsFile, Platform } from '../src/shared/types.ts';

const DAY = 24 * 3_600_000;
const NOW = new Date('2027-03-10T12:00:00.000Z');
const RUN = 'https://github.com/DawsonCodes/AppWatch/actions/runs/1';

/** A listing that was read that many days ago. It fails since then, unless it was today. */
function listing(id: string, days: number, more: Partial<AppRecord> = {}): AppRecord {
  const [platform, ...rest] = id.split(':');
  return {
    ...{ id, platform, storeId: rest.join(':'), name: id },
    lastCheckedAt: new Date(NOW.getTime() - days * DAY).toISOString(),
    firstTrackedAt: '2027-01-01T00:00:00.000Z',
    checkStatus: days > 0 ? 'error' : 'ok',
    checkError: days > 0 ? 'HTTP 500 from store.example' : null,
    ...more,
  } as AppRecord;
}

const keysOf = (...apps: AppRecord[]) => findOutages(apps, NOW).map(({ key }) => key);

describe('findOutages', () => {
  it('finds a store that could not be read for three days, and not before', () => {
    expect(keysOf(listing('google:a', 2.9), listing('google:b', 2.9))).toEqual([]);
    expect(keysOf(listing('google:a', 3), listing('google:b', 3))).toEqual(['google']);
    expect(keysOf(listing('google:a', 9), listing('apple:1', 0))).toEqual(['google']);
  });

  it('does not care about single listings, but does not need all of them to fail', () => {
    const fine = ['c', 'd', 'e'].map((id) => listing(`google:${id}`, 0));
    expect(keysOf(listing('google:a', 40), listing('google:b', 40), ...fine)).toEqual([]);
    expect(keysOf(...'abcd'.split('').map((id) => listing(`google:${id}`, 5)), ...fine)).toEqual([
      'google',
    ]);
    // Half of two is one listing that is gone.
    expect(keysOf(listing('apple:1', 40), listing('apple:2', 0))).toEqual([]);
  });

  it('tells the sources of Windows and Mac software apart, and each release feed', () => {
    const windows = [
      listing('windows:winget:Spotify.Spotify', 0),
      listing('windows:steam:730', 0),
      listing('windows:minecraft-java', 0),
    ];
    const down = [listing('windows:roblox-player', 4), listing('mac:homebrew:spotify', 4)];
    expect(keysOf(...windows, ...down)).toEqual(['roblox-player', 'homebrew']);
    // Steam is one store for both.
    expect(keysOf(listing('windows:steam:730', 0), listing('mac:steam:730', 5))).toEqual([]);
  });

  it('counts from the day it was added when it never worked', () => {
    const added = (days: number) =>
      listing('google:a', 1, {
        lastCheckedAt: null,
        firstTrackedAt: new Date(NOW.getTime() - days * DAY).toISOString(),
      });
    expect(keysOf(added(1))).toEqual([]);
    expect(findOutages([added(4)], NOW)).toMatchObject([{ key: 'google', readAt: null }]);
    expect(issueFor(findOutages([added(4)], NOW)[0]!, RUN).title).toBe(
      'Google Play could never be read',
    );
  });
});

describe('the issue', () => {
  it('says which store it is, since when, and what went wrong', () => {
    const apps = Array.from({ length: 14 }, (_, i) =>
      listing(`google:app${i}`, 4 + i / 10, {
        name: `App ${String(i).padStart(2, '0')}`,
        checkError: i < 12 ? 'The page has no version' : 'HTTP 404 from play.google.com',
      }),
    );
    const [outage] = findOutages([...apps, listing('google:fine', 0)], NOW);
    const { title, body } = issueFor(outage!, RUN);
    // The last time that any of it could be read.
    expect(title).toBe("Google Play can't be read since March 6, 2027");
    expect(body).toContain('**14 of 15** listings from **Google Play**');
    expect(body).toContain('12× The page has no version\n2× HTTP 404 from play.google.com');
    expect(body).toContain('App 00\n');
    expect(body).toContain('App 09\n… and 4 more\n');
    expect(body).not.toContain('App 10');
    expect(body).toContain(RUN);
  });

  it('keeps what comes from a store inside its block', () => {
    const name = '```\n@someone <!-- appwatch-store: apple -->';
    const [outage] = findOutages([listing('google:a', 5, { name, checkError: '`x`\n```' })], NOW);
    const { body } = issueFor(outage!, RUN);
    expect(body.match(/```/g)).toHaveLength(4);
    expect(body).toContain("''' @someone");
  });
});

interface FakeIssue {
  number: number;
  state: string;
  title: string;
  body: string;
  created_at: string;
  user: { login: string };
  assignees: string[];
  comments: string[];
}

/** The part of GitHub that is needed, with a clock. */
function fakeGitHub() {
  const issues: FakeIssue[] = [];
  const calls: string[] = [];
  let now = NOW;
  const open = (login: string, sent: { title: string; body: string; assignees?: string[] }) =>
    issues.unshift({
      ...{ number: issues.length + 1, state: 'open', created_at: now.toISOString() },
      ...{ title: sent.title, body: sent.body, assignees: sent.assignees ?? [] },
      ...{ user: { login }, comments: [] },
    });
  const fetchFn = (async (address: string, init: RequestInit) => {
    const url = new URL(address);
    const method = init.method ?? 'GET';
    calls.push(method);
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer secret');
    const sent = init.body ? JSON.parse(init.body as string) : null;
    const [, number, comments] =
      /^\/repos\/DawsonCodes\/AppWatch\/issues(?:\/(\d+)(\/comments)?)?$/.exec(url.pathname)!;
    const issue = issues.find((one) => one.number === Number(number));
    if (method === 'GET') {
      const creator = url.searchParams.get('creator');
      expect(url.searchParams.get('state')).toBe('all');
      return Response.json(issues.filter(({ user }) => user.login === creator));
    }
    if (method === 'PATCH') Object.assign(issue!, sent);
    else if (comments) issue!.comments.push(sent.body);
    else open('github-actions[bot]', sent);
    return Response.json({});
  }) as unknown as typeof fetch;
  return { ...{ issues, calls, fetchFn, open }, setTime: (time: Date) => (now = time) };
}

describe('warnAboutStores', () => {
  let github: ReturnType<typeof fakeGitHub>;
  const warn = (apps: AppRecord[], days = 0) => {
    const now = new Date(NOW.getTime() + days * DAY);
    github.setTime(now);
    return warnAboutStores({
      ...{ apps, now, repository: 'DawsonCodes/AppWatch', token: 'secret', runUrl: RUN },
      fetchFn: github.fetchFn,
    });
  };

  beforeEach(() => {
    github = fakeGitHub();
  });

  it('only looks when every store can be read', async () => {
    await warn([listing('apple:1', 0), listing('google:a', 0)]);
    expect(github.calls).toEqual(['GET']);
  });

  it('opens one issue for the owner, and closes it when the store works again', async () => {
    await warn([listing('google:a', 3)]);
    await warn([listing('google:a', 3)], 1);
    expect(github.issues).toHaveLength(1);
    expect(github.issues[0]).toMatchObject({ state: 'open', assignees: ['DawsonCodes'] });
    await warn([listing('google:a', 0)], 2);
    expect(github.issues[0]).toMatchObject({ state: 'closed', state_reason: 'completed' });
    expect(github.issues[0]!.comments).toEqual([
      'It can be read again since March 12, 2027. The site is up to date.',
    ]);
    github.calls.length = 0;
    await warn([listing('google:a', 0)], 3);
    expect(github.calls).toEqual(['GET']);
  });

  it('opens no other one after the owner closed it, until the store breaks again', async () => {
    await warn([listing('google:a', 3)]);
    github.issues[0]!.state = 'closed';
    await warn([listing('google:a', 3)], 5);
    expect(github.issues).toHaveLength(1);
    // Read on the 14th, and not since then.
    const again = new Date(NOW.getTime() + 4 * DAY).toISOString();
    await warn([listing('google:a', 1, { lastCheckedAt: again })], 8);
    expect(github.issues).toHaveLength(2);
  });

  it('keeps the stores apart', async () => {
    await warn([listing('google:a', 3), listing('apple:1', 3)]);
    expect(github.issues.map(({ title }) => title)).toEqual([
      "App Store can't be read since March 7, 2027",
      "Google Play can't be read since March 7, 2027",
    ]);
    await warn([listing('google:a', 0), listing('apple:1', 3)], 1);
    expect(github.issues.map(({ state }) => state)).toEqual(['open', 'closed']);
  });

  it('says so when nothing is read from a store anymore', async () => {
    await warn([listing('google:a', 3), listing('apple:1', 0)]);
    await warn([listing('apple:1', 0)], 1);
    expect(github.issues[0]!.state).toBe('closed');
    expect(github.issues[0]!.comments).toEqual(['No listing is read from there anymore.']);
  });

  it('leaves the issues of people alone, whatever they say', async () => {
    github.open('someone', { title: 'Hi', body: '<!-- appwatch-store: google -->' });
    github.open('github-actions[bot]', { title: 'Something else', body: 'Not about a store' });
    await warn([listing('google:a', 0)]);
    expect(github.issues.map(({ state }) => state)).toEqual(['open', 'open']);
    await warn([listing('google:a', 3)]);
    expect(github.issues).toHaveLength(3);
  });
});

describe('two weeks of checks', () => {
  let dataDir: string;
  beforeEach(() => {
    dataDir = mkdtempSync(join(tmpdir(), 'appwatch-stores-'));
  });
  afterEach(() => rmSync(dataDir, { recursive: true, force: true }));

  it('warns once about an outage of a week, and not about one of a day', async () => {
    const targets = (['apple', 'google'] as Platform[]).flatMap((platform) =>
      ['1', '2', '3'].map((id): TrackTarget => ({
        platform,
        storeId: `${id}00`,
        country: 'us',
        language: 'en',
      })),
    );
    const github = fakeGitHub();
    const start = NOW.getTime();
    let day = 0;
    const provider: ProviderFetch = async ({ platform, storeId }) => {
      const isDown = platform === 'google' && ((day >= 1 && day < 2) || (day >= 4 && day < 11));
      if (isDown) throw new Error('The page looks different');
      // As in reality, some app has an update in almost every check, so the data is saved.
      const version = platform === 'apple' ? `1.${Math.round(day * 3)}` : '1.0';
      return {
        ...{ platform, storeId, name: `App ${storeId}`, developer: null, iconUrl: null },
        ...{ storeUrl: `https://example.com/${storeId}`, version, releaseDate: null },
        ...{ releaseNotes: null, category: null, bundleId: null, price: null },
        ...{ contentRating: null, requiresOs: null, sizeBytes: null, rating: null },
        ...{ ratingCount: null, developerWebsite: null },
      };
    };
    const log: string[] = [];
    // Three times a day, as in reality.
    for (; day < 14; day += 1 / 3) {
      const now = new Date(start + day * DAY);
      github.setTime(now);
      const providers = { apple: provider, google: provider };
      await runCheck({ config: { targets }, providers, dataDir, now: () => now });
      // The site and GitHub only have what was written.
      const { apps } = JSON.parse(readFileSync(join(dataDir, 'apps.json'), 'utf8')) as AppsFile;
      const before = JSON.stringify(github.issues);
      await warnAboutStores({
        ...{ apps, now, repository: 'DawsonCodes/AppWatch', token: 'secret', runUrl: RUN },
        fetchFn: github.fetchFn,
      });
      if (JSON.stringify(github.issues) !== before) {
        log.push(`day ${day.toFixed(1)}: ${github.issues.map(({ state }) => state).join()}`);
      }
    }
    // It breaks on day 4, and works again on day 11.
    expect(log).toEqual(['day 6.7: open', 'day 11.0: closed']);
  });
});
