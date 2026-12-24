/**
 * The words that the man with the fireworks walks on. Each letter is on its own
 * spring: it gives way under his feet, and bounces when he jumps on it.
 */

export interface Letter {
  left: number;
  right: number;
  /** The top of its shape when nobody is standing on it. */
  top: number;
}

/** Ground that isn't flat, or that gives way. */
export interface Ground {
  /** Where its surface is, there and now. */
  heightAt(x: number): number;
  /** Put weight on it until its next step: 1 is all of his, standing still. */
  press(x: number, weight: number): void;
}

export interface Letters extends Ground {
  readonly letters: readonly Letter[];
  /** How far each one is pushed down, or up if below 0. */
  readonly offsets: readonly number[];
  /** They have been measured, perhaps again. */
  place(letters: readonly Letter[]): void;
  step(seconds: number): void;
}

const STIFFNESS = 330;
const DAMPING = 10;
/** How far a letter goes down with all of his weight on it. */
const GIVES = 5;
const LOWEST = 9;
const HIGHEST = -6;
/** Letters this close to his foot are pulled along. */
const REACH = 15;

export function createLetters(): Letters {
  let letters: readonly Letter[] = [];
  let offsets: number[] = [];
  let speeds: number[] = [];
  let weights: number[] = [];

  return {
    get letters() {
      return letters;
    },
    get offsets() {
      return offsets;
    },

    place(next) {
      if (next.length !== letters.length) {
        offsets = next.map(() => 0);
        speeds = next.map(() => 0);
        weights = next.map(() => 0);
      }
      letters = next;
    },

    heightAt(x) {
      let [nearest, distance] = [0, Infinity];
      letters.forEach(({ left, right }, index) => {
        const away = Math.max(left - x, x - right, 0);
        if (away < distance) [nearest, distance] = [index, away];
      });
      return (letters[nearest]?.top ?? 0) + (offsets[nearest] ?? 0);
    },

    press(x, weight) {
      letters.forEach(({ left, right }, index) => {
        const away = Math.max(left - x, x - right, 0);
        if (away < REACH) weights[index]! += weight * (1 - away / REACH) ** 2;
      });
    },

    step(seconds) {
      offsets.forEach((offset, index) => {
        const push = weights[index]! * GIVES * STIFFNESS;
        let speed = speeds[index]!;
        speed += (push - STIFFNESS * offset - DAMPING * speed) * seconds;
        const next = offset + speed * seconds;
        offsets[index] = Math.min(LOWEST, Math.max(HIGHEST, next));
        speeds[index] = offsets[index] === next ? speed : 0;
        weights[index] = 0;
      });
    },
  };
}
