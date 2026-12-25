import { STEAM_PREFIX } from '../shared/desktop.ts';
import type { Platform } from '../shared/types.ts';

const LABELS: Record<Platform, string> = {
  apple: 'App Store',
  google: 'Google Play',
  windows: 'Windows',
  mac: 'Mac',
};

/** Where a listing is, in a sentence: "expected on the App Store". */
export const ON_STORE: Record<Platform, string> = {
  apple: 'on the App Store',
  google: 'on Google Play',
  windows: 'on Windows',
  mac: 'on Mac',
};

export function storeLabel(platform: Platform): string {
  return LABELS[platform];
}

interface ListingRef {
  platform: Platform;
  storeId: string;
}

/** The name for one listing: games read from Steam say "Steam", not "Windows". */
export function listingLabel(listing: ListingRef): string {
  if (!listing.storeId.startsWith(STEAM_PREFIX)) return LABELS[listing.platform];
  return listing.platform === 'mac' ? 'Steam (Mac)' : 'Steam';
}

/** Whether a listing's updates have titles instead of version numbers (Steam posts). */
export function namesUpdates(listing: ListingRef): boolean {
  return listing.storeId.startsWith(STEAM_PREFIX) || listing.storeId === 'steam-client';
}

/**
 * Listings without version numbers (games) name their updates instead: the
 * first line of the notes is the update's title ("Patch 2.31"), the rest its
 * notes.
 */
export function splitUpdateTitle(notes: string | null): {
  title: string | null;
  body: string | null;
} {
  if (!notes) return { title: null, body: null };
  const [first = '', ...rest] = notes.split('\n');
  const title = first.trim();
  const body = rest.join('\n').trim();
  if (!title || title.length > 140) return { title: null, body: notes };
  return { title, body: body || null };
}

/**
 * An update title for tight spaces: without the game's own name in front, and
 * without "Patch Notes" where a number says enough. "Counter-Strike 2 Update"
 * on Counter-Strike 2's card reads "Update", and "Marvel Rivals Version
 * 20261224 Patch Notes" reads "Version 20261224".
 */
export function shortUpdateTitle(title: string, appName: string): string {
  const short = withoutName(title, appName);
  const plain = short.replace(/^patch notes\s*[:–—-]\s*|\s+patch notes$/gi, '');
  return /\d/.test(plain) ? plain : short;
}

function withoutName(title: string, appName: string): string {
  const plain = (text: string) => text.replace(/[™®©]/g, '').toLowerCase();
  const name = plain(appName).trim();
  if (!name || !plain(title).startsWith(name)) return title;
  // Cut by counting letters, so stripped symbols don't shift the cut.
  let seen = 0;
  let cut = 0;
  while (cut < title.length && seen < name.length) {
    if (!/[™®©]/.test(title[cut]!)) seen += 1;
    cut += 1;
  }
  // The name must end at a word break ("Cyberpunk 2077's …" keeps its name).
  if (!/^[\s™®©:|–—-]/.test(title.slice(cut))) return title;
  const rest = title
    .slice(cut)
    .replace(/^[\s™®©:|–—-]+/, '')
    // "Steam Client Update - December 22nd" on Steam's card: the date is the news.
    .replace(/^client update\s*[–—-]\s*/i, '');
  return rest.length >= 3 ? rest.charAt(0).toUpperCase() + rest.slice(1) : title;
}

/**
 * Platform identity: a colored dot plus the listing's name, so it is never
 * conveyed by color alone (App Store blue, Google Play green, Windows cyan,
 * Mac orange).
 */
export function StoreBadge({ listing }: { listing: ListingRef }) {
  return (
    <span class={`store-badge store-badge--${listing.platform}`}>
      <span class="store-badge__dot" aria-hidden="true" />
      {listingLabel(listing)}
    </span>
  );
}
