/** Loads and validates the generated JSON data for the dashboard. */

import type { AppsFile, ForecastModelFile, HistoryFile, StatusFile } from '../shared/types.ts';
import {
  validateAppsFile,
  validateForecastModelFile,
  validateHistoryFile,
  validateStatusFile,
} from '../shared/validate.ts';
import { dataUrl } from './urls.ts';

export class DataLoadError extends Error {}

async function fetchJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  let response: Response;
  try {
    // GitHub Pages serves JSON with a 10-minute max-age. `no-cache` makes the
    // browser revalidate every time (a cheap 304 when nothing changed), so a
    // freshly deployed check is never hidden behind a stale HTTP cache.
    response = await fetchFn(url, { cache: 'no-cache', headers: { accept: 'application/json' } });
  } catch {
    throw new DataLoadError('Network request failed. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new DataLoadError(`The server responded with HTTP ${response.status}.`);
  }
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new DataLoadError('Received malformed JSON data.');
  }
}

export interface DashboardData {
  apps: AppsFile;
  /** Null when status.json failed to load or validate; the dashboard degrades gracefully. */
  status: StatusFile | null;
}

export async function loadDashboardData(fetchFn: typeof fetch = fetch): Promise<DashboardData> {
  const [appsResult, statusResult] = await Promise.allSettled([
    fetchJson(dataUrl('apps.json'), fetchFn),
    fetchJson(dataUrl('status.json'), fetchFn),
  ]);

  if (appsResult.status === 'rejected') {
    throw appsResult.reason instanceof DataLoadError
      ? appsResult.reason
      : new DataLoadError('Could not load app data.');
  }
  const appErrors = validateAppsFile(appsResult.value);
  if (appErrors.length > 0) {
    throw new DataLoadError('App data failed validation and cannot be displayed safely.');
  }

  let status: StatusFile | null = null;
  if (statusResult.status === 'fulfilled' && validateStatusFile(statusResult.value).length === 0) {
    status = statusResult.value as StatusFile;
  }

  return { apps: appsResult.value as AppsFile, status };
}

/** One of the files with version history (see historyFiles.ts). */
export async function loadHistory(
  name: string,
  fetchFn: typeof fetch = fetch,
): Promise<HistoryFile> {
  const raw = await fetchJson(dataUrl(name), fetchFn);
  if (validateHistoryFile(raw).length > 0) {
    throw new DataLoadError('Version history data failed validation.');
  }
  return raw as HistoryFile;
}

/**
 * The learned forecast settings. Optional: when missing or invalid, the
 * built-in defaults are used, so this never fails.
 */
export async function loadForecastModel(
  fetchFn: typeof fetch = fetch,
): Promise<ForecastModelFile | null> {
  try {
    const raw = await fetchJson(dataUrl('forecast-model.json'), fetchFn);
    return validateForecastModelFile(raw).length === 0 ? (raw as ForecastModelFile) : null;
  } catch {
    return null;
  }
}

/**
 * Hours after which the dashboard flags the data as possibly stale. Checks
 * are scheduled every 2 hours, but GitHub starts scheduled runs when it has
 * capacity: in practice every 4 to 11 hours. A full day without a completed
 * check means something is genuinely wrong.
 */
export const STALE_AFTER_HOURS = 24;

export function isDataStale(status: StatusFile | null, now: Date = new Date()): boolean {
  if (!status?.lastRunAt) return false;
  const last = Date.parse(status.lastRunAt);
  if (Number.isNaN(last)) return false;
  return now.getTime() - last > STALE_AFTER_HOURS * 3600 * 1000;
}
