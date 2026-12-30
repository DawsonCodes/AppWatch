/**
 * What is special about the days that Dan is here for. Whatever he only does on some of them
 * depends on one of these, and on nothing else: on any other day it doesn't come to his mind.
 */

import type { Gear } from './dan.ts';
import type { Visit } from './danLooks.ts';
import type { LogoHatKind } from './logoHats.ts';

export interface Day {
  /** Snow: he builds snowmen, throws snowballs, catches flakes, and his hands are cold. */
  snow?: true;
  /** Leaves: he rakes them up, jumps into the pile, throws them around, and hides behind one. */
  leaves?: true;
  /** The hat that the logo wears. He puts it there himself, if he is around. */
  logo?: LogoHatKind;
  /** There is something to shoot into the sky: fireworks, hearts or confetti. */
  shoots?: true;
  /** He shoots with a bow, and blows kisses. */
  bow?: true;
  /** What he whistles for, and rides on. */
  rides?: NonNullable<Gear['rides']>;
  /** An egg hunt: he paints eggs, hides and catches them, hops around, and has a chocolate bunny. */
  eggs?: true;
  /** He brings a cake, blows out its candles, and has a piece of it. */
  cake?: true;
  /** He is dressed up, lights pumpkins, plays a ghost, and has a spider come down to him. */
  spooks?: true;
  /** There is a turkey, and he is after it. He also has a pie and a football. */
  feast?: true;
  /** He is up to something: he flies with his hat, and his launcher only has a flag in it. */
  pranks?: true;
}

export const DAYS: Record<Visit, Day> = {
  'new-year': { snow: true, shoots: true },
  december: { snow: true, logo: 'santa' },
  winter: { snow: true },
  valentines: { shoots: true, bow: true, rides: 'launcher' },
  easter: { eggs: true, rides: 'carrot', logo: 'ears' },
  'april-fools': { pranks: true, logo: 'beanie' },
  'fourth-of-july': { shoots: true, logo: 'top' },
  birthday: { shoots: true, cake: true, logo: 'party' },
  fall: { leaves: true },
  halloween: { leaves: true, spooks: true, rides: 'broom', logo: 'witch' },
  thanksgiving: { leaves: true, feast: true, logo: 'turkey' },
  everyday: {},
};
