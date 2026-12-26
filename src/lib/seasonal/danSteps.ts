/**
 * How Dan walks and runs.
 * A foot that is on the ground goes back as fast as he goes forward, so it stays where he put
 * it. It lands on its heel, and leaves from its toes. All of it follows from two numbers: his
 * `stride`, which goes on as he does, and `walking`, which is 1 at the pace of a walk.
 */

const FULL = 2 * Math.PI;
/** A run is a stride of this much. */
const RUNS_AT = 1.45;

const mix = (from: number, to: number, part: number) => from + (to - from) * part;
/** From 0 to 1, and gently at both ends. */
const smooth = (part: number) => {
  const inside = Math.min(1, Math.max(0, part));
  return inside * inside * (3 - 2 * inside);
};

/** How much of a run it is. */
const runOf = (walking: number) => smooth((walking - 1) / (RUNS_AT - 1));

/** How far ahead of him he puts a foot down, and for what part of the stride it stays there. */
function gaitOf(walking: number): { reach: number; stays: number; run: number } {
  const run = runOf(walking);
  return {
    reach: 13 * Math.sqrt(Math.min(1, Math.max(0, walking))) + 1.5 * run,
    // In a walk both of them are down for a moment. In a run he is off the ground in between.
    stays: mix(0.54, 0.38, run),
    run,
  };
}

/** How far he gets while his stride goes on by one radian, without his feet sliding. */
export function strideLength(walking: number): number {
  const { reach, stays } = gaitOf(Math.max(0.05, walking));
  return reach / (Math.PI * stays);
}

export interface Step {
  /** How far the foot is ahead of him, and off the ground. */
  forward: number;
  raised: number;
  /** The angle of the foot: its toes up, or below 0 its heel. */
  pitch: number;
  /** Whether he stands on it. */
  down: boolean;
}

/** Where a foot is: at a quarter of the stride it lands ahead of him. */
export function stepOf(stride: number, walking: number): Step {
  const { reach, stays, run } = gaitOf(walking);
  const much = Math.min(1, Math.max(0, walking));
  const at = (((stride / FULL - 0.25) % 1) + 1) % 1;
  const part = (at - stays) / (1 - stays);

  const [toesUp, heelUp] = [mix(0.34, 0.08, run) * much, mix(0.72, 1.15, run) * much];
  // His heel comes up while he still stands on his toes, and is highest after that.
  const heel = smooth((at - stays * 0.55) / (stays * 0.45 + (1 - stays) * 0.22));
  const back = smooth((part - 0.22) / 0.6);
  const pitch =
    at < stays * 0.55
      ? toesUp * (1 - smooth(at / (stays * 0.24)))
      : mix(-heelUp * heel, toesUp, back);

  if (part < 0) {
    return { forward: reach * (1 - (2 * at) / stays), raised: 0, pitch, down: true };
  }
  // Through the air it starts and ends as fast as the ground goes by.
  const along = (-2 * reach * (1 - stays)) / stays;
  const [square, cube] = [part * part, part * part * part];
  const forward =
    -reach * (2 * cube - 3 * square + 1) +
    reach * (3 * square - 2 * cube) +
    along * (2 * cube - 3 * square + part);
  // In a run it goes up behind him first.
  const high = Math.sin(Math.PI * part ** mix(1, 0.8, run)) ** 1.3;
  return { forward, raised: high * mix(3.6, 8, run) * much, pitch, down: false };
}

/** What a foot is off by: it stays where it stands, wherever it would be by now. */
export interface Footing {
  /** To the side, and up while he puts it where it belongs. */
  slip: number;
  lift: number;
  /** Where it was by itself, how long he has been putting it down again, and from where. */
  was: number;
  moving: number;
  from: number;
}

export const footing = (): Footing => ({ slip: 0, lift: 0, was: NaN, moving: -1, from: 0 });

/** No further than this, or his leg would have to stretch. */
const SLIPS = 8;
/** So much is worth a step, when he stands still, and that takes this long. */
const MATTERS = 1.5;
const SETTLES_S = 0.2;

/**
 * Keep his feet where he put them: when he starts, stops, turns around or changes his pace,
 * a foot would slide along the ground otherwise. Standing still he puts them right, one by one.
 */
export function plant(
  feet: readonly [Footing, Footing],
  /** Where each foot would be now, and whether he stands on it, or neither if he is in the air. */
  now: readonly [{ x: number; down: boolean }, { x: number; down: boolean }] | null,
  { walked, still, seconds }: { walked: number; still: boolean; seconds: number },
): void {
  feet.forEach((foot, index) => {
    const goal = now?.[index];
    if (!goal || Number.isNaN(foot.was)) {
      foot.slip *= Math.exp(-14 * seconds);
      foot.lift *= Math.exp(-14 * seconds);
      foot.moving = -1;
    } else if (foot.moving >= 0) {
      foot.moving += seconds;
      const part = Math.min(1, foot.moving / SETTLES_S);
      foot.slip = foot.from * (1 - smooth(part));
      foot.lift = Math.min(2.6, Math.abs(foot.from) * 0.5) * Math.sin(Math.PI * part);
      if (part === 1 || !still) foot.moving = -1;
    } else if (goal.down || still) {
      foot.lift *= Math.exp(-14 * seconds);
      const slip = foot.slip + foot.was - walked - goal.x;
      foot.slip = Math.max(-SLIPS, Math.min(SLIPS, slip));
    } else {
      foot.lift *= Math.exp(-14 * seconds);
      foot.slip *= Math.exp(-13 * seconds);
    }
    foot.was = goal ? goal.x : NaN;
  });
  if (!still || !now || feet.some(({ moving }) => moving >= 0)) return;
  const [most] = [...feet].sort((a, b) => Math.abs(b.slip) - Math.abs(a.slip));
  if (Math.abs(most!.slip) > MATTERS) Object.assign(most!, { moving: 0, from: most!.slip });
}

/**
 * Whether his steps lift him up (1) or let him down (-1). In a walk he is highest when
 * his legs pass each other, and in a run when both of them are off the ground.
 */
export function liftOf(stride: number, walking: number): number {
  return Math.cos(2 * (stride - mix(0.2, 1.2, runOf(walking))));
}

/** How much higher he is because of it, than when he stands. */
export function bobOf(stride: number, walking: number): number {
  const run = runOf(walking);
  const much = Math.min(1, Math.max(0, walking));
  return (liftOf(stride, walking) * mix(1.3, 1.9, run) - mix(1.35, 1.7, run)) * much;
}

/** How long his arms look when they hang down. They are a bit out to the side then. */
export const HANGING = 26.5;

/**
 * Where a hand is that swings along: how far ahead of his shoulder and below it. That on
 * the one side goes with the leg on the other. They swing from his shoulders, and his elbows
 * give way a little on the way forward. When he runs he keeps them bent.
 */
export function armOf(
  stride: number,
  walking: number,
): { ahead: number; down: number; swing: number } {
  const run = runOf(walking);
  const much = Math.min(1, Math.max(0, walking));
  const swing = Math.sin(stride - 0.15) * much;
  const upper = mix(-0.14 + 0.4 * swing, -0.42 + 0.78 * swing, run);
  const bent = mix(0.34 + 0.2 * swing, 1.5 + 0.2 * swing, run);
  const half = HANGING / 2;
  return {
    ahead: (Math.sin(upper) + Math.sin(upper + bent)) * half,
    down: (Math.cos(upper) + Math.cos(upper + bent)) * half,
    swing,
  };
}
