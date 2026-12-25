/**
 * Which page is open. Links are plain anchors, so most of this is the browser's
 * own history. With every page in it goes where that was opened from, so its back
 * link can take a step back. How far each was scrolled is kept in here, and which
 * of its links someone went away with.
 */

import type { MutableRef } from 'preact/hooks';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { readPref, writePref } from './prefs.ts';
import type { Route, View } from './route.ts';
import { parseRoute, VIEW_HREFS } from './route.ts';

export const VIEW_PREF_KEY = 'appwatch:view:v1';

/** What the browser keeps with a page, also after a reload or going back and forth. */
interface Kept {
  /** The address of the page that it was opened from, if a back link can lead there. */
  from: string | null;
}

/** Undefined for a page that is new. */
function kept(): Kept | undefined {
  const state = history.state as Partial<Kept> | null;
  return state?.from === undefined ? undefined : { from: state.from };
}

/** Changes what the browser has for this page. Without that, back links are just links. */
function put(state: Kept, href?: string): void {
  try {
    history.replaceState(state, '', href);
  } catch {
    // Too often, or not allowed: the page still shows.
  }
}

/** The address as it is written when nothing comes after it. */
const bare = () => location.pathname + location.search;

const originOf = (page: Kept | undefined): Route | null =>
  page?.from == null ? null : parseRoute(page.from);

/** Where someone was on a page. */
export interface Place {
  top: number;
  /** The link that they left with, once the page is there again. */
  link: () => HTMLElement | null;
}

const newPage: Place = { top: 0, link: () => null };

function placeNow(): Place {
  const link = document.activeElement;
  const href = link?.getAttribute('href');
  const twins = () =>
    [...document.querySelectorAll<HTMLElement>('main a[href]')].filter(
      (one) => one.getAttribute('href') === href,
    );
  const nth = twins().findIndex((one) => one === link);
  return { top: window.scrollY, link: () => twins()[nth] ?? null };
}

/** Whether a link opens right here, not in another tab. */
export function isPlainClick(event: MouseEvent): boolean {
  return !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button);
}

/** The page of the address, or without one what was on show when someone was last here. */
function firstRoute(): Route {
  if (location.hash === '' && !kept() && readPref(VIEW_PREF_KEY) === 'updates') {
    put({ from: null }, VIEW_HREFS.updates);
  }
  return parseRoute(location.hash);
}

export interface Pages {
  route: Route;
  /** The list or the year that this page was opened from. */
  from: Route | null;
  /** Where to go on it once it is there, if the page has changed. */
  arrival: MutableRef<Place | null>;
  /** Switch the view of the list. */
  showView: (view: View) => void;
  /** Another part of the same page: it gets the address of this one. */
  swap: (href: string) => void;
  /** For a back link: a step back, if that is where the link leads. */
  goBack: (event: MouseEvent) => void;
}

export function usePages(): Pages {
  const [{ route, from }, setPage] = useState(() => {
    const first = firstRoute();
    return { route: first, from: originOf(kept()) };
  });
  const shown = useRef(route);
  const address = useRef(location.hash);
  const places = useRef(new Map<string, Place>()).current;
  const arrival = useRef<Place | null>(null);

  /** The address of this page, for one that is opened from it. */
  const origin = () => (shown.current.page === 'app' ? null : address.current || VIEW_HREFS.apps);
  const show = useCallback((next: Route) => {
    shown.current = next;
    address.current = location.hash;
    setPage({ route: next, from: originOf(kept()) });
  }, []);

  useEffect(() => {
    try {
      history.scrollRestoration = 'manual';
    } catch {
      // Not supported: the browser keeps its default behavior.
    }
    if (!kept()) put({ from: null });
    const onHashChange = () => {
      const isNew = !kept();
      places.set(address.current, placeNow());
      // A bare "#" (the logo or a back link) leaves the address clean.
      const clean = location.hash === '' && location.href.endsWith('#') ? bare() : undefined;
      if (isNew || clean !== undefined) put(kept() ?? { from: origin() }, clean);
      arrival.current = (!isNew && places.get(location.hash)) || newPage;
      show(parseRoute(location.hash));
    };
    addEventListener('hashchange', onHashChange);
    return () => removeEventListener('hashchange', onHashChange);
  }, []);

  const showView = useCallback((view: View) => {
    writePref(VIEW_PREF_KEY, view);
    const { current } = shown;
    if (current.page === 'list' && current.view === view) return;
    places.set(address.current, { ...newPage, top: window.scrollY });
    try {
      history.pushState({ from: origin() }, '', view === 'apps' ? bare() : VIEW_HREFS[view]);
    } catch {
      // The view still switches.
    }
    show({ page: 'list', view });
  }, []);

  const swap = useCallback((href: string) => {
    put(kept() ?? { from: null }, href);
    show(parseRoute(href));
  }, []);

  const goBack = useCallback((event: MouseEvent) => {
    if (!isPlainClick(event) || kept()?.from == null) return;
    event.preventDefault();
    history.back();
  }, []);

  return { route, from, arrival, showView, swap, goBack };
}
