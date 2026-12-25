import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useGlide } from '../lib/glide.ts';
import type { AppCount, YearDay } from '../lib/year.ts';
import { AppIcon } from './AppIcon.tsx';
import { isByKeyboard, Tooltip } from './Chart.tsx';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.tsx';
import { storeLabel } from './StoreBadge.tsx';
import { count, dayName } from './YearCalendar.tsx';

/** The name of an app stands above its icon. */
const TIP_H = 56;

interface DayAppsProps {
  day: YearDay;
  /** Whether it is the day on which the most apps got an update. */
  isBusiest: boolean;
  /** The days before and after it on which there were any. */
  before: YearDay | null;
  after: YearDay | null;
  onPick: (day: YearDay) => void;
  hrefOf: (app: AppCount) => string;
}

/** The apps that got an update on a day, as a wall of their icons. */
export function DayApps({ day, isBusiest, before, after, onPick, hrefOf }: DayAppsProps) {
  const wall = useGlide<HTMLUListElement>(day.apps.map(({ group }) => group.key));
  const [active, setActive] = useState<{ key: string; x: number; y: number } | null>(null);
  const named = day.apps.find(({ group }) => group.key === active?.key);

  const point = ({ target }: Event) => {
    const item = (target as Element).closest<HTMLElement>('.wall__app');
    setActive(
      item && {
        key: item.dataset.key!,
        x: item.offsetLeft + item.offsetWidth / 2,
        y: item.offsetTop - TIP_H,
      },
    );
  };
  const step = (to: YearDay | null, label: string, icon: JSX.Element) => (
    <button
      type="button"
      class="icon-button icon-button--framed icon-button--small"
      aria-label={label}
      title={to ? dayName(to.date) : undefined}
      disabled={to === null}
      onClick={() => to && onPick(to)}
    >
      {icon}
    </button>
  );

  return (
    <div class="day-apps">
      <div class="day-apps__head">
        <h2 class="section__title" aria-live="polite">
          {dayName(day.date)}
        </h2>
        {isBusiest ? <span class="tag tag--accent">Busiest day</span> : null}
        <span class="section__meta">
          {day.updates > 0
            ? `${count(day.apps.length, 'app')}, ${count(day.updates, 'update')}`
            : 'No updates'}
        </span>
        <span class="day-apps__steps">
          {step(before, 'The day before', <ChevronLeftIcon size={15} />)}
          {step(after, 'The day after', <ChevronRightIcon size={15} />)}
        </span>
      </div>
      <div class="wall">
        <ul
          class="wall__apps"
          ref={wall}
          onPointerOver={(event) => event.pointerType !== 'touch' && point(event)}
          onPointerLeave={() => setActive(null)}
          onFocusIn={(event) => isByKeyboard(event) && point(event)}
          onFocusOut={() => setActive(null)}
        >
          {day.apps.map((app) => (
            <li class="wall__app" key={app.group.key} data-key={app.group.key}>
              <a href={hrefOf(app)}>
                <AppIcon name={app.group.name} iconUrl={app.group.icon} size={40} />
                <span class="visually-hidden">{app.group.name}</span>
              </a>
            </li>
          ))}
        </ul>
        <Tooltip
          quiet
          tip={
            active && named
              ? {
                  ...{ x: active.x, y: active.y },
                  value: named.group.name,
                  label: named.on.map(({ platform }) => storeLabel(platform)).join(', '),
                }
              : null
          }
          width={wall.current?.clientWidth ?? 0}
        />
      </div>
    </div>
  );
}
