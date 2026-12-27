import { memo } from 'preact/compat';
import type { AppGroup } from '../lib/groups.ts';
import { groupDeveloper, primaryListing } from '../lib/groups.ts';
import { compactAgo, formatDateTime } from '../lib/format.ts';
import { groupHref } from '../lib/route.ts';
import { useDisplayVersion } from '../lib/versionDisplay.ts';
import { AppIcon } from './AppIcon.tsx';
import { AlertIcon } from './Icons.tsx';
import { Nest } from './Nest.tsx';
import { Rolling } from './Rolling.tsx';
import { listingLabel, namesUpdates, shortUpdateTitle, splitUpdateTitle } from './StoreBadge.tsx';
import { WatchButton } from './WatchButton.tsx';

interface AppCardProps {
  group: AppGroup;
  watched: boolean;
  /** Listings with an update since the last visit. */
  newIds: ReadonlySet<string>;
  now: Date;
  /** A short extra line (e.g. the next expected update when sorting by it). */
  hint?: string;
  onToggleWatch: (group: AppGroup) => void;
}

/**
 * One app across all its platforms. The whole card is a link to the app's
 * page; the star toggles the watchlist without opening it.
 */
function AppCardImpl({ group, watched, newIds, now, hint, onToggleWatch }: AppCardProps) {
  const primary = primaryListing(group);
  const developer = groupDeveloper(group);
  const local = group.source === 'local';
  const displayVersion = useDisplayVersion();

  return (
    <article class="card" data-key={group.key}>
      <div class="card__head">
        <AppIcon name={group.name} iconUrl={group.icon} size={48} />
        <div class="card__title">
          <h3 class="card__name">
            <a class="card__link" href={groupHref(group, primary.id)}>
              {group.name}
            </a>
          </h3>
          <p class="card__dev">{local ? 'Saved in this browser' : (developer ?? ' ')}</p>
        </div>
        <WatchButton appName={group.name} watched={watched} onToggle={() => onToggleWatch(group)} />
      </div>

      <ul class="card__stores">
        {group.listings.map((listing) => {
          const isNew = newIds.has(listing.id);
          const version =
            listing.currentVersion &&
            displayVersion(listing.currentVersion, listing.previousVersion);
          // Games have no version numbers; their row names the latest update.
          const updateTitle = namesUpdates(listing)
            ? splitUpdateTitle(listing.releaseNotes).title
            : null;
          return (
            <li class="store-row" key={listing.id}>
              <span class="store-row__store">
                <span class={`dot dot--${listing.platform}`} aria-hidden="true" />
                {listingLabel(listing)}
              </span>
              {version ? (
                <Rolling
                  class={`store-row__version mono${version.length > 12 ? ' is-long' : ''}`}
                  title={listing.currentVersion!}
                  text={version}
                />
              ) : updateTitle ? (
                <span class="store-row__version store-row__update" title={updateTitle}>
                  {shortUpdateTitle(updateTitle, group.name)}
                </span>
              ) : (
                <span class="store-row__version mono">
                  <span class="store-row__varies" title="This store doesn’t list one version">
                    {listing.platform === 'google' && !local ? 'By device' : '—'}
                  </span>
                </span>
              )}
              {listing.checkStatus === 'error' ? (
                <span
                  class="store-row__alert"
                  title={`Last check failed: ${listing.checkError ?? 'unknown error'}`}
                >
                  <AlertIcon size={13} />
                  <span class="visually-hidden">Last check failed</span>
                </span>
              ) : null}
              <span
                class={`store-row__when${isNew ? ' is-new' : ''}`}
                title={
                  listing.releaseDate
                    ? `Released ${formatDateTime(listing.releaseDate)}`
                    : undefined
                }
              >
                {isNew ? <span class="visually-hidden">New since your last visit, </span> : null}
                {compactAgo(listing.releaseDate, now) ?? ''}
              </span>
            </li>
          );
        })}
      </ul>

      {hint ? <p class="card__hint">{hint}</p> : null}
      {local ? null : <Nest at={`card:${group.key}`} />}
    </article>
  );
}

export const AppCard = memo(AppCardImpl);
