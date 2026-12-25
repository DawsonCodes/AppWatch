/**
 * The version history as the site loads it. The checker keeps every version of
 * every app in one file (history.json, a few megabytes). Hardly anyone needs all
 * of that, so the build also writes it in parts, in the same format:
 *
 *   updates.json          every version, with only the start of its notes
 *   history/<app>.json    everything about one app, on all its platforms
 */

import type { Catalog } from './catalog.ts';
import { slugify } from './catalog.ts';
import { startOf } from './text.ts';
import type { HistoryFile, VersionHistoryEntry } from './types.ts';
import { appId, SCHEMA_VERSION } from './types.ts';

/** How much of the notes a list shows. */
export const PREVIEW_NOTES = 200;

export const UPDATES_FILE = 'updates.json';

/** The file with the history of one app, by its key in the catalog. */
export function appHistoryFile(key: string): string {
  return `history/${key}.json`;
}

/** Enough of the notes for a list, which shows a title apart if the first line is one. */
function preview(notes: string | null): string | null {
  const title = notes?.match(/^.*\s*/)?.[0].length ?? 0;
  // A first line longer than that is no title. A little extra, as the list cuts at a word.
  return notes && startOf(notes, (title <= PREVIEW_NOTES ? title : 0) + PREVIEW_NOTES + 20);
}

/** Everything the lists need: all versions and dates, and a preview of the notes. */
export function updatesOf(history: HistoryFile): HistoryFile {
  const short = ({ version, releaseDate, releaseNotes, detectedAt }: VersionHistoryEntry) => ({
    version,
    releaseDate,
    releaseNotes: preview(releaseNotes),
    detectedAt,
  });
  return {
    schemaVersion: SCHEMA_VERSION,
    entries: Object.fromEntries(
      Object.entries(history.entries).map(([id, list]) => [id, list.map(short)]),
    ),
  };
}

/** The history of each app, by its key: the one its page has in the site. */
export function historiesByApp(history: HistoryFile, catalog: Catalog): Map<string, HistoryFile> {
  // Without a catalog, every listing is an app of its own (see buildGroups).
  const apps =
    catalog.apps.length > 0
      ? catalog.apps.map(({ key, listings }) => ({
          key,
          ids: listings.map(({ platform, storeId }) => appId(platform, storeId)),
        }))
      : Object.keys(history.entries).map((id) => ({ key: slugify(id), ids: [id] }));
  return new Map(
    apps.map(({ key, ids }) => [
      key,
      {
        schemaVersion: SCHEMA_VERSION,
        entries: Object.fromEntries(ids.map((id) => [id, history.entries[id] ?? []])),
      },
    ]),
  );
}
