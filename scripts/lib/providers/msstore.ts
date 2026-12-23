/**
 * Windows versions from the Microsoft Store, for apps that are only sold
 * there (WhatsApp, Outlook, Perplexity). Reads the public product catalog
 * the Store itself uses: no key, one request per app.
 *
 * Two things need care:
 *
 *  - One product can hold separate builds for PCs, Xbox and old phones.
 *    Only builds that install on a PC count: Netflix and Disney+, say,
 *    update their Xbox build while the PC one is a website shortcut from
 *    years ago.
 *  - The catalog says when the product was last changed, not when a version
 *    came out. When a new version appears the two are the same moment; when
 *    the version hasn't changed (new screenshots, a price edit) the date
 *    says nothing, so `releaseDateIsListingDate` tells the merge to keep
 *    the date already recorded.
 */

import { desktopSourceFor } from '../../../src/shared/desktop.ts';
import type { TrackTarget } from '../config.ts';
import { fetchJson, withRetry } from '../net.ts';
import type { AppSnapshot, ProviderFetch } from './types.ts';
import { asFiniteNumber, asIsoDate, asNonEmptyString, ProviderError } from './types.ts';

const API = 'https://displaycatalog.mp.microsoft.com/v7.0/products';

/** Platforms whose packages install on a Windows PC. */
const PC_PLATFORMS = new Set(['Windows.Desktop', 'Windows.Universal']);

type Json = Record<string, unknown>;

function records(value: unknown): Json[] {
  return Array.isArray(value)
    ? value.filter((item): item is Json => typeof item === 'object' && item !== null)
    : [];
}

function record(value: unknown): Json {
  return typeof value === 'object' && value !== null ? (value as Json) : {};
}

/** Windows packs versions as four 16-bit parts; the third is the build ("10.0.19041.0"). */
function windowsBuild(value: unknown): number | null {
  const packed = asFiniteNumber(value);
  return packed === null ? null : Math.floor(packed / 65536) % 65536;
}

export interface PcPackage {
  version: string;
  sizeBytes: number | null;
  /** Lowest Windows build it installs on. */
  minBuild: number | null;
}

/**
 * The build a current PC gets: the PC package Microsoft ranks highest (it
 * ranks the packages for newer Windows versions above older ones).
 */
export function currentPcPackage(product: Json): PcPackage | null {
  let best: { rank: number; pkg: PcPackage } | null = null;
  for (const availability of records(product.DisplaySkuAvailabilities)) {
    const properties = record(record(availability.Sku).Properties);
    for (const pkg of records(properties.Packages)) {
      const platforms = records(pkg.PlatformDependencies).filter((dependency) =>
        PC_PLATFORMS.has(String(dependency.PlatformName)),
      );
      if (platforms.length === 0) continue;
      // "5319275A.WhatsAppDesktop_2.2648.101.0_neutral_~_cv1g1gvanyjgm"
      const version = asNonEmptyString(pkg.PackageFullName)?.split('_')[1];
      if (!version || !/^\d+(?:\.\d+){1,3}$/.test(version)) continue;
      const rank = asFiniteNumber(pkg.PackageRank) ?? 0;
      if (best && rank <= best.rank) continue;
      best = {
        rank,
        pkg: {
          version,
          sizeBytes: asFiniteNumber(pkg.MaxDownloadSizeInBytes),
          minBuild: windowsBuild(platforms[0]!.MinVersion),
        },
      };
    }
  }
  return best?.pkg ?? null;
}

function requiresWindows(build: number | null): string | null {
  if (!build) return null;
  return `Windows ${build >= 22000 ? 11 : 10} (build ${build}) or later`;
}

export function normalizeStoreProduct(
  payload: unknown,
  target: TrackTarget,
  storeUrl: string,
): AppSnapshot {
  const product = record(record(payload).Product);
  const localized = records(product.LocalizedProperties)[0] ?? {};
  const name = asNonEmptyString(localized.ProductTitle);
  if (!name) throw new ProviderError('The Microsoft Store has no such app');
  const pkg = currentPcPackage(product);
  if (!pkg) throw new ProviderError(`The Microsoft Store lists no Windows PC build of ${name}`);
  const usage = records(records(product.MarketProperties)[0]?.UsageData).find(
    (item) => item.AggregateTimeSpan === 'AllTime',
  );
  const ratingCount = asFiniteNumber(usage?.RatingCount);
  const rating = asFiniteNumber(usage?.AverageRating);
  const website = asNonEmptyString(localized.PublisherWebsiteUri);
  return {
    platform: 'windows',
    storeId: target.storeId,
    name,
    developer: asNonEmptyString(localized.PublisherName),
    iconUrl: null,
    storeUrl,
    version: pkg.version,
    releaseDate: asIsoDate(product.LastModifiedDate),
    releaseDateIsListingDate: true,
    releaseNotes: null,
    category: asNonEmptyString(record(product.Properties).Category),
    bundleId: null,
    price: null,
    contentRating: null,
    requiresOs: requiresWindows(pkg.minBuild),
    sizeBytes: pkg.sizeBytes,
    rating: ratingCount && rating !== null && rating >= 0 && rating <= 5 ? rating : null,
    ratingCount: ratingCount || null,
    developerWebsite: website && /^https?:\/\//i.test(website) ? website : null,
  };
}

export interface MicrosoftStoreProviderOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  log?: (message: string) => void;
}

export function createMicrosoftStoreProvider(
  options: MicrosoftStoreProviderOptions = {},
): ProviderFetch {
  const { fetchFn, timeoutMs = 20_000, retries = 2, retryDelayMs = 2000, log } = options;
  return async (target: TrackTarget): Promise<AppSnapshot> => {
    const source = desktopSourceFor(target.platform, target.storeId);
    if (source?.kind !== 'msstore') {
      throw new ProviderError(`Not a Microsoft Store listing: "${target.storeId}"`);
    }
    const query = new URLSearchParams({
      market: target.country.toUpperCase(),
      languages: target.language,
    });
    const payload = await withRetry(
      () => fetchJson(`${API}/${source.productId}?${query}`, { timeoutMs, fetchFn }),
      { retries, baseDelayMs: retryDelayMs, label: `msstore:${source.productId}`, log },
    );
    return normalizeStoreProduct(payload, target, source.sourceUrl);
  };
}
