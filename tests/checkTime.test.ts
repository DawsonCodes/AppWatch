import { describe, expect, it } from 'vitest';
import { addChecks } from '../scripts/lib/checkTime.ts';

const BEFORE = { runs: 10, seconds: 1000, until: '2026-12-26T00:00:00Z' };

/** A run that started at this hour of December 27, and how long each of its jobs took. */
interface Run {
  hour: number;
  status?: string;
  jobs?: { seconds: number; conclusion?: string }[];
}

function gitHub(runs: Run[]) {
  const asked: string[] = [];
  const startOf = ({ hour }: Run) => new Date(Date.UTC(2026, 11, 27, hour));
  // The newest first, like GitHub.
  const listed = runs
    .map((run, id) => ({
      id,
      status: run.status ?? 'completed',
      created_at: startOf(run).toISOString(),
    }))
    .reverse();
  const api = async (path: string): Promise<unknown> => {
    asked.push(path);
    const url = new URL(path, 'https://api.github.com');
    const job = /\/runs\/(\d+)\/jobs$/.exec(url.pathname);
    if (job) {
      const run = runs[Number(job[1])]!;
      return {
        jobs: (run.jobs ?? [{ seconds: 60 }]).map(({ seconds, conclusion = 'success' }) => ({
          conclusion,
          started_at: startOf(run).toISOString(),
          completed_at: new Date(+startOf(run) + seconds * 1000).toISOString(),
        })),
      };
    }
    const since = url.searchParams.get('created')!.slice(1);
    const page = Number(url.searchParams.get('page'));
    const found = listed.filter((run) => run.created_at > since);
    return { workflow_runs: found.slice((page - 1) * 100, page * 100) };
  };
  return { asked, api };
}

const count = (runs: Run[]) => addChecks(BEFORE, gitHub(runs), '/repos/o/r/actions');

describe('addChecks', () => {
  it('adds the time of all jobs of the checks since then', async () => {
    const jobs = [{ seconds: 200 }, { seconds: 40 }, { seconds: 500, conclusion: 'skipped' }];
    expect(await count([{ hour: 2, jobs }, { hour: 8 }])).toEqual({
      runs: 12,
      seconds: 1300,
      until: '2026-12-27T08:00:00.000Z',
    });
  });

  it('leaves the check that is running for the next one, and everything after it', async () => {
    const runs = [{ hour: 2 }, { hour: 4, status: 'in_progress' }, { hour: 5 }];
    expect(await count(runs)).toMatchObject({ runs: 11, until: '2026-12-27T02:00:00.000Z' });
  });

  it('changes nothing when there is nothing new', async () => {
    expect(await count([])).toEqual(BEFORE);
  });

  it('counts every check once, however many there are', async () => {
    const runs = Array.from({ length: 230 }, (_, index) => ({ hour: index }));
    const first = await count(runs);
    expect(first).toMatchObject({ runs: 240, seconds: 1000 + 230 * 60 });
    const github = gitHub(runs);
    expect(await addChecks(first, github, '/repos/o/r/actions')).toEqual(first);
    expect(github.asked).toHaveLength(1);
  });
});
