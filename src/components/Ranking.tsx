import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { cascade, useGlide } from '../lib/glide.ts';
import type { AppCount } from '../lib/year.ts';
import type { Platform } from '../shared/types.ts';
import { PLATFORMS } from '../shared/types.ts';
import { AppIcon } from './AppIcon.tsx';
import type { Tip } from './Chart.tsx';
import { isByKeyboard, Tooltip } from './Chart.tsx';
import { Rolling } from './Rolling.tsx';
import { ON_STORE, storeLabel } from './StoreBadge.tsx';
import { count } from './YearCalendar.tsx';

const TOP = 10;
/** Between the number of an app and its readout, and from the top of that to the middle of its first line. */
const TIP_GAP = 12;
const TIP_LINE = 18;
/** How far it may stand out into the edge of the card. */
const TIP_OUT = 12;

interface RankingProps {
  /** Those with the most updates first. */
  apps: readonly AppCount[];
  /** Whether to show all of them, or only the top of the list. */
  all: boolean;
  onShowAll: () => void;
  hrefOf: (app: AppCount) => string;
}

/** The apps with the most updates, and on which platforms they were. */
export function Ranking({ apps, all, onShowAll, hrefOf }: RankingProps) {
  const shown = all ? apps : apps.slice(0, TOP);
  const most = apps[0]?.updates ?? 1;
  const platforms = PLATFORMS.filter((one) =>
    apps.some(({ on }) => on.some(({ platform }) => platform === one)),
  );
  const order = shown.map(({ group }) => group.key);
  const list = useGlide<HTMLOListElement>(order);
  // The bars grow when it is new. Later on, a row that moves would start all over.
  const first = useRef<string | null>(order.join());
  if (first.current !== order.join()) first.current = null;
  // The rest comes up below the top ten.
  const had = useRef(all);
  useLayoutEffect(() => {
    if (all && !had.current) cascade([...list.current!.children].slice(TOP), 24);
    had.current = all;
  }, [all]);

  const [active, setActive] = useState<{ key: string; at: Pick<Tip, 'x' | 'y' | 'beside'> } | null>(
    null,
  );
  const counted = shown.find(({ group }) => group.key === active?.key);
  const point = ({ target }: Event) => {
    const row = (target as Element).closest<HTMLElement>('.rank');
    const number = row?.querySelector<HTMLElement>('.rank__count');
    if (!row || !number) return setActive(null);
    // Next to the number it covers nothing, as the bars below are shorter. The longest ones
    // may leave no room for it there: then it goes below them, as far to the right as it can.
    const beside = {
      x: number.offsetLeft + number.offsetWidth + TIP_GAP,
      y: number.offsetTop + number.offsetHeight / 2 - TIP_LINE,
    };
    const below = { x: Infinity, y: row.offsetTop + row.offsetHeight };
    setActive({ key: row.dataset.key!, at: { ...below, beside } });
  };

  return (
    <section class="section" aria-labelledby="ranking-title">
      <div class="section__head">
        <h2 class="section__title" id="ranking-title">
          Who shipped the most
        </h2>
        {platforms.length > 1 ? (
          <ul class="ranking__legend">
            {platforms.map((platform) => (
              <li class={`series--${platform}`} key={platform}>
                <span class="series" aria-hidden="true" />
                {storeLabel(platform)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div class="ranking">
        <ol
          class={first.current === null ? undefined : 'is-new'}
          ref={list}
          onPointerOver={(event) => event.pointerType !== 'touch' && point(event)}
          onPointerLeave={() => setActive(null)}
          onFocusIn={(event) => isByKeyboard(event) && point(event)}
          onFocusOut={() => setActive(null)}
        >
          {shown.map((app, index) => (
            <li class="rank" key={app.group.key} data-key={app.group.key}>
              <a class="rank__link" href={hrefOf(app)}>
                <span class="rank__place">
                  {/* Those with as many share a place. */}
                  {1 + apps.findIndex(({ updates }) => updates === app.updates)}
                </span>
                <AppIcon name={app.group.name} iconUrl={app.group.icon} size={32} />
                <span class="rank__name">{app.group.name}</span>
                <span class="rank__track">
                  <span
                    class="rank__bar"
                    style={{ '--share': String(app.updates / most), '--i': String(index) }}
                    aria-hidden="true"
                  >
                    {app.on.map(({ platform, updates }) => (
                      <span
                        class={`rank__part series--${platform}`}
                        style={{ flexGrow: updates }}
                        key={platform}
                      />
                    ))}
                  </span>
                  <Rolling class="rank__count" text={app.updates.toLocaleString()} />
                  <span class="visually-hidden"> {inWords(app)}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
        <Tooltip
          quiet
          tip={
            active && counted && platforms.length > 1
              ? {
                  ...active.at,
                  value: count(counted.updates, 'update'),
                  label: <Split on={counted.on} />,
                }
              : null
          }
          width={(list.current?.clientWidth ?? 0) + TIP_OUT}
        />
      </div>
      {apps.length > shown.length ? (
        <button type="button" class="button ranking__more" onClick={onShowAll}>
          Show all {count(apps.length, 'app')}
        </button>
      ) : null}
    </section>
  );
}

/** "updates: 35 on the App Store, 52 on Google Play" */
function inWords({ updates, on }: AppCount): string {
  const parts = on.map((one) => `${one.updates} ${ON_STORE[one.platform]}`).join(', ');
  return `update${updates === 1 ? '' : 's'}: ${parts}`;
}

function Split({ on }: { on: readonly { platform: Platform; updates: number }[] }) {
  return (
    <>
      {on.map(({ platform, updates }) => (
        <span class={`split series--${platform}`} key={platform}>
          <span class="series" />
          {storeLabel(platform)}
          <span class="split__count">{updates.toLocaleString()}</span>
        </span>
      ))}
    </>
  );
}
