import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { AppCard } from './components/AppCard.tsx';
import { AppGrid } from './components/AppGrid.tsx';
import { AppPage } from './components/AppPage.tsx';
import type { HistoryState } from './components/AppPage.tsx';
import { Chip } from './components/Chip.tsx';
import { DiscoverySection } from './components/DiscoverySection.tsx';
import type { DiscoveryState } from './components/DiscoverySection.tsx';
import { Dropdown } from './components/Dropdown.tsx';
import {
  AppNotFound,
  LoadFailed,
  LoadingGrid,
  MatchesElsewhere,
  NoAppsYet,
  NoResults,
  NotTracked,
} from './components/EmptyStates.tsx';
import { ExpectedSoon } from './components/ExpectedSoon.tsx';
import type { ExpectedItem } from './components/ExpectedSoon.tsx';
import { Bats } from './components/Bats.tsx';
import { Fireworks } from './components/Fireworks.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import type { SeasonToggle } from './components/Header.tsx';
import { CalendarIcon, GridIcon, PulseIcon, SortIcon } from './components/Icons.tsx';
import type { LogoHat } from './components/Icons.tsx';
import { SearchBar } from './components/SearchBar.tsx';
import { SinceVisit } from './components/SinceVisit.tsx';
import { Dan } from './components/Dan.tsx';
import { Letters } from './components/Letters.tsx';
import type { Garden, PumpkinPatch } from './components/Nest.tsx';
import { EggHunt, GardenContext, Pumpkins } from './components/Nest.tsx';
import { EyesContext, usePranks } from './components/Pranks.tsx';
import { Rolling } from './components/Rolling.tsx';
import { Safe } from './components/Safe.tsx';
import { Snow } from './components/Snow.tsx';
import { Moon } from './components/Moon.tsx';
import { Leaves } from './components/Leaves.tsx';
import { listingLabel, storeLabel } from './components/StoreBadge.tsx';
import { Tabs } from './components/Tabs.tsx';
import { Toast } from './components/Toast.tsx';
import type { ToastMessage } from './components/Toast.tsx';
import { UPDATES_AT_ONCE, UpdatesTimeline } from './components/UpdatesTimeline.tsx';
import type { YearChoice } from './components/YearPage.tsx';
import { DEFAULT_YEAR_CHOICE, YearPage } from './components/YearPage.tsx';
import type { Cadence } from './lib/cadence.ts';
import { cadenceOf, isComing, nextSortTime, whenLabel } from './lib/cadence.ts';
import { CATALOG } from './lib/catalogData.ts';
import { DataLoadError, isDataStale, loadDashboardData, STALE_AFTER_HOURS } from './lib/data.ts';
import type { DiscoveredApp } from './lib/discovery.ts';
import { lookupAppleById, searchAppleByName } from './lib/discovery.ts';
import { isUnresolved } from './lib/filtering.ts';
import { useFlight } from './lib/flight.ts';
import { FRESHNESS_POLL_MS, hasNewerRun, pollStatus } from './lib/freshness.ts';
import type { AppGroup, GroupFilters, Listing, SortKey } from './lib/groups.ts';
import {
  buildGroups,
  DEFAULT_GROUP_FILTERS,
  filterGroups,
  findByAppKey,
  findByListingId,
  hasActiveGroupFilters,
  isGroupWatched,
  visibleCollections,
} from './lib/groups.ts';
import type { HistoryLoad } from './lib/histories.ts';
import { useHistories } from './lib/histories.ts';
import { createLocalAppsStore, LOCAL_APPS_KEY, makeLocalApp } from './lib/localApps.ts';
import type { LocalApp } from './lib/localApps.ts';
import { comeIn, themeReveal } from './lib/motion.ts';
import { usePages } from './lib/pages.ts';
import { readPref, writePref } from './lib/prefs.ts';
import { SHORT_VERSIONS_PREF_KEY, ShortVersionsContext } from './lib/versionDisplay.ts';
import type { View } from './lib/route.ts';
import { appHref, parseRoute, VIEW_HREFS, yearHref } from './lib/route.ts';
import { applyTheme, currentTheme, persistTheme } from './lib/theme.ts';
import type { ThemeId } from './lib/theme.ts';
import type { BatScene } from './lib/seasonal/bats.ts';
import { DAYS } from './lib/seasonal/danDays.ts';
import type { Visit as DanVisit } from './lib/seasonal/danLooks.ts';
import type { DanScene } from './lib/seasonal/danStage.ts';
import type { FireworksScene } from './lib/seasonal/fireworks.ts';
import type { LeafScene } from './lib/seasonal/leaves.ts';
import type { SnowScene } from './lib/seasonal/snow.ts';
import {
  BALLOONS_PREF_KEY,
  FIREWORKS_PREF_KEY,
  DAN_PREF_KEY,
  EGGS_PREF_KEY,
  HALLOWEEN_PREF_KEY,
  HEARTS_PREF_KEY,
  LEAVES_PREF_KEY,
  initialEffect,
  isAprilFools,
  isNight,
  persistEffect,
  PRANKS_PREF_KEY,
  SNOW_PREF_KEY,
  THANKSGIVING_PREF_KEY,
  useSeason,
  visitOn,
} from './lib/seasonal/season.ts';
import type { TimelineEvent } from './lib/timeline.ts';
import { buildTimeline } from './lib/timeline.ts';
import type { Tip } from './lib/tips.ts';
import { appTips, eyesTip, listTips, PAINT_TIP, watchTip, yearTips } from './lib/tips.ts';
import { isNewEvent, isNewSince, useVisit } from './lib/visit.ts';
import { createWatchlist, WATCHLIST_KEY } from './lib/watchlist.ts';
import { yearOf, yearsOnRecord, yearToSee } from './lib/year.ts';
import { appHistoryFile, UPDATES_FILE } from './shared/historyFiles.ts';
import { parseStoreInput, storeUrlFor } from './shared/storeRefs.ts';
import type { AppRecord, Platform, StatusFile, StorePlatform } from './shared/types.ts';
import { appId, PLATFORMS } from './shared/types.ts';

type LoadState =
  | { phase: 'loading' }
  | { phase: 'error'; message: string }
  | {
      phase: 'ready';
      apps: AppRecord[];
      /** When the check ran that wrote them. */
      checkedAt: string | null;
      status: StatusFile | null;
    };

/** How old "now" may get while the page is open. */
const NOW_KEPT_MS = 3_600_000;
const BASE_TITLE = typeof document === 'undefined' ? 'AppWatch' : document.title;
/** How far ahead "Expected soon" looks. */
const SOON_MS = 21 * 86_400_000;

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'next', label: 'Next update' },
  { value: 'name', label: 'Name' },
  { value: 'collection', label: 'Category' },
];

/** What Dan is up to today, for his switch in the theme menu. */
const DAN_IS: Record<DanVisit, string> = {
  'new-year': 'The man with the fireworks',
  valentines: 'The man with the bow and arrows',
  birthday: 'The man with the cake',
  'fourth-of-july': 'The man with the fireworks',
  december: 'Points out updates, plays in the snow',
  winter: 'Points out updates, plays in the snow',
  easter: 'Hides eggs, and catches the ones you find',
  'april-fools': 'Plays tricks on you, and on himself',
  fall: 'Rakes up leaves, points out updates',
  halloween: 'Dresses up, and flies on a broom',
  thanksgiving: 'Chases a turkey across the page',
  everyday: 'Walks around, points out updates',
};

type CadenceFor = (id: string) => Cadence;

/** When each listing's next update is likely, worked out when first needed. */
function cadencesOf(load: HistoryLoad | undefined, now: Date): CadenceFor | null {
  if (load?.phase !== 'ready') return null;
  const { file, model } = load;
  const known = new Map<string, Cadence>();
  return (id) => {
    const cadence = known.get(id) ?? cadenceOf(id, file.entries, now, model);
    known.set(id, cadence);
    return cadence;
  };
}

function historyFor(
  load: HistoryLoad | undefined,
  id: string,
  cadenceFor: CadenceFor | null,
): HistoryState {
  if (load?.phase === 'ready' && cadenceFor) {
    return {
      phase: 'ready',
      entries: load.file.entries[id] ?? [],
      cadence: cadenceFor(id),
      record: load.model?.listings[id] ?? null,
    };
  }
  if (load?.phase === 'error') return { phase: 'error' };
  return { phase: 'loading' };
}

function localToListing(local: LocalApp): Listing {
  return {
    id: local.id,
    platform: local.platform,
    storeId: local.storeId,
    name: local.name,
    developer: local.developer,
    iconUrl: local.iconUrl,
    storeUrl: local.storeUrl,
    currentVersion: local.version,
    previousVersion: null,
    releaseDate: local.releaseDate,
    releaseNotes: null,
    category: local.category,
    bundleId: null,
    price: local.price,
    rating: local.rating,
    ratingCount: local.ratingCount,
    firstTrackedAt: local.addedAt,
    lastCheckedAt: local.refreshedAt,
    lastUpdatedAt: null,
    checkStatus: 'pending',
    checkError: null,
    updateDetected: false,
    source: 'local',
  };
}

function discoveredToLocal(app: DiscoveredApp): LocalApp {
  return makeLocalApp({
    platform: app.platform,
    storeId: app.storeId,
    name: app.name,
    developer: app.developer,
    iconUrl: app.iconUrl,
    storeUrl: app.storeUrl,
    version: app.version,
    releaseDate: app.releaseDate,
    category: app.category,
    price: app.price,
    rating: app.rating,
    ratingCount: app.ratingCount,
    resolved: true,
  });
}

export function App() {
  const [load, setLoad] = useState<LoadState>({ phase: 'loading' });
  const [filters, setFilters] = useState<GroupFilters>(DEFAULT_GROUP_FILTERS);
  const { route, from, arrival, showView, swap, goBack } = usePages();
  /** What the list shows, or did before another page was opened. */
  const lastList = useRef<View>('apps');
  if (route.page === 'list') lastList.current = route.view;
  const view = lastList.current;
  /** The same for the year in updates. */
  const lastYear = useRef<number | null>(null);
  if (route.page === 'year') lastYear.current = route.year;
  const openYear = lastYear.current;
  const [yearChoice, setYearChoice] = useState<YearChoice>(DEFAULT_YEAR_CHOICE);
  /** Kept here as well, or the way back from one of the older updates would lead to the top. */
  const [updatesShown, setUpdatesShown] = useState(UPDATES_AT_ONCE);
  const [theme, setTheme] = useState<ThemeId>(currentTheme);
  const histories = useHistories();
  const [discovery, setDiscovery] = useState<DiscoveryState>({ phase: 'idle' });
  const [localRefreshing, setLocalRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [shortVersions, setShortVersions] = useState(
    () => readPref(SHORT_VERSIONS_PREF_KEY) !== '0',
  );
  const changeShortVersions = useCallback((on: boolean) => {
    writePref(SHORT_VERSIONS_PREF_KEY, on ? '1' : '0');
    setShortVersions(on);
  }, []);

  const today = useSeason(visitOn);
  const night = useSeason(isNight);
  const { snow: snowSeason, leaves: leafSeason, logo: hatOfToday } = DAYS[today];
  const aprilFirst = useSeason(isAprilFools);
  const newYear = today === 'new-year';
  const valentinesDay = today === 'valentines';
  const easter = today === 'easter';
  const fourthOfJuly = today === 'fourth-of-july';
  const birthday = today === 'birthday';
  const halloweenDay = today === 'halloween';
  const show = useRef<FireworksScene>(null);
  const [snow, setSnow] = useState(() => initialEffect(SNOW_PREF_KEY));
  const [leaves, setLeaves] = useState(() => initialEffect(LEAVES_PREF_KEY));
  const [halloween, setHalloween] = useState(() => initialEffect(HALLOWEEN_PREF_KEY));
  const [thanksgiving, setThanksgiving] = useState(() => initialEffect(THANKSGIVING_PREF_KEY));
  const [hearts, setHearts] = useState(() => initialEffect(HEARTS_PREF_KEY));
  const [fireworks, setFireworks] = useState(() => initialEffect(FIREWORKS_PREF_KEY));
  const [balloons, setBalloons] = useState(() => initialEffect(BALLOONS_PREF_KEY));
  // Eggs hold still, so they are there without motion, too.
  const [eggs, setEggs] = useState(() => readPref(EGGS_PREF_KEY) !== '0');
  /** Whether they have been turned on just now, instead of having been on all the time. */
  const eggsAgain = useRef(false);
  const [pranks, setPranks] = useState(() => initialEffect(PRANKS_PREF_KEY));
  const [garden, setGarden] = useState<Garden | null>(null);
  const [pumpkins, setPumpkins] = useState<PumpkinPatch | null>(null);
  const snowScene = useRef<SnowScene>(null);
  const leafScene = useRef<LeafScene>(null);
  const batScene = useRef<BatScene>(null);
  const danScene = useRef<DanScene>(null);
  const [dan, setDan] = useState(() => initialEffect(DAN_PREF_KEY));
  const changeDan = useCallback((on: boolean) => {
    persistEffect(DAN_PREF_KEY, on);
    setDan(on);
  }, []);
  /** What Dan is here for. When that is turned off, it is an ordinary day. */
  const isOn: Record<DanVisit, boolean> = {
    ...{ 'new-year': snow, december: snow, winter: snow, fall: leaves, halloween },
    // The turkey is his. Without him, this is a day in the fall like any other.
    thanksgiving: thanksgiving || !dan,
    ...{ valentines: hearts, easter: eggs, 'april-fools': pranks },
    ...{ 'fourth-of-july': fireworks, birthday: balloons },
    everyday: true,
  };
  const visit = isOn[today] ? today : 'everyday';
  const layoutRef = useRef<HTMLDivElement>(null);
  // Also at Easter, when that is on the same day.
  const { Eyes, upright } = usePranks({
    on: aprilFirst && isOn[today],
    ready: load.phase === 'ready',
    page: layoutRef,
    dan: danScene,
  });
  /** What he has to say right away. */
  const [danNews, setDanNews] = useState<Tip | null>(null);
  /** On which day he has put its hat on the logo. Without him, it is there right away. */
  const [crownedOn, setCrownedOn] = useState<DanVisit | null>(null);
  const crown = useCallback(() => setCrownedOn(today), [today]);
  const crowned = crownedOn === today;
  const waitsForHat = dan && visit === today && !crowned;
  const logoHat: LogoHat | null =
    hatOfToday && !waitsForHat ? { kind: hatOfToday, fresh: crowned } : null;
  const changeSnow = useCallback((on: boolean) => {
    persistEffect(SNOW_PREF_KEY, on);
    setSnow(on);
  }, []);
  const changeLeaves = useCallback((on: boolean) => {
    persistEffect(LEAVES_PREF_KEY, on);
    setLeaves(on);
  }, []);
  const changeHalloween = useCallback((on: boolean) => {
    persistEffect(HALLOWEEN_PREF_KEY, on);
    setHalloween(on);
  }, []);
  const changeThanksgiving = useCallback((on: boolean) => {
    persistEffect(THANKSGIVING_PREF_KEY, on);
    setThanksgiving(on);
  }, []);
  const changeHearts = useCallback((on: boolean) => {
    persistEffect(HEARTS_PREF_KEY, on);
    setHearts(on);
  }, []);
  const changeEggs = useCallback((on: boolean) => {
    persistEffect(EGGS_PREF_KEY, on);
    eggsAgain.current = on;
    setEggs(on);
  }, []);
  const changePranks = useCallback((on: boolean) => {
    persistEffect(PRANKS_PREF_KEY, on);
    setPranks(on);
  }, []);
  const changeFireworks = useCallback((on: boolean) => {
    persistEffect(FIREWORKS_PREF_KEY, on);
    setFireworks(on);
  }, []);
  const changeBalloons = useCallback((on: boolean) => {
    persistEffect(BALLOONS_PREF_KEY, on);
    setBalloons(on);
  }, []);
  /** The button in the header, for what there is today. */
  const snowButton: SeasonToggle = {
    ...{ icon: 'snow', label: newYear ? 'Snow and fireworks' : 'Snow' },
    ...{ on: snow, onChange: changeSnow },
  };
  const leafButton: SeasonToggle = {
    ...{ icon: 'leaves', label: 'Leaves' },
    ...{ on: leaves, onChange: changeLeaves },
  };
  const seasonButtons: Record<DanVisit, SeasonToggle | null> = {
    ...{ 'new-year': snowButton, december: snowButton, winter: snowButton },
    fall: leafButton,
    halloween: {
      ...{ icon: 'pumpkins', label: 'Halloween' },
      ...{ on: halloween, onChange: changeHalloween },
    },
    thanksgiving: dan
      ? {
          ...{ icon: 'turkey', label: 'Thanksgiving' },
          ...{ on: thanksgiving, onChange: changeThanksgiving },
        }
      : leafButton,
    valentines: { icon: 'hearts', label: 'Hearts', on: hearts, onChange: changeHearts },
    easter: {
      ...{ icon: 'eggs', label: 'Egg hunt', count: garden },
      ...{ on: eggs, onChange: changeEggs },
    },
    'april-fools': { icon: 'pranks', label: 'Pranks', on: pranks, onChange: changePranks },
    'fourth-of-july': {
      ...{ icon: 'fireworks', label: 'Fireworks' },
      ...{ on: fireworks, onChange: changeFireworks },
    },
    birthday: { icon: 'balloons', label: 'Balloons', on: balloons, onChange: changeBalloons },
    everyday: null,
  };

  const searchRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const refreshing = useRef(false);
  /** The file with the history of the app that is open. */
  const openFile = useRef<string | null>(null);

  const watchlist = useMemo(() => createWatchlist(), []);
  const [watchedIds, setWatchedIds] = useState<ReadonlySet<string>>(() => watchlist.ids());

  const localStore = useMemo(() => createLocalAppsStore(), []);
  const [localApps, setLocalApps] = useState<LocalApp[]>(() => localStore.list());
  // Another tab changed one of them.
  useEffect(() => {
    const onStorage = ({ key }: StorageEvent) => {
      if (key === null || key === WATCHLIST_KEY) {
        watchlist.reload();
        setWatchedIds(watchlist.ids());
      }
      if (key === null || key === LOCAL_APPS_KEY) {
        localStore.reload();
        setLocalApps(localStore.list());
      }
    };
    addEventListener('storage', onStorage);
    return () => removeEventListener('storage', onStorage);
  }, [watchlist, localStore]);

  // One "now" for everything on the page, so forecasts don't shift while
  // reading. It moves on when the page stays open for long.
  const [now, setNow] = useState(() => new Date());

  const showToast = useCallback((text: string, action?: ToastMessage['action']) => {
    setToast({ id: Date.now(), text, action });
  }, []);
  const dropToast = useCallback(() => setToast(null), []);

  const { loads, want: wantHistory, retry: retryHistory, refresh: refreshHistories } = histories;

  /**
   * Load the app data. A soft refresh (when a newer check has been deployed)
   * swaps the data in place, keeping filters, scroll position and the open
   * page, and says so briefly.
   */
  const fetchData = useCallback(
    (soft = false) => {
      if (soft && refreshing.current) return;
      refreshing.current = true;
      if (!soft) setLoad({ phase: 'loading' });
      // With the history that goes with it, if that is in use.
      Promise.all([loadDashboardData(), soft ? refreshHistories(openFile.current) : null])
        .then(([{ apps, status }, showHistories]) => {
          setLoad({ phase: 'ready', apps: apps.apps, checkedAt: apps.generatedAt, status });
          setNow(new Date());
          showHistories?.();
          if (soft) {
            const updates = status?.updatesDetected ?? 0;
            showToast(
              `Refreshed with the latest check${
                updates > 0 ? ` · ${updates} new update${updates === 1 ? '' : 's'}` : ''
              }`,
            );
          }
        })
        .catch((error: unknown) => {
          if (soft) return; // keep showing the data we already have
          setLoad({
            phase: 'error',
            message:
              error instanceof DataLoadError ? error.message : 'Something unexpected went wrong.',
          });
        })
        .finally(() => {
          refreshing.current = false;
        });
    },
    [showToast, refreshHistories],
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Someone is about to open an app or the updates: load their history a moment earlier.
  const aboutToOpen = useRef<ReturnType<typeof setTimeout>>();
  const expectHistory = useCallback(
    (event: Event) => {
      clearTimeout(aboutToOpen.current);
      const target = event.target as Element;
      const link =
        target.closest?.('.card')?.querySelector('.card__link') ??
        target.closest?.('a[href^="#/"]');
      const next = link ? parseRoute(link.getAttribute('href') ?? '') : null;
      const name =
        target.closest?.('.view-tabs') || next?.page === 'list' || next?.page === 'year'
          ? UPDATES_FILE
          : next && 'appKey' in next
            ? appHistoryFile(next.appKey)
            : null;
      // Not for every card that the pointer passes over.
      if (name) aboutToOpen.current = setTimeout(() => wantHistory(name), 60);
    },
    [wantHistory],
  );

  // While the page is visible, re-check the site's own status.json every few
  // minutes and when the tab regains focus; a newer deployed check is loaded
  // automatically. The stores are never contacted from the browser.
  const loadedRunAt = load.phase === 'ready' ? (load.status?.lastRunAt ?? null) : null;
  useEffect(() => {
    if (load.phase !== 'ready') return;
    let cancelled = false;
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      setNow((before) => (Date.now() - before.getTime() > NOW_KEPT_MS ? new Date() : before));
      const polled = await pollStatus();
      if (!cancelled && polled && hasNewerRun(loadedRunAt, polled.lastRunAt)) fetchData(true);
    };
    const interval = setInterval(check, FRESHNESS_POLL_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, [load.phase, loadedRunAt, fetchData]);

  // Another platform of the same app isn't another page: Back leads out of it.
  const selectListing = useCallback((listingId: string) => swap(appHref(listingId)), [swap]);

  /* ------------------------------ Data model ------------------------------ */

  const loading = load.phase === 'loading';
  const loadedApps = load.phase === 'ready' ? load.apps : [];
  const status = load.phase === 'ready' ? load.status : null;
  const trackedListings = useMemo(
    () =>
      loadedApps
        .filter((app) => !isUnresolved(app))
        .map((app): Listing => ({ ...app, source: 'tracked' })),
    [loadedApps],
  );
  const trackedIds = useMemo(() => new Set(trackedListings.map((l) => l.id)), [trackedListings]);
  const localListings = useMemo(
    () => localApps.filter((local) => !trackedIds.has(local.id)).map(localToListing),
    [localApps, trackedIds],
  );
  const groups = useMemo(
    () => buildGroups(CATALOG, trackedListings, localListings),
    [trackedListings, localListings],
  );
  // Before the apps are in, every category of the catalog, so nothing moves later.
  const collections = useMemo(
    () => (loading ? CATALOG.collections : visibleCollections(CATALOG, groups)),
    [loading, groups],
  );
  const collectionOrder = useMemo(() => collections.map((c) => c.id), [collections]);
  // "Your watches" goes away with the last app in it.
  useLayoutEffect(() => {
    if (filters.collection === 'all' || collectionOrder.length === 0) return;
    if (!collectionOrder.includes(filters.collection)) {
      setFilters((prev) => ({ ...prev, collection: 'all' }));
    }
  }, [collectionOrder, filters.collection]);
  const collectionLabels = useMemo(
    () => new Map(collections.map((c) => [c.id, c.label])),
    [collections],
  );
  const knownIds = useMemo(
    () => new Set([...trackedIds, ...localListings.map((l) => l.id)]),
    [trackedIds, localListings],
  );

  const updates = loads[UPDATES_FILE];
  // Shared, so the cards and the Updates view say the same.
  const cadenceFor = useMemo(() => cadencesOf(updates, now), [updates, now]);
  /**
   * The listing of an app expected to update soonest, among those given;
   * with `comingOnly`, leaving out what is late, has gone quiet or may be out already.
   */
  const soonest = useCallback(
    (group: AppGroup, comingOnly = false): { listing: Listing; cadence: Cadence } | null => {
      let best: { listing: Listing; cadence: Cadence } | null = null;
      if (!cadenceFor || group.source !== 'tracked') return null;
      for (const listing of group.listings) {
        const cadence = cadenceFor(listing.id);
        if (comingOnly && !isComing(cadence)) continue;
        if (!best || nextSortTime(cadence) < nextSortTime(best.cadence)) {
          best = { listing, cadence };
        }
      }
      return best;
    },
    [cadenceFor],
  );
  // Per listing, so "Next update" with a platform filter sorts by that platform.
  const byNext = filters.sort === 'next';
  const nextTimes = useMemo(
    () =>
      new Map(
        cadenceFor && byNext
          ? trackedListings.map(({ id }) => [id, nextSortTime(cadenceFor(id))] as const)
          : [],
      ),
    [cadenceFor, byNext, trackedListings],
  );
  /** "Next: likely tomorrow · App Store" for a card, from its soonest shown listing. */
  const nextHint = useCallback(
    (group: AppGroup): string | null => {
      if (!cadenceFor) return null;
      const best = soonest(group);
      const when = best ? whenLabel(best.cadence, now) : null;
      if (!best || !when) return 'No forecast yet';
      return `Next: ${when.charAt(0).toLowerCase()}${when.slice(1)} · ${listingLabel(best.listing)}`;
    },
    [cadenceFor, soonest, now],
  );
  // What got updates since the last visit, the watched apps first.
  const {
    since,
    before: lastVisit,
    dismiss: dismissNew,
  } = useVisit(load.phase === 'ready' ? load.checkedAt : null, FRESHNESS_POLL_MS);
  const newIds = useMemo(
    () => new Set(trackedListings.filter((l) => isNewSince(l, since)).map((l) => l.id)),
    [trackedListings, since],
  );
  const newGroups = useMemo(
    () =>
      filterGroups(
        groups,
        { ...DEFAULT_GROUP_FILTERS, newOnly: true },
        watchedIds,
        undefined,
        undefined,
        undefined,
        newIds,
      ),
    [groups, watchedIds, newIds],
  );
  const panelRef = useRef<HTMLDivElement>(null);
  /** Both buttons go away when pressed. The keyboard goes on from the same place. */
  const showNew = useCallback(() => {
    setFilters(({ sort }) => ({ ...DEFAULT_GROUP_FILTERS, sort, newOnly: true }));
    panelRef.current?.focus({ preventScroll: true });
  }, []);
  const hideNew = useCallback(() => {
    dismissNew();
    panelRef.current?.focus({ preventScroll: true });
  }, [dismissNew]);

  // Eggs are hidden on the cards of these, by where they are on the page without any filter.
  // On Halloween there are pumpkins on some of them.
  const huntOn = easter && eggs && load.phase === 'ready';
  const pumpkinsOn = halloweenDay && halloween && load.phase === 'ready';
  const nestsOn = huntOn || pumpkinsOn;
  const nestKeys = useMemo(
    () =>
      nestsOn
        ? filterGroups(groups, DEFAULT_GROUP_FILTERS, watchedIds, collectionOrder)
            .filter(({ source }) => source === 'tracked')
            .map(({ key }) => key)
        : [],
    [nestsOn, groups],
  );

  const filteredGroups = useMemo(
    () => filterGroups(groups, filters, watchedIds, collectionOrder, undefined, nextTimes, newIds),
    [groups, filters, watchedIds, collectionOrder, nextTimes, newIds],
  );
  // How many apps a search without results would find without the other filters.
  const elsewhere = useMemo(
    () =>
      filteredGroups.length > 0 || filters.query.trim() === ''
        ? 0
        : filterGroups(groups, { ...DEFAULT_GROUP_FILTERS, query: filters.query }, watchedIds)
            .length,
    [filteredGroups, groups, filters.query, watchedIds],
  );
  const presentPlatforms = useMemo(
    () => PLATFORMS.filter((p) => groups.some((g) => g.listings.some((l) => l.platform === p))),
    [groups],
  );

  // The Updates view: what's expected and what came out, for the same filters.
  const updatesScope = useMemo(
    () =>
      view === 'updates'
        ? filterGroups(
            groups,
            { ...filters, recentOnly: false },
            watchedIds,
            collectionOrder,
            undefined,
            undefined,
            newIds,
          )
        : [],
    [view, groups, filters, watchedIds, collectionOrder, newIds],
  );
  const expected = useMemo<ExpectedItem[]>(() => {
    const items: ExpectedItem[] = [];
    for (const group of updatesScope) {
      const next = soonest(group, true);
      if (next && nextSortTime(next.cadence) < now.getTime() + SOON_MS) {
        items.push({ group, ...next });
      }
    }
    return items.sort((a, b) => nextSortTime(a.cadence) - nextSortTime(b.cadence)).slice(0, 8);
  }, [updatesScope, soonest, now]);
  const isNew = useCallback((event: TimelineEvent) => isNewEvent(event, since), [since]);
  const timeline = useMemo(() => {
    if (updates?.phase !== 'ready') return [];
    const events = buildTimeline(updatesScope, updates.file);
    return filters.newOnly ? events.filter(isNew) : events;
  }, [updates, updatesScope, filters.newOnly, isNew]);

  // The year in updates, which has filters of its own. It is kept while an app is open.
  const years = useMemo(() => yearsOnRecord(groups, now), [groups, now]);
  const review = useMemo(() => {
    if (openYear === null || !years.includes(openYear)) return null;
    if (updates?.phase !== 'ready' || load.phase !== 'ready') return null;
    const { platform, watchedOnly } = yearChoice;
    const scope = filterGroups(
      groups,
      { ...DEFAULT_GROUP_FILTERS, platform, watchedOnly: watchedOnly && watchedIds.size > 0 },
      watchedIds,
    );
    return yearOf(openYear, scope, updates.file);
  }, [openYear, years, updates, load.phase, yearChoice, groups, watchedIds]);
  // The way to it, around the end of the year: from December on, and until the end of January.
  const seeYear = load.phase === 'ready' && snowSeason ? yearToSee(years, now) : null;

  const found =
    route.page !== 'app'
      ? null
      : 'listingId' in route
        ? findByListingId(groups, route.listingId)
        : findByAppKey(groups, route.appKey, route.platform);

  // The version history that this page needs. A link says which app it is before
  // the apps are in.
  const openKey =
    route.page !== 'app'
      ? null
      : 'appKey' in route
        ? route.appKey
        : found?.group.source === 'tracked'
          ? found.group.key
          : null;
  openFile.current = openKey === null ? null : appHistoryFile(openKey);
  const openName = openFile.current;
  const openHistory = openName === null ? undefined : loads[openName];
  const openCadenceFor = useMemo(() => cadencesOf(openHistory, now), [openHistory, now]);
  const wantsUpdates =
    route.page === 'year' ||
    (route.page === 'list' && (view === 'updates' || filters.sort === 'next'));
  useEffect(() => {
    if (openName !== null) wantHistory(openName);
    if (wantsUpdates) wantHistory(UPDATES_FILE);
  }, [openName, wantsUpdates, loads, wantHistory]);

  // What there is on this page for Dan to point out.
  const pageTips = useMemo((): Tip[] => {
    if (!dan) return [];
    if (route.page === 'app') {
      if (!found) return [];
      const { group, listing } = found;
      const cadence = group.source === 'tracked' ? (openCadenceFor?.(listing.id) ?? null) : null;
      return appTips(group, listing, cadence, isGroupWatched(group, watchedIds), now);
    }
    if (route.page === 'year') {
      // Of all apps, or he would find another winner with every filter.
      const isAll = yearChoice.platform === 'all' && !yearChoice.watchedOnly;
      return review && isAll ? yearTips(review, now) : [];
    }
    return listTips({
      ...{ watchedIds, newIds, expected, view, now, year: seeYear },
      groups: view === 'apps' ? filteredGroups : updatesScope,
      storeName: listingLabel,
    });
  }, [
    dan,
    route.page,
    found?.group,
    found?.listing,
    openCadenceFor,
    watchedIds,
    newIds,
    expected,
    view,
    now,
    filteredGroups,
    updatesScope,
    review,
    yearChoice,
    seeYear,
  ]);
  /** And on every page. */
  const tips = useMemo(
    () =>
      dan
        ? [
            ...pageTips,
            ...((garden ?? pumpkins)?.tips ?? []),
            ...(theme === 'ms-paint' ? [PAINT_TIP] : []),
            ...(aprilFirst && pranks ? [eyesTip(new Date().getFullYear())] : []),
          ]
        : pageTips,
    [pageTips, garden, pumpkins, dan, theme, aprilFirst, pranks],
  );

  // Older links (#app=apple%3A123) are rewritten to the readable form.
  useEffect(() => {
    if (found && location.hash.startsWith('#app=')) swap(appHref(found.listing.id));
  }, [found?.listing.id]);

  // Scroll and focus after the page has switched, before it is painted.
  const leftGroupKey = useRef<string | null>(null);
  useLayoutEffect(() => {
    const place = arrival.current;
    if (place === null) return;
    // Not before there is something to scroll to.
    const isThere = route.page === 'year' ? review !== null : load.phase === 'ready';
    if (route.page !== 'app' && !isThere && place.top > 0) return;
    arrival.current = null;
    window.scrollTo(0, place.top);
    const goal =
      route.page === 'app'
        ? document.getElementById('app-title')
        : (place.link() ??
          document.querySelector<HTMLElement>(
            route.page === 'year'
              ? '#year-title'
              : `.card[data-key="${CSS.escape(leftGroupKey.current ?? '')}"] .card__link`,
          ));
    goal?.focus({ preventScroll: true });
  });

  useFlight(found?.group.key ?? null);
  // The first time that there are cards to see, they come up one after another.
  const arrives = useRef(route.page === 'list');
  const showsCards = route.page === 'list' && load.phase === 'ready' && view === 'apps';
  useEffect(() => {
    if (showsCards || route.page !== 'list') arrives.current = false;
  }, [showsCards, route.page]);
  // Updates are to the right of the apps.
  const lastRoute = useRef(route);
  useLayoutEffect(() => {
    const switched = lastRoute.current.page === 'list' && lastRoute.current.view !== view;
    if (switched) comeIn(panelRef.current, view === 'updates' ? 1 : -1);
    lastRoute.current = route;
  }, [route]);

  useEffect(() => {
    if (found) leftGroupKey.current = found.group.key;
    const title = found
      ? `${found.group.name} updates`
      : route.page === 'year'
        ? `${route.year} in updates`
        : route.page === 'list' && view === 'updates'
          ? 'All updates'
          : null;
    document.title = title ? `${title} · AppWatch` : BASE_TITLE;
  }, [found?.group.key, found?.group.name, route, view]);

  /* ------------------------------- Actions -------------------------------- */

  const updateFilters = useCallback((next: Partial<GroupFilters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(({ sort }) => ({ ...DEFAULT_GROUP_FILTERS, sort }));
    setDiscovery({ phase: 'idle' });
  }, []);

  /** Keep the search (and the order), drop what narrows it. */
  const searchAll = useCallback(() => {
    setFilters(({ query, sort }) => ({ ...DEFAULT_GROUP_FILTERS, query, sort }));
  }, []);

  const changeTheme = useCallback((next: ThemeId, origin: HTMLElement | null) => {
    themeReveal(
      () => {
        applyTheme(next);
        persistTheme(next);
        setTheme(next);
      },
      origin,
      next === 'ms-paint',
    );
  }, []);

  const removeLocalGroup = useCallback(
    (group: AppGroup) => {
      const removed = localApps.filter((local) => group.listings.some((l) => l.id === local.id));
      let list = localApps;
      for (const local of removed) list = localStore.remove(local.id);
      setLocalApps(list);
      showToast(`Removed ${group.name}`, {
        label: 'Undo',
        run: () => {
          let restored = localStore.list();
          for (const local of removed) restored = localStore.save(local);
          setLocalApps(restored);
        },
      });
    },
    [localApps, localStore, showToast],
  );

  const toggleWatch = useCallback(
    (group: AppGroup) => {
      if (group.source === 'local') {
        removeLocalGroup(group);
        return;
      }
      const watching = isGroupWatched(group, watchedIds);
      watchlist.setMany(
        group.listings.map((l) => l.id),
        !watching,
      );
      setWatchedIds(watchlist.ids());
      setDanNews(watching ? null : watchTip(group));
    },
    [removeLocalGroup, watchedIds, watchlist],
  );

  /* ------------------------------- Discovery ------------------------------ */

  const parsedRef = useMemo(() => parseStoreInput(filters.query), [filters.query]);

  const submitSearch = useCallback(() => {
    const input = filters.query.trim();
    if (input.length < 2) return;
    if (view === 'updates') {
      // Its updates are right here already.
      if (updatesScope.length > 0) return;
      showView('apps');
    }
    if (parsedRef && knownIds.has(appId(parsedRef.platform, parsedRef.storeId))) return;
    if (parsedRef?.platform === 'google') return; // offered as a local save; nothing to fetch
    setDiscovery({ phase: 'loading', input });
    const request =
      parsedRef?.platform === 'apple'
        ? lookupAppleById(parsedRef.storeId, { country: parsedRef.country })
        : searchAppleByName(input);
    request.then((outcome) => {
      setDiscovery((current) =>
        current.phase === 'loading' && current.input === input
          ? { phase: 'done', input, outcome }
          : current,
      );
    });
  }, [filters.query, parsedRef, knownIds, view, updatesScope, showView]);

  const addDiscovered = useCallback(
    (app: DiscoveredApp) => {
      setLocalApps(localStore.save(discoveredToLocal(app)));
      showToast(`Saved ${app.name} in this browser`);
    },
    [localStore, showToast],
  );

  const addUnresolved = useCallback(
    (ref: { platform: StorePlatform; storeId: string; country?: string }) => {
      const list = localStore.save(
        makeLocalApp({
          platform: ref.platform,
          storeId: ref.storeId,
          name: ref.storeId,
          developer: null,
          iconUrl: null,
          storeUrl: storeUrlFor(ref),
          version: null,
          releaseDate: null,
          category: null,
          price: null,
          rating: null,
          ratingCount: null,
          resolved: false,
        }),
      );
      setLocalApps(list);
      showToast(`Saved ${ref.storeId} in this browser`);
    },
    [localStore, showToast],
  );

  const refreshLocal = useCallback(
    (id: string) => {
      const local = localApps.find((app) => app.id === id);
      if (!local || local.platform !== 'apple' || localRefreshing) return;
      setLocalRefreshing(true);
      lookupAppleById(local.storeId)
        .then((outcome) => {
          if (outcome.kind === 'resolved' && outcome.apps[0]) {
            const fresh = discoveredToLocal(outcome.apps[0]);
            setLocalApps(localStore.save({ ...fresh, addedAt: local.addedAt }));
          }
        })
        .finally(() => setLocalRefreshing(false));
    },
    [localApps, localStore, localRefreshing],
  );

  // "/" jumps to search on the list page from anywhere that isn't a text field.
  useEffect(() => {
    if (route.page !== 'list') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [route.page]);

  /* -------------------------------- Render -------------------------------- */

  const ready = load.phase === 'ready';
  // Updates have no order to choose, and aren't only from this week.
  const active = hasActiveGroupFilters(
    view === 'updates' ? { ...filters, recentOnly: false } : filters,
  );

  const platformOptions: { value: 'all' | Platform; label: string }[] = [
    { value: 'all', label: 'All platforms' },
    ...presentPlatforms.map((platform) => ({ value: platform, label: storeLabel(platform) })),
  ];

  const collectionTabs = [
    { value: 'all', label: 'All' },
    ...collections.map((c) => ({ value: c.id, label: c.label })),
  ];

  const selectedLocal =
    found?.listing.source === 'local'
      ? (localApps.find((local) => local.id === found.listing.id) ?? null)
      : null;

  const appPage =
    route.page === 'app' ? (
      found ? (
        <AppPage
          key={found.group.key}
          group={found.group}
          visited={dan}
          listing={found.listing}
          collectionLabel={collectionLabels.get(found.group.collection) ?? null}
          history={historyFor(openHistory, found.listing.id, openCadenceFor)}
          watched={isGroupWatched(found.group, watchedIds)}
          now={now}
          onRetryHistory={() => openName !== null && retryHistory(openName)}
          onSelectListing={selectListing}
          onToggleWatch={() => toggleWatch(found.group)}
          from={from}
          onBack={goBack}
          onRefreshLocal={selectedLocal ? refreshLocal : undefined}
          localRefreshing={localRefreshing}
          localAddedAt={selectedLocal?.addedAt ?? null}
        />
      ) : load.phase === 'error' ? (
        <LoadFailed message={load.message} onRetry={() => fetchData()} />
      ) : ready ? (
        <AppNotFound />
      ) : (
        <div class="app-page" aria-hidden="true">
          <div class="loading-lines">
            <span class="skeleton skeleton--icon skeleton--icon-lg" />
            <span class="skeleton skeleton--line" style={{ width: '40%' }} />
            <span class="skeleton skeleton--line" style={{ width: '25%' }} />
          </div>
        </div>
      )
    ) : null;

  const yearPage =
    route.page === 'year' ? (
      <YearPage
        year={route.year}
        day={route.day}
        years={ready ? years : null}
        review={review}
        failed={load.phase === 'error' || updates?.phase === 'error'}
        choice={yearChoice}
        platforms={platformOptions}
        watching={watchedIds.size > 0}
        now={now}
        visited={dan}
        from={from}
        returns={lastRoute.current.page === 'app'}
        onBack={goBack}
        onChoose={(next) => setYearChoice((before) => ({ ...before, ...next }))}
        onRetry={() => (load.phase === 'error' ? fetchData() : retryHistory(UPDATES_FILE))}
        onSwap={swap}
      />
    ) : null;

  return (
    <ShortVersionsContext.Provider value={shortVersions}>
      {huntOn ? (
        <EggHunt
          apps={nestKeys}
          dan={dan}
          scene={danScene}
          again={eggsAgain.current}
          onChange={setGarden}
        />
      ) : null}
      {pumpkinsOn ? <Pumpkins apps={nestKeys} bats={batScene} onChange={setPumpkins} /> : null}
      <Safe>
        {dan ? (
          <Moon
            up={night}
            ready={load.phase !== 'loading'}
            haunted={visit === 'halloween'}
            aside={appPage ? null : yearPage ? 'higher' : seeYear !== null ? 'left' : null}
          />
        ) : null}
        {snowSeason ? (
          <Snow on={snow} theme={theme} fireworks={newYear} show={show} scene={snowScene} />
        ) : null}
        {leafSeason ? <Leaves on={leaves && isOn[today]} theme={theme} scene={leafScene} /> : null}
        {halloweenDay ? <Bats on={halloween} theme={theme} scene={batScene} /> : null}
        {valentinesDay ? (
          <Fireworks occasion="valentines" on={hearts} theme={theme} scene={show} />
        ) : null}
        {fourthOfJuly ? (
          <Fireworks occasion="fourth-of-july" on={fireworks} theme={theme} scene={show} />
        ) : null}
        {birthday ? (
          <Fireworks occasion="birthday" on={balloons} theme={theme} scene={show} />
        ) : null}
      </Safe>
      <EyesContext.Provider value={Eyes}>
        <GardenContext.Provider value={garden ?? pumpkins}>
          <div ref={layoutRef} class={`layout${dan ? ' is-visited' : ''}`}>
            <a
              class="skip-link"
              href="#main"
              onClick={(event) => {
                event.preventDefault();
                mainRef.current?.focus();
              }}
            >
              Skip to content
            </a>
            <Header
              theme={theme}
              onThemeChange={changeTheme}
              shortVersions={shortVersions}
              onShortVersionsChange={changeShortVersions}
              hat={logoHat}
              rider={garden?.rider}
              season={seasonButtons[today]}
              dan={{ on: dan, description: DAN_IS[visit] }}
              onDanChange={changeDan}
            />

            <main
              id="main"
              class="main"
              ref={mainRef}
              tabIndex={-1}
              onPointerOver={expectHistory}
              onFocusIn={expectHistory}
            >
              {appPage ?? yearPage ?? (
                <div class="list-page">
                  <section class="intro" aria-labelledby="intro-title">
                    <h1 class="intro__title" id="intro-title">
                      {dan ? <Letters text="App updates" /> : 'App updates'}
                    </h1>
                    {seeYear !== null ? (
                      <a class="chip year-link" href={yearHref(seeYear)}>
                        <CalendarIcon size={14} />
                        <span>
                          {seeYear}
                          <span class="year-link__what"> in updates</span>
                        </span>
                      </a>
                    ) : null}
                  </section>

                  {ready && isDataStale(status) ? (
                    <p class="notice notice--warn" role="status">
                      The last check was more than {STALE_AFTER_HOURS} hours ago. That’s a long
                      time!
                    </p>
                  ) : null}
                  {ready &&
                  !watchlist.persistent &&
                  (watchedIds.size > 0 || localApps.length > 0) ? (
                    <p class="notice" role="status">
                      Your browser is blocking storage, so your watchlist won’t be saved.
                    </p>
                  ) : null}

                  <div class="toolbar">
                    <Tabs
                      class="view-tabs"
                      variant="pill"
                      role="tablist"
                      label="View"
                      controls="view-panel"
                      value={view}
                      onChange={showView}
                      items={[
                        {
                          ...{ value: 'apps', href: VIEW_HREFS.apps },
                          ...{ label: 'Apps', icon: <GridIcon size={15} /> },
                        },
                        {
                          ...{ value: 'updates', href: VIEW_HREFS.updates },
                          ...{ label: 'Updates', icon: <PulseIcon size={15} /> },
                        },
                      ]}
                    />
                    <SearchBar
                      value={filters.query}
                      inputRef={searchRef}
                      onSubmit={submitSearch}
                      onInput={(query) => {
                        updateFilters({ query });
                        setDiscovery({ phase: 'idle' });
                      }}
                    />
                  </div>

                  {ready || loading ? (
                    <div class="categories">
                      <Tabs
                        variant="chips"
                        role="radiogroup"
                        label="Categories"
                        value={filters.collection}
                        onChange={(collection) => updateFilters({ collection })}
                        items={collectionTabs}
                      />
                    </div>
                  ) : null}

                  {ready || loading ? (
                    <div class="filters">
                      <Dropdown
                        label="Platform"
                        options={platformOptions}
                        value={filters.platform}
                        onChange={(platform) => updateFilters({ platform })}
                      />
                      {filters.newOnly ? (
                        <Chip on onToggle={() => updateFilters({ newOnly: false })}>
                          New since last visit
                        </Chip>
                      ) : view === 'apps' ? (
                        <Chip
                          on={filters.recentOnly}
                          onToggle={() => updateFilters({ recentOnly: !filters.recentOnly })}
                        >
                          Updated this week
                        </Chip>
                      ) : null}
                      <Chip
                        on={filters.watchedOnly}
                        onToggle={() => updateFilters({ watchedOnly: !filters.watchedOnly })}
                      >
                        Watching
                      </Chip>
                      <span class="filters__spacer" />
                      <p class="results">
                        {active ? (
                          <button type="button" class="link-button" onClick={clearFilters}>
                            Clear filters
                          </button>
                        ) : null}
                        <span aria-live="polite">
                          <Rolling
                            text={
                              loading
                                ? 'Loading…'
                                : view === 'apps'
                                  ? filteredGroups.length === groups.length
                                    ? `${groups.length} apps`
                                    : `${filteredGroups.length} of ${groups.length} apps`
                                  : updates?.phase === 'ready'
                                    ? `${timeline.length.toLocaleString()} update${timeline.length === 1 ? '' : 's'}`
                                    : updates?.phase === 'error'
                                      ? ''
                                      : 'Loading updates…'
                            }
                          />
                        </span>
                      </p>
                      {view === 'apps' ? (
                        <Dropdown
                          label="Sort by"
                          options={SORT_OPTIONS}
                          value={filters.sort}
                          onChange={(sort) => updateFilters({ sort })}
                          align="end"
                          buttonContent={
                            <>
                              <SortIcon size={14} class="dropdown__sort" />
                              <span class="dropdown__prefix">Sort:</span>
                              {SORT_OPTIONS.find((o) => o.value === filters.sort)?.label}
                            </>
                          }
                        />
                      ) : null}
                    </div>
                  ) : null}

                  <div
                    ref={panelRef}
                    class="view"
                    id="view-panel"
                    role="tabpanel"
                    tabIndex={-1}
                    aria-label={view === 'apps' ? 'Apps' : 'Updates'}
                  >
                    {loading ? <LoadingGrid /> : null}
                    {load.phase === 'error' ? (
                      <LoadFailed message={load.message} onRetry={() => fetchData()} />
                    ) : null}

                    {newGroups.length > 0 && !filters.newOnly && filters.query === '' ? (
                      <SinceVisit
                        groups={newGroups}
                        watched={
                          newGroups.filter((group) => isGroupWatched(group, watchedIds)).length
                        }
                        before={lastVisit}
                        onShow={showNew}
                        onDismiss={hideNew}
                      />
                    ) : null}

                    {ready && view === 'apps' ? (
                      <>
                        <DiscoverySection
                          query={filters.query}
                          parsedRef={parsedRef}
                          knownIds={knownIds}
                          trackedIds={trackedIds}
                          state={discovery}
                          quiet={filteredGroups.length === 0}
                          onLookup={submitSearch}
                          onAddDiscovered={addDiscovered}
                          onAddUnresolved={addUnresolved}
                        />
                        {groups.length === 0 ? (
                          <NoAppsYet />
                        ) : filteredGroups.length > 0 ? (
                          <AppGrid
                            order={filteredGroups.map(({ key }) => key)}
                            arrives={arrives.current}
                          >
                            {filteredGroups.map((group) => (
                              <AppCard
                                key={group.key}
                                group={group}
                                watched={isGroupWatched(group, watchedIds)}
                                newIds={newIds}
                                now={now}
                                hint={
                                  filters.sort === 'next' && group.source === 'tracked'
                                    ? (nextHint(group) ??
                                      (updates?.phase === 'error'
                                        ? 'Forecasts couldn’t be loaded'
                                        : 'Loading forecast…'))
                                    : undefined
                                }
                                onToggleWatch={toggleWatch}
                              />
                            ))}
                          </AppGrid>
                        ) : elsewhere > 0 ? (
                          <MatchesElsewhere count={elsewhere} onSearchAll={searchAll} />
                        ) : filters.query.trim().length < 2 ? (
                          <NoResults onClear={clearFilters} />
                        ) : parsedRef === null && discovery.phase === 'idle' ? (
                          <NotTracked query={filters.query.trim()} onSearchStore={submitSearch} />
                        ) : null}
                      </>
                    ) : null}

                    {ready && view === 'updates' ? (
                      updates?.phase === 'ready' ? (
                        <>
                          {filters.newOnly ? null : <ExpectedSoon items={expected} now={now} />}
                          <UpdatesTimeline
                            events={timeline}
                            limit={updatesShown}
                            onShowMore={() => setUpdatesShown((shown) => shown + UPDATES_AT_ONCE)}
                            isNew={isNew}
                            now={now}
                            onClearFilters={clearFilters}
                            filtered={active || filters.collection !== 'all'}
                          />
                        </>
                      ) : updates?.phase === 'error' ? (
                        <LoadFailed
                          title="Couldn’t load the updates"
                          message="The rest of the site still works. Try again in a moment."
                          onRetry={() => retryHistory(UPDATES_FILE)}
                        />
                      ) : (
                        <div class="loading-lines" aria-hidden="true">
                          {Array.from({ length: 5 }, (_, i) => (
                            <span class="skeleton skeleton--row" key={i} />
                          ))}
                        </div>
                      )
                    ) : null}
                  </div>
                </div>
              )}
            </main>

            <Footer visited={dan} />
            {dan && upright ? (
              <Safe>
                <Dan
                  visit={visit}
                  night={night}
                  theme={theme}
                  show={show}
                  snow={snowScene}
                  leaves={leafScene}
                  bats={batScene}
                  tips={tips}
                  news={danNews}
                  garden={garden}
                  pumpkins={pumpkins}
                  scene={danScene}
                  onCrown={crown}
                />
              </Safe>
            ) : null}
          </div>
        </GardenContext.Provider>
      </EyesContext.Provider>

      {toast ? <Toast key={toast.id} toast={toast} onDone={dropToast} /> : null}
    </ShortVersionsContext.Provider>
  );
}
