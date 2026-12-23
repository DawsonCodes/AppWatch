import { describe, expect, it } from 'vitest';
import type { TrackTarget } from '../scripts/lib/config.ts';
import {
  createRobloxPlayerProvider,
  pacificToIso,
  robloxDeploys,
} from '../scripts/lib/providers/robloxPlayer.ts';

const line = (kind: string, at: string, version: string) =>
  `New ${kind} version-hidden at ${at}, file version: ${version.split('.').join(', ')}, git hash: ${version} ...`;

const LOG = [
  line('WindowsPlayer', '7/6/2026 12:05:00 AM', '0.729.0.7290001'),
  line('WindowsPlayer', '12/17/2026 2:34:49 PM', '0.751.0.7511594'),
  line('Studio64', '12/17/2026 5:12:33 PM', '0.751.0.7511598'),
  line('WindowsPlayer', '12/18/2026 4:16:11 PM', '0.751.0.7511602'),
  line('WindowsPlayer', '12/18/2026 4:16:48 PM', '0.751.0.7511602'),
  line('WindowsPlayer', '12/22/2026 1:00:00 PM', '0.752.0.7520001'),
  '',
].join('\r\n');

const target = (storeId: string) => ({ platform: 'windows', storeId }) as TrackTarget;

function provider(version: unknown, log: string | null) {
  const fetchFn = (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes('client-version')) return Response.json({ version });
    return log === null ? new Response('no', { status: 404 }) : new Response(log);
  }) as typeof fetch;
  return createRobloxPlayerProvider({ fetchFn, retries: 0, retryDelayMs: 0 });
}

describe('Roblox for Windows', () => {
  it('reads the log in California time, summer and winter', () => {
    expect(pacificToIso(Date.UTC(2026, 11, 18, 16, 16, 11))).toBe('2026-12-19T00:16:11.000Z');
    expect(pacificToIso(Date.UTC(2026, 6, 6, 0, 5, 0))).toBe('2026-07-06T07:05:00.000Z');
  });

  it('lists each player build once, up to the live one', () => {
    expect(robloxDeploys(LOG, '0.751.0.7511602').map((r) => [r.version, r.releaseDate])).toEqual([
      ['0.751.0.7511602', '2026-12-19T00:16:11.000Z'],
      ['0.751.0.7511594', '2026-12-17T22:34:49.000Z'],
      ['0.729.0.7290001', '2026-07-06T07:05:00.000Z'],
    ]);
  });

  it('reports the live version with its upload date', async () => {
    const snapshot = await provider('0.751.0.7511602', LOG)(target('roblox-player'));
    expect(snapshot).toMatchObject({
      name: 'Roblox',
      version: '0.751.0.7511602',
      releaseDate: '2026-12-19T00:16:11.000Z',
    });
  });

  it('still reports the version when the log is unavailable', async () => {
    const snapshot = await provider('0.751.0.7511602', null)(target('roblox-player'));
    expect(snapshot).toMatchObject({ version: '0.751.0.7511602', releaseDate: null, releases: [] });
  });

  it('fails on a missing version and on other listings', async () => {
    await expect(provider(undefined, LOG)(target('roblox-player'))).rejects.toThrow();
    await expect(provider('0.751.0.7511602', LOG)(target('roblox-studio'))).rejects.toThrow();
  });
});
