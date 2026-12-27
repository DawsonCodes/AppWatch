/**
 * Short version numbers: an optional, easier-to-read form of a version for
 * lists ("26.19" instead of "26.19.0+rc3-2026.10.28"). It only trims what is
 * already there (build numbers, tags and trailing zeros), never invents a
 * number, and the full version is always one hover or click away.
 */

import { createContext } from 'preact';
import { useContext } from 'preact/hooks';

export const SHORT_VERSIONS_PREF_KEY = 'appwatch:short-versions:v1';

/**
 *   26.19.0+rc3-2026…   → 26.19      (tags and trailing zeros dropped)
 *   156.0.8078.74       → 156        (browser-style "156.0.x" is just 156)
 *   0.745.0.7451137     → 0.745      (long build numbers dropped)
 *   1.3.6.1921.g70867c… → 1.3.6      (at most three parts)
 *   1.2026.293          → 1.2026.293 (nothing to trim)
 *   6.0.261207          → 6.0.261207 (only the build number ever changes)
 */
export function shortVersion(raw: string): string {
  // Teams has another number in front: "1416/1.0.0.2026224502".
  const match = /^(?:\d+\/)?v?(\d+(?:\.\d+)*)/i.exec(raw.trim());
  if (!match) return raw;
  const all = match[1]!.split('.');
  // Build numbers (five or more digits) after the minor version.
  const build = all.findIndex((part, i) => i >= 2 && part.length >= 5);
  const parts = (build === -1 ? all : all.slice(0, build)).slice(0, 3);
  while (parts.length > 2 && /^0+$/.test(parts[parts.length - 1]!)) parts.pop();
  const [major, minor = ''] = [Number(parts[0]), parts[1]];
  const zero = /^0+$/.test(minor);
  // Browser-style numbering: the big first number is the version people know.
  if (zero && major >= 30 && major < 1000) return parts[0]!;
  // What is left never changes, or only once a year ("1.2026"): the build is the version.
  if (build !== -1 && parts.length === 2 && (zero || /^20\d\d$/.test(minor))) {
    if (zero && major <= 1) return all[build]!;
    if (build === 2) return all.slice(0, 3).join('.');
  }
  return parts.join('.');
}

/** Whether lists show short version numbers (a display preference). */
export const ShortVersionsContext = createContext(true);

/**
 * The version to show in a list. It is only short if that tells it apart from `other`, the version
 * before it (or after it), so an update always looks like one: "159.0.8154.113" after
 * "159.0.8154.108", not "159" once more.
 */
export function displayVersion(version: string, other: string | null, short: boolean): string {
  if (!short) return version;
  const trimmed = shortVersion(version);
  const isAlike = other !== null && other !== version && shortVersion(other) === trimmed;
  return isAlike ? version : trimmed;
}

/** The same, honoring the preference. */
export function useDisplayVersion(): (version: string, other: string | null) => string {
  const short = useContext(ShortVersionsContext);
  return (version, other) => displayVersion(version, other, short);
}
