// Who may be heard. Everything that calls for attention (a cow, a hammer, a
// vendor) waits for one shared turn, so a city of fifty is not louder than a
// hamlet and two things never sound at once.
const between = ([a, b]) => a + Math.random() * (b - a);

export class Calm {
  /** Seconds of rest after each sound, as [least, most]. */
  constructor(rest = [6, 15]) {
    this.rest = rest;
    this.wait = between(rest) / 2;
    this.asleep = {}; // kind: seconds before it may be heard again
    this.last = "";
  }
  /** Something else was heard: a voice, a shot. Everybody waits. */
  hold(seconds) {
    this.wait = Math.max(this.wait, seconds);
  }
  /**
   * `offers()` lists { kind, gain, odds, rest }. Returns the one that sounds, if
   * any; the caller then says how long it lasts with `took`.
   */
  turn(dt, offers) {
    for (const k in this.asleep)
      if ((this.asleep[k] -= dt) <= 0) delete this.asleep[k];
    if ((this.wait -= dt) > 0) return null;
    // One offer per kind, the clearest: ten cows are not ten times a cow.
    const best = {};
    for (const o of offers())
      if (
        o.gain > 0.02 &&
        !this.asleep[o.kind] &&
        o.kind !== this.last &&
        !(best[o.kind]?.gain >= o.gain)
      )
        best[o.kind] = o;
    const list = Object.values(best);
    let dice = Math.random() * list.reduce((n, o) => n + o.odds, 0);
    const chosen = list.find((o) => (dice -= o.odds) <= 0);
    this.wait = between(this.rest);
    if (!chosen) return null;
    this.last = chosen.kind;
    this.asleep[chosen.kind] = chosen.rest * (0.8 + Math.random() * 0.5);
    return chosen;
  }
  took(seconds) {
    this.wait += seconds;
  }
}
