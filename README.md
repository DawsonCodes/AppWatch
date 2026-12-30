<p align="center">
  <img src="public/icons/icon-192.png" alt="" width="88" height="88" />
</p>

<h1 align="center">AppWatch</h1>

<p align="center">
  See when your apps and games update, what changed, and when the next update is likely.<br />
  App Store · Google Play · Windows · Mac · Steam
</p>

<p align="center">
  <a href="https://dawsoncodes.github.io/AppWatch/"><strong>Open AppWatch</strong></a>
  ·
  <a href="CHANGELOG.md">Changelog</a>
  ·
  <a href="docs/how-it-works.md">How it works</a>
  ·
  <a href="https://github.com/DawsonCodes/AppWatch/issues/new/choose">Report an issue</a>
</p>

![The AppWatch home page in the Gray Dark theme](docs/images/home.webp)

## What it does

AppWatch follows 146 apps and games across 349 listings: 125 on the App Store, 122 on Google Play,
56 on Windows and 46 on Mac. It checks them several times a day and keeps a record of every release.

- **One card per app** with the current version on each platform, and a page per app with release
  notes, version history and store details.
- **Next update forecasts** that learn from how often each app really ships.
- **Updates timeline** of every release, newest first.
- **A year in updates:** a look back every December. Who shipped the most, the busiest day, and what
  came out on any other.
- **New since your last visit:** come back and see what got updates meanwhile, watched apps first.
- **Search, sort and filter**, plus a watchlist. That and your last visit are saved only in your browser.
- **Three themes:** Gray Dark, Light and MS Paint.
- **Snow in winter**, which you can roll into snowballs and stack into a snowman, and **leaves in the
  fall**.
- **Fireworks** on New Year's Day and, in the United States, on the Fourth of July. **Hearts** on
  Valentine's Day, **pranks** on April 1, an **egg hunt** at Easter, **balloons** on July 14, AppWatch's
  birthday, **bats and pumpkins** on Halloween, and a **turkey** on Thanksgiving in the United States.
- **Dan**, a little sidekick who climbs all over the page and points out what just got an update, the
  apps you watch first. He builds snowmen, too, has a bow on Valentine's Day, slips on a banana peel on
  April 1, hides eggs at Easter, brings a cake on AppWatch's birthday, jumps into piles of leaves in the
  fall, flies on a broom on Halloween, chases a turkey on Thanksgiving, and takes a lantern along at
  night. A switch in the theme menu turns him off.

No accounts, ads, cookies or tracking.

|                                          App page                                          |                                  Updates                                  |
| :----------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------: |
|                        ![An app's page](docs/images/app-page.webp)                         |             ![The Updates timeline](docs/images/updates.webp)             |
|                                         **Winter**                                         |                                **Easter**                                 |
|            ![Dan dances next to a snowman in the snow](docs/images/winter.webp)            | ![Dan as the Easter bunny, next to a hidden egg](docs/images/easter.webp) |
|                                  **AppWatch's birthday**                                   |                                 **Fall**                                  |
|     ![Dan makes a wish in front of a cake with one candle](docs/images/birthday.webp)      |    ![Dan in a pile of leaves that he raked up](docs/images/fall.webp)     |
|                                       **Halloween**                                        |                               **MS Paint**                                |
| ![Dan on a broom on a night with a full moon, bats behind him](docs/images/halloween.webp) |    ![The Cars category in the MS Paint theme](docs/images/paint.webp)     |

## How it works

GitHub Actions runs a checker on a schedule. It reads public sources, saves what changed as JSON in
this repository, and publishes the site to GitHub Pages. There is no server, database or API key.

| Read more                            | About                                                             |
| ------------------------------------ | ----------------------------------------------------------------- |
| [How it works](docs/how-it-works.md) | Detecting updates, forecasts, schedule, data files and limits     |
| [Data sources](docs/data-sources.md) | Where each version comes from, and what was left out              |
| [Features](docs/features.md)         | Timeline, finding more apps, themes, seasons, Dan and translation |
| [Adding apps](docs/adding-apps.md)   | Editing `apps.config.json`                                        |
| [Deployment](docs/deployment.md)     | GitHub Pages setup and troubleshooting                            |

## Run it yourself

Needs Node.js 20 or newer.

```bash
git clone https://github.com/DawsonCodes/AppWatch.git
cd AppWatch
npm ci
npm run dev
```

`npm run verify` runs every check there is, before something is merged. The site is built with
[Vite](https://vite.dev), [Preact](https://preactjs.com) and TypeScript, and tested with
[Vitest](https://vitest.dev).

```
src/                the site, and code it shares with the checker
scripts/            the update checker and its data providers
tests/              tests for both
docs/               how everything works
public/data/        written by the checker (don't edit by hand)
apps.config.json    which apps to track
```

## Contributing

Bug reports, ideas and
[apps to track](https://github.com/DawsonCodes/AppWatch/issues/new?template=app_request.yml) are
welcome. See the [contributing guide](.github/CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 DawsonCodes
