/** What the moon looks like at some time, worked out from where it, the earth and the sun are. */

const DAY_MS = 86_400_000;
/** Noon on January 1, 2000 in Greenwich, which everything below counts from. */
const EPOCH = Date.UTC(2000, 0, 1, 12);
const DEGREE = Math.PI / 180;

export interface MoonPhase {
  /** How much of what we see of it is lit: from 0, which is a new moon, to 1. */
  lit: number;
  /** Whether that gets more every day. */
  grows: boolean;
}

/** After Jean Meeus, Astronomical Algorithms. That is off by less than an hour or two. */
export function moonAt(now: Date): MoonPhase {
  const days = (now.getTime() - EPOCH) / DAY_MS;
  // How far the moon is from the sun, and how far both are along their orbits.
  const apart = 297.8502 + 12.19074912 * days;
  const sun = (357.5291 + 0.98560028 * days) * DEGREE;
  const moon = (134.9634 + 13.06499295 * days) * DEGREE;
  const twice = 2 * apart * DEGREE;
  const angle =
    apart +
    6.289 * Math.sin(moon) -
    2.1 * Math.sin(sun) +
    1.274 * Math.sin(twice - moon) +
    0.658 * Math.sin(twice) +
    0.214 * Math.sin(2 * moon) +
    0.11 * Math.sin(apart * DEGREE);
  return {
    lit: (1 - Math.cos(angle * DEGREE)) / 2,
    grows: Math.sin(angle * DEGREE) >= 0,
  };
}

/** The part of a circle around (0, 0) that is lit, with its light side to the right while it grows. */
export function litShape({ lit, grows }: MoonPhase, radius: number): string {
  const side = grows ? 1 : 0;
  // Its edge goes around it from the top to the bottom. The way back up is half of an ellipse.
  const across = (Math.abs(1 - 2 * lit) * radius).toFixed(2);
  const back = lit > 0.5 ? side : 1 - side;
  return `M0 ${-radius}A${radius} ${radius} 0 0 ${side} 0 ${radius}A${across} ${radius} 0 0 ${back} 0 ${-radius}Z`;
}

const SOUTH = new RegExp(
  [
    '^(Australia|Antarctica|Brazil|Chile|NZ)\\b',
    '^America/(Argentina|Asuncion|Bahia|Buenos_Aires|Campo_Grande|Cuiaba|La_Paz|Lima|Montevideo)',
    '^America/(Coyhaique|Punta_Arenas|Santiago|Sao_Paulo)',
    '^Africa/(Blantyre|Gaborone|Harare|Johannesburg|Luanda|Lusaka|Maputo|Maseru|Mbabane|Windhoek)',
    '^Indian/(Antananarivo|Mauritius|Reunion)',
    '^Pacific/(Apia|Auckland|Chatham|Easter|Efate|Fiji|Noumea|Norfolk|Port_Moresby|Tongatapu)',
  ].join('|'),
);

/** From the south of the world it is upside down. */
export const seesItFromTheSouth = (
  zone = new Intl.DateTimeFormat().resolvedOptions().timeZone,
): boolean => SOUTH.test(zone);
