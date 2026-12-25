# Data sources

Where every version comes from. All sources are public, read-only and need no keys; in GitHub
Actions the run's own token raises the GitHub API limit.

## App Store and Google Play

- **App Store:** Apple's public iTunes Lookup API, up to 50 apps per request.
- **Google Play:** the public store pages, read one at a time through
  [google-play-scraper](https://github.com/facundoolano/google-play-scraper).

## Windows, Mac and games

Desktop software isn't sold through a store AppWatch can query, so each desktop listing names where
its versions come from:

- **Windows: winget**, Microsoft's Windows Package Manager. Its public manifest repository
  (`microsoft/winget-pkgs`) has a folder per version of each package, usually with the release date
  and often the release notes and a link to the official notes. Each version is added by a "New
  version: …" commit, so the folder's history doubles as a dated version record; the checker uses
  the manifests' release dates where present and the commit dates otherwise (never letting an older
  version be dated after a newer one, or a release after the day it was added).
- **Windows: Microsoft Store**, for apps that only ship there (WhatsApp, Perplexity and the new
  Outlook). The Store's public product catalog names the current package, and its version is what
  the site shows. The Store keeps no past versions, so history starts when tracking did.
- **Mac: Homebrew**, the standard macOS package manager. Each cask follows the app's official
  download; Homebrew's JSON API gives the current version, and the cask's history in
  `Homebrew/homebrew-cask` shows when each version arrived (Homebrew's bot opens a "<cask>
  <version>" commit within hours of a release). Homebrew carries no release notes.
- **Games: Steam update posts.** Games rarely publish version numbers; what they publish is patch
  notes, which developers post on the game's Steam page, marking each post with a type (small,
  regular or major update, news, in-game event, stream, sale and so on). The Steam client's own
  "Updates" filter uses those types, and so does the checker, reading the store's public events
  feed:
  - a post the developer marked as an update counts, whatever it's called (Rust's monthly updates
    are named, like "PRINTED AND POLISHED");
  - a post marked as plain news counts if it's titled or tagged like patch notes, because some
    developers file real patches as news ("Version 20261105 Patch Notes", "Latest Update
    11/12/2026");
  - posts about something that hasn't shipped or isn't a game update never count (previews,
    community news, anti-cheat notices, esports, store posts), nor do streams, sales or in-game
    events.

  Each is recorded as an update on the date it was posted, with its notes and a link to the post;
  several posts on one day are one update. A game's history follows that record: if a post is
  edited, or later stops counting, the history changes with it. If the events feed can't be read,
  Steam's news API is used instead and titles alone decide. Steam's store API adds the developer,
  price, genre, age rating and the game's cover art, used as its icon. On the site, games show the
  update's name where apps show a version ("Steam · Patch 2.31"). Games that Steam also lists for
  Mac (Dota 2, Rust, Baldur's Gate 3, Cyberpunk 2077) have a Mac listing too.

- **Release feeds** for software in none of these:
  - **LockDown Browser** — Respondus's own announcements ([below](#lockdown-browser)).
  - **Minecraft: Java Edition** — Mojang's version list, the public file the official launcher reads
    (full releases only, each with its release time, back to the first release).
  - **Steam for Windows and Mac** — the client update posts Valve publishes on Steam's news page.
  - **Roblox for Windows** — Roblox's own version endpoint, which its launcher asks which build to
    run, and its deploy log, which dates each build.
  - **QGroundControl for Windows** — the project's GitHub releases that carry a Windows installer.
  - **Roblox Studio for Windows** — the Roblox Client Tracker on GitHub, a long-running public
    repository whose bot commits each new Windows Studio build within hours of deployment; each
    links to Roblox's release notes for that version. Roblox Studio for Mac comes from Homebrew,
    which follows Roblox's own Mac deployment endpoint.

Desktop versions that would mislead are left out: Windows apps that only wrap the website, so their
version barely changes (Netflix, Instagram, TikTok and others), and packages whose winget entry only
carries an installer that never changes (Battle.net, Ubisoft Connect and the Rockstar launcher).

## Left out on purpose

- **Unreal Engine.** Epic only distributes it through the Epic Games Launcher and a private GitHub
  repository that needs a linked Epic account; there's no public version record to read without
  signing in.
- **GTA V.** Rockstar posts its title update notes only on its own support site, not as Steam
  announcements, and that site has no public feed to read.
- **DJI Fly for Android.** DJI offers it as a download on its own site, with no public version feed.
  The iPhone app is tracked.
- **Linux.** Most of these apps reach Linux through Flathub, but Flathub's update records mostly
  don't name the version ("Update discord module") and several apps lag their Windows and Mac
  releases by weeks or months, so Linux listings would often be wrong. They can be added if a
  reliable source appears.

## LockDown Browser

LockDown Browser is read from Respondus's own announcements: Respondus posts every Windows and Mac
release ("LockDown Browser for Windows, version 2.1.6.02") with notes on its help center, and the
checker reads those posts through the help center's public API on every run.

Posts that were moved into Respondus's current help center all carry the move date (December 2021)
as their creation date, so the checker takes each post's real date from its "Posted by Respondus
Support on …" line instead.

Because that is the vendor's complete public record, a desktop listing's version history goes back
as far as the announcements do — every Windows and Mac version with its release date, notes and a
link to the original announcement — not just from the day tracking started. Entries learned from
that archive are marked as such ("Earliest on record" on the oldest one).

LockDown Browser for iPad is tracked through the App Store like any other app. The Chromebook
extension isn't tracked: schools install it through their own Respondus links, and there's no public
version record to read.

## Old versions

The public dashboard keeps the complete **version record**: every version, its release date, its
notes and (for desktop releases) the official announcement, stored in `public/data/history.json` and
shown on each app's page and in the Updates timeline. Get the installer itself from your school's
link or the official page.
