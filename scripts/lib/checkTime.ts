/**
 * How long all checks have taken so far, from start to publishing. A check can't
 * know that about itself, so each one adds those that ended before it, with the
 * times that GitHub has for them.
 */

import type { ChecksSoFar } from '../../src/shared/types.ts';
import type { GitHubClient } from './github.ts';

interface Run {
  id: number;
  status: string;
  created_at: string;
}

interface Job {
  conclusion: string | null;
  started_at: string;
  completed_at: string;
}

const PAGE = 100;

export async function addChecks(
  before: ChecksSoFar,
  github: Pick<GitHubClient, 'api'>,
  /** Such as "/repos/o/r/actions". */
  actions: string,
): Promise<ChecksSoFar> {
  const runs: Run[] = [];
  const since = encodeURIComponent(`>${before.until}`);
  for (let page = 1; runs.length === (page - 1) * PAGE; page++) {
    const found = (await github.api(
      `${actions}/workflows/check-updates.yml/runs?created=${since}&per_page=${PAGE}&page=${page}`,
      'earlier checks',
    )) as { workflow_runs: Run[] };
    if (found.workflow_runs.length === 0) break;
    runs.push(...found.workflow_runs);
  }
  runs.sort((a, b) => a.created_at.localeCompare(b.created_at));

  const total = { ...before };
  for (const run of runs) {
    // This one, most likely. The next check counts it, and all that follow.
    if (run.status !== 'completed') break;
    const { jobs } = (await github.api(
      `${actions}/runs/${run.id}/jobs?per_page=${PAGE}`,
      'time of an earlier check',
    )) as { jobs: Job[] };
    for (const job of jobs) {
      if (job.conclusion === 'skipped') continue;
      const ms = Date.parse(job.completed_at) - Date.parse(job.started_at);
      if (ms > 0) total.seconds += Math.round(ms / 1000);
    }
    total.runs += 1;
    total.until = run.created_at;
  }
  return total;
}
