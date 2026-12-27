import { mkdtempSync, readFileSync, rmSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CheckerConfig } from '../scripts/lib/config.ts';
import type * as Training from '../scripts/lib/forecastTraining.ts';
import { trainForecastModel } from '../scripts/lib/forecastTraining.ts';
import { runCheck } from '../scripts/lib/run.ts';
import type { RunOptions } from '../scripts/lib/run.ts';
import type { AppSnapshot, ProviderFetch } from '../scripts/lib/providers/types.ts';
import { FIRST_CHECKS } from '../src/shared/checks.ts';
import type { AppsFile, HistoryFile, Platform, StatusFile } from '../src/shared/types.ts';
import {
  validateAppsFile,
  validateForecastLogFile,
  validateForecastModelFile,
  validateHistoryFile,
  validateStatusFile,
} from '../src/shared/validate.ts';

vi.mock('../scripts/lib/forecastTraining.ts', async (original) => {
  const training = await original<typeof Training>();
  return { ...training, trainForecastModel: vi.fn(training.trainForecastModel) };
});

let dataDir: string;

beforeEach(() => {
  dataDir = mkdtempSync(join(tmpdir(), 'appwatch-test-'));
});

afterEach(() => {
  rmSync(dataDir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

const config: CheckerConfig = {
  targets: [
    { platform: 'apple', storeId: '100', country: 'us', language: 'en' },
    { platform: 'google', storeId: 'com.example', country: 'us', language: 'en' },
  ],
};

function snapshotFor(platform: Platform, version: string): AppSnapshot {
  const storeId = platform === 'apple' ? '100' : 'com.example';
  return {
    platform,
    storeId,
    name: platform === 'apple' ? 'Apple App' : 'Android App',
    developer: 'Dev',
    iconUrl: null,
    storeUrl: `https://example.com/${storeId}`,
    version,
    releaseDate: '2026-07-01T00:00:00.000Z',
    releaseNotes: `Notes for ${version}`,
    category: null,
    bundleId: null,
    price: null,
    contentRating: null,
    requiresOs: null,
    sizeBytes: null,
    rating: null,
    ratingCount: null,
    developerWebsite: null,
  };
}

function providerReturning(version: string): ProviderFetch {
  return async (target) => snapshotFor(target.platform, version);
}

function failingProvider(message: string): ProviderFetch {
  return async () => {
    throw new Error(message);
  };
}

function readData(): { apps: AppsFile; history: HistoryFile; status: StatusFile } {
  return {
    apps: JSON.parse(readFileSync(join(dataDir, 'apps.json'), 'utf8')) as AppsFile,
    history: JSON.parse(readFileSync(join(dataDir, 'history.json'), 'utf8')) as HistoryFile,
    status: JSON.parse(readFileSync(join(dataDir, 'status.json'), 'utf8')) as StatusFile,
  };
}

describe('runCheck', () => {
  it('writes valid data files on the first run', async () => {
    const result = await runCheck({
      config,
      providers: { apple: providerReturning('1.0'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
      now: () => new Date('2026-07-14T00:00:00.000Z'),
    });

    expect(result.changed).toBe(true);
    expect(result.okCount).toBe(2);
    const { apps, history, status } = readData();
    expect(validateAppsFile(apps)).toEqual([]);
    expect(validateHistoryFile(history)).toEqual([]);
    expect(validateStatusFile(status)).toEqual([]);
    expect(apps.apps).toHaveLength(2);
    expect(history.entries['apple:100']).toHaveLength(1);
    expect(status.totalApps).toBe(2);
    expect(status.updatesDetected).toBe(0);
    // The forecast learns from the history from the very first run.
    const model = JSON.parse(readFileSync(join(dataDir, 'forecast-model.json'), 'utf8'));
    const log = JSON.parse(readFileSync(join(dataDir, 'forecast-log.json'), 'utf8'));
    expect(validateForecastModelFile(model)).toEqual([]);
    expect(validateForecastLogFile(log)).toEqual([]);
    expect(model.trainedAt).toBe('2026-07-14T00:00:00.000Z');
  });

  it('stops instead of writing over a version history it cannot read', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    const historyFile = join(dataDir, 'history.json');
    const broken = JSON.stringify({ schemaVersion: 1, entries: { 'apple:100': [{ version: 5 }] } });
    writeFileSync(historyFile, broken);
    await expect(runCheck({ config, providers, dataDir })).rejects.toThrow('history.json');
    expect(readFileSync(historyFile, 'utf8')).toBe(broken);
    expect(existsSync(join(dataDir, 'apps.json'))).toBe(false);
  });

  it('does not rewrite app data when nothing meaningful changed', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    await runCheck({ config, providers, dataDir, delayMs: 0 });
    const before = statSync(join(dataDir, 'apps.json')).mtimeMs;
    const historyBefore = statSync(join(dataDir, 'history.json')).mtimeMs;

    const modelBefore = statSync(join(dataDir, 'forecast-model.json')).mtimeMs;

    const second = await runCheck({ config, providers, dataDir, delayMs: 0 });
    expect(second.changed).toBe(false);
    expect(statSync(join(dataDir, 'apps.json')).mtimeMs).toBe(before);
    expect(statSync(join(dataDir, 'history.json')).mtimeMs).toBe(historyBefore);
    expect(statSync(join(dataDir, 'forecast-model.json')).mtimeMs).toBe(modelBefore);
  });

  it('replaces a forecast model from an earlier version', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    await runCheck({ config, providers, dataDir, delayMs: 0 });
    const file = join(dataDir, 'forecast-model.json');
    writeFileSync(file, JSON.stringify({ schemaVersion: 1, params: {}, listings: {} }));
    const result = await runCheck({ config, providers, dataDir, delayMs: 0 });
    expect(result.changed).toBe(true);
    expect(validateForecastModelFile(JSON.parse(readFileSync(file, 'utf8')))).toEqual([]);
  });

  it('re-creates missing forecast files even when nothing else changed', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    await runCheck({ config, providers, dataDir, delayMs: 0 });
    rmSync(join(dataDir, 'forecast-model.json'));
    const second = await runCheck({ config, providers, dataDir, delayMs: 0 });
    expect(second.changed).toBe(true);
    expect(existsSync(join(dataDir, 'forecast-model.json'))).toBe(true);
  });

  it('always refreshes status.json so "last checked" stays accurate', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    await runCheck({
      config,
      providers,
      dataDir,
      delayMs: 0,
      now: () => new Date('2026-09-24T08:00:00.000Z'),
    });
    const second = await runCheck({
      config,
      providers,
      dataDir,
      delayMs: 0,
      now: () => new Date('2026-09-24T10:00:00.000Z'),
    });
    expect(second.changed).toBe(false);
    const { status } = readData();
    expect(status.lastRunAt).toBe('2026-09-24T10:00:00.000Z');
    expect(status.lastSuccessAt).toBe('2026-09-24T10:00:00.000Z');
    expect(validateStatusFile(status)).toEqual([]);
  });

  it('counts on from the checks before it, and keeps the count when that fails', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    const run = async (countChecks?: RunOptions['countChecks']) => {
      await runCheck({ config, providers, dataDir, countChecks });
      const { status } = readData();
      expect(validateStatusFile(status)).toEqual([]);
      return status.checks;
    };
    expect(await run()).toEqual(FIRST_CHECKS);
    const later = { runs: 480, seconds: 90_000, until: '2026-12-28T00:00:00Z' };
    const count = vi.fn(async () => later);
    expect(await run(count)).toEqual(later);
    expect(count).toHaveBeenCalledWith(FIRST_CHECKS);
    expect(await run(() => Promise.reject(new Error('GitHub is down')))).toEqual(later);
  });

  it('lets providers warm up in bulk before per-app checks', async () => {
    const prime = vi.fn(async () => {});
    const apple = Object.assign(providerReturning('1.0'), { prime });
    await runCheck({
      config,
      providers: { apple, google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });
    expect(prime).toHaveBeenCalledOnce();
    expect(prime).toHaveBeenCalledWith([config.targets[0]]);
  });

  it('reads the sources side by side, each one app at a time, and keeps the order', async () => {
    const targets = [
      { platform: 'google', storeId: 'com.a' },
      { platform: 'windows', storeId: 'winget:A.A' },
      { platform: 'google', storeId: 'com.b' },
      { platform: 'windows', storeId: 'steam:570' },
      { platform: 'windows', storeId: 'winget:B.B' },
    ].map((target) => ({ ...target, country: 'us', language: 'en' })) as CheckerConfig['targets'];
    const busy: Record<string, number> = {};
    let together = 0;
    const provider: ProviderFetch = async (target) => {
      const source = target.storeId.split(/[:.]/)[0]!;
      busy[source] = (busy[source] ?? 0) + 1;
      expect(busy[source]).toBe(1);
      together = Math.max(together, Object.values(busy).filter(Boolean).length);
      await new Promise((resolve) => setTimeout(resolve, source === 'com' ? 15 : 5));
      busy[source]--;
      return { ...snapshotFor(target.platform, '1.0'), storeId: target.storeId };
    };
    const result = await runCheck({
      config: { targets },
      providers: { google: provider, windows: provider },
      dataDir,
    });
    expect(together).toBe(3);
    expect(result.summaries.map(({ id }) => id)).toEqual(
      targets.map(({ platform, storeId }) => `${platform}:${storeId}`),
    );
    expect(result.okCount).toBe(5);
  });

  it('treats a failed bulk warm-up as non-fatal', async () => {
    const apple = Object.assign(providerReturning('1.0'), {
      prime: async () => {
        throw new Error('batch down');
      },
    });
    const log = vi.fn();
    const result = await runCheck({
      config,
      providers: { apple, google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
      log,
    });
    expect(result.okCount).toBe(2);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('bulk lookup failed'));
  });

  it('detects updates on later runs and appends history', async () => {
    await runCheck({
      config,
      providers: { apple: providerReturning('1.0'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });
    const result = await runCheck({
      config,
      providers: { apple: providerReturning('1.1'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });

    expect(result.changed).toBe(true);
    expect(result.updatesDetected).toBe(1);
    const { apps, history, status } = readData();
    const apple = apps.apps.find((a) => a.id === 'apple:100');
    expect(apple?.currentVersion).toBe('1.1');
    expect(apple?.previousVersion).toBe('1.0');
    expect(apple?.updateDetected).toBe(true);
    expect(history.entries['apple:100']?.map((h) => h.version)).toEqual(['1.1', '1.0']);
    expect(status.updatesDetected).toBe(1);
  });

  it('continues past one failing app and keeps its stored data', async () => {
    await runCheck({
      config,
      providers: { apple: providerReturning('1.0'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });
    const result = await runCheck({
      config,
      providers: { apple: failingProvider('HTTP 500'), google: providerReturning('5.1') },
      dataDir,
      delayMs: 0,
    });

    expect(result.okCount).toBe(1);
    expect(result.errorCount).toBe(1);
    const { apps, status } = readData();
    const apple = apps.apps.find((a) => a.id === 'apple:100');
    expect(apple?.checkStatus).toBe('error');
    expect(apple?.currentVersion).toBe('1.0'); // stale data preserved
    const google = apps.apps.find((a) => a.id === 'google:com.example');
    expect(google?.currentVersion).toBe('5.1');
    expect(status.errorCount).toBe(1);
  });

  it('doesn’t wait forever for a slow store, and begins with the rest of it next time', async () => {
    const targets = [
      { platform: 'google', storeId: 'com.a' },
      { platform: 'google', storeId: 'com.b' },
      { platform: 'google', storeId: 'com.c' },
      { platform: 'apple', storeId: '100' },
    ].map((target) => ({ ...target, country: 'us', language: 'en' })) as CheckerConfig['targets'];
    const asked: string[] = [];
    let [clock, takes] = [0, 2_000];
    vi.spyOn(Date, 'now').mockImplementation(() => clock);
    const provider: ProviderFetch = async (target) => {
      asked.push(target.storeId);
      clock += takes;
      return { ...snapshotFor(target.platform, '1.0'), storeId: target.storeId };
    };
    const check = (hour: number) =>
      runCheck({
        config: { targets },
        providers: { google: provider, apple: providerReturning('1.0') },
        dataDir,
        now: () => new Date(Date.UTC(2027, 5, 1, hour)),
      });
    await check(0);
    expect(asked).toEqual(['com.a', 'com.b', 'com.c']);

    // Every request runs into its time limit, a few times over.
    takes = 6 * 60_000;
    asked.length = 0;
    const late = await check(2);
    expect(asked).toEqual(['com.a', 'com.b']);
    expect(late.okCount).toBe(3);
    const waiting = late.apps.apps.find(({ id }) => id === 'google:com.c')!;
    expect(waiting).toMatchObject({ checkStatus: 'error', currentVersion: '1.0' });
    expect(waiting.lastCheckedAt).toBe('2027-06-01T00:00:00.000Z');

    asked.length = 0;
    await check(4);
    expect(asked).toEqual(['com.c', 'com.a']);
  });

  it('keeps unusable data of one app from everything else', async () => {
    const check = (apple: ProviderFetch, google: ProviderFetch) =>
      runCheck({ config, providers: { apple, google }, dataDir });
    await check(providerReturning('1.0'), providerReturning('5.0'));
    const broken: ProviderFetch = async ({ platform }) => ({
      ...snapshotFor(platform, '1.1'),
      releaseUrl: 'somewhere',
    });
    const result = await check(broken, providerReturning('5.1'));

    expect(result.summaries.map(({ outcome }) => outcome)).toEqual(['failed', 'updated']);
    const { apps, history } = readData();
    expect(validateAppsFile(apps)).toEqual([]);
    expect(validateHistoryFile(history)).toEqual([]);
    expect(apps.apps.map(({ currentVersion }) => currentVersion)).toEqual(['1.0', '5.1']);
    expect(history.entries['apple:100']).toHaveLength(1);
  });

  it('saves the updates when the forecast can’t learn from them', async () => {
    const providers = { apple: providerReturning('1.0'), google: providerReturning('5.0') };
    await runCheck({ config, providers, dataDir });
    const file = join(dataDir, 'forecast-model.json');
    const before = readFileSync(file, 'utf8');

    vi.mocked(trainForecastModel).mockImplementationOnce(() => {
      throw new Error('no idea');
    });
    const log = vi.fn();
    const updated = { ...providers, apple: providerReturning('1.1') };
    const result = await runCheck({ config, providers: updated, dataDir, log });
    expect(result.changed).toBe(true);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('no idea'));
    expect(readData().apps.apps[0]!.currentVersion).toBe('1.1');
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('handles a run where every provider fails without writing garbage', async () => {
    const result = await runCheck({
      config,
      providers: { apple: failingProvider('down'), google: failingProvider('down') },
      dataDir,
      delayMs: 0,
    });
    expect(result.okCount).toBe(0);
    expect(result.changed).toBe(true); // stubs recorded so failures are visible
    const { apps } = readData();
    expect(validateAppsFile(apps)).toEqual([]);
    expect(apps.apps.every((a) => a.checkStatus === 'error')).toBe(true);
  });

  it('drops apps that were removed from the configuration', async () => {
    await runCheck({
      config,
      providers: { apple: providerReturning('1.0'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });
    const smaller: CheckerConfig = { targets: [config.targets[0]!] };
    const result = await runCheck({
      config: smaller,
      providers: { apple: providerReturning('1.0'), google: providerReturning('5.0') },
      dataDir,
      delayMs: 0,
    });
    expect(result.changed).toBe(true);
    const { apps, history } = readData();
    expect(apps.apps.map((a) => a.id)).toEqual(['apple:100']);
    expect(history.entries['google:com.example']).toBeUndefined();
  });

  it('starts cleanly when no data files exist yet', async () => {
    expect(existsSync(join(dataDir, 'apps.json'))).toBe(false);
    const result = await runCheck({
      config: { targets: [config.targets[0]!] },
      providers: { apple: providerReturning('1.0'), google: failingProvider('unused') },
      dataDir,
      delayMs: 0,
    });
    expect(result.changed).toBe(true);
    expect(readData().apps.apps).toHaveLength(1);
  });
});
