# Features

What the site can do, in more detail than the [README](../README.md).

## Updates timeline

The **Updates** view lists every release AppWatch has recorded, newest first and grouped by day
(Today, Yesterday, weekday, date). Each entry shows the app, the store, the version change
(`1.4 → 1.5`) and the start of its release notes; tap one to open that app's page. It honors the
same collection, store, watchlist and search filters as the grid, and it only contains releases the
checker actually saw — the version each listing had when tracking began (marked "first recorded")
plus every change since. It has a link of its own, `#/updates`.

## A year in updates

What the Updates view adds up to, year by year (`#/updates/2027`). It is a look back at the end of the
year, so the link to it is next to the title of the page from December 1 until the end of January. In
January it leads to the year that has just ended. The address itself works all year round.

- **Every day of the year** in a calendar: the darker a day, the more apps got an update. The busiest
  one is picked at first, with the icons of its apps below the calendar. Press any other day to see
  the apps of that one. The link changes along (`#/updates/2027-03-28`).
- **Who shipped the most**, and how many of its updates came out on each platform.
- **The day of the week** on which most updates come out.
- **Records:** the most days in a row with an update, the longest wait for one, and the words that the
  most release notes begin with.

All of it can be about one platform, or only about the apps you watch. There is a page for every year
since AppWatch began, and the next one starts by itself on January 1.

The numbers come from the same record as the Updates view, so they are only as complete as that is.
The App Store and Google Play only tell the current version of an app. What came out before AppWatch
began to track it is missing, which for most apps is everything before September 2026. The page says
how many listings that is about, and 2027 is the first year with everything in it. Days are compared
by how many apps got an update on them, not by how many updates there were, as some package catalogs
give several versions of an app the same date.

## New since your last visit

When you come back, a line above the apps says how many got updates since you were last here. The
apps you watch come first. Press it to see only those, as cards or in the Updates view; new updates
are marked in both. Dismiss it and nothing counts as new until your next visit.

A new visit starts after an hour away, also in a tab that stayed open. What counts is when AppWatch
_found_ an update, compared with the last check you saw, so an update that was found but not yet
published while you were looking isn't missed. The browser keeps that in `localStorage`, and it is
never sent anywhere. The first visit has nothing to compare with, so the line shows from the second
one on.

## App pages

Tapping an app opens its own page at a readable link — `#/chatgpt`, or `#/chatgpt/google-play` for
one platform — so Back, new tabs and shared links all work (older `#app=…` links still open and are
tidied to the new form). It shows the current version's release notes, how often the app updates,
every recorded version, and a details column (version, dates, price, rating, size, store ID and
more). Notes that are the same as the version above say so in two words instead of repeating them.
Apps on several platforms get a tab per platform. Going back returns to the list, the updates or the
year that you came from, exactly where you left it.

## Search

The search box looks through names, developers, store IDs and links. It doesn't mind accents,
punctuation or the order of the words, and it knows apps by their first letters (`cs2`, `bg3`). When
only the other filters hide what you're looking for, one press searches all apps.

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
  silver window chrome, white canvases with hard shadows and a row of colors at the bottom of the
  page, which Dan paints with (see below). It uses no Microsoft trademarks, logos or proprietary
  assets, and it stays fully readable and accessible.

Your choice is saved in the browser (`localStorage`). On a first visit the operating-system
light/dark preference picks Gray Dark or Light; MS Paint is only ever active because you chose it.

The theme menu also has **Short version numbers** (on by default): lists show an easier-to-read form
of each version, trimmed from the real number — tags, long build numbers and trailing zeros are
dropped (`26.19.0+rc3-2026…` → `26.19`, `156.0.8078.74` → `156`, `0.745.0.7451137` → `0.745`). A build
number stays when nothing else ever changes (`6.0.261207`). Nothing is invented, an update never
reads "156 → 156" and a card never keeps its number after one (the full one is there instead), the full
number shows on hover, and app pages always show the full version. Switch
it off to see raw versions everywhere.

## Fall

From September 22 until midnight on December 1, in the visitor's own time zone, leaves come down behind
the page in every theme. A leaf button in the header turns them off and on, and the choice is remembered
in the browser.

- They are maple, oak and beech leaves. On their way down they swing from side to side and turn over.
  Early in the fall many are still green, and late in it most are red or brown.
- The wind takes them along, and so does a moving pointer.
- Some come to rest on the search box, on the Next update card on an app's page and on the calendar of a
  year. Sweep the pointer over them, and they are up in the air again. Strong gusts take some along, too.
- Dan rakes them into a pile and jumps into it (see below). A pile that he leaves alone gets flat again.
- They never take a click meant for something on the page, pause in hidden tabs, and start switched off
  under `prefers-reduced-motion`.

## Halloween

On October 31, in the visitor's own time zone, bats flutter around behind the page while the leaves go on
falling. A pumpkin button takes the leaf's place in the header for the day, and Dan puts a witch's hat on
the logo.

- When the page opens for the first time that day, a swarm of bats flies in from below and forms the word
  BOO! in front of it. Eyes open in both of the O's and look around, and then the bats burst apart. That
  happens once per visit.
- Pumpkins stand on some of the cards, on the search box, on an app's page and in a group at the bottom of
  the page. Everyone has them in other places. Press one, with the mouse or the keyboard, and it lights up
  and lets bats out. Press it again, and it makes another face.
- The bats keep away from the pointer. They never take a click, pause in hidden tabs, and start switched
  off under `prefers-reduced-motion`, together with the pumpkins.
- At night the moon is always full, and orange.

## Thanksgiving

On the fourth Thursday of November, a turkey lives on the page while the leaves go on falling. Like the
Fourth of July it is only there in the United States and its territories, which the visitor's time zone
tells. A turkey button takes the leaf's place in the header for the day, and Dan puts a turkey hat on the
logo.

- The turkey struts, pecks, spreads its tail, gobbles, and flutters from one card to another. Press it, and
  it flies up and loses a few feathers.
- It belongs to Dan (see below). Turning him off sends it away, too, and brings the leaf button back.
- It never takes a click meant for something on the page, and starts switched off under
  `prefers-reduced-motion`.

## Winter

From December 1 until midnight on February 1, in the visitor's own time zone, snow falls behind the
page in every theme (square pixels in MS Paint). A snowflake button in the header turns it on and
off, and the choice is remembered in the browser. In December the logo also wears a Santa hat, and
on New Year's Day there are fireworks. They all come and go at midnight, even on a page left open.

- The wind slowly turns, and a moving pointer leaves a breeze that carries the flakes around it
  along.
- Gusts blow specks of snow off the pile.
- Flakes that touch the search box, the Next update card on an app's page or the calendar of a year
  pile up on it and fall on behind it. The layer slowly grows into mounds.
- Sweeping the pointer along the snow digs through it and rolls up a small snowball, which stays
  ahead of the pointer and grows. Snowballs can also be picked up, thrown and stacked. One that gets
  too big bursts, and its snow lands back on the pile.
- Two snowballs make a snowman, as big as the lower one allows. They wave, blink, watch the pointer
  and wobble while someone types; a third ball adds a scarf that flutters in the gusts. They fall over
  when the lowest ball is pulled out or another snowball hits them, and a fourth ball on top blows
  them up.
- On January 1, rockets first spell the new year, whichever year it is, in front of the dimmed page.
  That happens once per visit. After it, single fireworks go off now and then behind the page for the
  rest of the day. Every burst lights up the snow, and the snowflake button turns them off too.
- Snow never takes a click meant for something on the page, pauses in hidden tabs, and starts
  switched off under `prefers-reduced-motion`.

## Valentine's Day

On February 14 it is all hearts, for everyone. When the page opens, a big one goes up in front of the
dimmed page, an arrow flies right through it, and it beats a few times before it falls apart into
little ones. That happens once per visit. After it, single hearts go off now and then behind the page
for the rest of the day. A heart button takes the snowflake's place in the header, and Dan has a bow
(see below).

## April Fools' Day

On April 1, in the visitor's own time zone, nothing on the page behaves. A button with two googly eyes in
the header turns that off and on, and the choice is remembered in the browser. What the page is there for
stays out of it: versions, dates and release notes are the same as on any other day.

- Every app icon has two googly eyes, stuck on a bit differently for every app. They follow the pointer or
  a finger, and watch Dan when it doesn't move. When the page scrolls they are shaken, and wobble.
- When the page opens for the first time that day, it creaks, falls over and hangs upside down. Then it
  swings the right way up again. A key, a press or a scroll does that at once. It happens once a year.
- Dan plays tricks on everyone, and most of all on himself (see below). He puts a propeller hat on the
  logo.
- When Easter is on April 1, as in 2029, Dan is the Easter bunny and the eggs are there. The eyes and the
  page that falls over come on top of that.
- None of it takes a click meant for something on the page. Under `prefers-reduced-motion` it starts
  switched off. The page never falls over then, and eyes that someone turns on hold still.

## Easter

From the Saturday before Easter to the Monday after it there is an egg hunt, for everyone. The date is
worked out for every year: Easter is on March 28 in 2027, and on April 16 in 2028. Grass and flowers grow
on top of cards and boxes, and twelve eggs lie in it, in other places for everyone and every year. Press
one, and it hops out and flies into Dan's basket, or to the egg button in the header, which counts them.

- Most of them are on the home page. One is in the Updates view, one on the page of an app, whichever you
  open, one at the bottom of every page, and the golden one takes a search.
- Dan still has three of them with him when the page opens. He paints them, carries them over to some
  grass, puts them in there, and lays a finger on his lips. Now and then he has a hint about the others.
- A chick hatches from the last one, while petals rain down behind the page. It flies to Dan and stays on
  his head until Easter is over. Without him, it sits on the logo.
- The browser remembers what has been found, so a hunt goes on after a reload. Once it is over, turning
  the egg button off and on again hides new eggs.
- The eggs are buttons with a name, so the Tab key gets to them, and screen readers tell how many have
  been found. They are there under `prefers-reduced-motion`, too, but nothing flies then.
- The logo has bunny ears, which Dan puts on it.

## Fourth of July

On July 4, visitors in the United States get the same fireworks in red, white and blue. The number is
the country's age: 251 in 2027, one more each year. The browser's time zone tells who is in the United
States (its states and territories), so there is no location prompt and nothing is sent anywhere. A
firework button takes the snowflake's place in the header for the day, and Dan puts a striped top hat
on the logo.

## AppWatch's birthday

AppWatch was made on July 14, 2026. On that day of every year there is a party, for everyone. When the
page opens, balloons come up from below it and form how old AppWatch gets: a 1 in 2027, and one more
each year. A few of them pop, and the others fly off. That happens once per visit. After it, balloons
float up behind the page for the rest of the day, with some confetti in between. Click on one and it
pops. A balloon button takes the snowflake's place in the header, and the logo wears a party hat, which
Dan puts there once the candles are out.

After the number, Dan comes down with a cake that has one candle for every year. With 10 of them it gets
a second tier, and with 30 a third.

- He puts it down where it doesn't cover anything, tells whose birthday it is, shuts his eyes and makes
  a wish: another update. Then he blows out the candles, as many at a time as he has breath for, throws
  his arms up and dances.
- From then on the cake is in his way now and then. He jumps over it, candles and all, and goes on with
  what he was up to. When he flies, he goes around it. He never walks, slides or plays in front of it.
- They are trick candles, so they go on again. After the third time he lets them burn. Click on the cake
  to light them, and he has another go.
- When something moves on the page, the cake wobbles, or falls down to what is below it. Where there is
  no room for it, it bursts into confetti, and he brings a new one a while later.
- He helps himself to a piece now and then, and what he fires from his launcher that day is confetti.

## At night

From 9 in the evening until 6 in the morning, by the clock of the visitor's device, it is night on the page,
and Dan is ready for it (see below). The moon rises across from the title, with a few stars around it, and
stays up until the morning. It is as full as the real one is that night. That is worked out from the date in
the browser, so nothing is asked for or sent anywhere. For visitors south of the equator it is the other way
around, like in their sky. The moon goes along with Dan: without him, there is none.

## Dan, the sidekick

Dan is all over the home page and the app pages, every day of the year, with his firework launcher.
When the page opens, he leans on its title with the launcher next to him. Then he takes it, waves, and
gets going. What he does next is up to him, and different for everyone.

Now and then he has something to tell. He goes there, points at it, and says it in a speech bubble:

- An app got an update in the last day, or since your last visit. Apps you watch come first, and he
  mentions those from further away too. Press the bubble to open the app.
- On an app's page, when the forecast expects the next update. In the Updates view, an app that most
  likely updates today.
- In a year of updates, who is ahead or who has won, and which day was the busiest.
- When you press a star, that he will keep an eye on that app. A few hints for new visitors, too.

He only repeats what is on the page already, says nothing twice, and leaves more and more time in
between. When nobody has touched the page for a minute he keeps it to himself. What he has said is
remembered in the browser. His bubble stays while the mouse is on it, and never opens under it.

On the page:

- He stands on whatever is there: the title, the search box, the category buttons, the cards of apps
  and updates, the icons of a year and the bars of its ranking, and the footer. Everything gives way
  under his feet and bounces back.
- He climbs the chart of the weekdays: up the side of a tall column, along the others in jumps, and
  back again. On the tallest one he dances. The columns get a little shorter under his weight.
- He walks, runs (and sometimes trips), jumps and climbs from one thing to the next, and keeps up when
  the page scrolls. When what he stands on goes away, he falls and grabs hold of something else, and
  when the cards or the columns change under his feet he jumps up in surprise.
- On New Year's Day and the Fourth of July he fires from his shoulder, over the page. The other
  fireworks go on behind it. On AppWatch's birthday he fires confetti, and on any other day he saves
  his rockets.
- In the footer he has more room, so he is bigger there. He grows on his way down, and gets smaller
  again on his way up.
- In the MS Paint theme he walks along the colors at the bottom of the page, which go down under his
  feet. He dips his brush into one of them and paints a small picture on the wall behind the footer: a
  cat, a boat, a cactus or one of about twenty others. Press a color, and he paints something with that
  one. After a minute and a half a picture crumbles, to make room for the next.
- On Valentine's Day he has a bow instead. He reaches over his shoulder for an arrow, puts it on the
  string, pulls it back with his fingers, shuts one eye and lets go. It flies off behind the page and
  bursts into a heart. Now and then he blows a kiss, too.
- With the arrows on his back there is no room for the launcher that day, so it waits on the title of
  the page. When he wants to go somewhere he whistles, it comes flying, and he rides on it like on a
  surfboard. After that it goes back up by itself. When he needs both hands, to climb for example, he
  hangs the bow on his back.
- At Easter he has a giant carrot on his back, on a strap. To go somewhere he swings it off and rides on
  it, with petals flying out behind it, and mostly slings it back on when he gets there. Sometimes he
  sends it away instead. Then it waits with its tip in the title of the page, and pulls itself out when he
  whistles. He also hops along like a bunny, over the eggs, and bites the ears off a chocolate one. In
  the MS Paint theme he paints eggs, a bunny and a chick on the wall.
- On April Fools' Day he has a propeller on his hat. He holds on to the brim, it starts to whirl, and off
  he goes. Where he lands on a title, a few letters around him turn upside down, and flip back later. He
  opens a can of nuts and a snake jumps out, sits down on a whoopee cushion and looks around
  for who that was, puts on glasses with a big nose and a mustache and looks around as if nobody knew him, and shoots a
  flag that says BANG! He eats a banana, throws the peel over his shoulder, walks back and slips on it, and
  the peel lands on his hat. When nobody has done anything for a few seconds, he throws a cream pie at the
  screen, once per visit. It runs down the glass and is gone soon, or at the first press, key or scroll.
- He carries the launcher in his hands or on his back by its strap, or leaves it standing somewhere
  while he climbs around. To get it back he walks over to it, or whistles and it flies to him.
- The launcher is his jetpack, too: he flies to places that he can't climb to.
- In the fall he rakes up the leaves on the search box, from both sides, with his launcher parked next to
  that. He takes the rake over his shoulder, has a look at the pile, wiggles, runs, and jumps in with both
  arms up. For a while nothing is left of him but a rustle. Then he peeks out, throws leaves around, hops
  out and shakes the rest off. Sometimes he throws the rake down first and forgets where it is. He also
  throws a handful into the air, plays peekaboo behind a big leaf, and kicks them up as he walks.
- On Halloween he has a broom on his back. He swings it off, sits down on it and flies, with his cape and
  a trail of stars behind him, and bats that come along. He slings it back on when he gets there, or
  whistles for it later. He comes as a wizard, a vampire, a skeleton or a pirate, which is up to chance,
  and sometimes changes in a puff of smoke. He lights the pumpkins with a match, one after the other, and
  the bats that come out make him jump. He pulls a sheet over his head and shouts, tosses candy out of a
  bucket into his mouth (the last one hits his nose), and screams when a spider comes down next to him.
- On Thanksgiving he runs after the turkey, which lets him get close and is gone again. He dives for it,
  lands on his belly, spits out a feather and asks whether you can catch it. Often it turns around, and he
  is the one who runs. He
  gets it in the end with a bag of corn: he digs out two handfuls, throws the whole bag after them, and
  sneaks up while it eats. Then he holds it in his arms, ties a blue ribbon around its neck and lets it go,
  and it follows him around. In between he sprays a tower of whipped cream on a piece of pie and gets most
  of it in his face, throws a football up and spikes it, and struts like a turkey until the real one
  answers.
- At night he has a lantern in his hand, and its light on him and on what he stands on. It hangs from its
  handle, so it sways as he walks, and he likes to swing it back and forth. When he sits down or needs his
  hands he puts it down next to him, and picks it up again to go on. He yawns, rubs his eyes, looks at the
  moon and the stars through his spyglass, and falls asleep sooner.
- In between he sits down, reads the newspaper, looks through a magnifying glass, juggles, plays with a
  yo-yo, takes pictures, drinks something, dances, does jumping jacks, slides and does flips. He dozes
  off when nobody moves the mouse or scrolls for a while.
- His hat hops at every shot. Now and then it falls off, and he goes to pick it up.
- He wears a cap most of the year, and a striped nightcap at night. In the fall he has a checked shirt,
  boots and a flat cap. In winter he has boots and a scarf that blows in the wind, with a
  Santa hat until New Year's Day and a knitted hat after that. On Valentine's Day he has a headband
  with two hearts on springs, on April Fools' Day a cap in four colors with a propeller, at Easter a hat
  with bunny ears, on the Fourth of July a striped top hat,
  and on AppWatch's birthday a party hat. On Halloween it depends on his costume, and on Thanksgiving it is
  a turkey.
- When the logo gets a hat, he is the one who puts it on, right after he has arrived or once the number
  of the day is gone. Without him, it is there right away.
- In the snow he leaves footprints. He builds snowmen, gives them a hat, and puts their nose, eyes and
  arms back when they fall off. He throws snowballs, too, and not always past the snowmen.
- He never gets in the way of a click, and moves aside for the pointer.
- The "Dan" switch in the theme menu turns him off and on, and the choice is remembered in the browser.
  He starts switched off under `prefers-reduced-motion`.
- His code is loaded once the page is ready, and he takes it easy in a hidden tab and while he sleeps.

Some of it he only does on certain days, and never on any other. Turning off the snow, the leaves, the
hearts, the pranks, the egg hunt, the fireworks, the balloons, Halloween or Thanksgiving makes it an
ordinary day for him, too.

| When                                 | What he only does then                                                                                                                                                                                                                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fall, September 22 to November 30    | Rakes up the leaves and jumps into the pile, steps on the rake, throws leaves and kicks them up, plays peekaboo behind one, paints a maple leaf                                                                                                                                                  |
| Halloween, October 31                | All of that, and wears a costume, changes it in a puff of smoke, puts a witch's hat on the logo, flies on a broom with bats behind him, lights pumpkins, plays ghost, tosses candy into his mouth, gets a fright from a spider, has a pumpkin for a lantern at night, paints a pumpkin and a bat |
| Thanksgiving, in the United States   | All that he does in the fall, and chases the turkey, dives for it, runs away from it, catches his breath, throws corn to it out of a bag, sneaks up and hugs it, eats a pie, throws a football, plays turkey, puts a turkey hat on the logo, paints a turkey and a pie                           |
| At night, 9 to 6                     | Carries a lantern and swings it, wears a nightcap unless the day has a hat of its own, yawns, looks through his spyglass                                                                                                                                                                         |
| While it snows, December and January | Builds snowmen, gives them a hat and mends them, throws snowballs, leaves footprints, blows on his cold hands, catches flakes with his mouth, drinks something hot, paints a snowman                                                                                                             |
| December                             | Puts a Santa hat on the logo, paints a Christmas tree                                                                                                                                                                                                                                            |
| New Year's Day                       | Fires fireworks                                                                                                                                                                                                                                                                                  |
| Valentine's Day                      | Shoots hearts with his bow, blows kisses, rides on his launcher                                                                                                                                                                                                                                  |
| April Fools' Day, April 1            | Puts a propeller hat on the logo and flies with his own, turns letters upside down, opens a can with a snake in it, sits on a whoopee cushion, wears a disguise, shoots a flag, slips on a banana peel, throws a pie at the screen, paints a disguise and a banana                               |
| Easter, Saturday to Monday           | Puts bunny ears on the logo, carries a carrot and rides on it, paints and hides eggs, catches the ones you find, watches the last one hatch, hops like a bunny, nibbles on a chocolate one, paints an egg, a bunny and a chick                                                                   |
| Fourth of July, in the US            | Puts a top hat on the logo, fires fireworks                                                                                                                                                                                                                                                      |
| AppWatch's birthday, July 14         | Puts a party hat on the logo, brings a cake, makes a wish, blows out the candles, eats a piece, fires confetti, paints a cake                                                                                                                                                                    |

The paintings are for the MS Paint theme, and so is everything he paints on the wall on other days.

## Motion

Things move to show where they come from, or what a press did. The page itself always changes at
once, so nothing has to wait for an animation, gets stuck because of one, or is in the way of a click:

- **Cards glide to their new places** after a search, a filter, another order, or a check that brought
  news. The ones that go fade out where they were, and new ones come up. The ranking of a year and the
  apps of a day do the same.
- **An app's icon and name go along** from its card to the top of its page, and fly back when you go
  back. They also do that from the Updates view, from "Expected soon" and from a year in updates.
- Apps and Updates, and an app's platforms, come in from the side on which their tab is, while the
  highlight slides to the option picked.
- On an app page, the forecast's columns grow up from their baseline, left to right, before the
  likeliest day gets its number, and the days-between-releases columns do the same when "How this
  forecast works" opens. While a forecast is loading, a placeholder of the same size keeps the rest of
  the page in its place.
- Numbers and versions roll over when they change, long notes fold out and in, menus come out of their
  button and go back into it, and check marks are drawn.
- Cards lift a little under the pointer (not on touch screens), and buttons and chips give a little
  when pressed.
- App icons show the app's first letter (on a tile tinted from the app's name) straight away and
  fade in once loaded. Store apps use their store icon, games their official Steam icon, and
  desktop-only software its developer's official GitHub logo where there is one (Unity, Godot,
  Blender, the Epic, GOG and EA launchers, Zen, Tor Browser and QGroundControl); Roblox Studio uses
  the app logo from its current build (mirrored by the Roblox Client Tracker); Arc borrows the icon
  of its iPhone app, Arc Search, which is tracked too. Game icons are cropped from the game's Steam
  cover art. Every icon is requested at one size and remembered for the visit, so an icon that has
  loaded once shows instantly everywhere else, and one that can't load keeps its letter instead of
  popping in later.
- The theme switch reveals the new theme in a circle from the theme button. Watching an app makes the
  star turn, with a few sparks, and the season button does what is on it: the snowflake turns, the
  leaf floats down, the heart beats, the firework bursts, the balloon bobs up and down, the
  pumpkin hops and the turkey struts.
- In MS Paint everything moves in a few big steps, like a cartoon with too few pictures.
- Everything becomes an instant change under `prefers-reduced-motion`.

## Translating release notes

Release notes that aren't in English get a **Translate** button. Browsers with built-in on-device
translation (recent Chrome) translate right there — nothing is sent anywhere — with a "Show
original" toggle. Everywhere else the button opens Google Translate in a new tab with the notes
filled in. AppWatch itself never calls a translation service.
