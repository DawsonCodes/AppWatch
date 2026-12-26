import { columnPath, percent, Tooltip, useActive, useWidth } from './Chart.tsx';
import { count } from './YearCalendar.tsx';

const HEIGHT = 142;
const TOP = 26;
const AXIS = 116;
/** How high the readout is, with the space below it. */
const TIP_H = 38;
/** With fewer updates than this, no day of the week stands for anything. */
const ENOUGH = 30;

/** The first Monday of a year, for the names of the days. */
const nameOf = (weekday: number, format: Intl.DateTimeFormat) =>
  format.format(new Date(2024, 0, 1 + weekday));
const short = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const long = new Intl.DateTimeFormat(undefined, { weekday: 'long' });

/** On which days of the week the updates came out, from Monday on. */
export function Weekdays({ weekdays }: { weekdays: readonly number[] }) {
  const [ref, width] = useWidth();
  const total = weekdays.reduce((sum, updates) => sum + updates, 0);
  const most = Math.max(...weekdays);
  const top = weekdays.indexOf(most);
  const isClear = total >= ENOUGH && weekdays.lastIndexOf(most) === top;
  const slot = width / 7;
  const barW = Math.min(24, slot - 6);
  const heightOf = (updates: number) => (updates / Math.max(1, most)) * (AXIS - TOP);
  const { active, plotProps } = useActive(7, top, (x) => Math.floor(x / slot));
  const shareOf = (weekday: number) => percent(weekdays[weekday]! / Math.max(1, total));

  return (
    <section class="section" aria-labelledby="weekdays-title">
      <h2 class="section__title" id="weekdays-title">
        {isClear ? `${nameOf(top, long)} is update day` : 'Updates by weekday'}
      </h2>
      <div
        class="chart__plot"
        ref={ref}
        role="group"
        aria-label="Updates on every day of the week. Use the arrow keys to step through them."
        {...plotProps}
      >
        {width > 0 ? (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            <line class="chart__axis" x1={0} x2={width} y1={AXIS} y2={AXIS} />
            {weekdays.map((updates, weekday) => {
              const x = slot * (weekday + 0.5);
              const h = heightOf(updates);
              const isTop = isClear && weekday === top;
              return (
                <g key={weekday}>
                  {updates > 0 ? (
                    <path
                      style={{ '--i': String(weekday * 2) }}
                      class={`chart__bar chart__bar--${isTop ? 'likely' : 'expected'}${weekday === active ? ' is-active' : ''}`}
                      d={columnPath(x - barW / 2, AXIS - h, barW, Math.max(2, h))}
                    />
                  ) : null}
                  <text
                    class={`chart__tick${isTop ? ' is-strong' : ''}`}
                    x={x}
                    y={AXIS + 18}
                    text-anchor="middle"
                  >
                    {nameOf(weekday, short)}
                  </text>
                </g>
              );
            })}
            {isClear && active === null ? (
              <text
                class="chart__value"
                x={slot * (top + 0.5)}
                y={AXIS - heightOf(most) - 7}
                text-anchor="middle"
              >
                {shareOf(top)}
              </text>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: `${HEIGHT}px` }} />
        )}
        <Tooltip
          flat
          tip={
            active === null
              ? null
              : {
                  x: slot * (active + 0.5),
                  y: AXIS - heightOf(weekdays[active]!) - TIP_H,
                  value: shareOf(active),
                  label: `${count(weekdays[active]!, 'update')} on ${nameOf(active, long)}s`,
                }
          }
          width={width}
        />
      </div>
    </section>
  );
}
