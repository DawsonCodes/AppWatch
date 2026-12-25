import type { ComponentChildren, JSX } from 'preact';
import { useMemo, useRef, useState } from 'preact/hooks';
import type { YearDay } from '../lib/year.ts';
import { weekdayOf } from '../lib/year.ts';
import { Tooltip } from './Chart.tsx';

/** How many shades there are, for few apps to many. Without any there is none. */
const SHADES = 5;
/** Where the arrow keys lead: a day down, a week across. */
const STEPS: Partial<Record<string, number>> = {
  ...{ ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 },
};
/** The readout stands above the day that it is about. */
const TIP_H = 58;

const shortMonth = new Intl.DateTimeFormat(undefined, { month: 'short' });
const longMonth = new Intl.DateTimeFormat(undefined, { month: 'long' });
const fullDay = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

/** "Wednesday, November 18" */
export const dayName = (date: Date): string => fullDay.format(date);

/** "1 app", "45 apps" */
export const count = (many: number, what: string): string =>
  `${many.toLocaleString()} ${what}${many === 1 ? '' : 's'}`;

interface YearCalendarProps {
  days: readonly YearDay[];
  /** How many of them have begun. The others are still to come. */
  begun: number;
  /** The one that is shown below. */
  picked: YearDay | null;
  onPick: (day: YearDay) => void;
  /** What there is to say about it, next to the scale. */
  children?: ComponentChildren;
}

interface Active {
  index: number;
  x: number;
  y: number;
}

/**
 * Every day of the year, the darker the more apps got an update. Every month is a
 * block, with a week in every column. One tab stop, like the other charts: the arrow
 * keys go from day to day, and Enter picks one.
 */
export function YearCalendar({ days, begun, picked, onPick, children }: YearCalendarProps) {
  const calendar = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<Active | null>(null);
  const most = Math.max(1, ...days.map(({ apps }) => apps.length));
  const months = useMemo(() => {
    const blocks: { day: YearDay; index: number }[][] = [];
    days.forEach((day, index) => (blocks[day.date.getMonth()] ??= []).push({ day, index }));
    return blocks;
  }, [days]);
  const offset = weekdayOf(days[0]!.date);

  const activate = (index: number | null) => {
    const day = calendar.current?.querySelector<HTMLElement>(`[data-day="${index}"]`);
    setActive(
      day && index !== null
        ? { index, x: day.offsetLeft + day.offsetWidth / 2, y: day.offsetTop }
        : null,
    );
  };
  const dayAt = (element: EventTarget | null) => {
    const day = (element as Element | null)?.closest<HTMLElement>('[data-day]');
    return day ? Number(day.dataset.day) : null;
  };
  const point = (event: JSX.TargetedPointerEvent<HTMLElement>) =>
    activate(
      dayAt(
        // To a finger that moves, everything is still where it came down.
        event.pointerType === 'touch'
          ? document.elementFromPoint(event.clientX, event.clientY)
          : event.target,
      ),
    );
  const start = picked ? days.indexOf(picked) : begun - 1;
  const onKeyDown = (event: KeyboardEvent) => {
    const at = active?.index ?? start;
    const step = STEPS[event.key];
    if (event.key === 'Enter' || event.key === ' ') onPick(days[at]!);
    else if (event.key === 'Escape') activate(null);
    else if (event.key === 'Home') activate(0);
    else if (event.key === 'End') activate(begun - 1);
    else if (step === undefined) return;
    else if (active === null) activate(at);
    else if (at + step >= 0 && at + step < begun) activate(at + step);
    event.preventDefault();
  };

  const day = active ? (days[active.index] ?? null) : null;
  return (
    <>
      <div
        ref={calendar}
        class="calendar"
        role="group"
        aria-label="Every day of the year. The arrow keys go from day to day, and Enter shows its apps."
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={() => active === null && activate(start)}
        onBlur={() => activate(null)}
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={(event) => event.pointerType !== 'touch' && activate(null)}
        onPointerCancel={() => activate(null)}
        onClick={({ target }) => {
          const index = dayAt(target);
          if (index !== null) onPick(days[index]!);
        }}
      >
        <div class="calendar__months" aria-hidden="true">
          {months.map((month) => (
            <div class="calendar__month" key={month[0]!.index}>
              <span class="calendar__name">{shortMonth.format(month[0]!.day.date)}</span>
              {month.map(({ day: { key, date, apps }, index }) => (
                <span
                  key={key}
                  class={`day${index === active?.index ? ' is-active' : ''}${key === picked?.key ? ' is-picked' : ''}`}
                  data-day={index < begun ? index : undefined}
                  data-shade={index < begun ? Math.ceil((apps.length / most) * SHADES) : 'ahead'}
                  style={{
                    '--i': String(Math.floor((index + offset) / 7)),
                    ...(date.getDate() === 1 && { gridRowStart: weekdayOf(date) + 2 }),
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <Tooltip
          tip={
            day && {
              ...{ x: active!.x, y: active!.y - TIP_H },
              value:
                day.apps.length > 0 ? `${count(day.apps.length, 'app')} updated` : 'No updates',
              label: `${dayName(day.date)}${day.updates > 0 ? ` · ${count(day.updates, 'update')}` : ''}`,
            }
          }
          width={calendar.current?.clientWidth ?? 0}
        />
      </div>
      <div class="visually-hidden">
        <table>
          <caption>Updates in every month</caption>
          <tbody>
            {months
              .filter((month) => month[0]!.index < begun)
              .map((month) => (
                <tr key={month[0]!.index}>
                  <th scope="row">{longMonth.format(month[0]!.day.date)}</th>
                  <td>
                    {count(
                      month.reduce((sum, { day: { updates } }) => sum + updates, 0),
                      'update',
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div class="calendar__foot">
        {children}
        <p class="calendar__scale" aria-hidden="true">
          0
          <span class="calendar__shades">
            {Array.from({ length: SHADES + 1 }, (_, shade) => (
              <span class="day" data-shade={shade} key={shade} />
            ))}
          </span>
          {count(most, 'app')} a day
        </p>
      </div>
    </>
  );
}
