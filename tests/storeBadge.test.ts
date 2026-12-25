import { describe, expect, it } from 'vitest';
import {
  listingLabel,
  namesUpdates,
  shortUpdateTitle,
  splitUpdateTitle,
} from '../src/components/StoreBadge.tsx';

describe('listingLabel', () => {
  it('names Steam games "Steam" and everything else by platform', () => {
    expect(listingLabel({ platform: 'windows', storeId: 'steam:730' })).toBe('Steam');
    expect(listingLabel({ platform: 'windows', storeId: 'winget:Valve.Steam' })).toBe('Windows');
    expect(listingLabel({ platform: 'google', storeId: 'com.x' })).toBe('Google Play');
    expect(listingLabel({ platform: 'mac', storeId: 'steam:570' })).toBe('Steam (Mac)');
  });

  it('knows which listings title their updates', () => {
    expect(namesUpdates({ platform: 'mac', storeId: 'steam:570' })).toBe(true);
    expect(namesUpdates({ platform: 'windows', storeId: 'steam-client' })).toBe(true);
    expect(namesUpdates({ platform: 'windows', storeId: 'minecraft-java' })).toBe(false);
  });
});

describe('splitUpdateTitle', () => {
  it('splits the first line off as the title', () => {
    expect(splitUpdateTitle('Patch 2.31\n\nFixed a crash.\nMore.')).toEqual({
      title: 'Patch 2.31',
      body: 'Fixed a crash.\nMore.',
    });
    expect(splitUpdateTitle('Hotfix #36 Now Live!')).toEqual({
      title: 'Hotfix #36 Now Live!',
      body: null,
    });
  });

  it('leaves notes alone when there is no usable title', () => {
    expect(splitUpdateTitle(null)).toEqual({ title: null, body: null });
    const long = `${'x'.repeat(200)}\nrest`;
    expect(splitUpdateTitle(long)).toEqual({ title: null, body: long });
  });
});

describe('shortUpdateTitle', () => {
  it("drops the game's own name from the front", () => {
    expect(shortUpdateTitle('Counter-Strike 2 Update', 'Counter-Strike 2')).toBe('Update');
    expect(shortUpdateTitle('Apex Legends: Latest Update 11/12/2026', 'Apex Legends')).toBe(
      'Latest Update 11/12/2026',
    );
    expect(shortUpdateTitle('Apex Legends™: Cipher Patch Notes', 'Apex Legends')).toBe(
      'Cipher Patch Notes',
    );
    expect(shortUpdateTitle('Marvel Rivals Version 20261113 Patch Notes', 'Marvel Rivals')).toBe(
      'Version 20261113',
    );
    expect(shortUpdateTitle("Cyberpunk 2077's Edgerunners 2 Update", 'Cyberpunk 2077')).toBe(
      "Cyberpunk 2077's Edgerunners 2 Update",
    );
  });

  it('keeps titles that are only, or do not start with, the name', () => {
    expect(shortUpdateTitle('Rust', 'Rust')).toBe('Rust');
    expect(shortUpdateTitle('PRINTED AND POLISHED', 'Rust')).toBe('PRINTED AND POLISHED');
  });

  it('leaves out "Patch Notes" when a number is left to go by', () => {
    expect(shortUpdateTitle('Patch Notes - Update 44.1', 'PUBG: Battlegrounds')).toBe(
      'Update 44.1',
    );
    expect(shortUpdateTitle('Season 9.5 patch notes', 'Rust')).toBe('Season 9.5');
    expect(shortUpdateTitle('Patch Notes', 'Rust')).toBe('Patch Notes');
    expect(shortUpdateTitle('December Patch Notes', 'Rust')).toBe('December Patch Notes');
  });
});
