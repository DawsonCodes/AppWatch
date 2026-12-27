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
GitHub Pages              (static Vite + Preact frontend reads the JSON;
                           the build splits the history into small files)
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

Every app's history doubles as a record of how often it ships. For each listing AppWatch goes day by
day and asks: if nothing came before, how likely is an update on this day? What it looks at:

- **The gaps between its recent releases** (up to 30, the newest count the most), on two clocks: one
  counts calendar days, the other working days, where a weekend or a holiday hardly counts.
- **The weekdays it ships on.** Many apps never release at weekends, some always on a Tuesday. A
  listing with few releases borrows from others in the same store.
- **The time of day it ships at.** An app that always ships in the morning is not coming today anymore
  in the evening.
- **The time already waited.** If an app usually updates every 5 days and it has been 7, the next
  update is still ahead, and its days are likelier than they were.
- **Holidays.** Hardly anything ships from December 24 to 26, and little until January 2 and on the
  big US holidays.
- **Other platforms.** Some listings keep following another one of the same app: Windows a day after
  the Mac, for example. When that one is out, the next days get likelier.
- **Stores that show updates late.** Google Play rolls updates out in stages, so half of them show up
  there a day or more after their release date. "Nothing new" then doesn't mean nothing came out. When
  that is the likeliest, the forecast says "May be out already" instead of naming a day.

The expected days are the shortest stretch that holds at least a 2 in 3 chance, and the headline
names the likeliest of them. When they end more than about two weeks from now, it names the likeliest
day of the likeliest week, because one day can win by a hair in a week that isn't likely at all. When
no day stands out, it says "Any day now" if an update is likely in the next few days, or how long the
stretch lasts: "Within 12 days".

**It learns from its own record.** How much each of these counts is not hand-picked. On every checker
run that records something new, AppWatch replays every recorded release day by day, with only what
was known then, and sets about a dozen numbers so that the days that did bring an update got the
best possible chances (a logistic regression). All listings share those numbers, so an app with two
releases benefits from the thousands of others. It also saves a real forecast for every listing
before its next release and scores it by the day when the release lands. The learned settings are in
`public/data/forecast-model.json` and the forecast log in `public/data/forecast-log.json`.

**How good is it?** Played back over November and early December 2026, with only what the site could
know on each day: it named the exact day 42% of the time and was at most one day off 58% of the
time. On the days it gave a chance of about 70%, the update came 66% of the time.

Where it shows:

- **On the app page**, a Next update card: the likeliest day ("Around Tue, Dec 29 · in 5 days"), the
  expected days and their chance, what is different this time (a holiday, another platform that is
  ahead, a store that may not show it yet), and a chart with the chance for each day ahead.
  Point at a day, tap it or use the arrow keys to read its chance. When the expected days end more
  than about two weeks from now, there is a column per week or month instead. Below are the chance
  for the next 7 or 30 days, the usual gap and
  weekdays, and how the last forecasts turned out. "How this forecast works" opens the
  days-between-releases chart and the app's record.
- **Sort → Next update** (each card then says when, e.g. "Next: likely tomorrow · Windows", and with
  a platform filter only that platform's forecast counts), and an **Expected soon** row at the top
  of the Updates view, for up to eight apps with an update still to come within three weeks.

**Sort → Recently updated** and the **Updated this week** filter go by each app's release date (what
its card shows), not by when AppWatch noticed the update.

Forecasts start after two recorded releases. Developers don't publish schedules, so treat them as a
guide.

## How fresh is the data?

A few hours old at most, usually. Neither store pushes update events to third parties, and a GitHub
Pages site has no server to poll continuously, so "instant" detection is not honestly possible here.
What AppWatch does instead:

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

The checker runs **every two hours** (`17 */2 * * *`, UTC), whenever `apps.config.json` changes on
`main`, and on demand via **Actions → Check app updates → Run workflow**.

GitHub runs scheduled workflows on a best-effort basis: runs routinely start minutes to hours after
their cron time, and the top of the hour is the most congested (hence `:17`). The workflow therefore
never depends on starting at an exact clock time — whenever a run starts, it checks every tracked
app.

In practice GitHub has been starting the two-hourly runs every 4–11 hours (the site says "checked
several times a day", and only warns that data may be out of date after a full day without a check).
That's fine: a run takes a few minutes (including the redeploy), Actions minutes are free for
public repositories, and checking more often wouldn't make forecasts better anyway — they learn from
release dates, which every source reports, not from when AppWatch happened to notice. Splitting
stores into separate runs would only repeat the setup work. Lint, type checks and tests are run
before a change is merged (`npm run verify`), not on GitHub: a run only validates the data it
produces. The bottom of the page says how long all runs have taken together: each one adds the times
that GitHub has for the ones before it.

A single run checks every app. The sources (App Store, Google Play, winget, Homebrew, Steam and so
on) are read side by side, so the run takes about as long as the slowest one, and the log says how
long each took. Every source still gets one app at a time: App Store apps are resolved with one
batched lookup per 50 apps, and Google Play pages are fetched at least 1.5 seconds apart (tunable
with `APPWATCH_DELAY_MS`).

## Left to itself

AppWatch doesn't need anyone to keep going, and nothing in it ends with a year. The seasons, the year in
updates, the forecast and the © line all go by the date.

- **The schedule stays on.** GitHub turns scheduled workflows off after 60 days without activity in a
  repository. The checker commits new data several times a day, which counts.
- **A store that is down** only stops its own apps. They keep their last good data and are tried again
  at the next check. One that hangs gets ten minutes per check, and what is left comes first next time.
- **Unusable data** about one app, such as an impossible date, makes the check of that app fail and
  nothing else.
- **The forecast** is an extra: if learning from new updates ever fails, they are saved anyway, and the
  forecast stays as it was.
- **New data goes live** once it is valid. The tests of the code run when the code changes, not at every
  check.
- **There is room.** The history grows by about 5 MB a year, and GitHub takes files of up to 100 MB.
  Visitors only load the parts that they look at.

What does need someone, sooner or later: a store that changes how its pages or feeds look (its apps then
show "check failed"), and new versions of the GitHub Actions that the workflows use, for which
Dependabot opens a pull request. GitHub sends an email when a scheduled run fails.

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
  release date. The build also writes it in parts, in the same format, which is what the site loads:
  **`history/<app>.json`** has everything about one app on all its platforms (for its page), and
  **`updates.json`** every version with only the start of its notes (for the Updates view, a year in
  updates and sorting by next update). Those two are not in the repository.
- **`status.json`** — last run time, success/failure counts, updates detected. Rewritten on every
  run and deployed straight to the site; it is only committed alongside real app changes, so the git
  history stays meaningful.
- **`forecast-model.json`** — what the forecast learned: how much each clue counts, the weekdays, the
  usual gap and the delay of each source, which listings follow which, how each listing's last
  updates would have been forecast, and the live record. Re-trained whenever the history changes.
  Optional for the site (built-in defaults are used without it).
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
- **Apple storefront matters.** Version metadata can differ per country; the configured storefront
  (default `us`) is what gets tracked.
- **In-browser App Store discovery depends on CORS.** Apple's public lookup/search endpoint does not
  send cross-origin headers on every network/region. When a browser can't reach it, discovery
  degrades to external store-search links — it never proxies or fabricates results.
- **Ratings drift constantly.** Stored `rating`/`ratingCount` values refresh whenever a run commits
  for other reasons; pure rating drift alone is not worth a data commit, so those two fields can lag
  slightly.
