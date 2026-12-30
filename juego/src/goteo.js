// The sound of rain, made here: drops one by one, on earth, on straw and in
// puddles, and a thunder far away. There is no noise behind them, because rain
// made of noise is static. Nothing is downloaded and nothing sounds for long.

/** Seconds of drops that repeat, and those of a thunder. */
export const LOOP = 11,
  ROLL = 6.5;

/** What repeats the same way each time, so that it can be measured. */
function chance(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Each drop is a short and round knock. Its end goes on at the beginning, so
 * that nobody hears where it repeats. */
export function patter(rate, seconds = LOOP) {
  const n = Math.round(rate * seconds),
    out = new Float32Array(n),
    r = chance(1810),
    drops = Math.round(seconds * 34);
  for (let k = 0; k < drops; k++) {
    // They come in small gusts and not as a machine does.
    const t = (k + r() * 1.8) / drops,
      gust = 0.7 + 0.3 * Math.sin(t * Math.PI * 4),
      kind = r(),
      puddle = kind > 0.86,
      far = r() ** 2;
    const pitch = puddle
        ? 620 + r() * 520
        : 170 + r() * (kind < 0.5 ? 210 : 420),
      fade = puddle ? 0.02 + r() * 0.02 : 0.007 + r() * 0.012,
      loud = (puddle ? 0.1 : 0.34) * (0.12 + 0.88 * far) * gust,
      from = Math.floor(t * n),
      long = Math.ceil(fade * 7 * rate),
      rise = 0.0016 * rate;
    for (let i = 0; i < long; i++) {
      const u = i / rate,
        // In water the note goes up as the bubble closes.
        bend = puddle ? 1 + u * 9 : 1 - u * 6;
      out[(from + i) % n] +=
        Math.sin(2 * Math.PI * pitch * bend * u) *
        Math.exp(-u / fade) *
        Math.min(1, i / rise) *
        loud;
    }
  }
  return out;
}

/** Far away only the lowest of a thunder arrives, in waves. */
export function thunder(rate, seconds = ROLL) {
  const n = Math.round(rate * seconds),
    out = new Float32Array(n),
    r = chance(1852),
    k = 1 - Math.exp((-2 * Math.PI * 75) / rate),
    waves = Array.from({ length: 6 }, (_, i) => [
      0.25 + i * 0.62 + r() * 0.4,
      0.3 + r() * 0.5,
      (1 - i * 0.13) * (0.6 + r() * 0.4),
    ]);
  let a = 0,
    b = 0,
    c = 0,
    most = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    a += (r() * 2 - 1 - a) * k;
    b += (a - b) * k;
    c += (b - c) * k;
    let swell = 0;
    for (const [at, wide, loud] of waves)
      swell += loud * Math.exp(-(((t - at) / wide) ** 2));
    out[i] = c * swell * Math.min(1, t * 4, (seconds - t) * 0.8);
    most = Math.max(most, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] *= 0.8 / most;
  return out;
}

/** When the rain is heard. It comes in slowly, stays for a while and goes away
 * even if it keeps raining: nothing sounds without an end. */
export const [COMES, STAYS, LEAVES, AGAIN] = [7, 55, 40, 900];
const between = (a, b) => a + (b - a) * Math.random();
export class Downpour {
  constructor() {
    this.heard = 0; // seconds of this one
    this.rest = 0; // before another may be heard
    this.crash = between(60, 150);
  }
  /** After `dt` seconds more of so much rain: how loud the drops are, from 0 to
   * 1, and whether it thunders. */
  turn(dt, rain) {
    const pours = rain > 0.15;
    this.rest = Math.max(0, this.rest - dt);
    if (this.heard) {
      this.heard += dt;
      if (this.heard > COMES + STAYS + LEAVES) {
        this.heard = 0;
        this.rest = AGAIN;
      }
    } else if (pours && !this.rest) this.heard = dt;
    const t = this.heard,
      k = Math.min(1, t / COMES, (COMES + STAYS + LEAVES - t) / LEAVES);
    let thunders = false;
    if (rain > 0.5 && (this.crash -= dt) <= 0) {
      thunders = true;
      this.crash = between(200, 480);
    }
    return {
      gain: t
        ? Math.max(0, k) ** 2 * Math.min(1, 0.4 + rain * 0.6) * +pours
        : 0,
      thunders,
    };
  }
}
