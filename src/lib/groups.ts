/**
 * App groups: one card per app, merging its App Store and Google Play
 * listings. Grouping comes from the catalog (apps.config.json); tracking,
 * history and check status stay per listing, exactly as the checker stores
 * them. Everything here is pure so it can be tested without a browser.
 */

import type { Catalog, CatalogCollection } from '../shared/catalog.ts';
import { LEGACY_COLLECTION, slugify } from '../shared/catalog.ts';
import { parseStoreInput } from '../shared/storeRefs.ts';
import type { AppRecord, Platform } from '../shared/types.ts';
import { appId, PLATFORMS } from '../shared/types.ts';
import { isRecentlyUpdated, isUnresolved } from './filtering.ts';

export type ListingSource = 'tracked' | 'local';
export type Listing = AppRecord & { source: ListingSource };

export interface AppGroup {
  key: string;
  name: string;
  collection: string;
  /** App Store first, then Google Play. */
  listings: Listing[];
  source: ListingSource;
  /** The icon of the app, whichever of its listings are shown. */
  icon: string | null;
}

/** Pseudo-collection for apps a visitor watches only in this browser. */
export const LOCAL_COLLECTION: CatalogCollection = { id: 'local', label: 'Your watches' };

export type SortKey = 'updated' | 'name' | 'collection' | 'next';

export interface GroupFilters {
  query: string;
  collection: string; // 'all' or a collection id
  platform: 'all' | Platform;
  recentOnly: boolean;
  watchedOnly: boolean;
  /** Only apps with an update since the last visit. */
  newOnly: boolean;
  sort: SortKey;
}

export const DEFAULT_GROUP_FILTERS: GroupFilters = {
  query: '',
  collection: 'all',
  platform: 'all',
  recentOnly: false,
  watchedOnly: false,
  newOnly: false,
  sort: 'updated',
};

function byPlatform(a: Listing, b: Listing): number {
  return PLATFORMS.indexOf(a.platform) - PLATFORMS.indexOf(b.platform);
}

/**
 * App Store artwork is the largest, so it is preferred. Most listings for Windows and
 * Mac have no icon of their own. The catalog has one for apps without any (see
 * CatalogApp.icon).
 */
function iconOf(listings: readonly Listing[], fromCatalog?: string): string | null {
  return (
    listings.find((l) => l.platform === 'apple' && l.iconUrl)?.iconUrl ??
    listings.find((l) => l.iconUrl)?.iconUrl ??
    fromCatalog ??
    null
  );
}

/**
 * Build display groups. Catalog apps without any fetched listing yet (newly
 * added, or never resolved) get no card, and neither do tracked listings the
 * catalog doesn't mention: they were removed from the config or moved to
 * another source, and the next check drops them. Without a catalog (the config
 * couldn't be read) every tracked listing gets its own card in "Other". Local
 * listings each form a group in "Your watches".
 */
export function buildGroups(
  catalog: Catalog,
  tracked: readonly Listing[],
  local: readonly Listing[] = [],
): AppGroup[] {
  const trackedById = new Map(
    tracked.filter((listing) => !isUnresolved(listing)).map((listing) => [listing.id, listing]),
  );
  const groups: AppGroup[] = [];

  for (const app of catalog.apps) {
    const listings = app.listings
      .map((ref) => trackedById.get(appId(ref.platform, ref.storeId)))
      .filter((listing): listing is Listing => listing !== undefined)
      .sort(byPlatform);
    if (listings.length === 0) continue;
    groups.push({
      key: app.key,
      name: app.name ?? listings[0]!.name,
      collection: app.collection,
      listings,
      source: 'tracked',
      icon: iconOf(listings, app.icon),
    });
  }

  for (const listing of catalog.apps.length === 0 ? trackedById.values() : []) {
    groups.push({
      key: slugify(listing.id),
      name: listing.name,
      collection: LEGACY_COLLECTION.id,
      listings: [listing],
      source: 'tracked',
      icon: listing.iconUrl,
    });
  }

  for (const listing of local) {
    if (trackedById.has(listing.id)) continue;
    groups.push({
      key: `local-${slugify(listing.id)}`,
      name: listing.name,
      collection: LOCAL_COLLECTION.id,
      listings: [listing],
      source: 'local',
      icon: listing.iconUrl,
    });
  }
  return groups;
}

/** The collections worth a tab: catalog order, only non-empty, plus extras. */
export function visibleCollections(
  catalog: Catalog,
  groups: readonly AppGroup[],
): (CatalogCollection & { count: number })[] {
  const counts = new Map<string, number>();
  for (const group of groups) counts.set(group.collection, (counts.get(group.collection) ?? 0) + 1);
  const ordered = [...catalog.collections];
  if (counts.has(LEGACY_COLLECTION.id) && !ordered.some((c) => c.id === LEGACY_COLLECTION.id)) {
    ordered.push(LEGACY_COLLECTION);
  }
  if (counts.has(LOCAL_COLLECTION.id)) ordered.push(LOCAL_COLLECTION);
  return ordered
    .filter((collection) => (counts.get(collection.id) ?? 0) > 0)
    .map((collection) => ({ ...collection, count: counts.get(collection.id) ?? 0 }));
}

/**
 * When a listing's current release came out: the date its card shows. When
 * the store gives none, when AppWatch found the update (or started
 * tracking) stands in.
 */
export function listingReleaseTime(listing: Listing): number {
  const candidate = listing.releaseDate ?? listing.lastUpdatedAt ?? listing.firstTrackedAt;
  const time = Date.parse(candidate);
  return Number.isNaN(time) ? 0 : time;
}

const listingTime = listingReleaseTime;

/** The newest release across the group's listings (for "Recently updated"). */
export function groupLatestTime(group: AppGroup): number {
  return Math.max(0, ...group.listings.map(listingTime));
}

/** The listing with the most recent release — used for previews and as the default tab. */
export function primaryListing(group: AppGroup): Listing {
  return [...group.listings].sort((a, b) => listingTime(b) - listingTime(a))[0]!;
}

/**
 * The developer to show for an app. Stores can list a company's legal name
 * in its home script (DeepSeek's App Store seller is in Chinese); a listing
 * that gives the name in Latin letters is preferred when there is one.
 */
export function groupDeveloper(group: AppGroup): string | null {
  const names = group.listings.map((l) => l.developer).filter((d): d is string => !!d);
  return (
    names.find((name) => /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u.test(name)) ??
    names[0] ??
    null
  );
}

export function isGroupRecent(group: AppGroup, now: Date = new Date()): boolean {
  return group.listings.some((listing) => isRecentlyUpdated(listing, now));
}

export function isGroupWatched(group: AppGroup, watchedIds: ReadonlySet<string>): boolean {
  return group.source === 'local' || group.listings.some((l) => watchedIds.has(l.id));
}

/** Plain words: no accents, capitals or punctuation ("Baldur's Gate 3" -> "baldurs gate 3"). */
function plainWords(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\p{M}'’]/gu, '')
    .replaceAll('+', ' plus ')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Whether a name fits what was typed (both as plain words): every typed word
 * starts one of its words, in any order. Four letters or more can also be in
 * the middle, with the spaces anywhere ("tube", "whats app"); fewer would turn
 * up in half of all names.
 */
function nameMatches(name: string, typed: string): boolean {
  const text = plainWords(name);
  if (typed.split(' ').every((word) => ` ${text}`.includes(` ${word}`))) return true;
  const joined = typed.replaceAll(' ', '');
  return joined.length >= 4 && text.replaceAll(' ', '').includes(joined);
}

/** "cs2" for "Counter-Strike 2": what players call it. */
function initials(name: string): string {
  return plainWords(name).replace(/(\S)\S* ?/gu, '$1');
}

function matchesQuery(group: AppGroup, query: string, refId: string | null): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  const typed = plainWords(query);
  if (typed !== '') {
    if (nameMatches(group.name, typed)) return true;
    if (typed.length >= 3 && initials(group.name) === typed) return true;
  }
  return group.listings.some(
    (listing) =>
      (refId !== null && listing.id === refId) ||
      (typed !== '' &&
        (nameMatches(listing.name, typed) ||
          nameMatches(`${group.name} ${listing.developer ?? ''}`, typed))) ||
      listing.storeId.toLowerCase() === q ||
      listing.bundleId?.toLowerCase() === q,
  );
}

/**
 * Filter and sort groups. With a store filter active, each returned group
 * only carries that store's listing, so cards show exactly what matched.
 */
export function filterGroups(
  groups: readonly AppGroup[],
  filters: GroupFilters,
  watchedIds: ReadonlySet<string>,
  collectionOrder: readonly string[] = [],
  now: Date = new Date(),
  /** Listing id -> when its next update is expected (for the "next" sort). */
  nextTimes?: ReadonlyMap<string, number>,
  /** The listings with an update since the last visit (for `newOnly`). */
  newIds: ReadonlySet<string> = new Set(),
): AppGroup[] {
  const ref = parseStoreInput(filters.query);
  const refId = ref ? appId(ref.platform, ref.storeId) : null;

  const result: AppGroup[] = [];
  for (const group of groups) {
    if (filters.collection !== 'all' && group.collection !== filters.collection) continue;
    const listings =
      filters.platform === 'all'
        ? group.listings
        : group.listings.filter((l) => l.platform === filters.platform);
    if (listings.length === 0) continue;
    const narrowed = listings === group.listings ? group : { ...group, listings };
    if (filters.recentOnly && !isGroupRecent(narrowed, now)) continue;
    if (filters.watchedOnly && !isGroupWatched(group, watchedIds)) continue;
    if (filters.newOnly && !narrowed.listings.some((l) => newIds.has(l.id))) continue;
    if (!matchesQuery(narrowed, filters.query, refId)) continue;
    result.push(narrowed);
  }

  const byName = (a: AppGroup, b: AppGroup) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  switch (filters.sort) {
    case 'name':
      result.sort(byName);
      break;
    case 'collection': {
      const rank = (id: string) => {
        const index = collectionOrder.indexOf(id);
        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
      };
      result.sort((a, b) => rank(a.collection) - rank(b.collection) || byName(a, b));
      break;
    }
    case 'next': {
      // Soonest expected first, counting only the listings shown (so a
      // platform filter sorts by that platform's forecast); apps without a
      // forecast keep latest-first order.
      const at = (group: AppGroup) =>
        Math.min(
          Number.POSITIVE_INFINITY,
          ...group.listings.map((l) => nextTimes?.get(l.id) ?? Number.POSITIVE_INFINITY),
        );
      result.sort(
        (a, b) =>
          (at(a) === at(b) ? 0 : at(a) < at(b) ? -1 : 1) ||
          groupLatestTime(b) - groupLatestTime(a) ||
          byName(a, b),
      );
      break;
    }
    case 'updated': {
      // What is new since the last visit starts with the apps you watch.
      const rank = (group: AppGroup) =>
        filters.newOnly && isGroupWatched(group, watchedIds) ? 0 : 1;
      result.sort(
        (a, b) => rank(a) - rank(b) || groupLatestTime(b) - groupLatestTime(a) || byName(a, b),
      );
      break;
    }
  }
  return result;
}

/** Whether anything but the category narrows the list. */
export function hasActiveGroupFilters(filters: GroupFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.platform !== 'all' ||
    filters.recentOnly ||
    filters.watchedOnly ||
    filters.newOnly
  );
}

/**
 * Find the group (and listing) for a catalog app's link (`#/chatgpt`,
 * `#/chatgpt/google-play`). Without a platform, or when the app isn't on
 * it, the most recently updated listing opens.
 */
export function findByAppKey(
  groups: readonly AppGroup[],
  key: string,
  platform: Listing['platform'] | null,
): { group: AppGroup; listing: Listing } | null {
  const group = groups.find((g) => g.key === key && g.source === 'tracked');
  if (!group) return null;
  const listing =
    (platform ? group.listings.find((l) => l.platform === platform) : undefined) ??
    primaryListing(group);
  return { group, listing };
}

/** Find the group (and listing) a deep link like `#/app-store/123` refers to. */
export function findByListingId(
  groups: readonly AppGroup[],
  listingId: string,
): { group: AppGroup; listing: Listing } | null {
  for (const group of groups) {
    const listing = group.listings.find((l) => l.id === listingId);
    if (listing) return { group, listing };
  }
  return null;
}
