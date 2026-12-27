// How many pixels to paint. A machine that cannot keep up gets fewer, but only
// if fewer pixels help: when the processor is what lags, a blurry picture is as
// slow as a crisp one, so it goes back to crisp.
const WINDOW = 45, // pictures per decision
  SPELL = 900, // or this many ms, if it paints too few
  FEW = 6,
  UNPLAYABLE = 30, // ms per picture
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
    this.span = 0;
    this.lost = 0;
    /** Fewer pixels were not enough. Something else has to go. */
    this.beaten = false;
    this.trial = null;
    this.good = 0;
    this.limit ??= { ratio: Infinity, until: 0 };
    this.hopeless ??= 0;
  }
  /** One picture took `gap` ms. Returns another ratio when it is time. */
  frame(gap, t, budget, ratio, most) {
    // The page was asleep. Up to there, it is a machine asking for help.
    if (!(gap > 0) || gap > 2500) return ratio;
    if (budget !== this.budget) {
      this.budget = budget;
      this.gaps.length = this.span = 0;
      this.trial = null;
    }
    if (!this.since) this.since = t;
    if (t - this.since < 1200) return ratio;
    this.gaps.push(gap);
    this.span += gap;
    const many = this.gaps.length;
    if (many < WINDOW && (many < FEW || this.span < SPELL)) return ratio;
    // The middle one: a hiccup, or ten, does not count as being slow.
    const typical = this.gaps.sort((a, b) => a - b)[many >> 1];
    this.gaps.length = this.span = 0;
    const slow = typical > budget * 1.35,
      { trial } = this;
    this.trial = null;
    if (!slow || typical < UNPLAYABLE) this.lost = 0;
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
      if (t < this.hopeless || ratio <= LEAST) {
        if (typical >= UNPLAYABLE && ++this.lost > 3) this.beaten = true;
        return ratio;
      }
      // Painting costs by area. The slower it is, the longer the step.
      const step = Math.sqrt((budget * 1.1) / typical);
      return this.propose(
        ratio,
        ratio * Math.max(0.5, Math.min(0.84, step)),
        typical,
        most,
      );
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
