import type { ComponentChildren } from 'preact';
import type { AppGroup } from '../lib/groups.ts';
import { appHref, groupHref } from '../lib/route.ts';
import type { UpdateYear } from '../lib/year.ts';
import { AppIcon } from './AppIcon.tsx';
import { QuoteIcon } from './Icons.tsx';
import { count } from './YearCalendar.tsx';

const monthDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

interface RecordOfProps {
  what: string;
  group: AppGroup;
  href: string;
  value: string;
  children: ComponentChildren;
}

/** What an app holds the record in. */
function RecordOf({ what, group, href, value, children }: RecordOfProps) {
  return (
    <li>
      <a class="record" href={href} data-key={group.key}>
        <AppIcon name={group.name} iconUrl={group.icon} size={36} />
        <span class="record__text">
          <span class="record__what">{what}</span>
          <span class="record__value">{value}</span>
          <span class="record__more">
            <span class="record__name">{group.name}</span>, {children}
          </span>
        </span>
      </a>
    </li>
  );
}

/** What else there was in a year: the longest streak, the longest wait, and the same words over and over. */
export function Records({ streak, wait, opening }: UpdateYear) {
  if (!streak && !wait && !opening) return null;
  return (
    <section class="section" aria-labelledby="records-title">
      <h2 class="section__title" id="records-title">
        Records
      </h2>
      <ul class="records">
        {streak ? (
          <RecordOf
            what="Longest streak"
            group={streak.group}
            href={groupHref(streak.group, streak.group.listings[0]!.id)}
            value={`${streak.days} days in a row`}
          >
            {monthDay.formatRange(streak.from, streak.to)}
          </RecordOf>
        ) : null}
        {wait ? (
          <RecordOf
            what="Longest wait"
            group={wait.group}
            href={appHref(wait.listing.id)}
            value={`${wait.days} days`}
          >
            until {monthDay.format(wait.until)}
          </RecordOf>
        ) : null}
        {opening ? (
          <li class="record">
            <span class="record__icon">
              <QuoteIcon size={18} />
            </span>
            <span class="record__text">
              <span class="record__what">Most used words</span>
              <span class="record__value">“{opening.text}”</span>
              <span class="record__more">
                {count(opening.updates, 'update')} by {count(opening.apps, 'app')}
              </span>
            </span>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
