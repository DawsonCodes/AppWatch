/** Vite plugin: writes the version history in the parts that the site loads (see historyFiles.ts). */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { parseCatalog } from '../../src/shared/catalog.ts';
import {
  appHistoryFile,
  historiesByApp,
  UPDATES_FILE,
  updatesOf,
} from '../../src/shared/historyFiles.ts';
import type { HistoryFile } from '../../src/shared/types.ts';

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

/** File name (in data/) -> its contents. */
export function historyFiles(root: string): Map<string, string> {
  const history = readJson(join(root, 'public/data/history.json')) as HistoryFile;
  const catalog = parseCatalog(readJson(join(root, 'apps.config.json')));
  const files = new Map([[UPDATES_FILE, JSON.stringify(updatesOf(history))]]);
  for (const [key, file] of historiesByApp(history, catalog)) {
    files.set(appHistoryFile(key), JSON.stringify(file));
  }
  return files;
}

export function historyPlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'appwatch:history-files',
    configResolved(resolved) {
      config = resolved;
    },
    writeBundle({ dir }) {
      if (!dir) return;
      for (const [name, contents] of historyFiles(config.root)) {
        const path = join(dir, 'data', name);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, contents);
      }
    },
    // The same files while developing, from the data as it is right then.
    configureServer(server) {
      const data = `${config.base}data/`;
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0] ?? '';
        const name = path.startsWith(data) ? path.slice(data.length) : '';
        if (name !== UPDATES_FILE && !name.startsWith('history/')) return next();
        const contents = historyFiles(config.root).get(name);
        if (contents === undefined) return next();
        response.setHeader('content-type', 'application/json');
        response.end(contents);
      });
    },
  };
}
