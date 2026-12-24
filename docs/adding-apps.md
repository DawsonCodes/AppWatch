# Adding and removing apps

Edit **`apps.config.json`**. Apps live in **collections**, and each collection becomes a tab on the
site. An app is a name plus its store links — one or both; the IDs are extracted from the URLs
automatically:

```jsonc
{
  "country": "us", // default App Store storefront / Play country
  "language": "en", // language for Google Play metadata
  "collections": [
    {
      "id": "ai", // short lowercase id
      "label": "AI", // tab label
      "apps": [
        {
          "name": "ChatGPT",
          "appStore": "https://apps.apple.com/us/app/chatgpt/id6448311069",
          "googlePlay": "https://play.google.com/store/apps/details?id=com.openai.chatgpt",
        },
        // Bare IDs work too: an Apple numeric ID or an Android package name.
        { "name": "Wikipedia", "appStore": "324715238", "googlePlay": "org.wikipedia" },
      ],
    },
  ],
}
```

- Collections appear in the order written; add, rename or reorder them freely.
- A listing can belong to only one app; duplicates are reported and ignored.
- Desktop listings name their source instead of a store link: `"windows": "winget:Spotify.Spotify"`
  (a winget package identifier, as in the `microsoft/winget-pkgs` repository),
  `"mac": "homebrew:spotify"` (a Homebrew cask token, or a `https://formulae.brew.sh/cask/…` link),
  `msstore:9NKSQGP7F2NH` (a Microsoft Store product, Windows only), `steam:570` (a Steam game, on
  Windows or Mac), or a release feed id such as `"respondus-lockdown-browser"` (feeds are listed in
  `src/shared/feeds.ts`). Check that the package is kept current before adding it.
- The older flat format — a top-level `"apps"` array of store URLs or `{ "platform", "id" }` objects
  — still works; those apps land in an "Other" tab.

Removing an entry removes the app (and its stored history) from the dashboard on the next check.
After changing the config you can wait for the next scheduled run or trigger **Actions → Check app
updates → Run workflow**. Newly added apps appear once that run has resolved them.
