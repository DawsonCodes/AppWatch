import type { AppGroup } from '../lib/groups.ts';
import { groupIconUrl } from '../lib/groups.ts';
import { formatDateTime, relativeTime } from '../lib/format.ts';
import { AppIcon } from './AppIcon.tsx';
import { ArrowRightIcon, CloseIcon } from './Icons.tsx';

const ICONS = 5;
const NAMES = 3;

/** "Discord, Steam and 4 more", or "Discord and Steam". */
function listNames(names: readonly string[]): string {
  const shown = names.length > NAMES + 1 ? names.slice(0, NAMES) : [...names];
  const rest = names.length - shown.length;
  const last = rest > 0 ? `${rest} more` : shown.length > 1 ? shown.pop()! : null;
  return last === null ? shown.join(', ') : `${shown.join(', ')} and ${last}`;
}

interface SinceVisitProps {
  /** The apps that got updates, the watched ones first. */
  groups: readonly AppGroup[];
  /** How many of them are watched. */
  watched: number;
  /** When the last visit was. */
  before: number | null;
  onShow: () => void;
  onDismiss: () => void;
}

/** One line for who comes back: how many apps got updates meanwhile, and which. */
export function SinceVisit({ groups, watched, before, onShow, onDismiss }: SinceVisitProps) {
  const last = before === null ? null : new Date(before).toISOString();
  const names = groups.slice(0, watched || undefined).map((group) => group.name);
  return (
    <section class="since" aria-label="Since your last visit">
      <button type="button" class="since__show" onClick={onShow}>
        <span class="since__icons" aria-hidden="true">
          {groups.slice(0, ICONS).map((group) => (
            <AppIcon key={group.key} name={group.name} iconUrl={groupIconUrl(group)} size={30} />
          ))}
        </span>
        <span class="since__text">
          <span class="since__title">
            {groups.length === 1 ? 'One app' : `${groups.length} apps`} updated since your last
            visit
            {last ? (
              <span class="since__when" title={formatDateTime(last) ?? undefined}>
                {' '}
                {relativeTime(last)}
              </span>
            ) : null}
          </span>
          <span class="since__names">
            {watched > 0 ? 'Watching: ' : ''}
            {listNames(names)}
          </span>
        </span>
        <span class="since__go">
          Show {groups.length === 1 ? 'it' : 'them'} <ArrowRightIcon size={13} />
        </span>
      </button>
      <button type="button" class="since__close" aria-label="Dismiss" onClick={onDismiss}>
        <CloseIcon size={14} />
      </button>
    </section>
  );
}
