import { describe, expect, it } from 'vitest';
import { keepLatestCheck } from '../scripts/lib/latestCheck.ts';
import type { CheckedData } from '../scripts/lib/latestCheck.ts';

const EARLIER = '2026-12-24T00:00:00.000Z';
const LATER = '2026-12-24T06:00:00.000Z';

const data = (checkedAt: string, versions: Record<string, string>) =>
  ({
    apps: {
      schemaVersion: 1,
      apps: Object.entries(versions).map(([id, currentVersion]) => ({
        id,
        currentVersion,
        lastCheckedAt: checkedAt,
      })),
    },
    status: { schemaVersion: 1, lastRunAt: checkedAt, okCount: Object.keys(versions).length },
  }) as unknown as CheckedData;

describe('keepLatestCheck', () => {
  it('takes only the check times from a site that was checked later', () => {
    const saved = data(EARLIER, { a: '2.0', added: '1.0' });
    const latest = keepLatestCheck(saved, data(LATER, { a: '1.0', removed: '1.0' }))!;
    expect(latest.status.lastRunAt).toBe(LATER);
    expect(latest.apps.apps).toMatchObject([
      { id: 'a', currentVersion: '2.0', lastCheckedAt: LATER },
      { id: 'added', currentVersion: '1.0', lastCheckedAt: EARLIER },
    ]);
    expect(latest.apps.apps).toHaveLength(2);
  });

  it('leaves committed data alone when it is as new or newer', () => {
    expect(keepLatestCheck(data(LATER, { a: '1' }), data(EARLIER, { a: '1' }))).toBeNull();
    expect(keepLatestCheck(data(LATER, { a: '1' }), data(LATER, { a: '1' }))).toBeNull();
  });
});
