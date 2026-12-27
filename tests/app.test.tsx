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

  it('says when the last check was a long time ago, until a newer one comes in', async () => {
    const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
    checkedAt = hoursAgo(25);
    await start();
    expect($('.notice--warn')!.textContent).toBe(
      'The last check was more than 24 hours ago. That’s a long time!',
    );
    checkedAt = hoursAgo(23);
    await refresh();
    expect($('.notice--warn')).toBeNull();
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

const back = async () => {
  act(() => history.back());
  await settle();
};

describe('the link to the updates', () => {
  const tab = () => $('.view-tabs [aria-selected="true"]')!.textContent;
  const shown = () => root.querySelectorAll('.release').length;

  it('opens them, also in a new tab', async () => {
    await start('#/updates');
    expect(tab()).toBe('Updates');
    expect(shown()).toBe(5);
    expect(document.title).toBe('All updates · AppWatch');
    expect($('.view-tabs [data-value="updates"]')!.getAttribute('href')).toBe('#/updates');
  });

  it('is the address of the view, and Back leads from one to the other', async () => {
    await start();
    await click('Updates');
    expect(location.hash).toBe('#/updates');
    await click('Apps');
    expect(location.href.endsWith('/')).toBe(true);
    expect(shown()).toBe(0);
    await back();
    expect([location.hash, tab(), shown()]).toEqual(['#/updates', 'Updates', 5]);
    await back();
    expect([location.hash, tab(), shown()]).toEqual(['', 'Apps', 0]);
  });

  it('is where the site opens when they were on show the last time', async () => {
    const again = async (hash = '') => {
      render(null, root);
      await start(hash);
    };
    await start();
    await click('Updates');
    await again();
    expect([location.hash, tab()]).toEqual(['#/updates', 'Updates']);
    // But not when it is only loaded again, or when a link says otherwise.
    await back();
    await click('Apps');
    localStorage.setItem('appwatch:view:v1', 'updates');
    render(null, root);
    act(() => render(<App />, root));
    await settle();
    expect(tab()).toBe('Apps');
    await again('#/chatgpt');
    expect($('.app-page')).not.toBeNull();
    // Someone else's link says nothing about what this visitor wants to see.
    localStorage.setItem('appwatch:view:v1', 'apps');
    await again('#/updates');
    expect(tab()).toBe('Updates');
    await again();
    expect(tab()).toBe('Apps');
  });

  it('is what the back link of an app leads to, if it was opened from there', async () => {
    await start('#/updates');
    act(() => $('.release')!.click());
    await settle();
    expect($('.app-page')).not.toBeNull();
    const steps = history.length;
    expect($('.back-link')!.getAttribute('href')).toBe('#/updates');
    await click('All updates');
    expect([history.length, tab(), shown()]).toEqual([steps, 'Updates', 5]);
  });

  it('leaves links alone that are opened somewhere else', async () => {
    await start();
    const press = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    // The browser would open it in a new tab. There are none in here.
    let handled = true;
    const last = (event: Event) => {
      handled = event.defaultPrevented;
      event.preventDefault();
    };
    addEventListener('click', last);
    act(() => void $('.view-tabs [data-value="updates"]')!.dispatchEvent(press));
    removeEventListener('click', last);
    await settle();
    expect([handled, tab()]).toEqual([false, 'Apps']);
  });

  it('keeps how far each page was scrolled', async () => {
    const scrolled = vi.fn();
    vi.stubGlobal('scrollTo', scrolled);
    await start('#/updates');
    vi.stubGlobal('scrollY', 700);
    act(() => $('.release')!.click());
    await settle();
    expect(scrolled).toHaveBeenLastCalledWith(0, 0);
    vi.stubGlobal('scrollY', 0);
    await back();
    expect(scrolled).toHaveBeenLastCalledWith(0, 700);
    // The tabs are at the top of both views. Nothing jumps when they are used.
    scrolled.mockClear();
    vi.stubGlobal('scrollY', 90);
    await click('Apps');
    expect(scrolled).not.toHaveBeenCalled();
    await back();
    expect(scrolled).toHaveBeenLastCalledWith(0, 90);
  });

  it('still has the older updates on the way back from one of them', async () => {
    const daily = Array.from({ length: 70 }, (_, index) => ({
      ...{ version: `1.${70 - index}`, releaseNotes: null, detectedAt: day(20) },
      releaseDate: new Date(Date.parse(day(20)) - index * 86_400_000).toISOString(),
    }));
    files['history.json'] = () => ({ schemaVersion: 1, entries: { [CHATGPT]: daily } });
    await start('#/updates');
    expect(shown()).toBe(60);
    await click('Show older updates (10)');
    expect(shown()).toBe(70);
    act(() => [...root.querySelectorAll<HTMLElement>('.release')].at(-1)!.click());
    await settle();
    expect($('.app-page')).not.toBeNull();
    await back();
    expect(shown()).toBe(70);
  });
});

describe('a year in updates', () => {
  const press = async (selector: string) => {
    act(() => $(selector)!.click());
    await settle();
  };
  const said = (selector: string) => $(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const all = (selector: string) =>
    [...root.querySelectorAll(selector)].map((element) => element.textContent);
  const picked = () => [said('.day-apps .section__title'), all('.wall__app .visually-hidden')];
  /** November 1 is day 304 of the year, from 0 on. */
  const nov = (date: number) => `[data-day="${303 + date}"]`;
  const step = (label: string) => $(`.day-apps [aria-label="${label}"]`) as HTMLButtonElement;

  it('opens from the updates in December, and leads back there', async () => {
    vi.setSystemTime(new Date(2026, 11, 8));
    await start('#/updates');
    $('.year-link')!.focus();
    await click('2026 in updates');
    expect(location.hash).toBe('#/updates/2026');
    expect(document.title).toBe('2026 in updates · AppWatch');
    expect(document.activeElement?.textContent).toBe('2026 in updates');
    expect(said('.year-total')).toBe('5 updates from 2 apps so far');
    expect(all('.rank__name')).toEqual(['ChatGPT', 'Grok']);
    expect(all('.rank__track .visually-hidden')).toEqual([
      ' updates: 3 on the App Store',
      ' updates: 2 on Google Play',
    ]);
    // They are only on record since November.
    expect(said('.calendar__note')).toContain('2 of 2 listings begin later, most of them in Nov');
    await click('All updates');
    expect(location.hash).toBe('#/updates');
    expect(document.activeElement?.textContent).toBe('2026 in updates');
  });

  it('shows the apps of the busiest day, or of the one that someone picks', async () => {
    await start('#/updates/2026');
    // The rest of it is still to come.
    expect(root.querySelectorAll('.calendar [data-day]')).toHaveLength(304 + 24);
    expect(root.querySelectorAll('.calendar [data-shade="ahead"]')).toHaveLength(6 + 31);
    expect(picked()).toEqual(['Tuesday, November 17', ['ChatGPT', 'Grok']]);
    expect(said('.day-apps .tag')).toBe('Busiest day');
    const steps = history.length;
    await press(nov(14));
    expect(picked()).toEqual(['Saturday, November 14', ['ChatGPT']]);
    expect($('.day-apps .tag')).toBeNull();
    // Another day is no other page: Back leads out of this one.
    expect([location.hash, history.length]).toEqual(['#/updates/2026-11-14', steps]);
    expect([step('The day before').disabled, step('The day after').disabled]).toEqual([
      true,
      false,
    ]);
    act(() => step('The day after').click());
    act(() => step('The day after').click());
    expect(picked()[0]).toBe('Friday, November 20');
    expect(step('The day after').disabled).toBe(true);
    await press(nov(18));
    expect(picked()).toEqual(['Wednesday, November 18', []]);
    expect(said('.day-apps .section__meta')).toBe('No updates');
  });

  it('opens on the day of a link', async () => {
    await start('#/updates/2026-11-14');
    expect(picked()[0]).toBe('Saturday, November 14');
    render(null, root);
    // One that is still to come has nothing to show.
    await start('#/updates/2026-12-24');
    expect(picked()[0]).toBe('Tuesday, November 17');
  });

  it('is all there for the keyboard', async () => {
    await start('#/updates/2026');
    const calendar = $('.calendar')!;
    const key = (name: string) =>
      act(() => void calendar.dispatchEvent(new KeyboardEvent('keydown', { key: name })));
    act(() => calendar.focus());
    const readout = () => said('.calendar [role="status"]');
    expect(readout()).toBe('2 apps updated Tuesday, November 17 · 2 updates');
    key('ArrowDown');
    expect(readout()).toBe('No updates Wednesday, November 18');
    key('ArrowLeft');
    expect(readout()).toBe('No updates Wednesday, November 11');
    key('End');
    expect(readout()).toContain('Tuesday, November 24');
    key('ArrowRight');
    expect(readout()).toContain('Tuesday, November 24');
    key('Home');
    key('ArrowUp');
    expect(readout()).toContain('Thursday, January 1');
    key('Enter');
    expect(location.hash).toBe('#/updates/2026-01-01');
    key('Escape');
    expect(readout()).toBe('');
  });

  it('keeps its filters while an app is open, and the place of its link', async () => {
    await start('#/updates/2026');
    expect(all('.year-page .filters .chip')).toEqual([]);
    await click('All platforms');
    await click('Google Play');
    expect(all('.rank__name')).toEqual(['Grok']);
    expect(said('.year-total')).toBe('2 updates from 1 app so far');
    $('.rank__link')!.focus();
    await press('.rank__link');
    expect(location.hash).toBe('#/grok/google-play');
    expect(said('.back-link')).toBe('2026 in updates');
    await click('2026 in updates');
    expect(all('.rank__name')).toEqual(['Grok']);
    expect(document.activeElement).toBe($('.rank__link'));
  });

  it('can be about the watched apps only', async () => {
    localStorage.setItem('appwatch:watchlist:v1', JSON.stringify([GROK]));
    await start('#/updates/2026');
    await click('Watching');
    expect(all('.rank__name')).toEqual(['Grok']);
    await click('All platforms');
    await click('App Store');
    expect(said('.empty h2')).toBe('No updates match');
    await click('Clear filters');
    expect(all('.rank__name')).toEqual(['ChatGPT', 'Grok']);
  });

  it('is there for every year since AppWatch began, and for no other', async () => {
    await start('#/updates/2031');
    expect(said('.empty h2')).toBe('2031 is still to come');
    await click('See 2026 in updates');
    expect(said('.year-total')).toContain('5 updates');
    render(null, root);
    await start('#/updates/2020');
    expect(said('.empty')).toContain('AppWatch keeps a record since 2026.');
    render(null, root);
    vi.setSystemTime(new Date(2027, 1, 1));
    await start('#/updates/2027');
    expect(said('.empty h2')).toBe('No updates in 2027 yet');
    expect(all('.year-tabs a')).toEqual(['2026', '2027']);
    const steps = history.length;
    await click('2026');
    expect([location.hash, history.length]).toEqual(['#/updates/2026', steps]);
    // All of it, now that it is over.
    expect(said('.year-total')).toBe('5 updates from 2 apps');
    expect(root.querySelectorAll('.calendar [data-day]')).toHaveLength(365);
  });

  it('is not behind the moon', async () => {
    localStorage.setItem('appwatch:dan:v1', '1');
    const place = async (month: number, hash: string) => {
      vi.setSystemTime(new Date(2026, month - 1, 8, 23));
      render(null, root);
      await start(hash);
      return $('.moon')!.getAttribute('class');
    };
    expect(await place(12, '')).toBe('moon moon--left');
    expect(await place(12, '#/updates')).toBe('moon moon--left');
    expect(await place(12, '#/updates/2026')).toBe('moon moon--higher');
    expect(await place(12, '#/chatgpt')).toBe('moon');
    expect(await place(11, '')).toBe('moon');
  });

  it('has a link around the end of every year, and only then', async () => {
    /** With all apps, and with the updates. */
    const links = async (...date: [year: number, month: number, day: number]) => {
      vi.setSystemTime(new Date(date[0], date[1] - 1, date[2]));
      const found: (string | null)[] = [];
      for (const hash of ['', '#/updates']) {
        render(null, root);
        await start(hash);
        found.push($('.year-link')?.getAttribute('href') ?? null);
      }
      return found;
    };
    const both = (year: number) => [`#/updates/${year}`, `#/updates/${year}`];
    expect(await links(2026, 11, 30)).toEqual([null, null]);
    expect(await links(2026, 12, 1)).toEqual(both(2026));
    expect(await links(2027, 1, 31)).toEqual(both(2026));
    expect(await links(2027, 2, 1)).toEqual([null, null]);
    expect(await links(2027, 11, 30)).toEqual([null, null]);
    expect(await links(2027, 12, 1)).toEqual(both(2027));
    expect(await links(2029, 1, 1)).toEqual(both(2028));
    // The page itself is always there, for whoever has the address.
    vi.setSystemTime(new Date(2027, 6, 1));
    render(null, root);
    await start('#/updates/2026');
    expect(said('.year-total')).toContain('5 updates');
  });

  it('says so when the updates cannot be loaded', async () => {
    historyWorks = false;
    await start('#/updates/2026');
    expect(text()).toContain('Couldn’t load the updates');
    historyWorks = true;
    await click('Try again');
    expect(said('.year-total')).toContain('5 updates');
  });
});

describe('"All apps"', () => {
  const app = () => $('.app-page');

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

  it('comes with the moon at night, and only then', async () => {
    const moon = () => $('.moon');
    const startAt = async (hour: number) => {
      vi.setSystemTime(new Date(2027, 5, 18, hour, 30));
      render(null, root);
      await start();
    };
    // Without him, the page is what it always is.
    await startAt(23);
    expect(moon()).toBeNull();
    localStorage.setItem('appwatch:dan:v1', '1');
    for (const [hour, there] of [
      ...([
        [21, true],
        [2, true],
        [5, true],
      ] as const),
      ...([
        [6, false],
        [13, false],
        [20, false],
      ] as const),
    ]) {
      await startAt(hour);
      expect(dan()).not.toBeNull();
      expect(moon() !== null, `${hour}:30`).toBe(there);
    }
    await startAt(23);
    expect(moon()!.getAttribute('aria-hidden')).toBe('true');
    await flip();
    expect(moon()).toBeNull();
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

  it('is a leaf in the fall, from its first day until it snows', async () => {
    await startOn(9, 21);
    expect(button()).toBeNull();
    for (const [month, day] of [
      [9, 22],
      [11, 30],
    ] as const) {
      await startOn(month, day);
      expect(button()!.getAttribute('aria-label')).toBe('Leaves');
      expect(button()!.title).toBe('Turn leaves on');
      expect($('.leaves.is-on')).toBeNull();
      act(() => button()!.click());
      await settle();
      expect($('.leaves.is-on')!.getAttribute('aria-hidden')).toBe('true');
      act(() => button()!.click());
      await settle();
      expect($('.leaves.is-on')).toBeNull();
    }
    await startOn(12, 1);
    expect(button()!.getAttribute('aria-label')).toBe('Snow');
    expect($('.leaves')).toBeNull();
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
    await startOn(7, 14);
    expect(danIs()).toContain('Walks around, points out updates');
    act(() => button()!.click());
    await settle();
    expect(danIs()).toContain('The man with the cake');
  });

  it('is a balloon on AppWatch’s birthday, when the logo has a party hat', async () => {
    /** How it is drawn, without the logo itself. */
    const hat = () => $('.logo > g')?.outerHTML ?? null;
    await startOn(7, 13);
    expect([button(), hat()]).toEqual([null, null]);
    await startOn(7, 14);
    expect(button()!.getAttribute('aria-label')).toBe('Balloons');
    expect(button()!.title).toBe('Turn balloons on');
    // It is there with or without them.
    const partyHat = hat();
    expect(partyHat).not.toBeNull();
    act(() => button()!.click());
    await settle();
    expect(button()!.title).toBe('Turn balloons off');
    expect(hat()).toBe(partyHat);
  });

  it('goes with a hat on the logo, which Dan brings when he is around', async () => {
    const hat = () => $('.logo__hat')?.innerHTML ?? null;
    const days = [
      [3, 28],
      [7, 4],
      [7, 14],
      [10, 31],
      [12, 14],
    ] as const;
    // Someone in the US: elsewhere, there is nothing special about the Fourth of July.
    vi.stubEnv('TZ', 'America/New_York');
    const hats = new Set<string | null>();
    for (const [month, day] of days) {
      await startOn(month, day);
      hats.add(hat());
    }
    expect(hats.size).toBe(5);
    expect(hats).not.toContain(null);
    const others = [
      [1, 14],
      [2, 14],
      [3, 30],
      [7, 5],
      [10, 30],
      [11, 30],
    ] as const;
    for (const [month, day] of others) {
      await startOn(month, day);
      expect(hat()).toBeNull();
    }
    for (const [month, day] of days) {
      localStorage.setItem('appwatch:dan:v1', '1');
      await startOn(month, day);
      // Easter eggs are there for reduced motion, too. Anything else that day has to be turned on.
      if (month !== 3) {
        expect(hat()).not.toBeNull();
        act(() => button()!.click());
        await settle();
      }
      expect(hat()).toBeNull();
      act(() => button()!.click());
      await settle();
      expect(hat()).not.toBeNull();
    }
    vi.unstubAllEnvs();
  });
});

describe('Halloween', () => {
  const button = () => $('.season-toggle');
  const pumpkins = () => [...root.querySelectorAll<HTMLButtonElement>('.pumpkin')];
  const startOn = async (month: number, day: number, hash = '') => {
    vi.setSystemTime(new Date(2027, month - 1, day, 12));
    render(null, root);
    await start(hash);
    for (let i = 0; i < 20 && pumpkins().length === 0; i++) await settle();
  };
  const press = async (element: HTMLElement) => {
    act(() => element.click());
    await settle();
  };

  it('is on October 31, with a pumpkin for a button', async () => {
    for (const [month, day] of [
      [10, 30],
      [11, 1],
    ] as const) {
      await startOn(month, day);
      expect(button()!.getAttribute('aria-label')).toBe('Leaves');
      expect([$('.bats'), $('.pumpkin')]).toEqual([null, null]);
    }
    await startOn(10, 31);
    expect(button()!.getAttribute('aria-label')).toBe('Halloween');
    // Off for reduced motion, until someone asks for it. The leaves are as they were yesterday.
    localStorage.setItem('appwatch:leaves:v1', '1');
    await startOn(10, 31);
    expect(button()!.getAttribute('aria-pressed')).toBe('false');
    expect([$('.bats.is-on'), $('.leaves.is-on'), $('.pumpkin')]).toEqual([null, null, null]);
    await press(button()!);
    for (let i = 0; i < 20 && pumpkins().length === 0; i++) await settle();
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
    expect($('.bats.is-on')!.getAttribute('aria-hidden')).toBe('true');
    expect($('.leaves.is-on')).not.toBeNull();
    expect(pumpkins().length).toBeGreaterThan(3);
    await press(button()!);
    expect([$('.bats.is-on'), $('.leaves.is-on'), $('.pumpkin')]).toEqual([null, null, null]);
    // It is remembered.
    await press(button()!);
    await startOn(10, 31);
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
  });

  it('has pumpkins that light up when they are pressed, and stay lit on every page', async () => {
    localStorage.setItem('appwatch:halloween:v1', '1');
    await startOn(10, 31);
    const names = () => pumpkins().map((one) => one.getAttribute('aria-label'));
    expect(new Set(names())).toEqual(new Set(['Light the pumpkin']));
    const id = '[data-pumpkin="search#0"]';
    const face = () => $(`${id} .pumpkin__face`)!.getAttribute('d');
    const before = face();
    await press($(id)!);
    expect($(id)!.classList).toContain('is-lit');
    expect($(id)!.getAttribute('aria-label')).toBe('Give the pumpkin another face');
    expect(face()).toBe(before);
    expect(pumpkins().filter((one) => one.classList.contains('is-lit'))).toHaveLength(1);
    await press($(id)!);
    expect(face()).not.toBe(before);
    // They are in nobody's way: what they stand on still works.
    for (const one of pumpkins()) expect(one.closest('a')).toBeNull();
    location.hash = '#/chatgpt';
    await settle();
    location.hash = '';
    await settle();
    expect($(id)!.classList).toContain('is-lit');
  });
});

describe('Thanksgiving', () => {
  const button = () => $('.season-toggle');
  const startIn = async (zone: string, day: number) => {
    vi.stubEnv('TZ', zone);
    vi.setSystemTime(new Date(2027, 10, day, 12));
    render(null, root);
    await start('');
  };
  afterEach(() => vi.unstubAllEnvs());

  it('has a turkey for a button, on that day in the US', async () => {
    localStorage.setItem('appwatch:dan:v1', '1');
    localStorage.setItem('appwatch:leaves:v1', '1');
    for (const [zone, day] of [
      ['America/Chicago', 24],
      ['America/Chicago', 26],
      ['Europe/Paris', 25],
    ] as const) {
      await startIn(zone, day);
      expect(button()!.getAttribute('aria-label')).toBe('Leaves');
    }
    await startIn('America/Chicago', 25);
    expect(button()!.getAttribute('aria-label')).toBe('Thanksgiving');
    // Off for reduced motion, until someone asks for it. The leaves go along with it.
    expect(button()!.getAttribute('aria-pressed')).toBe('false');
    expect($('.leaves.is-on')).toBeNull();
    act(() => button()!.click());
    await settle();
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
    expect($('.leaves.is-on')).not.toBeNull();
    // It is remembered.
    await startIn('America/Chicago', 25);
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
  });

  it('is a day in the fall like any other without Dan, whose turkey it is', async () => {
    localStorage.setItem('appwatch:dan:v1', '0');
    localStorage.setItem('appwatch:leaves:v1', '1');
    await startIn('America/Chicago', 25);
    expect(button()!.getAttribute('aria-label')).toBe('Leaves');
    expect(button()!.getAttribute('aria-pressed')).toBe('true');
    expect($('.leaves.is-on')).not.toBeNull();
    act(() => button()!.click());
    await settle();
    expect($('.leaves.is-on')).toBeNull();
  });
});

describe('the egg hunt at Easter', () => {
  const button = () => $('.season-toggle');
  const eggs = () => [...root.querySelectorAll<HTMLElement>('.nest .egg')];
  const placeOf = (egg: Element) => egg.closest<HTMLElement>('.nest')!.dataset.place!;
  const news = () => [...root.querySelectorAll('[role="status"]')].map((one) => one.textContent);
  /** Wait for the eggs, which come after the page. */
  const grown = async () => {
    for (let i = 0; i < 40 && !$('.nest'); i++) await settle();
  };
  const startOn = async (date: Date, hash = '') => {
    vi.setSystemTime(date);
    render(null, root);
    await start(hash);
  };
  const easter = (year = 2027, day = 28) => new Date(year, 2, day, 12);
  const goTo = async (hash: string) => {
    location.hash = hash;
    await settle();
  };
  const search = async (value: string) => {
    const input = $('.search input') as HTMLInputElement;
    input.value = value;
    act(() => void input.dispatchEvent(new Event('input', { bubbles: true })));
    await settle();
  };
  /** Finds all that are on this page. */
  const findAll = async () => {
    const found = eggs().map(placeOf);
    for (let egg = eggs()[0]; egg; egg = eggs()[0]) {
      act(() => egg!.click());
      await settle();
    }
    return found;
  };

  it('is on from the Saturday before it to the Monday after it', async () => {
    for (const day of [26, 30]) {
      await startOn(easter(2027, day));
      expect([button(), $('.nest'), $('.logo > g')]).toEqual([null, null, null]);
    }
    for (const day of [27, 28, 29]) {
      await startOn(easter(2027, day));
      expect(button()!.title).toBe('Turn egg hunt off');
      // Eggs hold still, so they are there for reduced motion, too. And the logo has ears.
      expect(button()!.getAttribute('aria-pressed')).toBe('true');
      expect($('.logo > g')).not.toBeNull();
      await grown();
      expect(button()!.textContent).toBe('0/7');
      expect(button()!.getAttribute('aria-label')).toBe('Egg hunt, 0 of 7 found');
    }
  });

  it('goes over all pages, and ends with a chick', async () => {
    await startOn(easter());
    await grown();
    for (const egg of eggs()) expect(egg.getAttribute('aria-label')).toBe('Easter egg');
    const home = await findAll();
    expect(home.sort()).toEqual(['card:chatgpt', 'card:grok', 'footer', 'search']);
    expect(button()!.textContent).toBe('4/7');
    expect(news()).toContain('You found an egg. 4 of 7.');
    // The keyboard goes on from where the last one was.
    expect(document.activeElement!.classList).toContain('nest');

    await goTo('#/updates');
    expect((await findAll()).map((place) => place.split(':')[0])).toEqual(['day']);
    await goTo('#/chatgpt');
    expect((await findAll()).map((place) => place.split(':')[0])).toEqual(['app']);
    await goTo('');
    await search('chat');
    expect(eggs()).toHaveLength(0);
    await search('Easter eggs');
    expect(eggs().map((egg) => egg.getAttribute('aria-label'))).toEqual(['Golden Easter egg']);
    await findAll();
    expect(button()!.textContent).toBe('7/7');
    expect(news()).toContain('You found all 7 eggs, and a chick has hatched from the last one.');
    expect($('.logo__rider')).not.toBeNull();
    // It is still there after a reload, and there is another round for those who want one.
    await startOn(easter());
    await grown();
    expect([button()!.textContent, eggs().length]).toEqual(['7/7', 0]);
    act(() => button()!.click());
    await settle();
    expect([button()!.textContent, $('.nest'), $('.logo__rider')]).toEqual(['', null, null]);
    act(() => button()!.click());
    await grown();
    expect(button()!.textContent).toBe('0/7');
    expect(eggs().length).toBeGreaterThan(0);
    expect($('.logo__rider')).not.toBeNull();
  });

  it('goes on where someone left it, and starts over in the next year', async () => {
    await startOn(easter());
    await grown();
    const before = eggs().map(placeOf);
    act(() => eggs()[0]!.click());
    await settle();
    await startOn(easter(2027, 29));
    await grown();
    expect(eggs().map(placeOf)).toEqual(before.slice(1));
    // Off and on again doesn't lose anything.
    act(() => button()!.click());
    await settle();
    act(() => button()!.click());
    await grown();
    expect(button()!.textContent).toBe('1/7');
    act(() => button()!.click());
    await startOn(easter(2027, 29));
    expect([button()!.title, $('.nest')]).toEqual(['Turn egg hunt on', null]);
    act(() => button()!.click());
    await startOn(new Date(2028, 3, 16, 12));
    await grown();
    expect(button()!.textContent).toBe('0/7');
  });
});
