import { describe, expect, it } from 'vitest';
import { splitUpdateTitle } from '../src/components/StoreBadge.tsx';
import { parseCatalog } from '../src/shared/catalog.ts';
import { historiesByApp, PREVIEW_NOTES, updatesOf } from '../src/shared/historyFiles.ts';
import { truncate } from '../src/shared/text.ts';
import type { HistoryFile, VersionHistoryEntry } from '../src/shared/types.ts';
import { validateHistoryFile } from '../src/shared/validate.ts';

const entry = (version: string, releaseNotes: string | null): VersionHistoryEntry => ({
  version,
  releaseDate: '2026-11-20T10:00:00.000Z',
  releaseNotes,
  detectedAt: '2026-11-20T12:00:00.000Z',
  url: 'https://example.com/',
});
const file = (entries: HistoryFile['entries']): HistoryFile => ({ schemaVersion: 1, entries });
const words = 'Fixed another thing that was broken. '.repeat(40);

describe('the history for the lists', () => {
  it('has every version, and enough of the notes for what a list shows', () => {
    const notes = [
      words,
      `Big patch\n\n${words}`,
      `Big patch\n\n\n• ${words}\n• ${words}`,
      `${words}\n${words}`,
      'Short.',
      'Title only\n\n',
      null,
    ];
    const history = file({ 'windows:steam:1': notes.map((text, i) => entry(`1.${i}`, text)) });
    const light = updatesOf(history);
    expect(validateHistoryFile(light)).toEqual([]);
    const shown = (text: string | null) => {
      const { title, body } = splitUpdateTitle(text);
      return [title, body && truncate(body, PREVIEW_NOTES), text && truncate(text, PREVIEW_NOTES)];
    };
    const list = light.entries['windows:steam:1']!;
    expect(list.map(({ version }) => version)).toEqual(notes.map((_, i) => `1.${i}`));
    expect(list.map(({ releaseNotes }) => shown(releaseNotes))).toEqual(notes.map(shown));
    expect(JSON.stringify(light).length).toBeLessThan(JSON.stringify(history).length / 3);
  });
});

describe('the history of each app', () => {
  const history = file({
    'apple:1': [entry('1.0', words)],
    'google:com.one': [entry('1.0', null)],
    'apple:2': [entry('2.0', null)],
  });

  it('has all its platforms, untouched', () => {
    const catalog = parseCatalog({
      collections: [
        {
          id: 'ai',
          label: 'AI',
          apps: [
            { name: 'One', appStore: '1', googlePlay: 'com.one' },
            { name: 'Two', appStore: '2' },
            { name: 'New', appStore: '3' },
          ],
        },
      ],
    });
    const files = historiesByApp(history, catalog);
    expect([...files.keys()]).toEqual(['one', 'two', 'new']);
    expect(files.get('one')!.entries).toEqual({
      'apple:1': history.entries['apple:1'],
      'google:com.one': history.entries['google:com.one'],
    });
    expect(files.get('new')!.entries).toEqual({ 'apple:3': [] });
  });

  it('works without a catalog, where every listing is an app', () => {
    const files = historiesByApp(history, { collections: [], apps: [] });
    expect([...files.keys()]).toEqual(['apple-1', 'google-com-one', 'apple-2']);
  });
});
