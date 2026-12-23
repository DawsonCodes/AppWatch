/**
 * Roblox for Windows, from Roblox itself. (winget stopped following it at
 * 0.747 while Roblox moved on.) Two public, keyless files:
 *
 *  - the version endpoint every Roblox launcher asks which build to run;
 *  - the deploy log Roblox's build system appends to, which has when each
 *    build was uploaded.
 *
 * Builds are uploaded shortly before they go live, so ones newer than the
 * live version are left out until the endpoint names them.
 *
 * Per run: two requests.
 */

import { feedFor } from '../../../src/shared/feeds.ts';
import { compareVersions } from '../../../src/shared/version.ts';
import type { TrackTarget } from '../config.ts';
import { errorMessage, fetchJson, fetchText, withRetry } from '../net.ts';
import type { AppSnapshot, OfficialRelease, ProviderFetch } from './types.ts';
import { ProviderError } from './types.ts';

export const ROBLOX_PLAYER_FEED_ID = 'roblox-player';
const LIVE_VERSION = 'https://clientsettingscdn.roblox.com/v2/client-version/WindowsPlayer';
const DEPLOY_LOG = 'https://setup.rbxcdn.com/DeployHistory.txt';
/** Builds to keep: about two years of them. */
const MAX_RELEASES = 200;

const VERSION = /^\d+\.\d+\.\d+\.\d+$/;
/** "New WindowsPlayer version-… at 12/18/2026 4:16:11 PM, file version: 0, 751, 0, 7511602, …" */
const DEPLOY =
  /^New WindowsPlayer \S+ at (\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) (AM|PM), file version: (\d+), (\d+), (\d+), (\d+)/;

const pacific = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** The moment a clock in California showed this time (the log is in local time). */
export function pacificToIso(wallClockUtc: number): string {
  const shownAt = (instant: number): number => {
    const part: Record<string, number> = {};
    for (const { type, value } of pacific.formatToParts(instant)) part[type] = Number(value);
    return Date.UTC(part.year!, part.month! - 1, part.day!, part.hour!, part.minute!, part.second!);
  };
  // Shift by the zone's offset; the second pass settles daylight-saving edges.
  let instant = wallClockUtc;
  for (let pass = 0; pass < 2; pass++) instant += wallClockUtc - shownAt(instant);
  return new Date(instant).toISOString();
}

/** Each Windows build's first upload, newest first, up to the live version. */
export function robloxDeploys(log: string, live: string): OfficialRelease[] {
  const seen = new Map<string, string>();
  for (const line of log.split(/\r?\n/)) {
    const match = DEPLOY.exec(line);
    if (!match) continue;
    const [, month, day, year, hour, minute, second, half] = match;
    const version = match.slice(8, 12).join('.');
    if (seen.has(version) || compareVersions(version, live) > 0) continue;
    const hours = (Number(hour) % 12) + (half === 'PM' ? 12 : 0);
    seen.set(
      version,
      pacificToIso(
        Date.UTC(
          Number(year),
          Number(month) - 1,
          Number(day),
          hours,
          Number(minute),
          Number(second),
        ),
      ),
    );
  }
  return [...seen]
    .map(([version, releaseDate]) => ({ version, releaseDate, releaseNotes: null, url: null }))
    .sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate))
    .slice(0, MAX_RELEASES);
}

export interface RobloxPlayerProviderOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  log?: (message: string) => void;
}

export function createRobloxPlayerProvider(
  options: RobloxPlayerProviderOptions = {},
): ProviderFetch {
  const { fetchFn, timeoutMs = 25_000, retries = 2, retryDelayMs = 2000, log } = options;
  return async (target: TrackTarget): Promise<AppSnapshot> => {
    const feed = feedFor(target.storeId);
    if (feed?.id !== ROBLOX_PLAYER_FEED_ID || target.platform !== 'windows') {
      throw new ProviderError(`Unknown Roblox listing "${target.platform}:${target.storeId}"`);
    }
    const retry = { retries, baseDelayMs: retryDelayMs, log };
    const live = (await withRetry(() => fetchJson(LIVE_VERSION, { timeoutMs, fetchFn }), {
      ...retry,
      label: 'roblox:version',
    })) as { version?: unknown } | null;
    const version = typeof live?.version === 'string' ? live.version : '';
    if (!VERSION.test(version)) throw new ProviderError('Roblox gave no Windows version');

    let releases: OfficialRelease[] = [];
    try {
      releases = robloxDeploys(
        await withRetry(() => fetchText(DEPLOY_LOG, { timeoutMs, fetchFn }), {
          ...retry,
          label: 'roblox:deploys',
        }),
        version,
      );
    } catch (error) {
      log?.(`warning: Roblox's deploy log is unavailable (${errorMessage(error)})`);
    }
    return {
      platform: 'windows',
      storeId: feed.id,
      name: feed.product,
      developer: feed.developer,
      iconUrl: null,
      storeUrl: feed.productUrl,
      version,
      releaseDate: releases.find((release) => release.version === version)?.releaseDate ?? null,
      releaseNotes: null,
      category: 'Games',
      bundleId: null,
      price: 'Free',
      contentRating: null,
      requiresOs: null,
      sizeBytes: null,
      rating: null,
      ratingCount: null,
      developerWebsite: feed.productUrl,
      releases,
    };
  };
}
