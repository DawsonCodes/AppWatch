/** How Dan and the turkey get from one pose to the next, without a jerk. */

/** How much of the way to something is done after so long: the higher the rate, the faster. */
export const ease = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

/** Something that gets where it has to be with a smooth start and stop. */
export function createSpring(rest: number, stiffness: number) {
  let speed = 0;
  return {
    at: rest,
    /** Be there at once, or where it was at first, and stay there. */
    set(at = rest): number {
      speed = 0;
      this.at = at;
      return at;
    },
    step(target: number, seconds: number): number {
      const off = this.at - target;
      const change = (speed + stiffness * off) * seconds;
      const left = Math.exp(-stiffness * seconds);
      speed = (speed - stiffness * change) * left;
      this.at = target + (off + change) * left;
      return this.at;
    },
  };
}
