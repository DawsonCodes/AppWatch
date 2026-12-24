# How it works

```
apps.config.json          (human-edited: which apps to track)
        │
        ▼
GitHub Actions (scheduled)   ─►  scripts/check-updates.ts
        │                        └─ one provider per source (docs/data-sources.md)
        ▼
public/data/*.json        (generated, version-controlled)
  apps.json            normalized app records
  history.json         version history per app
  status.json          checker run summary
  forecast-model.json  learned forecast settings (re-trained on each change)
  forecast-log.json    forecasts recorded before each release, then scored
        │
        ▼
GitHub Pages              (static Vite + Preact frontend reads the JSON)
```

There is **no server, no database, no accounts and no API keys**. The data lives in git, the checker
runs on a schedule in GitHub Actions, and the site is plain static hosting. A checker run only
commits (and redeploys) when something meaningful changed — timestamp-only churn is ignored.

## Detecting updates

When the checker sees a version different from the stored one it:

1. moves the old version to `previousVersion`,
2. records the new version, its release date and the release notes available at detection time,
3. prepends a history entry (duplicates by version are rejected),
4. stamps `lastUpdatedAt` so the UI can badge the app as recently updated.

Some Google Play listings publish no single version ("Varies with device"). For those, a **newer
store release date** counts as an update: the history entry is recorded with `version: null` and
keyed by its release date, so these apps get update badges, timeline entries and release notes too.
Only a forward move of the date counts, and nothing is invented when the store gives no date.

History is never fabricated: each app's history starts from the first successful snapshot and grows
as real updates are detected. Failed checks keep the last good data and surface a per-app error
instead.

## Forecasting the next update

Every app's history doubles as a record of how often it ships. For each listing AppWatch forecasts
when the next update will land:

- The gaps between its recent releases (up to the last 24) form a smooth distribution of "days until
  the next one". Gaps are compared on a log scale, so one long pause doesn't skew things, and recent
  gaps count more, so a change of rhythm is picked up.
- The forecast leans toward the weekdays the app usually ships on (many apps never release at
  weekends; some always ship on a Tuesday).
- It counts the time already waited. If an app usually updates every 5 days and it has been 7, the
  next update is still ahead; the forecast moves forward instead of showing a window that has
  already passed.
- The expected window is the shortest stretch of days holding a 2 in 3 chance of the next release;
  the expected day is its midpoint by probability.

**It learns from its own record.** Nothing above is hand-tuned. On every checker run that records
something new, AppWatch replays each listing's past ("what would we have forecast right after each
release?"), picks the settings that forecast best (how fast old gaps fade, how smooth the
distribution is, how much weekdays matter), lets a listing with enough history use its own settings
when they clearly suit it better, and sizes the windows so the stated 2 in 3 chance really holds. It
also logs a real forecast for every listing before its next release and scores it when the release
lands; if real results drift from the stated chance, the windows are adjusted. More history means
better-chosen settings, so the forecasts sharpen over time. The learned settings are in
`public/data/forecast-model.json` and the forecast log in `public/data/forecast-log.json`.

Where it shows:

- **On the app page** — a Next update card: the expected day ("Around Wed, Nov 4 · in 2 days"), the
  window and its chance, a small chart of how likely each day ahead is (with the last update, today
  and the expected day marked), the usual gap, the usual release weekday and how past forecasts did
  for that app. "How this forecast works" opens the days-between-releases chart and the app's
  replayed and live record.
- **Sort → Next update** (each card then says when, e.g. "Next: likely tomorrow · Windows", and with
  a platform filter only that platform's forecast counts), and an **Expected soon** row at the top
  of the Updates view.

**Sort → Recently updated** and the **Updated this week** filter go by each app's release date (what
its card shows), not by when AppWatch noticed the update.

Apps with fewer than four recorded releases say there isn't enough history yet. Developers don't
publish schedules, so treat forecasts as a guide.

## How fresh is the data?

No — and AppWatch won't pretend otherwise. Neither store pushes update events to third parties, and
a GitHub Pages site has no server to poll continuously, so "instant" universal detection is not
honestly possible with this architecture. What AppWatch does instead:

- The checker runs several times a day ([schedule](#check-schedule)) and redeploys the site after
  every run, so the published "last checked" time is always real.
- While the page is open, it revalidates the site's **own** tiny `status.json` every 5 minutes and
  whenever the tab regains focus (visible tabs only). When a newer run has been deployed, the new
  data is applied in place automatically — no page reload; filters, scroll position and the open
  page are kept.
- Every data request revalidates with the server (`cache: no-cache`), so GitHub Pages' 10-minute
  HTTP cache can never hide a fresh deploy.
- Your browser never queries the App Store or Google Play for tracked data; only
  [searching for apps that aren't tracked](features.md#finding-apps-that-arent-tracked) contacts
  Apple's public API.

## Check schedule

The checker runs **every two hours** (`17 */2 * * *`, UTC) and on demand via **Actions → Check app
updates → Run workflow**.

GitHub runs scheduled workflows on a best-effort basis: runs routinely start minutes to hours after
their cron time, and the top of the hour is the most congested (hence `:17`). The workflow therefore
never depends on starting at an exact clock time — whenever a run starts, it checks every tracked
app.

In practice GitHub has been starting the two-hourly runs every 4–11 hours (the site says "checked
several times a day", and only warns that data may be out of date after a full day without a check).
That's fine: a run takes about five minutes (including the redeploy), Actions minutes are free for
public repositories, and checking more often wouldn't make forecasts better anyway — they learn from
release dates, which every source reports, not from when AppWatch happened to notice. Splitting
stores into separate runs would only repeat the setup work. Lint, type checks and tests run in CI on
every pull request, so the scheduled check skips them and only validates the data it produces.

A single run checks every app in a few minutes and stays polite to the stores: App Store apps are
resolved with one batched lookup per 50 apps, and Google Play pages are fetched one at a time at
least 1.5 seconds apart (tunable with `APPWATCH_DELAY_MS`).

## Data files

The checker writes these files into `public/data/` (do not edit by hand):

- **`apps.json`** — one normalized record per app (`id`, `platform`, `storeId`, `name`, `developer`,
  `iconUrl`, `storeUrl`, `currentVersion`, `previousVersion`, `releaseDate`, `releaseNotes`,
  `category`, `bundleId`, `firstTrackedAt`, `lastCheckedAt`, `lastUpdatedAt`, `checkStatus`,
  `checkError`, `updateDetected`, plus extended metadata where the store exposes it: `price`,
  `contentRating`, `requiresOs`, `sizeBytes`, `rating`, `ratingCount`, `developerWebsite`, and for
  desktop listings `releaseUrl`, the official release notes page or announcement). `platform` is
  `apple`, `google`, `windows` or `mac`; desktop listings use `winget:<id>`, `msstore:<id>`,
  `homebrew:<cask>`, `steam:<id>` or a release feed id as `storeId`. Fields a store doesn't provide
  are `null`, never faked, and files generated before these fields existed remain valid — the
  extended fields are optional in the schema.
- **`history.json`** — version history per app id, newest first; one entry per version with release
  date, notes and the detection timestamp (plus `url`, the official announcement, for desktop
  releases). For listings that publish no version, entries have `version: null` and are unique by
  release date.
- **`status.json`** — last run time, success/failure counts, updates detected. Rewritten on every
  run and deployed straight to the site; it is only committed alongside real app changes, so the git
  history stays meaningful.
- **`forecast-model.json`** — the learned forecast settings: shared settings, per-listing settings
  where they clearly forecast better, window sizes by time already waited, the replayed accuracy and
  the live record. Re-trained whenever the history changes. Optional for the site (built-in defaults
  are used without it).
- **`forecast-log.json`** — one open forecast per listing (made before its next release) and its
  latest scored forecasts (hit or miss, days off).

## Known limitations

- **Google Play metadata is scraped.** Google offers no public metadata API, so the Play provider
  parses the public store pages via `google-play-scraper`. Google changes that page structure
  occasionally; when it breaks, affected apps show a "check failed" badge with their last good data
  until the provider (an isolated module: `scripts/lib/providers/googleplay.ts`) or the upstream
  package is updated. Some Play listings also report no concrete version ("Varies with device") —
  AppWatch stores `null` rather than a fake version.
- **Desktop versions follow their package catalogs.** winget and Homebrew are community-maintained
  with automated bots; new versions usually appear within hours (Homebrew) to a day or two (winget).
  A package whose maintainers stop updating it would go stale, so desktop sources are chosen per
  app, and the app page always says which catalog a version came from.
- **Desktop feeds follow the vendor's announcements.** LockDown Browser versions come from Respondus
  posts titled "LockDown Browser for Windows/Mac, version …". If Respondus changes how it titles or
  files those posts, the Windows/Mac listings show a "check failed" badge with their last good data
  until the provider (`scripts/lib/providers/respondus.ts`) is adjusted. A release Respondus later
  withdraws still appears, because its announcement stays published.
- **Release notes reflect detection time.** Stores overwrite notes in place; history entries keep
  the notes as they were when each version was first seen.
- **Freshness is bounded by the schedule.** A store update appears on the site after the next check,
  which can be a few hours later, not instantly — neither store offers a push feed a static site
  could subscribe to.
- **Push-triggered deploys use the last committed status.** A code change merged to `main` redeploys
  with the most recently _committed_ `status.json`, so "last checked" can read slightly older until
  the next scheduled run.
- **Apple storefront matters.** Version metadata can differ per country; the configured storefront
  (default `us`) is what gets tracked.
- **In-browser App Store discovery depends on CORS.** Apple's public lookup/search endpoint does not
  send cross-origin headers on every network/region. When a browser can't reach it, discovery
  degrades to external store-search links — it never proxies or fabricates results.
- **Ratings drift constantly.** Stored `rating`/`ratingCount` values refresh whenever a run commits
  for other reasons; pure rating drift alone is not worth a data commit, so those two fields can lag
  slightly.
