/**
 * Loads the version history in parts, when a page needs one: a light list for
 * the Updates view and sorting by next update, and a small file per app.
 */

import { useCallback, useRef, useState } from 'preact/hooks';
import type { ForecastModelFile, HistoryFile } from '../shared/types.ts';
import { UPDATES_FILE } from '../shared/historyFiles.ts';
import { loadForecastModel, loadHistory } from './data.ts';

export interface LoadedHistory {
  file: HistoryFile;
  model: ForecastModelFile | null;
}

export type HistoryLoad =
  { phase: 'loading' } | { phase: 'error' } | ({ phase: 'ready' } & LoadedHistory);

type Loads = Readonly<Record<string, HistoryLoad>>;

export function useHistories() {
  const [loads, setLoads] = useState<Loads>({});
  const latest = useRef(loads);
  /** One model for all of them, loaded once per check. */
  const model = useRef<Promise<ForecastModelFile | null> | null>(null);

  const show = useCallback((next: Loads) => {
    latest.current = next;
    setLoads(next);
  }, []);

  const load = useCallback(async (name: string, model: Promise<ForecastModelFile | null>) => {
    const [file, learned] = await Promise.all([loadHistory(name), model]);
    return { phase: 'ready' as const, file, model: learned };
  }, []);

  /** Make sure a file is there or on its way. One that failed stays that way until `retry`. */
  const want = useCallback(
    (name: string) => {
      if (latest.current[name]) return;
      const mine: HistoryLoad = { phase: 'loading' };
      show({ ...latest.current, [name]: mine });
      model.current ??= loadForecastModel();
      load(name, model.current)
        .catch((): HistoryLoad => ({ phase: 'error' }))
        .then((result) => {
          // A newer check may have come in and asked for it again meanwhile.
          if (latest.current[name] === mine) show({ ...latest.current, [name]: result });
        });
    },
    [load, show],
  );

  const retry = useCallback(
    (name: string) => {
      const { [name]: _failed, ...rest } = latest.current;
      show(rest);
      want(name);
    },
    [show, want],
  );

  /**
   * For a newer check: loads what is on show again (`open`), and the updates if
   * they were, and forgets the rest. Returns what puts it on the page, so that
   * everything changes at once. What can't be loaded stays as it is.
   */
  const refresh = useCallback(
    async (open: string | null) => {
      const learned = loadForecastModel();
      const names = Object.keys(latest.current).filter(
        (name) =>
          latest.current[name]!.phase === 'ready' && (name === open || name === UPDATES_FILE),
      );
      const fresh = await Promise.all(
        names.map((name) =>
          load(name, learned).then(
            (result) => [name, result] as const,
            () => [name, latest.current[name]!] as const,
          ),
        ),
      );
      return () => {
        model.current = learned;
        show(Object.fromEntries(fresh));
      };
    },
    [load, show],
  );

  return { loads, want, retry, refresh };
}
