// How many pixels to paint. A machine that cannot keep up gets fewer, but only
// if fewer pixels help: when the processor is what lags, a blurry picture is as
// slow as a crisp one, so it goes back to crisp.
const WINDOW = 45, // pictures per decision
  LEAST = 0.5,
  PATIENCE = 45_000; // before trying again what did not work

export class Sharpness {
  constructor() {
    this.gaps = [];
    this.reset();
  }
  /** Loading a place says nothing about how it runs. */
  reset(t = 0) {
    this.gaps.length = 0;
    this.since = t;
    this.trial = null;
    this.good = 0;
    this.limit ??= { ratio: Infinity, until: 0 };
    this.hopeless ??= 0;
  }
  /** One picture took `gap` ms. Returns another ratio when it is time. */
  frame(gap, t, budget, ratio, most) {
    if (!(gap > 0) || gap > 250) return ratio;
    if (!this.since) this.since = t;
    if (t - this.since < 1200) return ratio;
    this.gaps.push(gap);
    if (this.gaps.length < WINDOW) return ratio;
    // The middle one: a hiccup, or ten, does not count as being slow.
    const typical = this.gaps.sort((a, b) => a - b)[WINDOW >> 1];
    this.gaps.length = 0;
    const slow = typical > budget * 1.35,
      { trial } = this;
    this.trial = null;
    if (trial && trial.to < trial.from && typical > trial.gap * 0.93) {
      this.hopeless = t + PATIENCE;
      return Math.min(most, trial.from);
    }
    if (slow) {
      this.good = 0;
      if (trial && trial.to > trial.from) {
        this.limit = { ratio: trial.to, until: t + PATIENCE };
        return trial.from;
      }
      if (t < this.hopeless || ratio <= LEAST) return ratio;
      return this.propose(ratio, ratio * 0.84, typical, most);
    }
    if (typical > budget * 1.12 || ratio >= most || ++this.good < 3)
      return ratio;
    this.good = 0;
    const next = Math.min(most, ratio * 1.12);
    if (next >= this.limit.ratio - 0.005 && t < this.limit.until) return ratio;
    return this.propose(ratio, next, typical, most);
  }
  propose(from, to, gap, most) {
    to = Math.max(LEAST, Math.min(most, to));
    this.trial = { from, to, gap };
    return to;
  }
}
