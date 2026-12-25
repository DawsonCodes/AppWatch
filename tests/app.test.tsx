// @vitest-environment jsdom
/** The whole site on made-up data: what loads when, and getting around. */
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/app.tsx';
import { CATALOG } from '../src/lib/catalogData.ts';
import { historiesByApp, updatesOf } from '../src/shared/historyFiles.ts';
import type { AppRecord, HistoryFile, VersionHistoryEntry } from '../src/shared/types.ts';

const CHATGPT = 'apple:6448311069';
const GROK = 'google:ai.x.grok';
const day = (n: number) => `2026-11-${String(n).padStart(2, '0')}T10:00:00.000Z`;

function record(id: string, name: string, version: string): AppRecord {
  const [platform, storeId] = id.split(':') as [AppRecord['platform'], string];
  return {
    id,
    platform,
    storeId,
    name,
    developer: 'Someone',
    iconUrl: null,
    storeUrl: 'https://example.com/',
    currentVersion: version,
    previousVersion: null,
    releaseDate: day(20),
    releaseNotes: null,
    category: null,
    bundleId: null,
    firstTrackedAt: day(1),
    lastCheckedAt: day(20),
    lastUpdatedAt: day(20),
    checkStatus: 'ok',
    checkError: null,
    updateDetected: false,
  };
}

const releases = (...versions: string[]): VersionHistoryEntry[] =>
  versions.map((version, index) => ({
    version,
    releaseDate: day(20 - index * 3),
    releaseNotes: null,
    detectedAt: day(20),
  }));

let root: HTMLElement;
let version: string;
let checkedAt: string;
let historyWorks: boolean;
let requested: string[];
/** While set, version histories only arrive once it is called. */
let holdHistory: Promise<void> | null;

const usual: Record<string, () => unknown> = {
  'apps.json': () => ({
    schemaVersion: 1,
    generatedAt: checkedAt,
    apps: [record(CHATGPT, 'ChatGPT', version), record(GROK, 'Grok', '7.1')],
  }),
  'status.json': () => ({
    schemaVersion: 1,
    lastRunAt: checkedAt,
    lastSuccessAt: checkedAt,
    totalApps: 2,
    okCount: 2,
    errorCount: 0,
    updatesDetected: 0,
  }),
  'history.json': () => ({
    schemaVersion: 1,
    entries: { [CHATGPT]: releases(version, '1.1', '1.0'), [GROK]: releases('7.1', '7.0') },
  }),
};

let files: Record<string, () => unknown>;

/** Every round runs the effects of the one before it, which may ask for another file. */
async function settle(): Promise<void> {
  for (let round = 0; round < 8; round++) {
    await act(() => new Promise((resolve) => setTimeout(resolve, 3)));
  }
}
const $ = (selector: string) => root.querySelector<HTMLElement>(selector);
const text = () => root.textContent ?? '';
const loaded = (file: string) => requested.filter((name) => name === file).length;
const click = async (label: string) => {
  const control = [...root.querySelectorAll<HTMLElement>('a, button')].find(
    (element) => element.textContent?.trim() === label && !element.closest('[hidden]'),
  );
  if (!control) throw new Error(`Nothing says "${label}"`);
  act(() => control.click());
  await settle();
};
const start = async (hash = '') => {
  history.pushState(null, '', `/${hash}`);
  act(() => render(<App />, root));
  await settle();
};
const refresh = async () => {
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
  await settle();
};

beforeEach(() => {
  // Out of season: no snow. Dan isn't here either, because of `matchMedia` below.
  vi.useFakeTimers({ toFake: ['Date'], now: Date.parse(day(24)) });
  localStorage.clear();
  version = '1.2';
  checkedAt = day(20);
  historyWorks = true;
  holdHistory = null;
  requested = [];
  files = { ...usual };
  root = document.body.appendChild(document.createElement('div'));
  vi.stubGlobal('scrollTo', () => undefined);
  vi.stubGlobal('CSS', { escape: (value: string) => value });
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.stubGlobal('fetch', async (url: string) => {
    const name = String(url).split('/').at(-1)!.split('?')[0]!;
    requested.push(name);
    const whole = files['history.json']!() as HistoryFile;
    const parts: Record<string, HistoryFile | undefined> = {
      'updates.json': updatesOf(whole),
      'chatgpt.json': historiesByApp(whole, CATALOG).get('chatgpt'),
      'grok.json': historiesByApp(whole, CATALOG).get('grok'),
    };
    if (parts[name]) {
      await holdHistory;
      return historyWorks ? Response.json(parts[name]) : new Response('', { status: 500 });
    }
    const file = files[name];
    return file ? Response.json(file()) : new Response('', { status: 404 });
  });
});

afterEach(() => {
  render(null, root);
  root.remove();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('the version history on an app page', () => {
  const list = () =>
    [...root.querySelectorAll('.version')].map((row) => row.textContent?.replace(/\s+/g, ' '));

  it('says the same notes only once', async () => {
    const same = 'We squash bugs all the time.';
    const app = { ...record(CHATGPT, 'ChatGPT', '1.3'), releaseNotes: same };
    files['apps.json'] = () => ({ schemaVersion: 1, generatedAt: checkedAt, apps: [app] });
    const entries = releases('1.3', '1.2', '1.1', '1.0').map((entry, index) => ({
      ...entry,
      releaseNotes: [same, same, 'Dark mode.', null][index]!,
    }));
    files['history.json'] = () => ({ schemaVersion: 1, entries: { [CHATGPT]: entries } });
    await start('#/chatgpt');
    expect(text().split(same)).toHaveLength(2);
    expect(list()).toEqual([
      '1.3CurrentNov 20, 2026+3d',
      '1.2Same notesNov 17, 2026+3d',
      '1.1Nov 14, 2026+3dDark mode.',
      '1.0Oldest on recordNov 11, 2026',
    ]);
  });

  it('folds long notes without the gaps between their lines', async () => {
    const lines = Array.from({ length: 20 }, (_, i) => `Change ${i + 1}`);
    const app = { ...record(CHATGPT, 'ChatGPT', '1.3'), releaseNotes: lines.join('\n\n') };
    files['apps.json'] = () => ({ schemaVersion: 1, generatedAt: checkedAt, apps: [app] });
    await start('#/chatgpt');
    const notes = () => $('.notes__text')!.textContent;
    expect(notes()).toBe(lines.join('\n'));
    await click('Show more');
    expect(notes()).toBe(lines.join('\n\n'));
    await click('Show less');
    expect(notes()).toBe(lines.join('\n'));
  });
});

describe('the version history, in parts', () => {
  const over = async (selector: string) => {
    act(() => void $(selector)!.dispatchEvent(new Event('pointerover', { bubbles: true })));
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)));
    await settle();
  };

  it('is left alone until someone is about to open an app', async () => {
    await start();
    expect(root.querySelectorAll('.card')).toHaveLength(2);
    await over('.intro');
    expect(requested).toEqual(['apps.json', 'status.json']);
    await over('.card .watch');
    expect(loaded('chatgpt.json')).toBe(1);
    expect(loaded('grok.json')).toBe(0);
    expect(loaded('updates.json')).toBe(0);
    await over('.view-tabs');
    expect(loaded('updates.json')).toBe(1);
  });

  it('is only that of the app on its page, and all of it for the updates', async () => {
    await start('#/chatgpt');
    expect(root.querySelectorAll('.versions li')).toHaveLength(3);
    expect(loaded('chatgpt.json')).toBe(1);
    expect(loaded('updates.json')).toBe(0);
    render(null, root);
    await start();
    await click('Updates');
    expect(root.querySelectorAll('.release')).toHaveLength(5);
    expect(loaded('chatgpt.json')).toBe(1);
  });

  it('keeps a place for the forecast until it is there', async () => {
    let arrive = () => undefined as void;
    holdHistory = new Promise((resolve) => (arrive = resolve));
    await start('#/chatgpt');
    expect($('.forecast--waiting h2')?.textContent).toBe('Next update');
    expect($('.forecast__title')).toBeNull();
    arrive();
    await settle();
    expect($('.forecast--waiting')).toBeNull();
    expect($('.forecast__title')).not.toBeNull();
  });

  it('stays on the page while a newer check comes in', async () => {
    await start();
    await click('Updates');
    let arrive = () => undefined as void;
    holdHistory = new Promise((resolve) => (arrive = resolve));
    version = '1.3';
    checkedAt = day(21);
    await refresh();
    expect(loaded('updates.json')).toBe(2);
    expect(root.querySelectorAll('.release')).toHaveLength(5);
    arrive();
    await settle();
    expect(text()).toContain('1.3');
    expect(root.querySelectorAll('.release')).toHaveLength(5);
  });

  it('keeps what it has when the newer one cannot be loaded', async () => {
    await start('#/chatgpt');
    historyWorks = false;
    checkedAt = day(21);
    await refresh();
    expect(loaded('chatgpt.json')).toBe(2);
    expect(root.querySelectorAll('.versions li')).toHaveLength(3);
  });

  it('can be asked for again on an app page when it failed', async () => {
    historyWorks = false;
    await start('#/chatgpt');
    expect(text()).toContain('Version history couldn’t be loaded.');
    historyWorks = true;
    await click('Try again');
    expect(root.querySelectorAll('.versions li')).toHaveLength(3);
  });
});

describe('the filters above the updates', () => {
  it('offer no way to clear what only sorts the apps', async () => {
    await start();
    await click('Updated this week');
    expect(text()).toContain('Clear filters');
    await click('Updates');
    expect(text()).toContain('5 updates');
    expect(text()).not.toContain('Clear filters');
  });

  it('keep the order when they are cleared', async () => {
    await start();
    const order = () => $('[aria-label="Sort by"]')!.textContent;
    act(() => $('[aria-label="Sort by"]')!.click());
    await click('Name');
    expect(order()).toContain('Name');
    expect(text()).not.toContain('Clear filters');
    await click('Updated this week');
    await click('Clear filters');
    expect(order()).toContain('Name');
  });
});

describe('"All apps"', () => {
  const app = () => $('.app-page');
  const back = async () => {
    act(() => history.back());
    await settle();
  };

  it('goes one step back when the app was opened from the list', async () => {
    await start();
    location.hash = '#/chatgpt';
    await settle();
    const steps = history.length;
    await click('All apps');
    expect(app()).toBeNull();
    expect(history.length).toBe(steps);
  });

  it('works after going back to an app that was the first page', async () => {
    await start('#/chatgpt');
    location.hash = '#';
    await settle();
    expect(app()).toBeNull();
    await back();
    expect(app()).not.toBeNull();
    const steppedBack = vi.spyOn(history, 'back');
    await click('All apps');
    expect(steppedBack).not.toHaveBeenCalled();
    expect(app()).toBeNull();
  });
});

describe('the watchlist', () => {
  it('follows what another tab does', async () => {
    await start();
    expect(root.querySelectorAll('.card [aria-pressed="true"]')).toHaveLength(0);
    localStorage.setItem('appwatch:watchlist:v1', JSON.stringify([CHATGPT]));
    act(() => void dispatchEvent(new StorageEvent('storage', { key: 'appwatch:watchlist:v1' })));
    expect(root.querySelectorAll('.card [aria-pressed="true"]')).toHaveLength(1);
  });
});

describe('searching', () => {
  const type = async (query: string) => {
    const input = $('#app-search') as HTMLInputElement;
    input.value = query;
    act(() => void input.dispatchEvent(new Event('input', { bubbles: true })));
    await settle();
  };
  const cards = () => [...root.querySelectorAll('.card__name')].map((c) => c.textContent);

  it('offers the apps that the other filters hide', async () => {
    await start();
    await click('Watching');
    await type('grok');
    expect(cards()).toEqual([]);
    expect(text()).toContain('One app matches outside the current filters.');
    await click('Search all apps');
    expect(cards()).toEqual(['Grok']);
    expect(($('#app-search') as HTMLInputElement).value).toBe('grok');
  });

  it('says so when nothing matches at all', async () => {
    await start();
    await type('nothing like it');
    expect(text()).toContain('Nothing tracked here matches “nothing like it”.');
    expect(text()).not.toContain('Not listed?');
    await click('Search the App Store');
    expect(requested).toContain('search');
    expect(text()).not.toContain('No apps match');
    await click('Clear filters');
    expect(cards()).toHaveLength(2);
  });
});

describe('apps saved in this browser', () => {
  it('take their category with them when the last one goes', async () => {
    localStorage.setItem(
      'appwatch:local-apps:v1',
      JSON.stringify([
        {
          id: 'apple:1',
          platform: 'apple',
          storeId: '1',
          name: 'Mine',
          storeUrl: 'https://example.com/',
          addedAt: day(20),
        },
      ]),
    );
    await start();
    await click('Your watches');
    expect(root.querySelectorAll('.card')).toHaveLength(1);
    act(() => $('.card .watch-button, .card button')!.click());
    await settle();
    expect(root.querySelectorAll('.card')).toHaveLength(2);
    expect(text()).not.toContain('Your watches');
    await click('Undo');
    expect(root.querySelectorAll('.card')).toHaveLength(3);
  });
});

describe('coming back', () => {
  /** An earlier visit that saw the check of the given day, a few days ago. */
  const sawCheckOf = (seen: string) =>
    localStorage.setItem(
      'appwatch:visit:v1',
      JSON.stringify({ since: null, before: null, seen, at: Date.parse(day(21)) }),
    );
  const strip = () => $('.since')?.textContent?.replace(/\s+/g, ' ') ?? null;
  const updatedOn = (chatgpt: string, grok: string) => {
    files['apps.json'] = () => ({
      schemaVersion: 1,
      generatedAt: checkedAt,
      apps: [
        { ...record(CHATGPT, 'ChatGPT', version), lastUpdatedAt: chatgpt },
        { ...record(GROK, 'Grok', '7.1'), lastUpdatedAt: grok },
      ],
    });
  };

  it('says nothing on the first visit', async () => {
    await start();
    expect(strip()).toBeNull();
  });

  it('shows the apps that got updates since', async () => {
    checkedAt = day(23);
    updatedOn(day(23), day(19));
    sawCheckOf(day(21));
    await start();
    expect(strip()).toContain('One app updated since your last visit 3 days ago');
    expect(strip()).toContain('ChatGPT');
    expect(text()).toContain('New since your last visit');
    act(() => $('.since__show')!.click());
    await settle();
    expect(text()).toContain('1 of 2 apps');
    // The updates show the same, down to the one release that is new.
    const entries = releases('1.2', '1.1', '1.0');
    entries[0]!.detectedAt = day(23);
    files['history.json'] = () => ({ schemaVersion: 1, entries: { [CHATGPT]: entries } });
    await click('Updates');
    expect(root.querySelectorAll('.release')).toHaveLength(1);
    await click('New since last visit');
    expect(root.querySelectorAll('.release')).toHaveLength(3);
    expect(root.querySelectorAll('.release__new')).toHaveLength(1);
  });

  it('starts with the watched ones, and is over when dismissed', async () => {
    checkedAt = day(23);
    updatedOn(day(23), day(22));
    sawCheckOf(day(21));
    localStorage.setItem('appwatch:watchlist:v1', JSON.stringify([GROK]));
    await start();
    expect(strip()).toContain('2 apps updated');
    act(() => $('.since__show')!.click());
    await settle();
    expect(strip()).toBeNull();
    expect([...root.querySelectorAll('.card__name')].map((name) => name.textContent)).toEqual([
      'Grok',
      'ChatGPT',
    ]);
    await click('New since last visit');
    act(() => $('.since__close')!.click());
    await settle();
    expect(strip()).toBeNull();
    expect(document.activeElement?.id).toBe('view-panel');
    render(null, root);
    await start();
    expect(strip()).toBeNull();
  });

  it('stays the same visit after a reload', async () => {
    checkedAt = day(23);
    updatedOn(day(23), day(19));
    sawCheckOf(day(21));
    await start();
    render(null, root);
    await start();
    expect(strip()).toContain('One app updated');
  });
});

describe('Dan', () => {
  const dan = () => $('.dan-stage');
  const flip = async () => {
    act(() => $('.dropdown__button--theme')!.click());
    const row = [...root.querySelectorAll<HTMLElement>('[role="switch"]')].find((one) =>
      one.textContent!.startsWith('Dan'),
    )!;
    act(() => row.click());
    await settle();
  };

  it('stays away for reduced motion, and comes and goes with his switch in any season', async () => {
    await start();
    expect(dan()).toBeNull();
    await flip();
    // What he says is on the page already: screen readers and the keyboard pass him by.
    expect(dan()!.getAttribute('aria-hidden')).toBe('true');
    expect(dan()!.querySelector('a')!.tabIndex).toBe(-1);
    // The letters that he walks on are only for the eye.
    expect($('h1 > :not([aria-hidden])')!.textContent).toBe('App updates');
    render(null, root);
    await start();
    expect(dan()).not.toBeNull();
    await flip();
    expect(dan()).toBeNull();
  });
});

describe('the button for the season', () => {
  const button = () => $('.season-toggle');
  const startOn = async (...date: [month: number, day: number]) => {
    vi.setSystemTime(new Date(2027, date[0] - 1, date[1], 12));
    render(null, root);
    await start();
  };

  it('is there in season only, and is a heart on Valentine’s Day', async () => {
    await startOn(2, 13);
    expect(button()).toBeNull();
    await startOn(1, 14);
    expect(button()!.getAttribute('aria-label')).toBe('Snow');
    await startOn(2, 14);
    expect(button()!.getAttribute('aria-label')).toBe('Hearts');
    // Off for reduced motion, until someone asks for them.
    expect(button()!.getAttribute('aria-pressed')).toBe('false');
    expect(button()!.title).toBe('Turn hearts on');
  });

  it('remembers what was picked, and gives Dan his bow', async () => {
    const danIs = () => {
      act(() => $('.dropdown__button--theme')!.click());
      const said = [...root.querySelectorAll('[role="switch"]')].find((one) =>
        one.textContent!.startsWith('Dan'),
      )!.textContent;
      act(() => $('.dropdown__button--theme')!.click());
      return said;
    };
    await startOn(2, 14);
    expect(danIs()).toContain('Walks around, points out updates');
    act(() => button()!.click());
    await settle();
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
    expect(button()!.title).toBe('Turn hearts off');
    expect($('.fireworks')).not.toBeNull();
    expect(danIs()).toContain('The man with the bow and arrows');
    await startOn(2, 14);
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
    await startOn(2, 15);
    expect(button()).toBeNull();
    expect(danIs()).toContain('Walks around, points out updates');
  });
});
