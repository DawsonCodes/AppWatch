/**
 * Orchestrates one full checker run: fetch every configured app, merge with
 * stored data, and write the generated files only when something meaningful
 * changed. One app failing never stops the rest of the run.
 */

import { join } from 'node:path';
import type {
  AppRecord,
  AppsFile,
  ForecastLogFile,
  HistoryFile,
  Platform,
  StatusFile,
  VersionHistoryEntry,
} from '../../src/shared/types.ts';
import { desktopSourceFor } from '../../src/shared/desktop.ts';
import { appId, PLATFORMS, SCHEMA_VERSION } from '../../src/shared/types.ts';
import {
  validateAppsFile,
  validateForecastLogFile,
  validateForecastModelFile,
  validateHistoryFile,
  validateStatusFile,
} from '../../src/shared/validate.ts';
import type { CheckerConfig, TrackTarget } from './config.ts';
import { recordForecasts, scoreForecasts, trainForecastModel } from './forecastTraining.ts';
import { readJsonFile, writeJsonFile } from './io.ts';
import { hasMeaningfulChange, mergeFailure, mergeSnapshot } from './merge.ts';
import type { MergeOutcome, MergeResult } from './merge.ts';
import { errorMessage, sleep } from './net.ts';
import type { ProviderFetch } from './providers/types.ts';

/** Learned forecast settings, re-trained whenever the history changes. */
export const FORECAST_MODEL_FILE = 'forecast-model.json';
/** Forecasts recorded before their release, and how they turned out. */
export const FORECAST_LOG_FILE = 'forecast-log.json';

export interface RunOptions {
  config: CheckerConfig;
  /** One provider per platform in use; a missing one fails its listings. */
  providers: Partial<Record<Platform, ProviderFetch>>;
  /** Directory holding apps.json / history.json / status.json. */
  dataDir: string;
  /**
   * Extra delay between apps of one source, in milliseconds. Providers already space their
   * own store requests, so this defaults to 0.
   */
  delayMs?: number;
  now?: () => Date;
  log?: (message: string) => void;
}

export interface AppRunSummary {
  id: string;
  name: string;
  platform: Platform;
  outcome: MergeOutcome;
  version: string | null;
  previousVersion: string | null;
  error: string | null;
}

export interface RunResult {
  /** True when files were (re)written and should be committed. */
  changed: boolean;
  apps: AppsFile;
  history: HistoryFile;
  status: StatusFile;
  summaries: AppRunSummary[];
  okCount: number;
  errorCount: number;
  updatesDetected: number;
}

interface CheckedApp extends MergeResult {
  id: string;
  target: TrackTarget;
}

/** Where a listing is read from: a store, a package catalog, Steam or a release feed. */
function sourceOf({ platform, storeId }: TrackTarget): string {
  return desktopSourceFor(platform, storeId)?.kind ?? platform;
}

function fallbackStoreUrl(target: TrackTarget): string {
  switch (target.platform) {
    case 'apple':
      return `https://apps.apple.com/${target.country}/app/id${target.storeId}`;
    case 'google':
      return `https://play.google.com/store/apps/details?id=${encodeURIComponent(target.storeId)}`;
    default: {
      const source = desktopSourceFor(target.platform, target.storeId);
      if (source?.kind === 'feed') return source.feed.productUrl;
      if (source?.kind === 'steam') return source.storeUrl;
      return source?.sourceUrl ?? 'https://github.com/DawsonCodes/AppWatch';
    }
  }
}

export async function runCheck(options: RunOptions): Promise<RunResult> {
  const {
    config,
    providers,
    dataDir,
    delayMs = 0,
    now = () => new Date(),
    log = () => {},
  } = options;
  const nowIso = now().toISOString();

  const appsPath = join(dataDir, 'apps.json');
  const historyPath = join(dataDir, 'history.json');
  const statusPath = join(dataDir, 'status.json');

  const previousAppsRaw = readJsonFile(appsPath);
  const previousHistoryRaw = readJsonFile(historyPath);
  const previousApps =
    previousAppsRaw && validateAppsFile(previousAppsRaw).length === 0
      ? (previousAppsRaw as AppsFile)
      : null;
  // Past releases can't be fetched again, so an unreadable history is never
  // written over: the run stops, and what is there stays as it is.
  const historyErrors = previousHistoryRaw ? validateHistoryFile(previousHistoryRaw) : [];
  if (historyErrors.length > 0) {
    throw new Error(`The existing history.json is invalid:\n  ${historyErrors.join('\n  ')}`);
  }
  const previousHistory = previousHistoryRaw as HistoryFile | null;
  if (previousAppsRaw && !previousApps) {
    log('warning: existing apps.json failed validation and will be regenerated');
  }

  const previousById = new Map<string, AppRecord>(
    (previousApps?.apps ?? []).map((app) => [app.id, app]),
  );

  // Let providers warm up in bulk first (e.g. one batched App Store lookup
  // for many apps). A failure here only means per-app requests are used.
  for (const platform of PLATFORMS) {
    const provider = providers[platform];
    const targets = config.targets.filter((target) => target.platform === platform);
    if (provider?.prime && targets.length > 0) {
      try {
        await provider.prime(targets);
      } catch (error) {
        log(`warning: ${platform} bulk lookup failed (${errorMessage(error)})`);
      }
    }
  }

  async function check(target: TrackTarget): Promise<CheckedApp> {
    const id = appId(target.platform, target.storeId);
    const previous = previousById.get(id);
    const prevHistory = previousHistory?.entries[id] ?? [];
    const provider = providers[target.platform];
    try {
      if (!provider) throw new Error(`No checker is configured for ${target.platform} listings`);
      const snapshot = await provider(target);
      const result = mergeSnapshot(previous, prevHistory, snapshot, nowIso);
      const { name, currentVersion } = result.record;
      log(`✓ ${id}: ${name} ${currentVersion ?? '(no version)'} [${result.outcome}]`);
      return { id, target, ...result };
    } catch (error) {
      const message = errorMessage(error);
      log(`✗ ${id}: ${message}`);
      const storeUrl = fallbackStoreUrl(target);
      const { platform, storeId } = target;
      const result = mergeFailure(
        previous,
        prevHistory,
        platform,
        storeId,
        storeUrl,
        message,
        nowIso,
      );
      return { id, target, ...result };
    }
  }

  // The sources are read side by side, so a slow one doesn't hold up the
  // rest. Each source still gets one app at a time.
  const queues = new Map<string, TrackTarget[]>();
  for (const target of config.targets) {
    const source = sourceOf(target);
    queues.set(source, [...(queues.get(source) ?? []), target]);
  }
  const checked = new Map<TrackTarget, CheckedApp>();
  await Promise.all(
    [...queues].map(async ([source, targets]) => {
      const started = Date.now();
      for (const [index, target] of targets.entries()) {
        if (index > 0 && delayMs > 0) await sleep(delayMs);
        checked.set(target, await check(target));
      }
      log(`${source}: ${targets.length} checked in ${Math.round((Date.now() - started) / 1000)}s`);
    }),
  );

  // Back in the order of the config, whichever source finished first.
  const results = config.targets.map((target) => checked.get(target)!);
  const records = results.map(({ record }) => record);
  const historyEntries: Record<string, VersionHistoryEntry[]> = {};
  for (const { id, history } of results) {
    if (history.length > 0) historyEntries[id] = history;
  }
  const summaries = results.map(({ id, target, record, outcome }): AppRunSummary => ({
    id,
    name: record.name,
    platform: target.platform,
    outcome,
    version: record.currentVersion,
    previousVersion: record.previousVersion,
    error: record.checkError,
  }));

  records.sort((a, b) => a.id.localeCompare(b.id));

  const okCount = summaries.filter((s) => s.outcome !== 'failed').length;
  const errorCount = summaries.length - okCount;
  const updatesDetected = summaries.filter((s) => s.outcome === 'updated').length;

  const apps: AppsFile = { schemaVersion: SCHEMA_VERSION, generatedAt: nowIso, apps: records };
  const history: HistoryFile = { schemaVersion: SCHEMA_VERSION, entries: historyEntries };
  const status: StatusFile = {
    schemaVersion: SCHEMA_VERSION,
    lastRunAt: nowIso,
    lastSuccessAt:
      okCount > 0
        ? nowIso
        : ((readJsonFile(statusPath) as StatusFile | null)?.lastSuccessAt ?? null),
    totalApps: records.length,
    okCount,
    errorCount,
    updatesDetected,
  };

  const changed = hasMeaningfulChange(previousApps, apps, previousHistory, history);

  for (const [label, value, validate] of [
    ['apps.json', apps, validateAppsFile],
    ['history.json', history, validateHistoryFile],
    ['status.json', status, validateStatusFile],
  ] as const) {
    const errors = validate(value);
    if (errors.length > 0) {
      throw new Error(`Generated ${label} failed validation:\n  ${errors.join('\n  ')}`);
    }
  }

  // status.json is always refreshed so the published "last checked" time is
  // accurate. The workflow only commits it together with meaningful changes.
  writeJsonFile(statusPath, status);
  if (changed) {
    writeJsonFile(appsPath, apps);
    writeJsonFile(historyPath, history);
    log('data files updated');
  } else {
    log('no meaningful app changes — apps.json and history.json left untouched');
  }

  // The release forecast learns from the history: whenever it changes (or
  // the learned files are missing), score the forecasts whose release has
  // landed, re-train, and record fresh forecasts to score later.
  const modelPath = join(dataDir, FORECAST_MODEL_FILE);
  const forecastLogPath = join(dataDir, FORECAST_LOG_FILE);
  const modelRaw = readJsonFile(modelPath);
  const logRaw = readJsonFile(forecastLogPath);
  const modelMissing = !modelRaw || validateForecastModelFile(modelRaw).length > 0;
  if (changed || modelMissing) {
    const previousLog =
      logRaw && validateForecastLogFile(logRaw).length === 0 ? (logRaw as ForecastLogFile) : null;
    const scoredLog = scoreForecasts(previousLog, history.entries);
    const model = trainForecastModel(history.entries, scoredLog, {
      trainedAt: nowIso,
      apps: config.apps,
    });
    const forecastLog = recordForecasts(scoredLog, history.entries, model, now());
    for (const [label, value, validate] of [
      [FORECAST_MODEL_FILE, model, validateForecastModelFile],
      [FORECAST_LOG_FILE, forecastLog, validateForecastLogFile],
    ] as const) {
      const errors = validate(value);
      if (errors.length > 0) {
        throw new Error(`Generated ${label} failed validation:\n  ${errors.join('\n  ')}`);
      }
    }
    writeJsonFile(modelPath, model);
    writeJsonFile(forecastLogPath, forecastLog);
    const { replay, live } = model;
    log(
      `forecast re-trained: ${replay.hits}/${replay.forecasts} replayed releases in the window, ` +
        `median error ${replay.medianErrorDays} days` +
        (live ? `; live ${live.hits}/${live.forecasts}` : ''),
    );
  }

  return {
    changed: changed || modelMissing,
    apps,
    history,
    status,
    summaries,
    okCount,
    errorCount,
    updatesDetected,
  };
}
