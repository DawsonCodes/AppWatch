/** Date and text formatting helpers (locale-aware via Intl). */

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});
// "yesterday" is one certain day; "last week" could be almost two weeks ago.
const dayFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const agoFormat = new Intl.RelativeTimeFormat(undefined, { numeric: 'always' });

const DAY_MS = 86_400_000;

/** Some sources only give the day of a release. It's stored as noon UTC (or midnight). */
export function isDateOnly(iso: string): boolean {
  return !iso.includes('T') || /T(?:00|12):00:00(?:\.000)?Z$/.test(iso);
}

/**
 * The moment to show for a date, or null. A day without a time stays that day
 * in every time zone, so it stands for noon here.
 */
export function shownDate(iso: string | null): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return isDateOnly(iso)
    ? new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 12)
    : date;
}

/** How many times midnight has passed since a date, where the visitor is. */
function daysSince(date: Date, now: Date): number {
  const midnight = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((midnight(now) - midnight(date)) / DAY_MS);
}

export function formatDate(iso: string | null): string | null {
  const date = shownDate(iso);
  return date && dateFormat.format(date);
}

/** Date and time, or just the date when the source gave no time. */
export function formatDateTime(iso: string | null): string | null {
  const date = shownDate(iso);
  return date && (isDateOnly(iso!) ? dateFormat : dateTimeFormat).format(date);
}

/** "213 MB" style download sizes (powers of 1000, one decimal under 10). */
export function formatBytes(bytes: number | null | undefined): string | null {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return null;
  const units = ['B', 'kB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const rounded = value < 10 && unit > 0 ? value.toFixed(1) : String(Math.round(value));
  return `${rounded} ${units[unit]}`;
}

/** "1.2M" style compact counts for rating totals. */
export function formatCount(count: number | null | undefined): string | null {
  if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return null;
  return new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(
    count,
  );
}

/** "3 days ago", "1 month ago", "just now" — for release dates and check times. */
export function relativeTime(iso: string | null, now: Date = new Date()): string | null {
  const date = shownDate(iso);
  if (!date) return null;
  const days = daysSince(date, now);
  if (isDateOnly(iso!) && days <= 1) return dayFormat.format(-Math.max(days, 0), 'day');
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return agoFormat.format(-minutes, 'minute');
  if (minutes < 24 * 60) return agoFormat.format(-Math.floor(minutes / 60), 'hour');
  if (days < 7) return dayFormat.format(-days, 'day');
  if (days < 30) return agoFormat.format(-Math.floor(days / 7), 'week');
  if (days < 365) return agoFormat.format(-Math.floor(days / 30.44) || -1, 'month');
  return agoFormat.format(-Math.floor(days / 365), 'year');
}

/** "22h ago", "3d ago", "5w ago" — compact relative time for tight rows. */
export function compactAgo(iso: string | null, now: Date = new Date()): string | null {
  const date = shownDate(iso);
  if (!date) return null;
  const days = daysSince(date, now);
  if (isDateOnly(iso!) && days <= 0) return 'today';
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (!isDateOnly(iso!) && minutes < 1) return 'just now';
  if (!isDateOnly(iso!) && minutes < 60) return `${minutes}m ago`;
  if (!isDateOnly(iso!) && minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  if (days < 7) return `${days}d ago`;
  if (days < 35) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30.44)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}
