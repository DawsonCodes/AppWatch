# Deployment

How the site gets onto GitHub Pages.

The site deploys automatically; one-time repository setup:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Settings → Actions → General → Workflow permissions: Read and write permissions** (the checker
   commits data with the built-in `GITHUB_TOKEN`; no personal tokens or secrets are used).

Workflows:

- **`deploy.yml`** — validates the data, builds and deploys on every push to `main` (also manually
  via _Run workflow_). Tests don't run on GitHub: run `npm run verify` before merging. The Vite
  `base` is `/AppWatch/`, so the site works correctly at `https://dawsoncodes.github.io/AppWatch/`.
  Merging a change doesn't check any app again, unless it changes `apps.config.json`, and the site
  keeps the time of its latest check.
- **`check-updates.yml`** — runs on a [schedule](how-it-works.md#check-schedule), when
  `apps.config.json` changes on `main`, and on demand. It commits
  `chore(data): update tracked app metadata` only when app data actually changed, then deploys the
  site after every successful run (handing the freshly generated data, including `status.json`, to
  the deploy job as an artifact). Commits made with `GITHUB_TOKEN` cannot re-trigger workflows, so
  the checker → deploy chain is loop-safe by construction.

## When a store can't be read

A store that changes something can stop the checker from reading it. The site keeps the last versions it
knows, so that is easy to miss. That's why every check ends with a look at the stores
(`scripts/warn-about-stores.ts`):

- When more than half of a store's listings couldn't be read for **3 days**, GitHub opens an issue. It says
  which store it is, since when, and with which errors, and it is assigned to the owner of the repository.
- Once the store can be read again, the issue gets a comment and closes by itself.
- There is one issue per store and outage. Closing it earlier means "I know": there is no new one until
  the store has worked again in between.

Single listings that fail don't count, because those are usually gone from their store. When every check
fails, the run itself fails, and GitHub sends its usual mail about that.

## Troubleshooting

| Symptom                                        | Likely cause / fix                                                                                                                         |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Newly added apps don't appear yet              | They show up a few minutes after the change is on `main` — see how **Actions → Check app updates** is doing.                               |
| An app is listed under "Couldn't resolve"      | The configured ID or package doesn't resolve (typo, or the listing was removed from the US store). Fix or remove it in `apps.config.json`. |
| Site loads but shows "No app data yet"         | The checker hasn't run since setup — run **Actions → Check app updates** manually.                                                         |
| Checker fails with "Every check failed"        | Runner couldn't reach the stores (outage or rate limiting) — rerun later; nothing was overwritten.                                         |
| One app shows "Check failed"                   | Usually a temporary store error, a removed listing, or a Play page-format change. The card keeps the last good data.                       |
| An issue says that a store can't be read       | The store changed its page or feed, or blocks the runner. The errors in the issue say which; fix its file in `scripts/lib/providers`.      |
| Deploy succeeds but assets 404                 | The site must be served from `/AppWatch/` — don't change `base` in `vite.config.ts` unless the repo name changes.                          |
| `npm run check:updates` locally returns errors | Some networks/proxies block store endpoints; the GitHub Actions runner is the reference environment.                                       |
