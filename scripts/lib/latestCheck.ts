import type { AppsFile, StatusFile } from '../../src/shared/types.ts';

export interface CheckedData {
  apps: AppsFile;
  status: StatusFile;
}

const timeOf = (iso: string | null) => (iso ? Date.parse(iso) || 0 : 0);

/**
 * A check that finds nothing new is published but not committed, so the
 * committed data can be older than the published site. Returns the committed
 * data with the published check times, or null when it is already the latest.
 * Everything else stays as committed.
 */
export function keepLatestCheck(saved: CheckedData, live: CheckedData): CheckedData | null {
  if (timeOf(live.status.lastRunAt) <= timeOf(saved.status.lastRunAt)) return null;
  const liveApps = new Map(live.apps.apps.map((app) => [app.id, app]));
  const apps = saved.apps.apps.map((app) => {
    const checkedAt = liveApps.get(app.id)?.lastCheckedAt ?? null;
    return timeOf(checkedAt) > timeOf(app.lastCheckedAt)
      ? { ...app, lastCheckedAt: checkedAt }
      : app;
  });
  return { apps: { ...saved.apps, apps }, status: live.status };
}
