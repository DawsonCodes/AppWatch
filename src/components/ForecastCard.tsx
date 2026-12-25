import type { Cadence, NextRelease } from '../lib/cadence.ts';
import {
  chanceWithin,
  describeDays,
  describeRange,
  MIN_GAPS,
  mostlyOut,
  relativeDay,
  roughDate,
  soonLabel,
  soonWord,
} from '../lib/cadence.ts';
import type { ForecastModelFile, Platform } from '../shared/types.ts';
import { ChanceColumns, GapColumns, percent } from './RhythmCharts.tsx';
import { storeLabel } from './StoreBadge.tsx';

/** What the checker found out about a listing's forecasts. */
export type ListingRecord = ForecastModelFile['listings'][string];

const PLACES: Record<Platform, string> = {
  apple: 'on the App Store',
  google: 'on Google Play',
  windows: 'on Windows',
  mac: 'on Mac',
};
const WEEKDAYS = ['Sun', 'Mon', 'Tues', 'Wednes', 'Thurs', 'Fri', 'Satur'];
const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const monthYear = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' });

function every(days: number): string {
  return describeDays(days).replace(/^about /, '');
}

/** "on Tuesdays", "Tue or Wed", "on weekdays". */
function weekdayWords(days: readonly number[]): string {
  if (days.length === 1) return `on ${WEEKDAYS[days[0]!]}days`;
  if (days.length > 2) return 'on weekdays';
  return days.map((day) => WEEKDAYS[day]!.slice(0, 3)).join(' or ');
}

/** The big line: when the next update is expected. */
function headline({ state, next }: Cadence, now: Date): { title: string; aside: string | null } {
  if (state === 'insufficient' || !next) return { title: 'Not enough history yet', aside: null };
  if (state === 'quiet') return { title: 'Gone quiet', aside: null };
  if (state === 'late') return { title: 'Later than usual', aside: null };
  const soon = soonLabel(next);
  if (soon) return { title: soon, aside: null };
  if (next.wide) {
    const days = (next.likely - next.days[0]!.start) / 86_400_000;
    return { title: `Around ${roughDate(next.likely)}`, aside: `in ${describeDays(days)}` };
  }
  return {
    title: `Around ${dayFormat.format(next.likely)}`,
    aside: relativeDay(next.likely, now),
  };
}

/** "72% chance by Sun, Dec 27", or "51% chance today, 72% by Sun, Dec 27". */
function chanceLine(next: NextRelease): string {
  const chance = `${percent(next.chance)} chance`;
  const today = next.days[0]!.start;
  const byToday = mostlyOut(next) ? 'by today' : 'today';
  const soon = soonWord(next);
  if ((soon === 'out' || soon === 'today' || soon === 'tomorrow') && next.from !== next.to) {
    const day = soon === 'tomorrow' ? soon : byToday;
    const until = next.days.findIndex(({ start }) => start === next.to) + 1;
    return `${percent(next.likelyChance)} chance ${day}, ${percent(chanceWithin(next, until))} by ${dayFormat.format(next.to)}`;
  }
  if (next.to === today) return `${chance} ${byToday}`;
  if (next.from === next.to) return `${chance} on ${dayFormat.format(next.to)}`;
  if (next.from === today) return `${chance} by ${dayFormat.format(next.to)}`;
  return `${chance} between ${shortDate.format(next.from)} and ${shortDate.format(next.to)}`;
}

/** The line under it: the expected days, or why there are none. */
function detail({ state, next, releases, last, typicalDays }: Cadence, now: Date): string {
  if (state === 'insufficient' || !next) {
    const count = releases.length;
    return `${count} update${count === 1 ? '' : 's'} recorded so far. Forecasts start after ${MIN_GAPS + 1}.`;
  }
  if (state === 'expected') return chanceLine(next);
  const days = (now.getTime() - last!.time) / 86_400_000;
  const waited = `The last update was ${days < 13.5 ? relativeDay(last!.time, now) : `${describeDays(days)} ago`}`;
  const usual = typicalDays! < 1.5 ? 'nearly every day' : `every ~${every(typicalDays!)}`;
  if (state === 'quiet') return `${waited}. Before that, they came ${usual}.`;
  return `${waited}; they usually come ${usual}. ${chanceLine(next)}.`;
}

/** What is different this time, when something is. */
function reasonLine(cadence: Cadence, platform: Platform): string | null {
  const { reason, state, next } = cadence;
  switch (reason?.kind) {
    case 'follows':
      return `Already out ${PLACES[reason.id.split(':')[0] as Platform]}. ${storeLabel(platform)} usually follows within ${reason.days === 1 ? 'a day' : `${reason.days} days`}.`;
    case 'quiet':
      return reason.spell === 'holiday'
        ? 'Few apps update around the holiday, so it may take longer.'
        : 'Few apps update between Christmas and New Year, so it may take longer.';
    case 'unseen': {
      const late = !reason.slow
        ? 'New versions usually take a few hours to show up here, sometimes longer.'
        : platform === 'google'
          ? 'Google Play often shows updates a day or more late.'
          : `${storeLabel(platform)} versions often show up here a day or more late.`;
      const said = state === 'expected' && next !== null && soonWord(next) === 'out';
      return said ? late : `It may be out already. ${late}`;
    }
    default:
      return null;
  }
}

function Fact({
  label,
  value,
  results,
}: {
  label: string;
  value: string;
  /** Hits ("1") and misses ("0"), drawn as a row of marks. */
  results?: string;
}) {
  return (
    <div class="forecast__fact">
      <dt>{label}</dt>
      <dd>
        {value}
        {results ? (
          <span class="forecast__results" aria-hidden="true">
            {[...results].map((result, i) => (
              <i key={i} class={result === '1' ? 'is-hit' : undefined} />
            ))}
          </span>
        ) : null}
      </dd>
    </div>
  );
}

/** Columns in a hill, like those of most forecasts (px). */
const HILL = [6, 8, 12, 20, 32, 48, 64, 72, 60, 44, 30, 20, 12, 8, 6];

/** A forecast that is on its way: in the same shape, so the page doesn't jump when it's there. */
export function ForecastWaiting({ platform }: { platform: Platform }) {
  return (
    <section class={`forecast forecast--${platform} forecast--waiting`} aria-label="Next update">
      <h2 class="forecast__eyebrow">Next update</h2>
      <span class="skeleton" aria-hidden="true" style={{ width: '56%', height: '28px' }} />
      <span class="skeleton skeleton--line" aria-hidden="true" style={{ width: '70%' }} />
      <span class="forecast__hill" aria-hidden="true">
        {HILL.map((height, i) => (
          <i key={i} class="skeleton" style={{ height: `${height}px` }} />
        ))}
      </span>
      <span class="skeleton skeleton--line" aria-hidden="true" style={{ width: '88%' }} />
    </section>
  );
}

/** When the next update is likely, day by day, and how good that guess has been. */
export function ForecastCard({
  cadence,
  record,
  platform,
  now,
}: {
  cadence: Cadence;
  record: ListingRecord | null;
  /** Sets the color (each platform keeps its own). */
  platform: Platform;
  now: Date;
}) {
  const { next, gaps, releases, rangeDays, typicalDays, weekdays, state } = cadence;
  const { title, aside } = headline(cadence, now);
  const reason = reasonLine(cadence, platform);
  const replay = record?.replay;
  const live = record?.live;
  const hits = replay ? replay.results.replaceAll('0', '').length : 0;
  // Slow listings are better read by the month.
  const ahead =
    next && (state === 'quiet' || next.days[14] === undefined || next.to > next.days[14].start)
      ? 30
      : 7;

  return (
    <section
      class={`forecast forecast--${platform}${next ? '' : ' forecast--quiet'}`}
      aria-labelledby="forecast-title"
    >
      <h2 class="forecast__eyebrow" id="forecast-title">
        Next update
      </h2>
      <p class="forecast__title">
        {title}
        {aside ? <span class="forecast__aside">{aside}</span> : null}
      </p>
      <p class="forecast__detail">{detail(cadence, now)}</p>
      {reason ? <p class="forecast__reason">{reason}</p> : null}

      {next ? (
        <>
          <ChanceColumns next={next} quiet={state === 'quiet'} />
          <dl class="forecast__facts">
            <Fact label={`Next ${ahead} days`} value={percent(chanceWithin(next, ahead))} />
            <Fact
              label="Usual gap"
              value={
                rangeDays && Math.round(rangeDays[1]) > Math.round(rangeDays[0])
                  ? describeRange(rangeDays[0], rangeDays[1])
                  : `~${every(typicalDays!)}`
              }
            />
            {weekdays ? <Fact label="Usually ships" value={weekdayWords(weekdays)} /> : null}
            {replay ? (
              <Fact
                label="Past forecasts"
                value={`${hits} of ${replay.results.length} on time`}
                results={replay.results}
              />
            ) : null}
          </dl>
          <details class="forecast__more">
            <summary>How this forecast works</summary>
            <div class="forecast__more-body">
              {gaps.length >= 2 ? <GapColumns cadence={cadence} /> : null}
              <ul class="forecast__notes">
                <li>
                  Based on {releases.length} recorded updates since{' '}
                  {monthYear.format(releases[0]!.time)}. Recent gaps count the most. Weekdays,
                  holidays and updates that a store shows late are part of it too.
                </li>
                {replay ? (
                  <li>
                    Tested on its last {replay.results.length} updates, each forecast right after
                    the one before: {hits} came on the days expected, and the likeliest day was
                    usually{' '}
                    {replay.medianErrorDays < 0.75
                      ? 'the right one'
                      : `off by ${every(replay.medianErrorDays)}`}
                    .
                  </li>
                ) : null}
                {live ? (
                  <li>
                    Real forecasts, saved before the update came: {live.hits} of {live.forecasts}{' '}
                    came on the days expected.
                  </li>
                ) : null}
                <li>
                  AppWatch learns from every update it records, so this gets sharper over time.
                  Developers don’t publish schedules, so treat it as a guide.
                </li>
              </ul>
            </div>
          </details>
        </>
      ) : null}
    </section>
  );
}
