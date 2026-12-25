import type { ComponentChildren, JSX, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Cadence, NextRelease } from '../lib/cadence.ts';
import { describeDays, mostlyOut } from '../lib/cadence.ts';
import { BY_DAY } from '../shared/forecast.ts';

const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

/** Track an element's content width (charts are drawn at real pixel size). */
function useWidth(): [RefObject<HTMLDivElement>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

interface Tip {
  x: number;
  y: number;
  value: ComponentChildren;
  label: ComponentChildren;
}

/** Readout for the picked mark: value first (strong), label second. Clamped inside the chart. */
function Tooltip({ tip, width }: { tip: Tip | null; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(0);
  useLayoutEffect(() => {
    if (!tip || !ref.current) return;
    const w = ref.current.offsetWidth;
    setLeft(Math.min(Math.max(tip.x - w / 2, 0), Math.max(0, width - w)));
  }, [tip, width]);
  // The live region stays on the page, or screen readers would miss the first readout.
  return (
    <div role="status">
      {tip ? (
        <div class="chart-tip" ref={ref} style={{ left: `${left}px`, top: `${tip.y}px` }}>
          <strong class="chart-tip__value">{tip.value}</strong>{' '}
          <span class="chart-tip__label">{tip.label}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Keyboard + pointer selection shared by both charts: one tab stop, arrow
 * keys move between marks (beginning at `start`), Escape clears; the pointer
 * picks the mark at its place (`markAt`, from an x inside the plot). A tapped
 * mark stays picked until something else is tapped.
 */
function useActive(count: number, start: number, markAt: (x: number) => number) {
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (active !== null && active >= count) setActive(null);
  }, [count, active]);
  const onKeyDown = (event: KeyboardEvent) => {
    if (count === 0) return;
    let next: number | null;
    if (event.key === 'ArrowRight')
      next = active === null ? start : Math.min(count - 1, active + 1);
    else if (event.key === 'ArrowLeft') next = active === null ? start : Math.max(0, active - 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = count - 1;
    else if (event.key === 'Escape') next = null;
    else return;
    event.preventDefault();
    setActive(next);
  };
  const pick = (event: JSX.TargetedPointerEvent<HTMLElement>) => {
    const mark = markAt(event.clientX - event.currentTarget.getBoundingClientRect().left);
    setActive(mark >= 0 && mark < count ? mark : null);
  };
  return {
    active,
    plotProps: {
      tabIndex: 0,
      onKeyDown,
      onFocus: () => setActive((a) => a ?? start),
      onBlur: () => setActive(null),
      onPointerDown: pick,
      onPointerMove: pick,
      onPointerLeave: (event: JSX.TargetedPointerEvent<HTMLElement>) => {
        if (event.pointerType !== 'touch') setActive(null);
      },
      // The touch turned out to be a scroll.
      onPointerCancel: () => setActive(null),
    },
  };
}

/* ------------------------------ Chance columns ---------------------------- */

const CHANCE_H = 142;
const CHANCE_TOP = 20;
const CHANCE_AXIS = 104;
/** Room between the last day and "Later". */
const LATER_GAP = 14;

const weekdayShort = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const weekdayLetter = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' });
const dayNumber = new Intl.DateTimeFormat(undefined, { day: 'numeric' });
const monthShort = new Intl.DateTimeFormat(undefined, { month: 'short' });
const fullDay = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
});

/** "34%"; small chances don't round to nothing. */
export function percent(chance: number): string {
  if (chance > 0 && chance < 0.01) return '<1%';
  if (chance > 0.99 && chance < 1) return '>99%';
  return `${Math.round(chance * 100)}%`;
}

interface Column {
  /** The days it stands for. */
  first: number;
  last: number;
  chance: number;
  /** Whether it is part of the expected days. */
  expected: boolean;
  likely: boolean;
}

/** One column per day, or per week or month for listings that update rarely. */
export function columnsFor(
  next: NextRelease,
  width: number,
  quiet: boolean,
): { unit: 'day' | 'week' | 'month'; columns: Column[]; later: number } {
  const { days } = next;
  const lastExpected = days.findIndex(({ start }) => start === next.to);
  // A little past the expected days, and at least two weeks where there is room.
  const wanted = Math.max(Math.min(14, Math.floor(width / 28)), Math.ceil(lastExpected * 1.2) + 2);
  const daily = !quiet && lastExpected <= BY_DAY;
  const unit = daily ? 'day' : quiet || wanted <= 126 ? 'week' : 'month';
  const shown = days.slice(0, quiet ? 56 : unit === 'week' ? Math.ceil(wanted / 7) * 7 : wanted);
  const columns: Column[] = [];
  let key = -1;
  shown.forEach(({ start, chance }, i) => {
    const at =
      unit === 'day' ? i : unit === 'week' ? Math.floor(i / 7) : new Date(start).getMonth();
    const expected = quiet || (start >= next.from && start <= next.to);
    const likely = !quiet && !next.wide && start === next.likely;
    const column = columns[columns.length - 1];
    if (at !== key || !column) {
      key = at;
      columns.push({ first: start, last: start, chance, expected, likely });
      return;
    }
    column.last = start;
    column.chance += chance;
    column.expected ||= expected;
    column.likely ||= likely;
  });
  const total = columns.reduce((sum, column) => sum + column.chance, 0);
  return { unit, columns, later: Math.max(0, 1 - total) };
}

/** What a column stands for: "Tuesday, Dec 29", "Dec 28 – Jan 3" or "December". */
function columnName({ first, last }: Column, i: number): string {
  if (first === last) return i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : fullDay.format(first);
  return `${dateFormat.format(first)} – ${dateFormat.format(last)}`;
}

/**
 * The chance of the next update on each day ahead. The expected days stand
 * out, the likeliest one the most (unless they span weeks), and whatever is
 * left comes "later", so the columns always add up to 100%.
 */
export function ChanceColumns({ next, quiet = false }: { next: NextRelease; quiet?: boolean }) {
  const [ref, width] = useWidth();
  const { unit, columns, later } = useMemo(
    () => columnsFor(next, width, quiet),
    [next, width, quiet],
  );
  const showLater = later >= 0.005;
  const count = columns.length + (showLater ? 1 : 0);
  const likely = columns.findIndex((column) => column.likely);
  const slot = Math.max(1, (width - (showLater ? LATER_GAP : 0)) / Math.max(1, count));
  const barW = Math.max(3, Math.min(32, slot - 3));
  const left = (i: number) => slot * i + (i === columns.length ? LATER_GAP : 0);
  // "Later" can be the tallest by far. It must not flatten the days, so it
  // stops at their height; its number says how much it is.
  const peak = Math.max(0.01, ...columns.map(({ chance }) => chance));
  const heightOf = (chance: number) =>
    Math.max(2, Math.min(1, chance / peak) * (CHANCE_AXIS - CHANCE_TOP));

  const { active, plotProps } = useActive(count, Math.max(0, likely), (x) =>
    showLater && x >= left(columns.length)
      ? columns.length
      : Math.min(columns.length - 1, Math.floor(x / slot)),
  );

  const column = active === null ? undefined : columns[active];
  const chance = column ? column.chance : later;
  const tip: Tip | null =
    active === null
      ? null
      : {
          x: left(active) + slot / 2,
          y: Math.max(-34, CHANCE_AXIS - heightOf(chance) - 56),
          value: percent(chance),
          label: column
            ? active === 0 && column.first === column.last && mostlyOut(next)
              ? 'By today'
              : columnName(column, active)
            : `After ${dateFormat.format(columns[columns.length - 1]?.last ?? 0)}`,
        };

  const roomy = slot >= 40;
  const labelled = slot >= 17 ? 1 : slot >= 9 ? 2 : 3;
  /** "Later" is wider than a narrow column, and must not touch the label before it. */
  const crowdsLater = (i: number) => showLater && slot < 30 && left(i) + slot / 2 + 6 > width - 34;
  /** Two short lines under a column. */
  const axisLabel = ({ first }: Column, i: number): [string, string] => {
    if (unit === 'month') return [monthShort.format(first), ''];
    const newMonth = i > 0 && monthShort.format(first) !== monthShort.format(columns[i - 1]!.first);
    if (unit === 'week') return [roomy ? dateFormat.format(first) : dayNumber.format(first), ''];
    return [
      roomy ? (i === 0 ? 'Today' : weekdayShort.format(first)) : weekdayLetter.format(first),
      roomy && (i === 0 || newMonth) ? dateFormat.format(first) : dayNumber.format(first),
    ];
  };
  const best = likely >= 0 ? columns[likely] : undefined;

  return (
    <figure class="chart forecast__chart">
      <figcaption class="chart__title">Chance for each {unit}</figcaption>
      <div
        class="chart__plot"
        ref={ref}
        role="group"
        aria-label={`The chance of the next update for each ${unit} ahead. Use the arrow keys to step through them.`}
        {...plotProps}
      >
        {width > 0 ? (
          <svg width={width} height={CHANCE_H} aria-hidden="true">
            <line class="chart__axis" x1={0} x2={width} y1={CHANCE_AXIS} y2={CHANCE_AXIS} />
            {columns.map((item, i) => {
              const h = heightOf(item.chance);
              const kind = item.likely ? 'likely' : item.expected ? 'expected' : 'other';
              const [upper, lower] =
                i % labelled === 0 && !crowdsLater(i) ? axisLabel(item, i) : ['', ''];
              const x = left(i) + slot / 2;
              return (
                <g key={item.first}>
                  <path
                    style={{ '--i': String(i) }}
                    class={`chart__bar chart__bar--${kind}${i === active ? ' is-active' : ''}`}
                    d={columnPath(x - barW / 2, CHANCE_AXIS - h, barW, h)}
                  />
                  <text
                    class={`chart__tick${i === 0 ? ' is-strong' : ''}`}
                    x={x}
                    y={CHANCE_AXIS + 17}
                    text-anchor="middle"
                  >
                    {upper}
                  </text>
                  <text class="chart__tick" x={x} y={CHANCE_AXIS + 32} text-anchor="middle">
                    {lower}
                  </text>
                </g>
              );
            })}
            {showLater ? (
              <g>
                <path
                  style={{ '--i': String(columns.length) }}
                  class={`chart__bar chart__bar--later${active === columns.length ? ' is-active' : ''}`}
                  d={columnPath(
                    left(columns.length) + (slot - barW) / 2,
                    CHANCE_AXIS - heightOf(later),
                    barW,
                    heightOf(later),
                  )}
                />
                <text
                  class="chart__tick"
                  x={slot >= 30 ? left(columns.length) + slot / 2 : width}
                  y={CHANCE_AXIS + 17}
                  text-anchor={slot >= 30 ? 'middle' : 'end'}
                >
                  Later
                </text>
                <text
                  class="chart__tick"
                  x={slot >= 30 ? left(columns.length) + slot / 2 : width}
                  y={CHANCE_AXIS + 32}
                  text-anchor={slot >= 30 ? 'middle' : 'end'}
                >
                  {percent(later)}
                </text>
              </g>
            ) : null}
            {best && active === null ? (
              <text
                class="chart__value"
                x={Math.min(width - 14, Math.max(14, left(likely) + slot / 2))}
                y={CHANCE_AXIS - heightOf(best.chance) - 7}
                text-anchor="middle"
              >
                {percent(best.chance)}
              </text>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: `${CHANCE_H}px` }} />
        )}
        <Tooltip tip={tip} width={width} />
      </div>
    </figure>
  );
}

/* -------------------------------- Gap columns ------------------------------ */

const GAP_H = 150;
const GAP_TOP = 18;
const GAP_AXIS = 118;
const GAP_LEFT = 36;

function niceStep(max: number): number {
  for (const step of [1, 2, 3, 7, 14, 30, 60, 90, 180, 365]) {
    if (max / step <= 4) return step;
  }
  return 730;
}

function tickLabel(days: number): string {
  if (days === 0) return '0';
  if (days % 365 === 0) return `${days / 365}y`;
  if (days % 30 === 0 && days >= 30) return `${days / 30}mo`;
  if (days % 7 === 0 && days >= 14) return `${days / 7}w`;
  return `${days}d`;
}

/** A column with a 4px rounded top and a square base. */
function columnPath(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * Days between consecutive releases (most recent 24), with the typical gap as
 * a reference line. One series; the title names it.
 */
export function GapColumns({ cadence }: { cadence: Cadence }) {
  const [ref, width] = useWidth();
  const gaps = cadence.gaps.slice(-24);
  const maxGap = Math.max(...gaps.map((g) => g.days), cadence.typicalDays ?? 0, 1);
  const step = niceStep(maxGap * 1.05);
  const top = Math.ceil((maxGap * 1.05) / step) * step;
  const plotRight = Math.max(GAP_LEFT + 1, width - 8);
  const slot = (plotRight - GAP_LEFT) / Math.max(1, gaps.length);
  const barW = Math.max(3, Math.min(24, slot - 2));
  const y = (days: number) => GAP_AXIS - (days / top) * (GAP_AXIS - GAP_TOP);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);

  const { active, plotProps } = useActive(gaps.length, gaps.length - 1, (x) =>
    Math.floor((x - GAP_LEFT) / slot),
  );
  const current = active !== null ? gaps[active] : undefined;
  const tip: Tip | null = current
    ? {
        x: GAP_LEFT + slot * (active! + 0.5),
        y: Math.max(0, y(current.days) - 52),
        value: describeDays(current.days),
        label: `${current.from.version ?? 'release'} → ${current.to.version ?? 'release'} · ${dateFormat.format(current.from.time)} – ${dateFormat.format(current.to.time)}`,
      }
    : null;

  const typicalY = cadence.typicalDays !== null ? y(cadence.typicalDays) : null;
  const first = gaps[0];
  const last = gaps[gaps.length - 1];

  return (
    <figure class="chart">
      <figcaption class="chart__title">
        Days between releases
        {cadence.typicalDays !== null ? (
          <span class="chart__legend">
            <span class="chart__legend-line" aria-hidden="true" />
            typical {describeDays(cadence.typicalDays).replace(/^about /, '~')}
          </span>
        ) : null}
      </figcaption>
      <div
        class="chart__plot"
        ref={ref}
        role="group"
        aria-label={`Days between the last ${gaps.length} releases. Use the arrow keys to step through them.`}
        {...plotProps}
      >
        {width > 0 ? (
          <svg width={width} height={GAP_H} aria-hidden="true">
            {ticks.map((v) => (
              <g key={v}>
                <line class="chart__grid" x1={GAP_LEFT} x2={plotRight} y1={y(v)} y2={y(v)} />
                <text class="chart__tick" x={GAP_LEFT - 8} y={y(v) + 4} text-anchor="end">
                  {tickLabel(v)}
                </text>
              </g>
            ))}
            {gaps.map((gap, i) => {
              const h = Math.max(2, GAP_AXIS - y(gap.days));
              const bx = GAP_LEFT + slot * i + (slot - barW) / 2;
              return (
                <path
                  key={gap.to.time}
                  style={{ '--i': String(i) }}
                  class={`chart__bar${i === active ? ' is-active' : ''}`}
                  d={columnPath(bx, GAP_AXIS - h, barW, h)}
                />
              );
            })}
            {typicalY !== null ? (
              <line class="chart__ref" x1={GAP_LEFT} x2={plotRight} y1={typicalY} y2={typicalY} />
            ) : null}
            <line class="chart__axis" x1={GAP_LEFT} x2={plotRight} y1={GAP_AXIS} y2={GAP_AXIS} />
            {first && last ? (
              <>
                <text class="chart__tick" x={GAP_LEFT} y={GAP_AXIS + 18}>
                  {dateFormat.format(first.to.time)}
                </text>
                <text class="chart__tick" x={plotRight} y={GAP_AXIS + 18} text-anchor="end">
                  {dateFormat.format(last.to.time)}
                </text>
              </>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: `${GAP_H}px` }} />
        )}
        <Tooltip tip={tip} width={width} />
      </div>
    </figure>
  );
}
