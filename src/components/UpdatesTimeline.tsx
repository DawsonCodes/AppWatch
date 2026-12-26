import { useContext, useMemo } from 'preact/hooks';
import type { TimelineEvent } from '../lib/timeline.ts';
import { groupByDay } from '../lib/timeline.ts';
import { isDateOnly } from '../lib/format.ts';
import { appHref } from '../lib/route.ts';
import { displayPair, shortVersion, ShortVersionsContext } from '../lib/versionDisplay.ts';
import { PREVIEW_NOTES } from '../shared/historyFiles.ts';
import { truncate } from '../shared/text.ts';
import { AppIcon } from './AppIcon.tsx';
import { ArrowRightIcon } from './Icons.tsx';
import { Nest } from './Nest.tsx';
import { namesUpdates, shortUpdateTitle, splitUpdateTitle, StoreBadge } from './StoreBadge.tsx';

/** How many there are at first, and more each time. */
export const UPDATES_AT_ONCE = 60;

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

/** Time of day, only when the source gave one. */
function timeOfDay(iso: string | null): string | null {
  if (!iso || isDateOnly(iso)) return null;
  const time = Date.parse(iso);
  return Number.isNaN(time) ? null : timeFormat.format(time);
}

interface UpdatesTimelineProps {
  events: readonly TimelineEvent[];
  /** How many of them to show. */
  limit: number;
  onShowMore: () => void;
  /** The ones to mark as new. */
  isNew: (event: TimelineEvent) => boolean;
  now: Date;
  onClearFilters: () => void;
  filtered: boolean;
}

/**
 * Every recorded update, newest first, grouped by day. Built from the saved
 * version history, so it only lists releases AppWatch actually saw.
 */
export function UpdatesTimeline({
  events,
  limit,
  onShowMore,
  isNew,
  now,
  onClearFilters,
  filtered,
}: UpdatesTimelineProps) {
  const short = useContext(ShortVersionsContext);
  const days = useMemo(() => groupByDay(events.slice(0, limit), now), [events, limit, now]);

  if (events.length === 0) {
    return (
      <div class="empty">
        <h2>No updates here yet</h2>
        <p>
          {filtered
            ? 'No recorded updates match these filters.'
            : 'Updates show up here as the checker records them.'}
        </p>
        {filtered ? (
          <button type="button" class="button" onClick={onClearFilters}>
            Clear filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div class="timeline">
      {days.map((day, index) => (
        <section class="timeline__day" key={day.key} aria-labelledby={`day-${day.key}`}>
          <h2 class="timeline__date" id={`day-${day.key}`}>
            {day.label}
            <span class="timeline__count">
              {day.events.length} update{day.events.length === 1 ? '' : 's'}
            </span>
          </h2>
          <Nest at={`day:${index}`} ledge />
          <ol class="timeline__list">
            {day.events.map((event) => {
              const at = timeOfDay(event.releaseDate);
              // Steam posts name their updates; the name stands in for a version.
              const named =
                !event.version && namesUpdates(event.listing)
                  ? splitUpdateTitle(event.releaseNotes)
                  : { title: null, body: event.releaseNotes };
              return (
                <li key={event.id}>
                  <a class="release" href={appHref(event.listing.id)} data-key={event.group.key}>
                    <AppIcon name={event.group.name} iconUrl={event.group.icon} size={40} />
                    <span class="release__body">
                      <span class="release__top">
                        <span class="release__name">{event.group.name}</span>
                        {[event.listing.platform, ...event.alsoOn].map((platform) => (
                          <StoreBadge
                            listing={{ platform, storeId: event.listing.storeId }}
                            key={platform}
                          />
                        ))}
                        {isNew(event) ? <span class="release__new">New</span> : null}
                        {at ? <span class="release__time">{at}</span> : null}
                      </span>
                      <span class="release__versions">
                        {event.previousVersion && event.version ? (
                          <>
                            <span class="mono release__old" title={event.previousVersion}>
                              {displayPair(event.previousVersion, event.version, short).from}
                            </span>
                            <ArrowRightIcon size={12} />
                          </>
                        ) : null}
                        {event.version ? (
                          <span class="version-chip" title={event.version}>
                            {event.previousVersion
                              ? displayPair(event.previousVersion, event.version, short).to
                              : short
                                ? shortVersion(event.version)
                                : event.version}
                          </span>
                        ) : named.title ? (
                          <span class="release__title">
                            {shortUpdateTitle(named.title, event.group.name)}
                          </span>
                        ) : (
                          <span class="version-chip version-chip--none">Update</span>
                        )}
                        {event.firstRecorded ? (
                          <span class="release__first">first recorded</span>
                        ) : null}
                      </span>
                      {named.body ? (
                        <span class="release__notes">{truncate(named.body, PREVIEW_NOTES)}</span>
                      ) : null}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      {events.length > limit ? (
        <div class="timeline__more">
          <button type="button" class="button" onClick={onShowMore}>
            Show older updates ({events.length - limit})
          </button>
        </div>
      ) : null}
    </div>
  );
}
