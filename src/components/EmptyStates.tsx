import { externalSearchLinks } from '../lib/discovery.ts';
import { AlertIcon, ExternalIcon } from './Icons.tsx';

/** Placeholder cards shown while apps.json loads. */
export function LoadingGrid() {
  return (
    <div class="grid" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <div class="card card--skeleton" key={i}>
          <div class="card__head">
            <span class="skeleton skeleton--icon" />
            <div class="card__title">
              <span class="skeleton skeleton--line" style={{ width: '58%' }} />
              <span class="skeleton skeleton--line" style={{ width: '36%' }} />
            </div>
          </div>
          <span class="skeleton skeleton--row" />
          <span class="skeleton skeleton--line" style={{ width: '70%' }} />
        </div>
      ))}
    </div>
  );
}

/** A data file could not be fetched or failed validation. */
export function LoadFailed({
  title = 'Couldn’t load the app list',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <div class="empty" role="alert">
      <AlertIcon size={24} class="empty__icon" />
      <h2>{title}</h2>
      <p>{message}</p>
      <button type="button" class="button button--primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** Data loaded fine but no apps have been captured yet (first check pending). */
export function NoAppsYet() {
  return (
    <div class="empty">
      <h2>No apps yet</h2>
      <p>The first check hasn’t finished. Check back soon.</p>
    </div>
  );
}

/** The filters left nothing. */
export function NoResults({ onClear }: { onClear: () => void }) {
  return (
    <div class="empty">
      <h2>No apps match</h2>
      <p>Try another category or clear the filters.</p>
      <button type="button" class="button" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}

/** The search finds apps, but the other filters hide them (Spotify, typed while Games is open). */
export function MatchesElsewhere({
  count,
  onSearchAll,
}: {
  count: number;
  onSearchAll: () => void;
}) {
  return (
    <div class="empty">
      <h2>Nothing here</h2>
      <p>{count === 1 ? 'One app matches' : `${count} apps match`} outside the current filters.</p>
      <button type="button" class="button button--primary" onClick={onSearchAll}>
        Search all apps
      </button>
    </div>
  );
}

/** Nothing AppWatch tracks matches the search. The stores may have it. */
export function NotTracked({ query, onSearchStore }: { query: string; onSearchStore: () => void }) {
  return (
    <div class="empty">
      <h2>No apps match</h2>
      <p class="empty__query">Nothing tracked here matches “{query}”.</p>
      <div class="empty__actions">
        <button type="button" class="button button--primary" onClick={onSearchStore}>
          Search the App Store
        </button>
        <a
          class="button"
          href={externalSearchLinks(query).google}
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Play <ExternalIcon size={12} />
        </a>
      </div>
    </div>
  );
}

/** A link to an app that isn't tracked (or no longer is). */
export function AppNotFound() {
  return (
    <div class="empty">
      <h1>App not found</h1>
      <p>This app isn’t tracked here, or the link is wrong.</p>
      <a class="button button--primary" href="#">
        See all apps
      </a>
    </div>
  );
}
