/**
 * Runs after a check in GitHub Actions: opens an issue when a store couldn't
 * be read for a few days, and closes it when it can be read again. If that
 * goes wrong, the run goes on, because the updates matter more.
 */

import { validateAppsFile } from '../src/shared/validate.ts';
import type { AppsFile } from '../src/shared/types.ts';
import { readJsonFile } from './lib/io.ts';
import { errorMessage } from './lib/net.ts';
import { warnAboutStores } from './lib/storeWarnings.ts';

const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_API_URL, GITHUB_SERVER_URL, GITHUB_RUN_ID } =
  process.env;

try {
  if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) throw new Error('This only works in GitHub Actions');
  const file = readJsonFile('public/data/apps.json');
  const [problem] = validateAppsFile(file);
  if (problem) throw new Error(problem);
  await warnAboutStores({
    apps: (file as AppsFile).apps,
    repository: GITHUB_REPOSITORY,
    token: GITHUB_TOKEN,
    apiUrl: GITHUB_API_URL,
    runUrl: `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`,
    log: console.log,
  });
} catch (error) {
  console.log(`::warning::Couldn't look after the store warnings: ${errorMessage(error)}`);
}
