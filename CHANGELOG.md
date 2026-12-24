# Changelog

All notable changes to AppWatch are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Winter: snow falls behind the page in all three themes, from December 1 to
  midnight on February 1 in the visitor's own time zone. A snowflake button in
  the header turns it on and off, and only shows in season. Snow piles up on the
  search box, slowly grows into mounds, and can be rolled into snowballs to push,
  throw or stack: two make a snowman, and three give them a scarf.
- The logo wears a Santa hat in December.
- Gusts of wind blow specks of snow off the pile on the search box.
- Windows listings for WhatsApp, Perplexity and Outlook (Microsoft Store),
  Steam (Valve's client update posts) and QGroundControl (its GitHub releases).
- Mac listings for Steam, Dota 2, Rust, Baldur's Gate 3 and Cyberpunk 2077.
- Warframe on the App Store and Google Play, and Godot, DroneDeploy and Aloft
  Air Control on Google Play.

### Removed

- The "Checked 1 hour ago" chip in the header, the text under the title, the Stats panel, and the note and
  line in the footer, for a simpler page. A card still says when its check
  failed, and a warning still shows when checks fall a day behind.
- Arc for Mac: Homebrew discontinued its package, so every check of it failed.
  Arc on Windows and iPhone is still tracked.

### Fixed

- Snow thinned out below the search box, because every flake that touched the
  box vanished. They now fall on behind it, and there are more of them.
- Moving the pointer hardly moved the snow. It now leaves a breeze that carries
  flakes along for a moment.
- Snow showed through the category buttons.
- The year in the footer is always the current one.
- Roblox for Windows was stuck on 0.747 from November, because winget stopped
  following it. It now reads Roblox's own version endpoint and deploy log.
- "Expected soon" ignored the category, platform, search and watchlist filters
  of the Updates view.
- An update released for Windows and Mac at once is one row in the Updates
  timeline, and game updates there show their title instead of "Update".
- The app page told visitors to get the installer from their school for
  Minecraft and Roblox Studio; that text is only for LockDown Browser.
- Bullets in some Steam patch notes were on a line of their own.
- An app or listing removed from the config stayed on the site under "Other"
  until the next check. It now disappears right away.
- Development tools with known vulnerabilities (including Vite) are updated.
  None of them were part of the published site.

- Games missed real updates and kept a few non-updates: titles alone can't
  tell (Rust's monthly updates are named, not titled "update", so its last
  recorded one was from February). Games now use Steam's events feed, where
  developers mark each post as a small, regular or major update, with title
  rules only for posts filed as plain news, and the news API as a fallback.
  Checked against the live feeds of all 12 games.
- Google Play listings that switch between a version number and "Varies with
  device" (Roblox, WhatsApp, Cash App, Strava) kept showing the old version
  next to newer release dates, stopped registering updates, and listed one
  release twice. A newer release with no version now counts as an update and
  clears the old version; the duplicate entries are merged.
- Version sorting treated "1.9b" as newer than "1.24b", so Zen Browser on
  Windows was stuck on a 2025 version. Versions now sort in natural order.
- Homebrew dates were missing for versions committed as "gog-galaxy
  2.1.10.56 (arm only)" or "notion: update ARM to 7.34.0" (GOG Galaxy on Mac
  had no release date).
- The "may be out of date" warning now appears after 24 hours without a
  check, not 12: GitHub often leaves 8 to 11 hours between scheduled runs.

### Changed

- The "Travel & Outdoors" and "School & Learning" categories are now "Travel"
  and "School", so the category chips fit on one row.
- Game cards and pages name updates instead of showing "Windows —": the row
  reads "Steam · PRINTED AND POLISHED", the history is an "Update history"
  with each update's title, and the game's own name is trimmed from titles
  on cards.
- "Checked every two hours" now reads "Checked several times a day", which
  is what GitHub's scheduler delivers.
- Category chips fit on one row again on desktop.
- An app's developer prefers a name in Latin letters when stores disagree
  (DeepSeek's App Store seller is listed in Chinese).
- README screenshots show real app icons.

- Game histories kept non-update posts that a later check had added (PUBG
  esports stages, Apex anti-cheat notices, Rust and Baldur's Gate 3
  community news): posts a game's Steam record no longer counts are now
  removed whichever check recorded them, and esports stage posts never
  count.
- Hovering a card's "2h ago" shows the exact release date and time, so ties
  in "Recently updated" can be told apart.

- Sorting: "Recently updated" and "Updated this week" went by when AppWatch
  noticed an update, so an app whose older release was only found today
  jumped to the top while its card said "2mo ago". Both now go by the
  release date the cards show.
- "Next update" sorted by a forecast the cards no longer showed, and with a
  platform filter it used other platforms' forecasts. It now sorts by the
  shown platforms' forecasts, and each card says when ("Next: likely
  tomorrow · Windows") while that sort is on.
- Roblox Studio shows its own app logo, read from the current Studio build
  (mirrored by the Roblox Client Tracker), instead of Roblox's.

- Some games still counted posts that aren't updates (esports finals,
  bundles, polls, "Community Update" news, anti-cheat notices, stream
  previews, dated pre-announcements). They no longer count, and any already
  in a game's history are removed on the next check, whichever check
  recorded them.

- Chrome on Windows failed to check: winget retired its `Google.Chrome`
  versions in favor of `Google.Chrome.EXE`, which it now reads. A package
  that loses its versions now names its sub-packages in the error.
- Game icons were blurry (Steam's 32px app icon). Games now use their store
  cover art, cropped to a square, and the small icon only as a last resort.
- Unity, Roblox Studio and QGroundControl now show their developer's logo;
  GitHub logos are fetched by account id, which always resolves.

- Games showed old updates: when a developer had ever tagged a Steam post as
  patch notes, untagged patch notes were ignored. Tagged or update-titled
  posts now both count, previews, roadmaps and weekly news never do, and
  posts wrongly recorded on a game's first check are removed.
- Games, launchers and game-dev tools had no icons. Games now use their
  official Steam icon, and Godot, Blender, the Epic, GOG and EA launchers,
  Zen and Tor Browser their developer's GitHub logo. Arc's iPhone app (Arc
  Search) is tracked and lends Arc its icon.

### Added

- More browsers: Opera, Opera GX and Vivaldi (App Store, Google Play, Windows
  and Mac), Tor Browser (Google Play, Windows and Mac), Arc and Zen (Windows
  and Mac).

- Games: a Games category with Roblox, Minecraft (Java Edition from Mojang's
  version list on Windows and Mac), Steam, the Epic Games Launcher, GOG
  Galaxy and the EA app, plus Counter-Strike 2, Dota 2, ARK: Survival
  Ascended, Rust, Apex Legends, PUBG, Marvel Rivals, Helldivers 2, Baldur's
  Gate 3, Cyberpunk 2077, Palworld and Warframe, tracked from the patch notes
  their developers post on Steam.
- Game Dev: Roblox Studio (Windows from the Roblox Client Tracker, Mac from
  Homebrew, with links to Roblox's release notes), Unity 6, Godot and
  Blender on Windows and Mac.
- Windows versions of ChatGPT, Dropbox and Microsoft Teams.
- Short version numbers (theme menu, on by default): lists show versions
  trimmed of tags and build numbers ("26.19" for "26.19.0+rc3-2026…"); the
  full version is on hover and on app pages.
- Readable links: `#/chatgpt` and `#/chatgpt/google-play` instead of
  `#app=apple%3A…` (old links still work and are tidied).
- Subtle motion: pages rise in, cards lift on hover, buttons give when
  pressed, the forecast chart grows from its baseline and the gap bars grow in
  when opened. All of it is off under reduced motion.
- Apps without an icon get a letter tile tinted from their name.

- Self-learning update forecasts. Each checker run that records something new
  replays every listing's history, picks the forecast settings that would have
  worked best (shared, or per listing when one clearly suits it better), sizes
  the expected windows so their stated 2 in 3 chance holds, and logs a real
  forecast per listing to score when the release lands. Real results feed back
  into the window sizes. Stored in `forecast-model.json` and
  `forecast-log.json`.
- Forecasts now count the time already waited and the app's usual release
  weekdays. Once an app is past its usual gap, its window now catches 66–78%
  of releases (previously 9–43%, because the old window had already passed).

### Changed

- The scheduled update check no longer repeats lint, type checks and tests
  (CI runs them on every pull request); it still validates the data it
  writes. Each run finishes about a minute sooner.

- Cleaner app page: one Next update card (expected day, window and chance, a
  small chart of how likely each day ahead is, usual gap, usual weekday and
  past accuracy) replaces the six-stat Update pattern section and its two
  charts; details on how the forecast works fold away. Version history shows
  the days since the previous version; the release-dates table is gone. The
  Windows/Mac source note moved into Details, and Copy link is an icon.
- Cleaner list: cards no longer carry an "Updates every ~X days · due now"
  line, category chips are lighter and fit on one row, and the app count sits
  next to Sort.

- Better update estimates, tuned by backtesting on recorded history: recent
  gaps count more, gaps are compared on a log scale, and the likely day leans
  toward the app's usual release weekdays. Typical miss down from about 2.0 to
  1.8 days; releases inside the expected window up from 41% to 50%.
- Categories reorganized: no separate Respondus tab (LockDown Browser is in
  School & Learning), "Work", "Browsers & Security" and "Travel & Outdoors"
  replace the old mixed groups, and the tabs are now chips that all fit on
  screen (one swipeable row on phones).
- Dependency updates: eslint 10.13, vite 8.3.4, vitest 4.1.12, prettier
  3.9.10, typescript-eslint 8.71, @types/node 22.20.5, google-play-scraper
  10.1.4.

- Rebuilt the interface. Each app now has its own page (a normal link, so
  Back, new tabs and shared links work) instead of a side panel, with What's
  new, Update pattern, Version history and a Details column; going back
  returns to the list where you left it.
- App icons are reliable: the app's first letter shows until the icon loads,
  every icon is requested at one size and remembered for the visit, so an icon
  never disappears or pops back in when you open or leave an app.
- Motion is now minimal: quick fades and color changes only. The circular
  theme reveal and the star pop stay. Card glides, icon flights, slide-in
  panels, scroll reveals and spark effects are gone.
- Simpler cards (no notes excerpt), a platform dropdown instead of a tab row,
  a compact page intro, and plainer wording throughout ("Updates every ~6
  days · next in ~3 days", "Update pattern", "Expected soon", "Stats").

- The motion system was rebuilt on the Web Animations API: interruptible
  layout animations (cards and releases glide, enter and leave), an icon
  flight and panel slide for the detail view that reverse smoothly when
  closed early, one-time reveal-on-scroll, a hover-pausing toast countdown,
  and tab indicators that only glide on real selection changes. View
  Transitions are now only used for the theme reveal, so animations no longer
  block clicks or snap when interrupted.
- npm dependencies updated (folds in the open Dependabot update).

- Complete visual redesign of every surface: header, hero, controls, cards,
  detail panel (side panel on wide screens, bottom sheet on phones), insights,
  empty states, toasts and footer, across all three themes.
- Removing a browser-local watch can be undone from the confirmation toast.
- The copyable config snippet for local watches now matches the collections
  format.
- GitHub Actions updated to checkout v7, setup-node v7, configure-pages v6,
  upload-pages-artifact v5, deploy-pages v5, upload-artifact v7 and
  download-artifact v8; npm dependencies updated to their latest compatible
  releases (folds in the open Dependabot updates).

- Complete interface redesign: quieter handcrafted look, compact header with a
  check-health chip, new wordmark ("App" neutral / "Watch" blue, no gradients
  or glow), focused intro, and a responsive side-panel/full-sheet detail
  experience with focus restoration and deep links.
- Tracked catalog expanded from 8 to 100 entries: 50 popular apps, each
  tracked on both the App Store and Google Play.
- Scheduled checks now run every two hours (`17 */2 * * *`) instead of at
  fixed times, and the site is redeployed after every successful run so the
  published "last checked" time is always accurate.
- App Store apps are resolved with batched lookups (up to 50 IDs per request)
  and Google Play requests are spaced by the provider itself, so a full
  100-app check stays quick and polite.
- New deployed data is applied in place automatically while the page is open
  (with a brief confirmation), instead of waiting for a manual refresh.
- Brand assets (favicon, PWA icons, social image) recolored to the restrained
  blue identity.

### Added

- Windows and Mac versions for every app that has one AppWatch can track
  reliably: 22 Windows listings from winget (Microsoft's Windows Package
  Manager) and 27 Mac listings from Homebrew, each with a dated version history
  from the catalog's own records. App pages say which catalog a desktop version
  came from.
- Six more drone apps in the Drones category (DJI GO 4, Litchi, DroneDeploy,
  FreeFlight 7, UAV Forecast, Aloft Air Control) plus QGroundControl
  on Mac: 75 apps, 192 listings.
- Past accuracy for each app's update estimate on its page ("5 of 8 landed in
  the window, usually off by about 3 days"), plus the expected window.

- Release rhythm for every listing, estimated from its recorded history: a
  one-line rhythm on each card, a detail panel with the typical gap, likely
  next-update window, recent activity and confidence, optional charts (release
  timeline and days between releases) with a table view, a "Next expected
  update" sort, an Up next row in the Updates view, and an "Expected within
  3 days" insight.

- Desktop tracking: Windows and Mac listings, read from vendors' official
  release announcements, with their own colors (Windows cyan, Mac orange) and
  a platform filter that lists every platform in use.
- A **Respondus** tab: LockDown Browser on iPad (App Store), Windows and Mac.
  Desktop version history is filled in from Respondus's release announcements,
  each entry linking to the original announcement.
- A **Drones** tab with DJI Fly (App Store).

- 10 more tracked apps (66 apps, 132 listings): one more AI assistant in the
  AI tab, plus TikTok, Prime Video, Hulu, Google Drive, Google Photos,
  Microsoft Edge, Uber Eats, Coinbase and Google Translate.
- A Translate button for release notes that aren't in English: on-device
  translation where the browser supports it, otherwise Google Translate in a
  new tab.

- **Collections** as tabs — AI, Social, Messaging, Entertainment,
  Productivity, Browsers & Privacy, Travel & Maps, Shopping & Money and
  Learning & Fitness — defined in a new `apps.config.json` format where each
  app is a name plus its App Store and/or Google Play link. The previous flat
  `apps` array still parses (into an "Other" tab).
- An **AI collection**: ChatGPT, Gemini, Grok, Microsoft Copilot, Perplexity,
  DeepSeek and Character.AI, each on both stores (56 apps / 112 listings in
  total; every previously tracked listing is kept with its history).
- An **Updates** view: every recorded release, newest first, grouped by day,
  with version changes and release notes, filtered like the grid.
- One card per app across both stores, with the **App Store in blue** and
  **Google Play in green** throughout, and a store switcher in the detail
  panel.
- Update detection for Google Play listings that publish no single version:
  a newer store release date is recorded as an update (history entries may
  now have `version: null`, unique by release date).
- A motion system with spring easing: cards glide between layouts, the app
  icon flies into the detail panel, views slide in the direction of travel,
  themes reveal in a circle from the theme button, tab indicators glide, and
  entrances cascade — all removed under reduced motion.
- Self-hosted Onest and Geist Mono typefaces.
- Keyboard shortcut: `/` jumps to search; Back/Forward open and close the
  detail panel.

- Three complete, user-selectable themes — **Gray Dark**, **Light** and
  **MS Paint** — driven by a token-based CSS architecture, chosen through an
  accessible dropdown, persisted locally, with the OS preference deciding the
  first visit (MS Paint is never auto-selected).
- Store-wide discovery: search accepts app names, App Store URLs, Apple
  numeric IDs, Google Play URLs and Android package names. App Store listings
  resolve live through Apple's public keyless lookup/search API (with an
  honest external-link fallback when CORS blocks it); Google Play refs can be
  watched locally with a store link since Play has no browser-readable API.
- Browser-local watches: discovered apps join the grid with a clear "Local"
  label, never claim repository tracking, and offer a copyable
  `apps.config.json` line plus a tracking-request link.
- Deploy-freshness polling: the open page revalidates the site's own
  `status.json` every 5 minutes and on tab focus (visible tabs only), and
  applies newer deployed data in place.
- Extended provider metadata where reliably available: price, content rating,
  minimum OS requirement, download size (Apple), user rating and rating count,
  and developer website — shown in the detail view, optional in the schema so
  existing data files stay valid.
- A coherent motion system (shared duration/easing tokens): button press
  feedback, animated dropdown chevrons and menus, an animated detail panel
  transition, card entrance fades, and a gold spark burst when watching an app
  — all disabled under reduced-motion.
- Collapsible, locally-persisted Insights panel replacing the row of large
  statistic cards.

### Fixed

- Older LockDown Browser releases showed the date Respondus moved its help
  center (December 2021) instead of their real release date; the date now
  comes from each announcement's byline, and announcement-derived history
  follows such corrections.

- Microsoft Copilot failed to resolve on both stores ("2 failing"): Microsoft
  merged its standalone Copilot app into the former Microsoft 365 app, so the
  catalog now tracks App Store ID 541164041 and
  `com.microsoft.office.officehubrow`.
- The sort menu opened underneath the cards; the filter bar now sits on its
  own layer above the grid.
- Cards could sit half-faded at the bottom of the screen (scroll-scrubbed
  reveals) and hover/press effects could jump after a layout animation.

- The search field no longer shows two stacked focus rings — exactly one
  visible focus indicator remains, without removing keyboard focus visibility.
- Recently updated apps (e.g. Signal after an update) no longer look
  permanently hovered/selected: recency is now a quiet left accent stripe and
  label, distinct from hover, keyboard focus, watched, open and failed states.
- **Data stopped updating after late August.** The previous schedule gate only
  let a run proceed at exactly 12 AM/12 PM Detroit time, but GitHub started the
  scheduled runs 3–5 hours late, so every run was skipped. The gate is gone;
  the delay-tolerant two-hour schedule always checks.
- The site could show data up to 10 minutes older than the latest deploy
  (GitHub Pages HTTP caching), and "Refresh data" could re-serve the same
  cached copy. Data requests now always revalidate with the server.
- "Last check" only moved when an app changed, so healthy runs with no
  changes made the site look stale. `status.json` is now refreshed and
  deployed on every run.
- "Try again" after a failed data load silently ran a background refresh
  that swallowed errors; it now performs a full, visible reload.
- Configured apps that have never resolved (e.g. a mistyped ID) no longer
  render as empty cards; they are listed under Insights instead.
- Google Play apps that publish no single version now say "Not listed
  (varies by device)" instead of "unknown".

## [1.0.0] - 2026-07-14

### Added

- Dashboard that tracks App Store and Google Play app updates: current and
  previous versions, release dates, relative times, release notes and full
  stored version history.
- Apple provider built on the public iTunes Lookup API.
- Google Play provider built on `google-play-scraper`, isolated in its own
  module with timeouts, bounded retries and graceful per-app failure handling.
- Human-editable tracking configuration (`apps.config.json`) accepting store
  URLs, numeric App Store IDs or Android package names.
- Version-controlled data files (`public/data/apps.json`, `history.json`,
  `status.json`) with schema validation and duplicate-history protection.
- Scheduled GitHub Actions checker (every 6 hours) that commits data only when
  something meaningful changed, plus a GitHub Pages deployment workflow.
- Search, platform/recency/watched filters, and three sort orders.
- Accessible app detail dialog with version history timeline, copy-link deep
  links (`#app=<id>`) and store links.
- Personal watchlist stored in localStorage (no accounts, no sync).
- Dark-first theme with a light mode, responsive layout, reduced-motion
  support, keyboard navigation and screen-reader-friendly status messages.
- Polished loading, empty, stale-data, partial-failure and error states.
- Strict Content Security Policy, `rel="noopener noreferrer"` on external
  links, plain-text rendering of all store-provided content.
- Original visual identity: logo, favicon, PWA icons, social preview image and
  web manifest.
- Test suite covering normalization, version comparison, update detection,
  duplicate-history prevention, provider failures, JSON validation, filtering,
  watchlist behavior and base-path-safe URLs.

[1.0.0]: https://github.com/DawsonCodes/AppWatch/releases/tag/v1.0.0
