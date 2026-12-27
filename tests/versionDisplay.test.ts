import { describe, expect, it } from 'vitest';
import { displayVersion, shortVersion } from '../src/lib/versionDisplay.ts';

describe('shortVersion', () => {
  it('trims tags, build numbers and trailing zeros', () => {
    const cases: [string, string][] = [
      ['26.19.0+rc3-2026.10.28', '26.19'],
      ['1.2.53-release.00', '1.2.53'],
      ['12.39.0-prod.01', '12.39'],
      ['156.0.8078.74', '156'],
      ['159.0', '159'],
      ['159.1', '159.1'],
      ['452.0.0.50.64', '452'],
      ['0.745.0.7451137', '0.745'],
      ['1.3.6.1921.g70867c071a617', '1.3.6'],
      ['26.1027.51404', '26.1027'],
      ['3.745.10001', '3.745'],
      ['14.30.0.59', '14.30'],
      ['6000.6.7f1', '6000.6.7'],
      ['2.1.6.02', '2.1.6'],
      ['v2.4', '2.4'],
      ['7.0.0.77593', '7.0'],
      ['6000.0.63f1', '6000.0.63'],
    ];
    for (const [raw, short] of cases) expect(shortVersion(raw)).toBe(short);
  });

  it('keeps a build number when nothing else ever changes', () => {
    const cases: [string, string][] = [
      ['6.0.261207', '6.0.261207'],
      ['1.2026.5070000', '1.2026.5070000'],
      ['16.0.20813.20018', '16.0.20813'],
      ['1.0.1029085851', '1029085851'],
      ['1416/1.0.0.2026224502', '2026224502'],
    ];
    for (const [raw, short] of cases) expect(shortVersion(raw)).toBe(short);
  });

  it('leaves versions with nothing to trim, and non-numeric ones, alone', () => {
    for (const raw of ['1.2026.293', '1.261030.19', '5.20.5', '14.2', 'Varies', '2026.41.3']) {
      expect(shortVersion(raw)).toBe(raw);
    }
  });
});

describe('displayVersion', () => {
  it('shortens a version only when that tells it apart from the other one', () => {
    expect(displayVersion('26.19.0', '26.18.0', true)).toBe('26.19');
    expect(displayVersion('159.0.8154.113', '158.0.8127.86', true)).toBe('159');
    expect(displayVersion('159.0.8154.113', '159.0.8154.108', true)).toBe('159.0.8154.113');
    expect(displayVersion('159.0.8154.108', '159.0.8154.113', true)).toBe('159.0.8154.108');
    expect(displayVersion('26.1218.51550', '26.1218.42203', true)).toBe('26.1218.51550');
  });

  it('shortens a version with nothing to compare it with', () => {
    expect(displayVersion('26.19.0', null, true)).toBe('26.19');
    expect(displayVersion('26.19.0', '26.19.0', true)).toBe('26.19');
  });

  it('leaves versions alone when they are not to be short', () => {
    expect(displayVersion('1.1.0', '1.0.0', false)).toBe('1.1.0');
  });
});
