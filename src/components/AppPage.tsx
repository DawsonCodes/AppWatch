import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { AppGroup, Listing } from '../lib/groups.ts';
import { groupDeveloper } from '../lib/groups.ts';
import { formatBytes, formatCount, formatDate, relativeTime } from '../lib/format.ts';
import { configSnippetFor } from '../lib/localApps.ts';
import { cascade } from '../lib/glide.ts';
import { comeIn, fadeOver } from '../lib/motion.ts';
import type { Route } from '../lib/route.ts';
import { appHref } from '../lib/route.ts';
import type { DesktopSource } from '../shared/desktop.ts';
import { desktopSourceFor } from '../shared/desktop.ts';
import type { Cadence } from '../lib/cadence.ts';
import type { VersionHistoryEntry } from '../shared/types.ts';
import { historyEntryKey, isDesktopPlatform } from '../shared/types.ts';
import { AppIcon } from './AppIcon.tsx';
import { BackLink } from './BackLink.tsx';
import { AlertIcon, CheckIcon, CopyIcon, ExternalIcon, RefreshIcon } from './Icons.tsx';
import { ForecastCard, ForecastWaiting } from './ForecastCard.tsx';
import type { ListingRecord } from './ForecastCard.tsx';
import { Letters } from './Letters.tsx';
import { Nest } from './Nest.tsx';
import { Notes } from './Notes.tsx';
import { listingLabel, namesUpdates, splitUpdateTitle, storeLabel } from './StoreBadge.tsx';
import { Tabs } from './Tabs.tsx';
import { WatchButton } from './WatchButton.tsx';
import { useDisplayVersion } from '../lib/versionDisplay.ts';

export type HistoryState =
  | { phase: 'loading' }
  | { phase: 'error' }
  | {
      phase: 'ready';
      entries: VersionHistoryEntry[];
      cadence: Cadence;
      /** How its forecasts turned out, once there are any. */
      record: ListingRecord | null;
    };

interface AppPageProps {
  group: AppGroup;
  /** Whether Dan is around, who walks on the name. */
  visited: boolean;
  listing: Listing;
  collectionLabel: string | null;
  history: HistoryState;
  watched: boolean;
  /** The same everywhere on the page, so estimates don't shift while reading. */
  now: Date;
  onRetryHistory: () => void;
  onSelectListing: (listingId: string) => void;
  onToggleWatch: () => void;
  /** Where it was opened from, and when the link back there is used. */
  from: Route | null;
  onBack: (event: MouseEvent) => void;
  onRefreshLocal?: (id: string) => void;
  localRefreshing?: boolean;
  localAddedAt?: string | null;
}

const HISTORY_PAGE = 15;

function CopyButton({
  value,
  label,
  iconOnly = false,
}: {
  value: string;
  label: string;
  iconOnly?: boolean;
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2000);
  }

  const text = state === 'copied' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : label;
  if (iconOnly) {
    return (
      <button type="button" class="icon-button icon-button--framed" onClick={copy} title={text}>
        {state === 'copied' ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
        <span class="visually-hidden" aria-live="polite">
          {text}
        </span>
      </button>
    );
  }
  return (
    <button type="button" class="button" onClick={copy}>
      {state === 'copied' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      <span aria-live="polite">{text}</span>
    </button>
  );
}

function Fact({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div class="fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Loading() {
  return (
    <div class="loading-lines" aria-hidden="true">
      <span class="skeleton skeleton--line" style={{ width: '40%' }} />
      <span class="skeleton skeleton--line" style={{ width: '90%' }} />
      <span class="skeleton skeleton--line" style={{ width: '70%' }} />
    </div>
  );
}

function VersionHistory({
  history,
  listing,
  onRetry,
}: {
  history: HistoryState;
  listing: Listing;
  onRetry: () => void;
}) {
  const namedUpdates = namesUpdates(listing);
  const [limit, setLimit] = useState(HISTORY_PAGE);
  if (history.phase === 'loading') return <Loading />;
  if (history.phase === 'error') {
    return (
      <p class="muted">
        <AlertIcon size={14} /> Version history couldn’t be loaded.{' '}
        <button type="button" class="link-button" onClick={onRetry}>
          Try again
        </button>
      </p>
    );
  }
  const entries = history.entries;
  if (entries.length === 0) {
    return <p class="muted">No versions recorded yet. They’re saved from the first check on.</p>;
  }
  const shown = entries.slice(0, limit);
  // Not always the first one: an older line can get a version after the newest did.
  const currentIndex = entries.findIndex((entry) =>
    listing.currentVersion
      ? entry.version === listing.currentVersion
      : entry.version === null && entry.releaseDate === listing.releaseDate,
  );
  const timeOf = (entry: VersionHistoryEntry) => Date.parse(entry.releaseDate ?? entry.detectedAt);
  return (
    <>
      <ol class="versions">
        {shown.map((entry, index) => {
          const older = entries[index + 1];
          const gapDays = older ? (timeOf(entry) - timeOf(older)) / 86_400_000 : null;
          const oldest = index === entries.length - 1;
          // Games name their updates: the title replaces the version chip.
          const named =
            !entry.version && namedUpdates ? splitUpdateTitle(entry.releaseNotes) : null;
          const current = index === currentIndex;
          // "What's new" shows the current one's notes right above this list, and
          // many apps repeat the same sentence with every version.
          const above = current && entry.releaseNotes === listing.releaseNotes;
          const newer = entries[index - 1];
          const repeated =
            !above && entry.releaseNotes !== null && entry.releaseNotes === newer?.releaseNotes;
          const notes = above || repeated ? null : named?.title ? named.body : entry.releaseNotes;
          const link =
            entry.url && !(above && entry.url === listing.releaseUrl) ? (
              <a class="version__link" href={entry.url} target="_blank" rel="noopener noreferrer">
                Release notes page <ExternalIcon size={11} />
              </a>
            ) : null;
          return (
            <li class="version" key={historyEntryKey(entry) ?? entry.detectedAt}>
              <div class="version__head">
                {entry.version ? (
                  <span class="version-chip">{entry.version}</span>
                ) : named?.title ? (
                  <span class="version__title">{named.title}</span>
                ) : (
                  <span class="version-chip version-chip--none">Update</span>
                )}
                {current ? <span class="tag tag--accent">Current</span> : null}
                {repeated ? <span class="version__same">Same notes</span> : null}
                {oldest ? <span class="tag">Oldest on record</span> : null}
                <span class="version__date">
                  {entry.releaseDate
                    ? formatDate(entry.releaseDate)
                    : `Found ${formatDate(entry.detectedAt)}`}
                  {gapDays !== null && gapDays >= 1 ? (
                    <span
                      class="version__gap"
                      title={`${Math.round(gapDays)} ${Math.round(gapDays) === 1 ? 'day' : 'days'} after the one before`}
                    >
                      +{Math.round(gapDays)}d
                    </span>
                  ) : null}
                </span>
              </div>
              {notes ? (
                <Notes text={notes} lines={4}>
                  {link}
                </Notes>
              ) : (
                link
              )}
            </li>
          );
        })}
      </ol>
      {entries.length > limit ? (
        <button
          type="button"
          class="button versions__more"
          onClick={() => setLimit((n) => n + HISTORY_PAGE * 2)}
        >
          Show older {namedUpdates ? 'updates' : 'versions'} ({entries.length - limit})
        </button>
      ) : null}
    </>
  );
}

/** Where desktop versions come from, in a sentence. */
function desktopNotice(source: DesktopSource): string {
  switch (source.kind) {
    case 'winget':
      return 'From winget, Microsoft’s package catalog. New versions usually appear there within a day or two of release.';
    case 'homebrew':
      return 'From Homebrew, which follows the official download within hours. Homebrew has no release notes.';
    case 'steam':
      return 'From the patch notes the developer posts on Steam. Most games don’t publish version numbers, so updates are listed by date.';
    case 'msstore':
      return 'From the Microsoft Store. It doesn’t list past versions, so history starts when tracking did.';
    case 'feed':
      return source.feed.id === 'respondus-lockdown-browser'
        ? `From ${source.feed.sourceLabel}. AppWatch doesn’t host installers; get ${source.feed.product} from your school or the official page.`
        : `From ${source.feed.sourceLabel}.`;
  }
}

/** A desktop listing's id at its source; feeds have none worth showing. */
function desktopId(source: DesktopSource): { label: string; id: string } | null {
  switch (source.kind) {
    case 'winget':
      return { label: 'winget ID', id: source.packageId };
    case 'homebrew':
      return { label: 'Homebrew cask', id: source.token };
    case 'steam':
      return { label: 'Steam app ID', id: source.appId };
    case 'msstore':
      return { label: 'Store ID', id: source.productId };
    case 'feed':
      return null;
  }
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * An app's own page: what's new, how often it updates, every recorded
 * version and the store details. Apps on several platforms get a tab per
 * platform.
 */
export function AppPage({
  group,
  visited,
  listing,
  collectionLabel,
  history,
  watched,
  now,
  onRetryHistory,
  onSelectListing,
  onToggleWatch,
  from,
  onBack,
  onRefreshLocal,
  localRefreshing = false,
  localAddedAt,
}: AppPageProps) {
  const local = listing.source === 'local';
  const desktop = isDesktopPlatform(listing.platform)
    ? desktopSourceFor(listing.platform, listing.storeId)
    : null;
  const sourceId = desktop ? desktopId(desktop) : null;
  // The store its main button opens; other downloads go to the app's own site.
  const store =
    desktop?.kind === 'steam'
      ? 'Steam'
      : desktop?.kind === 'msstore'
        ? 'Microsoft Store'
        : desktop
          ? null
          : storeLabel(listing.platform);
  const developer = groupDeveloper(group);
  const releasedAgo = relativeTime(listing.releaseDate, now);
  const size = formatBytes(listing.sizeBytes);
  const ratingCount = formatCount(listing.ratingCount);
  const link = new URL(appHref(listing.id), location.href).toString();
  const displayVersion = useDisplayVersion();
  const named = namesUpdates(listing);
  // Games name their updates; the name sits in the heading, the rest below.
  const latest =
    !listing.currentVersion && named
      ? splitUpdateTitle(listing.releaseNotes)
      : { title: null, body: listing.releaseNotes };
  const releasePage = listing.releaseUrl ? (
    <a class="version__link" href={listing.releaseUrl} target="_blank" rel="noopener noreferrer">
      Release notes page <ExternalIcon size={11} />
    </a>
  ) : null;

  const panel = useRef<HTMLDivElement>(null);
  // The first time, its sections come up one after another.
  useLayoutEffect(() => cascade(panel.current!.querySelectorAll('.section, .forecast'), 45), []);
  // Another platform comes in from the side on which its tab is.
  const place = group.listings.findIndex((one) => one.id === listing.id);
  const lastPlace = useRef(place);
  useLayoutEffect(() => {
    comeIn(panel.current, place - lastPlace.current);
    lastPlace.current = place;
  }, [place]);
  // What the forecast says fades in where its placeholder was.
  const lastPhase = useRef(history.phase);
  useLayoutEffect(() => {
    if (lastPhase.current === 'loading' && history.phase === 'ready') {
      panel.current!.querySelectorAll<HTMLElement>('.forecast > :not(h2)').forEach(fadeOver);
    }
    lastPhase.current = history.phase;
  }, [history.phase]);

  return (
    <article class="app-page" aria-labelledby="app-title">
      <BackLink from={from} onBack={onBack} />

      <header class="app-hero">
        <AppIcon name={group.name} iconUrl={group.icon} size={72} eager />
        <div class="app-hero__text">
          <h1 class="app-hero__name" id="app-title" tabIndex={-1}>
            {visited ? <Letters text={group.name} /> : group.name}
          </h1>
          <p class="app-hero__dev">
            {[developer, collectionLabel, local ? 'Saved in this browser' : null]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div class="app-hero__actions">
          <a
            class={`button button--primary button--${listing.platform}`}
            href={listing.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {store ? (
              <span>
                <span class="button__open">Open in </span>
                {store}
              </span>
            ) : (
              'Official site'
            )}
            <ExternalIcon size={13} />
          </a>
          <WatchButton appName={group.name} watched={watched} onToggle={onToggleWatch} labelled />
          <CopyButton value={link} label="Copy link to this page" iconOnly />
          {local && listing.platform === 'apple' && onRefreshLocal ? (
            <button
              type="button"
              class="button"
              disabled={localRefreshing}
              onClick={() => onRefreshLocal(listing.id)}
            >
              <RefreshIcon size={14} class={localRefreshing ? 'is-turning' : undefined} />{' '}
              {localRefreshing ? 'Refreshing…' : 'Refresh'}
            </button>
          ) : null}
        </div>
      </header>

      {group.listings.length > 1 ? (
        <Tabs
          class="platform-tabs"
          variant="pill"
          role="tablist"
          label={`${group.name} platforms`}
          controls="listing-panel"
          value={listing.id}
          onChange={onSelectListing}
          items={group.listings.map((l) => ({
            value: l.id,
            icon: <span class={`dot dot--${l.platform}`} aria-hidden="true" />,
            label: (
              <>
                {listingLabel(l)}
                {l.currentVersion ? (
                  <span class="platform-tabs__version mono">
                    {displayVersion(l.currentVersion, l.previousVersion)}
                  </span>
                ) : l.platform === 'google' ? (
                  <span class="platform-tabs__version">By device</span>
                ) : null}
              </>
            ),
          }))}
        />
      ) : null}

      <div
        key={listing.id}
        ref={panel}
        class="app-page__body"
        id="listing-panel"
        role={group.listings.length > 1 ? 'tabpanel' : undefined}
        aria-label={group.listings.length > 1 ? storeLabel(listing.platform) : undefined}
      >
        <div class="app-page__main">
          {listing.checkStatus === 'error' ? (
            <p class="notice notice--error">
              <AlertIcon size={15} />
              <span>
                The last {storeLabel(listing.platform)} check failed
                {listing.checkError ? ` (${listing.checkError})` : ''}. Showing the last good data.
              </span>
            </p>
          ) : null}
          {local ? (
            <p class="notice">
              Saved in this browser only. It isn’t checked automatically, so there’s no version
              history or forecast.
            </p>
          ) : null}

          {local ? null : history.phase === 'ready' ? (
            <ForecastCard
              cadence={history.cadence}
              record={history.record}
              platform={listing.platform}
              now={now}
            />
          ) : history.phase === 'loading' ? (
            <ForecastWaiting platform={listing.platform} />
          ) : null}

          <section class="section" aria-labelledby="whats-new">
            <div class="section__head">
              <h2 class="section__title" id="whats-new">
                What’s&nbsp;new{' '}
                {listing.currentVersion ? (
                  <span class="section__version mono">{listing.currentVersion}</span>
                ) : latest.title ? (
                  <span class="section__version">{latest.title}</span>
                ) : null}
              </h2>
              {listing.releaseDate ? (
                <span class="section__meta">
                  {formatDate(listing.releaseDate)}
                  {releasedAgo ? ` · ${releasedAgo}` : ''}
                </span>
              ) : null}
            </div>
            {latest.body ? (
              <Notes key={latest.body} text={latest.body} lines={10}>
                {releasePage}
              </Notes>
            ) : (
              <>
                {latest.title ? null : <p class="muted">No release notes for this version.</p>}
                {releasePage}
              </>
            )}
            <Nest at="app:notes" />
          </section>

          {local ? (
            <section class="section" aria-labelledby="track-title">
              <h2 class="section__title" id="track-title">
                Track it for everyone
              </h2>
              <p class="muted">
                Tracked apps are checked several times a day and keep their version history. Copy
                the config entry and open a request on GitHub.
              </p>
              <div class="app-actions">
                <CopyButton
                  value={configSnippetFor({
                    name: group.name,
                    storeUrl: listing.storeUrl,
                    platform: listing.platform === 'apple' ? 'apple' : 'google',
                  })}
                  label="Copy config entry"
                />
                <a
                  class="button"
                  href="https://github.com/DawsonCodes/AppWatch/issues/new?template=app_request.yml"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Request tracking <ExternalIcon size={13} />
                </a>
              </div>
            </section>
          ) : (
            <section class="section" aria-labelledby="history-title">
              <div class="section__head">
                <h2 class="section__title" id="history-title">
                  {named ? 'Update history' : 'Version history'}
                </h2>
                {history.phase === 'ready' && history.entries.length > 0 ? (
                  <span class="section__meta">
                    {history.entries.length} {named ? 'update' : 'version'}
                    {history.entries.length === 1 ? '' : 's'}
                  </span>
                ) : null}
              </div>
              <VersionHistory
                key={listing.id}
                history={history}
                listing={listing}
                onRetry={onRetryHistory}
              />
              <Nest at="app:history" />
            </section>
          )}
        </div>

        <aside class="app-page__side" aria-labelledby="details-title">
          <section class="section">
            <h2 class="section__title" id="details-title">
              Details
            </h2>
            <dl class="facts">
              {named && !listing.currentVersion ? null : (
                <Fact label="Version">
                  {listing.currentVersion ? (
                    <span class="mono">{listing.currentVersion}</span>
                  ) : listing.platform === 'google' ? (
                    'Varies by device'
                  ) : (
                    'Unknown'
                  )}
                </Fact>
              )}
              {listing.previousVersion ? (
                <Fact label="Before that">
                  <span class="mono">{listing.previousVersion}</span>
                </Fact>
              ) : null}
              {listing.releaseDate ? (
                <Fact label="Released">{formatDate(listing.releaseDate)}</Fact>
              ) : null}
              {!local && listing.lastCheckedAt ? (
                <Fact label="Last checked">{relativeTime(listing.lastCheckedAt, now)}</Fact>
              ) : null}
              <Fact label={local ? 'Added' : 'Tracked since'}>
                {formatDate(
                  local ? (localAddedAt ?? listing.firstTrackedAt) : listing.firstTrackedAt,
                )}
              </Fact>
              {listing.category ? <Fact label="Category">{listing.category}</Fact> : null}
              {listing.price ? <Fact label="Price">{listing.price}</Fact> : null}
              {typeof listing.rating === 'number' ? (
                <Fact label="Rating">
                  {listing.rating.toFixed(1)} / 5{ratingCount ? ` (${ratingCount})` : ''}
                </Fact>
              ) : null}
              {listing.contentRating ? (
                <Fact label="Age rating">{listing.contentRating}</Fact>
              ) : null}
              {listing.requiresOs ? <Fact label="Requires">{listing.requiresOs}</Fact> : null}
              {size ? <Fact label="Size">{size}</Fact> : null}
              {listing.bundleId ? (
                <Fact label="Bundle ID">
                  <span class="mono">{listing.bundleId}</span>
                </Fact>
              ) : null}
              {desktop ? (
                sourceId ? (
                  <Fact label={sourceId.label}>
                    <span class="mono">{sourceId.id}</span>
                  </Fact>
                ) : null
              ) : (
                <Fact label={listing.platform === 'apple' ? 'App Store ID' : 'Package'}>
                  <span class="mono">{listing.storeId}</span>
                </Fact>
              )}
              {listing.developerWebsite ? (
                <Fact label="Website">
                  <a href={listing.developerWebsite} target="_blank" rel="noopener noreferrer">
                    {safeHost(listing.developerWebsite)} <ExternalIcon size={11} />
                  </a>
                </Fact>
              ) : null}
            </dl>
            {listing.platform === 'google' && !local && !listing.currentVersion ? (
              <p class="facts__source">
                Google Play doesn’t list one version for this app, so AppWatch tracks its update
                date.
              </p>
            ) : null}
            {desktop ? (
              <p class="facts__source">
                {desktopNotice(desktop)}{' '}
                <a href={desktop.sourceUrl} target="_blank" rel="noopener noreferrer">
                  View source <ExternalIcon size={11} />
                </a>
              </p>
            ) : null}
            <Nest at="app:details" />
          </section>
        </aside>
      </div>
    </article>
  );
}
