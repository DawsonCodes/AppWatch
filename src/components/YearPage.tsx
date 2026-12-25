import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cascade } from '../lib/glide.ts';
import { comeIn } from '../lib/motion.ts';
import type { Route } from '../lib/route.ts';
import { appHref, groupHref, yearHref } from '../lib/route.ts';
import type { AppCount, UpdateYear, YearDay } from '../lib/year.ts';
import { dayKey } from '../lib/year.ts';
import type { Platform } from '../shared/types.ts';
import { BackLink } from './BackLink.tsx';
import { Chip } from './Chip.tsx';
import { DayApps } from './DayApps.tsx';
import type { DropdownOption } from './Dropdown.tsx';
import { Dropdown } from './Dropdown.tsx';
import { LoadFailed } from './EmptyStates.tsx';
import { Letters } from './Letters.tsx';
import { Ranking } from './Ranking.tsx';
import { Records } from './Records.tsx';
import { Rolling } from './Rolling.tsx';
import { Tabs } from './Tabs.tsx';
import { Weekdays } from './Weekdays.tsx';
import { count, YearCalendar } from './YearCalendar.tsx';

const longMonth = new Intl.DateTimeFormat(undefined, { month: 'long' });

/** What is chosen on the page. It stays that way while an app is open. */
export interface YearChoice {
  platform: 'all' | Platform;
  watchedOnly: boolean;
  /** All apps, not only the ones with the most updates. */
  all: boolean;
}

export const DEFAULT_YEAR_CHOICE: YearChoice = { platform: 'all', watchedOnly: false, all: false };

interface YearPageProps {
  year: number;
  /** The day that is picked, as in the address. */
  day: string | null;
  /** The years that there are pages for, or null as long as nobody knows. */
  years: readonly number[] | null;
  /** The numbers, once they are in. */
  review: UpdateYear | null;
  failed: boolean;
  choice: YearChoice;
  platforms: readonly DropdownOption<YearChoice['platform']>[];
  /** Whether there are any apps to choose with "Watching". */
  watching: boolean;
  now: Date;
  /** Whether Dan is around, who walks on the title. */
  visited: boolean;
  from: Route | null;
  /** Whether someone comes back to it from an app, so all of it has been seen. */
  returns: boolean;
  onBack: (event: MouseEvent) => void;
  onChoose: (choice: Partial<YearChoice>) => void;
  onRetry: () => void;
  /** Another year or day gets the address of the page. */
  onSwap: (href: string) => void;
}

/** A year in updates: every day of it, who shipped the most, and what else there was. */
export function YearPage(props: YearPageProps) {
  const { year, years, review, failed, choice, watching, from, now, visited } = props;
  const { onBack, onChoose, onRetry, onSwap } = props;
  const title = `${year} in updates`;
  const isKnown = years === null || years.includes(year);

  const body = useRef<HTMLDivElement>(null);
  const isThere = isKnown && review !== null;
  // The first time, its sections come up one after another. Another year comes from its side.
  const [seen] = useState(props.returns ? year : null);
  const shown = useRef(seen);
  useLayoutEffect(() => {
    if (!isThere) return;
    if (shown.current === null) cascade(body.current!.querySelectorAll('.section'), 45);
    else if (shown.current !== year) comeIn(body.current, year - shown.current);
    shown.current = year;
  }, [isThere, year]);

  return (
    <article class="year-page" aria-labelledby="year-title">
      <BackLink from={from} otherwise={{ page: 'list', view: 'updates' }} onBack={onBack} />
      <header class="year-page__head">
        <h1 class="intro__title" id="year-title" tabIndex={-1}>
          {visited ? <Letters text={title} /> : title}
        </h1>
        {isKnown ? (
          <div class="filters">
            {years && years.length > 1 ? (
              <Tabs
                class="year-tabs"
                variant="pill"
                label="Year"
                controls="year-panel"
                value={String(year)}
                onChange={(next) => onSwap(yearHref(Number(next)))}
                items={years.map((one) => ({
                  ...{ value: String(one), label: String(one), href: yearHref(one) },
                }))}
              />
            ) : null}
            <Dropdown
              label="Platform"
              options={props.platforms}
              value={choice.platform}
              onChange={(platform) => onChoose({ platform })}
              align="end"
            />
            {watching ? (
              <Chip
                on={choice.watchedOnly}
                onToggle={() => onChoose({ watchedOnly: !choice.watchedOnly })}
              >
                Watching
              </Chip>
            ) : null}
          </div>
        ) : null}
      </header>

      {failed ? (
        <LoadFailed
          title="Couldn’t load the updates"
          message="The rest of the site still works. Try again in a moment."
          onRetry={onRetry}
        />
      ) : !isKnown ? (
        <NoSuchYear year={year} years={years!} />
      ) : review === null ? (
        <div class="loading-lines" aria-hidden="true">
          <span class="skeleton year-page__waiting" />
          {Array.from({ length: 5 }, (_, i) => (
            <span class="skeleton skeleton--row" key={i} />
          ))}
        </div>
      ) : (
        <div
          key={year}
          ref={body}
          id="year-panel"
          role={years && years.length > 1 ? 'tabpanel' : undefined}
          class={`year-page__body series--${choice.platform}${year === seen ? ' is-seen' : ''}`}
        >
          {review.updates === 0 ? (
            <NothingYet
              year={year}
              isFiltered={choice.platform !== 'all' || (watching && choice.watchedOnly)}
              onClear={() => onChoose({ platform: 'all', watchedOnly: false })}
            />
          ) : (
            <Year {...{ review, choice, now, onChoose, onSwap }} day={props.day} />
          )}
        </div>
      )}
    </article>
  );
}

interface YearProps extends Pick<YearPageProps, 'day' | 'choice' | 'now' | 'onChoose' | 'onSwap'> {
  review: UpdateYear;
}

function Year({ review, day, choice, now, onChoose, onSwap }: YearProps) {
  const { year, days, updates, apps, busiest, weekdays } = review;
  const isRunning = year === now.getFullYear();
  const today = days.findIndex(({ key }) => key === dayKey(now));
  const begun = isRunning ? today + 1 : days.length;
  const picked = days.slice(0, begun).find(({ key }) => key === day) ?? busiest!;
  const at = days.indexOf(picked);
  const isBusy = (one: YearDay) => one.updates > 0;

  const pick = ({ key }: YearDay) => onSwap(yearHref(year, key));
  // With one platform chosen, straight to that one.
  const hrefOf = ({ group }: AppCount) => {
    const { id } = group.listings[0]!;
    return choice.platform === 'all' ? groupHref(group, id) : appHref(id);
  };

  return (
    <>
      <section class="section" aria-labelledby="year-total">
        <h2 class="year-total" id="year-total">
          <Rolling class="year-total__number" text={updates.toLocaleString()} />{' '}
          <span class="year-total__what">
            update{updates === 1 ? '' : 's'} from {count(apps.length, 'app')}
            {isRunning ? ' so far' : ''}
          </span>
        </h2>
        <YearCalendar days={days} begun={begun} picked={picked} onPick={pick}>
          <Record {...review.record} />
        </YearCalendar>
        <DayApps
          day={picked}
          isBusiest={picked === busiest}
          before={days.slice(0, at).reverse().find(isBusy) ?? null}
          after={days.slice(at + 1, begun).find(isBusy) ?? null}
          onPick={pick}
          hrefOf={hrefOf}
        />
      </section>
      <div class="app-page__body">
        <Ranking
          apps={apps}
          all={choice.all}
          onShowAll={() => onChoose({ all: true })}
          hrefOf={hrefOf}
        />
        <aside class="year-page__side">
          <Weekdays weekdays={weekdays} />
          <Records {...review} />
        </aside>
      </div>
    </>
  );
}

/** How much of the year there is, if that isn't all of it. */
function Record({ listings, whole, mostSince }: UpdateYear['record']) {
  const later = listings - whole;
  if (later === 0) return null;
  return (
    <p class="calendar__note">
      Not all of the year is on record: {later} of {count(listings, 'listing')}{' '}
      {later === 1 ? 'begins' : 'begin'} later
      {mostSince ? `, most of them in ${longMonth.format(mostSince)}` : ''}.
    </p>
  );
}

/** The year has only just begun, or the filters leave nothing of it. */
function NothingYet({
  year,
  isFiltered,
  onClear,
}: {
  year: number;
  isFiltered: boolean;
  onClear: () => void;
}) {
  return (
    <div class="empty">
      <h2>{isFiltered ? 'No updates match' : `No updates in ${year} yet`}</h2>
      <p>
        {isFiltered
          ? `Nothing in ${year} is on record for these filters.`
          : 'They show up here as the checker finds them.'}
      </p>
      {isFiltered ? (
        <button type="button" class="button" onClick={onClear}>
          Clear filters
        </button>
      ) : null}
    </div>
  );
}

/** From before AppWatch, or still to come. */
function NoSuchYear({ year, years }: { year: number; years: readonly number[] }) {
  const last = years.at(-1)!;
  return (
    <div class="empty">
      <h2>{year > last ? `${year} is still to come` : `Nothing from ${year}`}</h2>
      {year > last ? null : <p>AppWatch keeps a record since {years[0]}.</p>}
      <a class="button button--primary" href={yearHref(last)}>
        See {last} in updates
      </a>
    </div>
  );
}
