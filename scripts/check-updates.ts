/**
 * AppWatch update checker CLI.
 *
 * Reads apps.config.json, queries the App Store and Google Play for each
 * tracked app (and winget, the Microsoft Store, Homebrew, Steam or a release
 * feed for Windows and Mac software), and refreshes public/data/*.json when anything meaningful
 * changed. Designed to run in GitHub Actions on a schedule, but works locally:
 *
 *   npm run check:updates
 *
 * Environment variables:
 *   APPWATCH_DELAY_MS  minimum spacing between Google Play requests (default 1500).
 *                      App Store apps are resolved with a few batched lookups.
 *   GITHUB_TOKEN       optional; raises the GitHub API limit used to read the
 *                      winget and Homebrew catalogs (set automatically in Actions).
 *   GITHUB_REPOSITORY  set by Actions; where to look up how long the checks have taken.
 *
 * Exit codes: 0 = success (even with some per-app failures),
 *             1 = configuration error or every single check failed.
 */

import { appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addChecks } from './lib/checkTime.ts';
import { parseConfig, ConfigError } from './lib/config.ts';
import { readJsonFile } from './lib/io.ts';
import { createAppleProvider } from './lib/providers/apple.ts';
import { createGooglePlayProvider } from './lib/providers/googleplay.ts';
import { createGitHubClient } from './lib/github.ts';
import { createDesktopRouter } from './lib/providers/desktop.ts';
import { createHomebrewProvider } from './lib/providers/homebrew.ts';
import { createMicrosoftStoreProvider } from './lib/providers/msstore.ts';
import { createMinecraftProvider } from './lib/providers/minecraft.ts';
import { createQGroundControlProvider } from './lib/providers/qgroundcontrol.ts';
import { createRespondusProvider } from './lib/providers/respondus.ts';
import { createRobloxPlayerProvider } from './lib/providers/robloxPlayer.ts';
import { createRobloxStudioProvider } from './lib/providers/robloxStudio.ts';
import { createSteamProvider } from './lib/providers/steam.ts';
import { createWingetProvider } from './lib/providers/winget.ts';
import { runCheck } from './lib/run.ts';
import type { AppRunSummary, RunResult } from './lib/run.ts';
import type { Platform } from '../src/shared/types.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const PLATFORM_LABELS: Record<Platform, string> = {
  apple: 'App Store',
  google: 'Google Play',
  windows: 'Windows',
  mac: 'Mac',
};
const log = (message: string) => console.log(message);

function outcomeLabel(summary: AppRunSummary): string {
  switch (summary.outcome) {
    case 'new':
      return 'first snapshot';
    case 'updated':
      return summary.version
        ? `update detected (${summary.previousVersion ?? '?'} → ${summary.version})`
        : 'update detected (new store release date)';
    case 'unchanged':
      return 'up to date';
    case 'failed':
      return `check failed: ${summary.error ?? 'unknown error'}`;
  }
}

/** Emit outputs and a Markdown summary when running inside GitHub Actions. */
function reportToGitHub(result: RunResult): void {
  const { GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env;
  if (GITHUB_OUTPUT) {
    appendFileSync(GITHUB_OUTPUT, `changed=${result.changed}\n`);
    appendFileSync(GITHUB_OUTPUT, `updates=${result.updatesDetected}\n`);
  }
  if (GITHUB_STEP_SUMMARY) {
    const rows = result.summaries
      .map(
        (s) =>
          `| ${s.name} | ${PLATFORM_LABELS[s.platform]} | ${
            s.version ?? '—'
          } | ${outcomeLabel(s)} |`,
      )
      .join('\n');
    appendFileSync(
      GITHUB_STEP_SUMMARY,
      `## AppWatch check\n\n` +
        `**${result.okCount}/${result.summaries.length}** checks succeeded, ` +
        `**${result.updatesDetected}** update(s) detected, ` +
        `data ${result.changed ? 'changed' : 'unchanged'}.\n\n` +
        `| App | Store | Version | Result |\n|---|---|---|---|\n${rows}\n`,
    );
  }
}

async function main(): Promise<void> {
  const configPath = join(root, 'apps.config.json');
  const rawConfig = readJsonFile(configPath);
  if (rawConfig === null) {
    throw new ConfigError(`Missing or unreadable config file: ${configPath}`);
  }
  const config = parseConfig(rawConfig);
  log(`Tracking ${config.targets.length} app(s)`);

  const configuredDelay = Number(process.env.APPWATCH_DELAY_MS ?? 1500);
  const playIntervalMs = Number.isFinite(configuredDelay) ? configuredDelay : 1500;
  const github = createGitHubClient({ token: process.env.GITHUB_TOKEN || undefined, log });
  // One Steam reader for Windows, Mac and Steam itself, so each game is read once.
  const steam = createSteamProvider({ log });
  // Release feeds by id (src/shared/feeds.ts).
  const feeds = {
    'respondus-lockdown-browser': createRespondusProvider({ log }),
    'roblox-player': createRobloxPlayerProvider({ log }),
    'roblox-studio': createRobloxStudioProvider({ github }),
    'minecraft-java': createMinecraftProvider({ log }),
    'steam-client': steam,
    qgroundcontrol: createQGroundControlProvider({ github }),
  };
  const repository = process.env.GITHUB_REPOSITORY;
  const result = await runCheck({
    config,
    countChecks: repository
      ? (before) => addChecks(before, github, `/repos/${repository}/actions`)
      : undefined,
    providers: {
      apple: createAppleProvider({ log }),
      google: createGooglePlayProvider({ log, minIntervalMs: playIntervalMs }),
      // Desktop versions come from winget, the Microsoft Store, Homebrew,
      // Steam or a release feed
      // (src/shared/desktop.ts).
      windows: createDesktopRouter({
        winget: createWingetProvider({ github, log }),
        msstore: createMicrosoftStoreProvider({ log }),
        steam,
        feeds,
      }),
      mac: createDesktopRouter({
        homebrew: createHomebrewProvider({ github, log }),
        steam,
        feeds,
      }),
    },
    dataDir: join(root, 'public', 'data'),
    log,
  });

  log('');
  for (const summary of result.summaries) {
    log(`- ${summary.name} [${summary.platform}]: ${outcomeLabel(summary)}`);
  }
  log('');
  log(
    `Done: ${result.okCount} ok, ${result.errorCount} failed, ` +
      `${result.updatesDetected} update(s) detected, data ${result.changed ? 'CHANGED' : 'unchanged'}.`,
  );
  reportToGitHub(result);

  if (result.summaries.length > 0 && result.okCount === 0) {
    throw new Error('Every check failed — aborting so the failure is visible in CI.');
  }
}

main().catch((error) => {
  console.error(error instanceof ConfigError ? `Configuration error: ${error.message}` : error);
  process.exitCode = 1;
});
