/**
 * Runs before a code change is published, so that the site keeps the time of
 * its latest check instead of going back to the last committed one. No app is
 * checked again. If the site can't be read, the committed data is used.
 */

import { validateAppsFile, validateStatusFile } from '../src/shared/validate.ts';
import { readJsonFile, writeJsonFile } from './lib/io.ts';
import { keepLatestCheck } from './lib/latestCheck.ts';
import type { CheckedData } from './lib/latestCheck.ts';
import { USER_AGENT } from './lib/net.ts';

const SITE = 'https://dawsoncodes.github.io/AppWatch/data/';
const APPS = 'public/data/apps.json';
const STATUS = 'public/data/status.json';

function checked(apps: unknown, status: unknown): CheckedData {
  const problems = [...validateAppsFile(apps), ...validateStatusFile(status)];
  if (problems.length > 0) throw new Error(problems[0]);
  return { apps, status } as CheckedData;
}

async function published(file: string): Promise<unknown> {
  const response = await fetch(`${SITE}${file}?t=${Date.now()}`, {
    headers: { 'user-agent': USER_AGENT },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return response.json();
}

try {
  const live = checked(await published('apps.json'), await published('status.json'));
  const latest = keepLatestCheck(checked(readJsonFile(APPS), readJsonFile(STATUS)), live);
  if (latest) {
    writeJsonFile(APPS, latest.apps);
    writeJsonFile(STATUS, latest.status);
  }
  console.log(
    latest
      ? `Kept the site's latest check, from ${latest.status.lastRunAt}.`
      : 'The committed data is already the latest check.',
  );
} catch (error) {
  console.log(`Using the committed data: ${error instanceof Error ? error.message : error}`);
}
