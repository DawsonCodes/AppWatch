/**
 * What Dan can paint (see danPaint.ts), in the twelve colors of the MS Paint theme. Every
 * letter is one square of color, and an X is the color that he has picked for it.
 */

import { PAINT_COLORS } from '../paintColors.ts';
import type { PaintColor } from '../paintColors.ts';
import type { Visit } from './danLooks.ts';

/** From the left to the right: black, gray, maroon, red, olive, yellow, green, lime, navy, blue, purple, white. */
const LETTERS = 'kgmroynlvbpw';

/** None of them has more rows than this. */
export const TALLEST = 12;

/** What a letter stands for, if `main` is the color that he has picked. */
export const colorOf = (letter: string, main: PaintColor): PaintColor =>
  PAINT_COLORS[LETTERS.indexOf(letter)] ?? main;

export interface Picture {
  name: string;
  /** The colors that suit it, by their letters. */
  suits: string;
  rows: readonly string[];
  /** Only on these days. */
  on?: readonly Visit[];
  /** The first thing that comes to his mind on these. */
  best?: readonly Visit[];
}

export const PICTURES: readonly Picture[] = [
  {
    name: 'heart',
    suits: 'rpm',
    best: ['valentines'],
    rows: [
      '..XX...XX..',
      '.XXXX.XXXX.',
      'XXwwXXXXXXX',
      'XXwXXXXXXXX',
      'XXXXXXXXXXX',
      '.XXXXXXXXX.',
      '..XXXXXXX..',
      '...XXXXX...',
      '....XXX....',
      '.....X.....',
    ],
  },
  {
    name: 'smiley',
    suits: 'yl',
    rows: [
      '...XXXXX...',
      '.XXXXXXXXX.',
      '.XXXXXXXXX.',
      'XXXkXXXkXXX',
      'XXXkXXXkXXX',
      'XXXXXXXXXXX',
      'XXkXXXXXkXX',
      'XXXkkkkkXXX',
      '.XXXXXXXXX.',
      '.XXXXXXXXX.',
      '...XXXXX...',
    ],
  },
  {
    name: 'sun',
    suits: 'y',
    rows: [
      '.....X.....',
      '.X...X...X.',
      '..X.XXX.X..',
      '...XXXXX...',
      '..XXkXkXX..',
      'XXXXXXXXXXX',
      '..XkXXXkX..',
      '...XkkkX...',
      '..X.XXX.X..',
      '.X...X...X.',
      '.....X.....',
    ],
  },
  {
    name: 'star',
    suits: 'yb',
    rows: [
      '.....X.....',
      '....XXX....',
      '....XXX....',
      'XXXXXXXXXXX',
      '.XXXkXkXXX.',
      '..XXkXkXX..',
      '..XXXXXXX..',
      '.XXXXXXXXX.',
      '.XXXX.XXXX.',
      'XXX.....XXX',
    ],
  },
  {
    name: 'flower',
    suits: 'prbw',
    rows: [
      '...XX.XX...',
      '..XXXXXXX..',
      '..XXyyyXX..',
      '...XyyyX...',
      '..XXyyyXX..',
      '..XXXXXXX..',
      '...XX.XX...',
      '.....n.....',
      '.nn..n..nn.',
      '..nnnnnnn..',
      '.....n.....',
      '.....n.....',
    ],
  },
  {
    name: 'house',
    suits: 'rmv',
    rows: [
      '.....X..g..',
      '....XXX.g..',
      '...XXXXXg..',
      '..XXXXXXX..',
      '.XXXXXXXXX.',
      'XXXXXXXXXXX',
      '.wwwwwwwww.',
      '.wbbwwoooo.',
      '.wbbwwoooo.',
      '.wwwwwoooo.',
      '.wwwwwoooo.',
    ],
  },
  {
    name: 'tree',
    suits: 'nol',
    rows: [
      '...XXXXX...',
      '..XXXXXXX..',
      '.XXXrXXXXX.',
      '.XXXXXXrXX.',
      'XXXXXXXXXXX',
      'XXrXXXXXXXX',
      '.XXXXXrXXX.',
      '..XXXXXXX..',
      '....mmm....',
      '....mmm....',
      '....mmm....',
      '...mmmmm...',
    ],
  },
  {
    name: 'rocket',
    suits: 'rvb',
    best: ['new-year', 'fourth-of-july'],
    rows: [
      '.....X.....',
      '....XXX....',
      '...wwwww...',
      '...wbbbw...',
      '...wbbbw...',
      '...wwwww...',
      '...wwwww...',
      '..XwwwwwX..',
      '.XXwwwwwXX.',
      '.XX.ryr.XX.',
      '....ryr....',
      '.....y.....',
    ],
  },
  {
    name: 'fish',
    suits: 'brp',
    rows: [
      'X...XXXXX...',
      'XX.XXyXXXX..',
      'XXXXXyXXwkX.',
      '.XXXXyXXXXXX',
      'XXXXXyXXXXX.',
      'XX.XXyXXXX..',
      'X...XXXXX...',
    ],
  },
  {
    name: 'whale',
    suits: 'vgb',
    rows: [
      '..b.b.......',
      '...b........',
      '...b........',
      '.XXXXXX.X.X.',
      'XXXXXXXXXXX.',
      'XwXXXXXX.X..',
      'XXXXXXXXXX..',
      'wwwwwXXXXX..',
      '.wwwwwXXX...',
    ],
  },
  {
    name: 'cat',
    suits: 'kgm',
    rows: [
      'XX.......XX',
      'XXX.....XXX',
      'XXXXXXXXXXX',
      'XXXXXXXXXXX',
      'XXyyXXXyyXX',
      'XXykXXXkyXX',
      'XXXXXrXXXXX',
      'XXXXwXwXXXX',
      '.XXXXXXXXX.',
      '...XXXXX...',
    ],
  },
  {
    name: 'ghost',
    suits: 'w',
    best: ['halloween'],
    rows: [
      '...XXXXX...',
      '..XXXXXXX..',
      '.XXXXXXXXX.',
      '.XXkkXkkXX.',
      '.XXkkXkkXX.',
      '.XXXXXXXXX.',
      '.XXXXkXXXX.',
      '.XXXXkXXXX.',
      '.XXXXXXXXX.',
      '.XXXXXXXXX.',
      '.X.XX.XX.X.',
    ],
  },
  {
    name: 'snowman',
    suits: 'w',
    on: ['december', 'winter', 'new-year'],
    best: ['december', 'winter'],
    rows: [
      '...kkkkk...',
      '...kkkkk...',
      '..kkkkkkk..',
      '...XXXXX...',
      '...XkXkX...',
      '...XXrXX...',
      '..bbbbbbb..',
      '..XXXXXbX..',
      '.XXXXkXXXX.',
      '.XXXXXXXXX.',
      '.XXXXkXXXX.',
      '..XXXXXXX..',
    ],
  },
  {
    name: 'pine',
    suits: 'n',
    on: ['december'],
    best: ['december'],
    rows: [
      '.....y.....',
      '....XXX....',
      '...XXrXX...',
      '....XXX....',
      '...XXXXX...',
      '..XyXXXbX..',
      '...XXXXX...',
      '..XXXXXXX..',
      '.XXrXXXyXX.',
      'XXXXXXXXXXX',
      '....mmm....',
      '....mmm....',
    ],
  },
  {
    name: 'mushroom',
    suits: 'rmp',
    rows: [
      '...XXXXX...',
      '..XXwwXXX..',
      '.XXXwwXXwX.',
      'XXXXXXXXwwX',
      'XwwXXXXXXXX',
      'XwwXXXwwXXX',
      '.XXXXXwwXX.',
      '...wwwww...',
      '...wkwkw...',
      '...wwwww...',
      '...wwwww...',
    ],
  },
  {
    name: 'frog',
    suits: 'nl',
    rows: [
      '.XXX...XXX.',
      'XXwX...XwXX',
      'XXkXXXXXkXX',
      'XXXXXXXXXXX',
      'XXXXXXXXXXX',
      'XrXXXXXXXrX',
      'XXkkkkkkkXX',
      '.XXXXXXXXX.',
      '..XXXXXXX..',
    ],
  },
  {
    name: 'turtle',
    suits: 'no',
    rows: [
      '...XXXX.....',
      '..XXlXXX....',
      '.XlXXXlXX.yy',
      '.XXXlXXXXyky',
      'XXlXXXlXXyyy',
      'yyyyyyyyyyy.',
      '.yy....yy...',
      '.yy....yy...',
    ],
  },
  {
    name: 'robot',
    suits: 'g',
    rows: [
      '.....r.....',
      '.....k.....',
      '.XXXXXXXXX.',
      '.XwwXXXwwX.',
      '.XwkXXXwkX.',
      '.XXXXXXXXX.',
      '.XXkkkkkXX.',
      '.XXXXXXXXX.',
      '....kkk....',
      'XXXXXXXXXXX',
      'X.XXrXlXX.X',
      '..XXX.XXX..',
    ],
  },
  {
    name: 'balloon',
    suits: 'rblpy',
    best: ['birthday'],
    rows: [
      '...XXXXX...',
      '..XwwXXXX..',
      '..XwXXXXX..',
      '..XXXXXXX..',
      '..XXXXXXX..',
      '..XXXXXXX..',
      '...XXXXX...',
      '....XXX....',
      '.....X.....',
      '.....k.....',
      '......k....',
      '.....k.....',
    ],
  },
  {
    name: 'boat',
    suits: 'rbyn',
    rows: [
      '.....k......',
      '....wkX.....',
      '...wwkXX....',
      '..wwwkXXX...',
      '.wwwwkXXXX..',
      '.....k......',
      'mmmmmmmmmmm.',
      '.mmmmmmmmm..',
      '..mmmmmmm...',
      'bbbbbbbbbbbb',
    ],
  },
  {
    name: 'music',
    suits: 'kvp',
    rows: [
      '...XXXXXXX.',
      '...XXXXXXX.',
      '...X.....X.',
      '...X.....X.',
      '...X.....X.',
      '...X.....X.',
      '.XXX...XXX.',
      'XXXX..XXXX.',
      'XXXX..XXXX.',
      '.XX....XX..',
    ],
  },
  {
    name: 'cactus',
    suits: 'on',
    rows: [
      '....rr.....',
      '....XX.....',
      '...XXXX....',
      '.X.XXXX..X.',
      'XX.XXXX.XX.',
      'XX.XXXX.XX.',
      'XXXXXXXXXX.',
      '.XXXXXXXX..',
      '...XXXX....',
      '..mmmmmm...',
      '..mmmmmm...',
      '...mmmm....',
    ],
  },
  {
    name: 'duck',
    suits: 'yw',
    rows: [
      '.....XXXX..',
      '....XXXXXX.',
      '....XXkXXrr',
      '....XXXXXr.',
      'X....XXXX..',
      'XX..XXXXX..',
      'XXXXXXXXXX.',
      'XXXXXXXXXX.',
      '.XXXXXXXX..',
      'bbbbbbbbbbb',
    ],
  },
  {
    name: 'egg',
    suits: 'rpbnl',
    on: ['easter'],
    best: ['easter'],
    rows: [
      '....XXX....',
      '...XXXXX...',
      '..XXXXXXX..',
      '..wXwXwXw..',
      '.XXwXwXwXX.',
      '.XXXXXXXXX.',
      '.XyXXyXXyX.',
      '.XXXXXXXXX.',
      '.wXwXwXwXw.',
      '..wXwXwXw..',
      '..XXXXXXX..',
      '...XXXXX...',
    ],
  },
  {
    name: 'pumpkin',
    suits: 'yro',
    on: ['halloween'],
    best: ['halloween'],
    rows: [
      '.....nn....',
      '.....n.....',
      '..XXXnXXX..',
      '.XXXXXXXXX.',
      'XXkXXXXXkXX',
      'XkkkXXXkkkX',
      'XXXXXkXXXXX',
      'XkXXXXXXXkX',
      'XkkXkkkXkkX',
      '.XkkkXkkkX.',
      '..XXXXXXX..',
    ],
  },
  {
    name: 'bat',
    suits: 'kvm',
    on: ['halloween'],
    best: ['halloween'],
    rows: [
      '....X.X....',
      '.X..XXX..X.',
      'XXX.XXX.XXX',
      'XXXXyXyXXXX',
      'XXXXXXXXXXX',
      'XXXXXXXXXXX',
      'X.XXXXXXX.X',
      '...XXXXX...',
      '....XXX....',
      '.....X.....',
    ],
  },
  {
    name: 'bunny',
    suits: 'wg',
    on: ['easter'],
    best: ['easter'],
    rows: [
      '..XX...XX..',
      '..XpX.XpX..',
      '..XpX.XpX..',
      '..XpX.XpX..',
      '...XX.XX...',
      '..XXXXXXX..',
      '.XXXXXXXXX.',
      '.XXkXXXkXX.',
      '.XXXXrXXXX.',
      '.XXXkXkXXX.',
      '..XXXXXXX..',
    ],
  },
  {
    name: 'chick',
    suits: 'y',
    on: ['easter'],
    best: ['easter'],
    rows: [
      '.....X.....',
      '....XXX....',
      '...XXXXX...',
      '..XXkXkXX..',
      '..XXXrXXX..',
      '..XXXXXXX..',
      '.wXwXwXwXw.',
      '.wwwwwwwww.',
      '.wwwwwwwww.',
      '..wwwwwww..',
      '...wwwww...',
    ],
  },
];

/** Up to this many candles, there is one for every year. */
const MOST_CANDLES = 5;
/** Where they stand on it. */
const CANDLES = [[5], [3, 7], [3, 5, 7], [2, 4, 6, 8], [1, 3, 5, 7, 9]];

/** On AppWatch's birthday he paints his cake, too. */
export function cakePicture(candles: number): Picture {
  const at = CANDLES[Math.min(MOST_CANDLES, Math.max(1, candles)) - 1]!;
  const row = (letter: string) =>
    Array.from({ length: 11 }, (_, x) => (at.includes(x) ? letter : '.')).join('');
  return {
    name: 'cake',
    suits: 'prbl',
    on: ['birthday'],
    best: ['birthday'],
    rows: [
      row('y'),
      row('b'),
      row('b'),
      '.XXXXXXXXX.',
      '.XXXXXXXXX.',
      '.wXwXwXwXw.',
      '.wwwwwwwww.',
      '.mmmmmmmmm.',
      '.wwwwwwwww.',
      'ggggggggggg',
    ],
  };
}

const LEAF: Picture = {
  name: 'leaf',
  suits: 'royg',
  on: ['fall', 'halloween', 'thanksgiving'],
  best: ['fall'],
  rows: [
    '.....X.....',
    '....XXX....',
    '.X..XXX..X.',
    'XXX.XXX.XXX',
    '.XXXXmXXXX.',
    '.XXXXmXXXX.',
    'XXXmXmXmXXX',
    '.XXXmmmXXX.',
    '...XXmXX...',
    '.....m.....',
    '.....m.....',
  ],
};

const TURKEY: Picture = {
  name: 'turkey',
  suits: 'rom',
  on: ['thanksgiving'],
  best: ['thanksgiving'],
  rows: [
    '..X.yXy.X..',
    '.XyXyXyXyX.',
    'XyXyXyXyXyX',
    'yXyXmmmXyXy',
    'XyXmkmkmXyX',
    'yXymmymmyXy',
    '.XymrmmmyX.',
    '..mmrmmmm..',
    '..mmmmmmm..',
    '...mmmmm...',
    '....y.y....',
    '...yy.yy...',
  ],
};

/** None of the colors is orange, but from far enough away two of them are. */
const PIE: Picture = {
  name: 'pie',
  suits: 'or',
  on: ['thanksgiving'],
  best: ['thanksgiving'],
  rows: [
    '.....w.....',
    '....www....',
    '...wwwww...',
    '..gwwwwwg..',
    'XyXyXyXyXmm',
    'yXyXyXyXymm',
    '.yXyXyXyXmm',
    '.XyXyXyXymm',
    '..mmmmmmmmm',
    '..mmmmmmmm.',
  ],
};

/** Nobody knows who that is. */
const MASK: Picture = {
  name: 'mask',
  suits: 'rop',
  on: ['april-fools'],
  best: ['april-fools'],
  rows: [
    '.kkk...kkk.',
    'kkkk...kkkk',
    '...........',
    '.kkkk.kkkk.',
    'kwwwkkkwwwk',
    'kwkwkXkwkwk',
    'kwwwXXXwwwk',
    '.kkXXXXXkk.',
    '...XXXXX...',
    '.kkkXXXkkk.',
    'kkkkkkkkkkk',
    'k..kk.kk..k',
  ],
};

const BANANA: Picture = {
  name: 'banana',
  suits: 'yl',
  on: ['april-fools'],
  best: ['april-fools'],
  rows: [
    '........mm.',
    '........mm.',
    '.......XX..',
    '.......XwX.',
    '......XXwX.',
    '......XXwX.',
    '.....XXXwX.',
    '....XXXwXX.',
    '.mXXXXwXX..',
    '.mXXXXXX...',
    '...XXXX....',
  ],
};

/** What he may paint on this day. AppWatch is that old. */
export const picturesFor = (visit: Visit, years: number): Picture[] =>
  [...PICTURES, cakePicture(years), LEAF, TURKEY, PIE, MASK, BANANA].filter(
    ({ on }) => !on || on.includes(visit),
  );

/** Whether a picture looks good in that color. */
export const suits = (picture: Picture, color: PaintColor): boolean =>
  picture.suits.includes(LETTERS[PAINT_COLORS.indexOf(color)]!);

export const colorsFor = ({ suits: letters }: Picture): PaintColor[] =>
  [...letters].map((letter) => PAINT_COLORS[LETTERS.indexOf(letter)]!);
