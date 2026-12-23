/**
 * Desktop listings (Windows and Mac). Desktop software isn't sold through an
 * app store AppWatch can query, so each desktop listing names where its
 * versions are read from:
 *
 *   "windows": "winget:Spotify.Spotify"   Windows Package Manager (winget)
 *   "mac": "homebrew:spotify"             Homebrew
 *   "windows": "respondus-lockdown-browser"   a vendor release feed (feeds.ts)
 *   "windows": "steam:730"                a game's patch notes on Steam (also "mac")
 *   "windows": "msstore:9NKSQGP7F2NH"     the Microsoft Store
 *
 * winget is Microsoft's package manager for Windows; its public manifest
 * repository lists every version of each package with its installer and,
 * usually, its release date and notes. Homebrew is the standard package
 * manager for macOS; its cask catalog follows each app's official download.
 * Both are read-only, keyless and kept current by their maintainers' bots.
 * Games are read from the patch notes their developers post on Steam
 * (Steam's public news API); most games don't publish version numbers, so
 * their updates are listed by date. The Microsoft Store's product catalog is
 * used for apps sold nowhere else.
 *
 * The stored listing id keeps the prefix: "windows:winget:Spotify.Spotify".
 */

import type { FeedInfo } from './feeds.ts';
import { feedFor } from './feeds.ts';
import type { Platform } from './types.ts';

export type DesktopPlatform = Extract<Platform, 'windows' | 'mac'>;

function isDesktopPlatform(platform: Platform): platform is DesktopPlatform {
  return platform === 'windows' || platform === 'mac';
}

export const WINGET_PREFIX = 'winget:';
export const HOMEBREW_PREFIX = 'homebrew:';
export const STEAM_PREFIX = 'steam:';
export const MSSTORE_PREFIX = 'msstore:';

/** winget PackageIdentifier: 2–8 dot-separated segments without spaces or path characters. */
const WINGET_ID_RE = /^[^.\s\\/:*?"<>|]{1,32}(?:\.[^.\s\\/:*?"<>|]{1,32}){1,7}$/;
/** Homebrew cask token, e.g. "google-chrome" or "firefox@esr". */
const CASK_TOKEN_RE = /^[a-z0-9][a-z0-9@._+-]*$/;
/** Steam app id, e.g. "730". */
const STEAM_APP_RE = /^[1-9]\d{0,9}$/;
/** Microsoft Store product id, e.g. "9NKSQGP7F2NH". */
const MSSTORE_ID_RE = /^9[0-9A-Z]{11}$/;

export type DesktopSource =
  | { kind: 'winget'; packageId: string; label: string; sourceUrl: string }
  | { kind: 'homebrew'; token: string; label: string; sourceUrl: string }
  | { kind: 'steam'; appId: string; label: string; sourceUrl: string; storeUrl: string }
  | { kind: 'msstore'; productId: string; label: string; sourceUrl: string }
  | { kind: 'feed'; feed: FeedInfo; label: string; sourceUrl: string };

/** manifests/s/Spotify/Spotify for "Spotify.Spotify". */
export function wingetManifestPath(packageId: string): string {
  return `manifests/${packageId.charAt(0).toLowerCase()}/${packageId.split('.').join('/')}`;
}

export function isWingetId(value: string): boolean {
  return WINGET_ID_RE.test(value);
}

export function isCaskToken(value: string): boolean {
  return CASK_TOKEN_RE.test(value);
}

/** Where a desktop listing's versions come from, or null for an unknown id. */
export function desktopSourceFor(platform: Platform, storeId: string): DesktopSource | null {
  if (platform === 'windows' && storeId.startsWith(WINGET_PREFIX)) {
    const packageId = storeId.slice(WINGET_PREFIX.length);
    if (!isWingetId(packageId)) return null;
    return {
      kind: 'winget',
      packageId,
      label: 'Windows Package Manager (winget)',
      sourceUrl: `https://github.com/microsoft/winget-pkgs/tree/master/${wingetManifestPath(packageId)}`,
    };
  }
  if (platform === 'windows' && storeId.startsWith(MSSTORE_PREFIX)) {
    const productId = storeId.slice(MSSTORE_PREFIX.length);
    if (!MSSTORE_ID_RE.test(productId)) return null;
    return {
      kind: 'msstore',
      productId,
      label: 'Microsoft Store',
      sourceUrl: `https://apps.microsoft.com/detail/${productId}`,
    };
  }
  if (isDesktopPlatform(platform) && storeId.startsWith(STEAM_PREFIX)) {
    const appId = storeId.slice(STEAM_PREFIX.length);
    if (!STEAM_APP_RE.test(appId)) return null;
    return {
      kind: 'steam',
      appId,
      label: 'Steam patch notes',
      sourceUrl: `https://store.steampowered.com/news/app/${appId}`,
      storeUrl: `https://store.steampowered.com/app/${appId}/`,
    };
  }
  if (platform === 'mac' && storeId.startsWith(HOMEBREW_PREFIX)) {
    const token = storeId.slice(HOMEBREW_PREFIX.length);
    if (!isCaskToken(token)) return null;
    return {
      kind: 'homebrew',
      token,
      label: 'Homebrew',
      sourceUrl: `https://formulae.brew.sh/cask/${token}`,
    };
  }
  if (isDesktopPlatform(platform)) {
    const feed = feedFor(storeId);
    if (feed && feed.platforms.includes(platform)) {
      return { kind: 'feed', feed, label: feed.sourceLabel, sourceUrl: feed.sourceUrl };
    }
  }
  return null;
}

/**
 * Parse a catalog "windows" / "mac" value into a stored id. Accepts
 * "winget:<PackageIdentifier>", "homebrew:<token>", a formulae.brew.sh cask
 * link, "steam:<app id>", a Steam store link, "msstore:<product id>", a
 * Microsoft Store link, or a release feed id. Returns
 * an error message for anything else.
 */
export function parseDesktopRef(
  value: string,
  platform: DesktopPlatform,
): { storeId: string } | { error: string } {
  const text = value.trim();
  const brewLink = /^https?:\/\/formulae\.brew\.sh\/cask\/([^/?#]+)\/?$/i.exec(text);
  const steamLink = /^https?:\/\/store\.steampowered\.com\/app\/(\d+)(?:[/?#].*)?$/i.exec(text);
  const msLink =
    /^https?:\/\/(?:apps\.microsoft\.com|www\.microsoft\.com)\/(?:[^?#]*\/)?(9[0-9a-z]{11})\/?(?:[?#].*)?$/i.exec(
      text,
    );
  const storeId = brewLink
    ? `${HOMEBREW_PREFIX}${brewLink[1]!.toLowerCase()}`
    : steamLink
      ? `${STEAM_PREFIX}${steamLink[1]}`
      : msLink
        ? `${MSSTORE_PREFIX}${msLink[1]!.toUpperCase()}`
        : text;
  if (desktopSourceFor(platform, storeId)) return { storeId };

  if (storeId.startsWith(WINGET_PREFIX)) {
    return platform === 'windows'
      ? { error: `"${text}" is not a valid winget package id (e.g. "winget:Spotify.Spotify").` }
      : { error: `winget packages are Windows software; use "homebrew:<cask>" for Mac.` };
  }
  if (storeId.startsWith(STEAM_PREFIX)) {
    return { error: `"${text}" is not a valid Steam app id (e.g. "steam:730").` };
  }
  if (storeId.startsWith(MSSTORE_PREFIX)) {
    return platform === 'windows'
      ? {
          error: `"${text}" is not a valid Microsoft Store product id (e.g. "msstore:9NKSQGP7F2NH").`,
        }
      : { error: `The Microsoft Store has Windows software; use "homebrew:<cask>" for Mac.` };
  }
  if (storeId.startsWith(HOMEBREW_PREFIX)) {
    return platform === 'mac'
      ? { error: `"${text}" is not a valid Homebrew cask (e.g. "homebrew:spotify").` }
      : { error: `Homebrew casks are Mac software; use "winget:<PackageIdentifier>" for Windows.` };
  }
  const feed = feedFor(storeId);
  if (feed) return { error: `release feed "${feed.id}" has no ${platform} releases.` };
  return {
    error:
      platform === 'windows'
        ? `expected "winget:<PackageIdentifier>" (e.g. "winget:Spotify.Spotify") or a release feed id.`
        : `expected "homebrew:<cask>" (e.g. "homebrew:spotify") or a release feed id.`,
  };
}
