# Features

What the site can do, in more detail than the [README](../README.md).

## Updates timeline

The **Updates** view lists every release AppWatch has recorded, newest first and grouped by day
(Today, Yesterday, weekday, date). Each entry shows the app, the store, the version change
(`1.4 → 1.5`) and the start of its release notes; tap one to open that app's page. It honors the
same collection, store, watchlist and search filters as the grid, and it only contains releases the
checker actually saw — the version each listing had when tracking began (marked "first recorded")
plus every change since.

## App pages

Tapping an app opens its own page at a readable link — `#/chatgpt`, or `#/chatgpt/google-play` for
one platform — so Back, new tabs and shared links all work (older `#app=…` links still open and are
tidied to the new form). It shows the current version's release notes, how often the app updates,
every recorded version, and a details column (version, dates, price, rating, size, store ID and
more). Apps on several platforms get a tab per platform. Going back returns to the list exactly
where you left it.

## Finding apps that aren't tracked

The list isn't limited to the apps AppWatch tracks:

- **Repository-tracked apps** (from `apps.config.json`) are checked by GitHub Actions for everyone,
  with stored version history.
- **App Store discovery** works live in your browser: paste an App Store URL or numeric ID, or press
  Enter on a name search, and AppWatch queries Apple's public keyless lookup/search API — one
  request per action, no key, no proxy. Some networks/regions don't send the CORS headers this
  needs; when that happens AppWatch says so and offers external store-search links instead.
- **Google Play has no browser-readable metadata API.** Play URLs and package names are recognized
  and can be added with a store link, but their metadata cannot be fetched client-side, and AppWatch
  does not fake it or route it through some third-party proxy.
- Apps you add this way become **local watches**: they live only in your browser's localStorage,
  appear under a **Your watches** tab and are labeled "Saved in this browser", are _not_ checked by
  the scheduled pipeline, and never sync anywhere. The app's page offers a copyable
  `apps.config.json` entry and a link to the tracking-request issue form if you want an app promoted
  to real repository tracking (nothing is ever submitted automatically).

## Themes

Three complete themes, selectable from the header:

- **Gray Dark** — the default dark theme: neutral charcoal, restrained blue accent, no glow.
- **Light** — clean off-white surfaces with the same blue accent family.
- **MS Paint** — a playful tribute to classic desktop paint software: raised and inset bevels,
  silver window chrome, white canvases with hard shadows and a color-palette strip in the footer. It
  uses no Microsoft trademarks, logos or proprietary assets, and it stays fully readable and
  accessible.

Your choice is saved in the browser (`localStorage`). On a first visit the operating-system
light/dark preference picks Gray Dark or Light; MS Paint is only ever active because you chose it.

The theme menu also has **Short version numbers** (on by default): lists show an easier-to-read form
of each version, trimmed from the real number — tags, long build numbers and trailing zeros are
dropped (`26.19.0+rc3-2026…` → `26.19`, `156.0.8078.74` → `156`, `0.745.0.7451137` → `0.745`).
Nothing is invented, an update never reads "156 → 156", the full number shows on hover, and app
pages always show the full version. Switch it off to see raw versions everywhere.

## Winter

From December 1 until midnight on February 1, in the visitor's own time zone, snow falls behind the
page in every theme (square pixels in MS Paint). A snowflake button in the header turns it on and
off, and the choice is remembered in the browser. In December the logo also wears a Santa hat, and
on New Year's Day there are fireworks. They all come and go at midnight, even on a page left open.

- The wind slowly turns, and a moving pointer leaves a breeze that carries the flakes around it
  along.
- Gusts blow specks of snow off the pile.
- Flakes that touch the search box, or the Next update card on an app's page, pile up on it and fall
  on behind it. The layer slowly grows into mounds.
- Sweeping the pointer along the snow digs through it and rolls up a small snowball, which stays
  ahead of the pointer and grows. Snowballs can also be picked up, thrown and stacked. One that gets
  too big bursts, and its snow lands back on the pile.
- Two snowballs make a snowman, as big as the lower one allows. They wave, blink, watch the pointer
  and wobble while someone types; a third ball adds a scarf that flutters in the gusts. They fall over when the
  lowest ball is pulled out or another snowball hits them, and a fourth ball on top blows them up.
- On January 1, rockets first spell the new year, whichever year it is, in front of the dimmed page.
  That happens once per visit. After it, single fireworks go off now and then behind the page for the
  rest of the day. Every burst lights up the snow, and the snowflake button turns them off too.
- Snow never takes a click meant for something on the page, pauses in hidden tabs, and starts
  switched off under `prefers-reduced-motion`.

## Fourth of July

On July 4, visitors in the United States get the same fireworks in red, white and blue. The number is
the country's age: 251 in 2027, one more each year. The browser's time zone tells who is in the United
States (its states and territories), so there is no location prompt and nothing is sent anywhere. A
firework button takes the snowflake's place in the header for the day.

## The man with the fireworks

On both days a man with a firework launcher is at the very bottom of the page. He waves when someone
scrolls down to him. After that he makes up his own mind, differently for everyone: he wanders, runs
(and sometimes trips), hops, dances, looks around, and puts the launcher on his shoulder to fire. While
he is in view, the fireworks come from him and go off anywhere on the visible page. Once he is out of
view, they go off by themselves again.

- His hat hops at every shot. Now and then it falls off, and he goes to pick it up.
- He can jump onto the words in the footer. Each letter gives way under his feet and bounces back.
- He wears a party hat and a scarf on New Year's Day, and a striped top hat on the Fourth of July.
- The header button sends him home too, and he never comes with `prefers-reduced-motion`.

## Motion

Motion is kept small on purpose, so nothing can get stuck, overlap or hide content:

- Pages rise in quickly, switching an app's platform fades its content, and menus drop in. Cards
  lift a little under the pointer (not on touch screens), and buttons and chips give a little when
  pressed.
- On an app page, the forecast's chance-by-day chart grows up from its baseline before its markers
  appear, and the days-between-releases bars grow in, left to right, when "How this forecast works"
  opens.
- The highlight of a switch (Apps and Updates, or an app's platforms) slides to the option picked.
- Nothing that animates moves the rest of the page.
- App icons show the app's first letter (on a tile tinted from the app's name) straight away and
  fade in once loaded. Store apps use their store icon, games their official Steam icon, and
  desktop-only software its developer's official GitHub logo where there is one (Unity, Godot,
  Blender, the Epic, GOG and EA launchers, Zen, Tor Browser and QGroundControl); Roblox Studio uses
  the app logo from its current build (mirrored by the Roblox Client Tracker); Arc borrows the icon
  of its iPhone app, Arc Search, which is tracked too. Game icons are cropped from the game's Steam
  cover art. Every icon is requested at one size and remembered for the visit, so an icon that has
  loaded once shows instantly everywhere else, and one that can't load keeps its letter instead of
  popping in later.
- The theme switch reveals the new theme in a circle from the theme button (in pixel steps for MS
  Paint), and watching an app gives the star a small pop.
- Everything becomes an instant change under `prefers-reduced-motion`.

## Translating release notes

Release notes that aren't in English get a **Translate** button. Browsers with built-in on-device
translation (recent Chrome) translate right there — nothing is sent anywhere — with a "Show
original" toggle. Everywhere else the button opens Google Translate in a new tab with the notes
filled in. AppWatch itself never calls a translation service.
