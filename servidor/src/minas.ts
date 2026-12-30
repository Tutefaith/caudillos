import { workAt } from "../../reglas/lugares.js";
import { rule } from "./motor";

// The mines and quarries of a town, which end some day. How long each one lasts
// is decided by reglas/vetas.blood; here is only how much of it is gone. Nobody
// wakes up for this: it is worked out whenever the town is brought up to date.

const HOUR = 3_600_000;
const MINE = 3;
const QUARRY = 4;
/** Less than this is the dust of the sums. */
const DUST = 1e-6;

/** For each place: the days of work that are gone, and what its owner was told:
 * 1 that little is left, 2 that it is a matter of days and 3 that it is over. */
export type Dug = Record<string, [gone: number, told: number]>;
export const DUG = "dug TEXT NOT NULL DEFAULT '{}'";
export const OVER = 3;

interface Place {
  at: number;
  dug: Dug;
  land: number[];
  levels: number[];
  x: number;
  y: number;
}

/** The places of a town where somebody mines. */
export const pits = ({ land, levels }: Pick<Place, "land" | "levels">) =>
  levels.flatMap((level, n) => {
    const work = level ? workAt(n, land) : 0;
    return work === MINE || work === QUARRY ? [n] : [];
  });

/** Days of work that are left in one. */
function left({ dug, x, y }: Pick<Place, "dug" | "x" | "y">, n: number) {
  const more = rule(397, x, y, n) - (dug[n]?.[0] ?? 0);
  return more > DUST ? more : 0;
}
export const isOver = (town: Place, n: number) =>
  (town.dug[n]?.[0] ?? 0) > 0 && !left(town, n);

/** The levels at work: those over a vein that has ended do nothing. */
export const manned = (town: Place) => {
  const over = pits(town).filter((n) => isOver(town, n));
  return over.length
    ? town.levels.map((level, n) => (over.includes(n) ? 0 : level))
    : town.levels;
};

/** When one ends if nothing changes, or 0 if it already did. */
export function endOf(town: Place, n: number, haste: number) {
  const days = left(town, n) / rule(398, town.levels[n]);
  return days ? town.at + Math.ceil((days * 24 * HOUR) / haste) : 0;
}
/** When the next one does. */
export const nextEnd = (town: Place, haste: number) =>
  Math.min(
    ...pits(town).map((n) => endOf(town, n, haste) || Number.POSITIVE_INFINITY)
  );

/** What is gone after working until a moment. */
export function dig(town: Place, until: number, haste: number): Dug {
  const days = (Math.max(0, until - town.at) * haste) / (24 * HOUR);
  const dug = { ...town.dug };
  for (const n of pits(town)) {
    if (!isOver(town, n)) {
      const [gone, told] = dug[n] ?? [0, 0];
      const all = rule(397, town.x, town.y, n);
      const now = gone + days * rule(398, town.levels[n]);
      dug[n] = [now > all - DUST ? all : now, told];
    }
  }
  return dug;
}

/** A town from before they ended, so that they are whole at some moment and not
 * since it was last brought up to date. */
export const untouched = (town: Place, now: number, haste: number): Dug =>
  Object.fromEntries(
    Object.entries(dig({ ...town, dug: {} }, now, haste)).map(([n, [gone]]) => [
      n,
      [-gone, 0],
    ])
  );

/** What would be gone at another cell for every place where somebody mines, or
 * could, to have as much left as here: the ground changes, and nobody wins or
 * loses with it. */
export const sameVeins = (town: Place, x: number, y: number): Dug => {
  const all = (n: number) => [rule(397, town.x, town.y, n), rule(397, x, y, n)];
  return Object.fromEntries(
    town.levels.flatMap((_, n) => {
      const work = workAt(n, town.land);
      if (work !== MINE && work !== QUARRY) {
        return [];
      }
      const [gone, told] = town.dug[n] ?? [0, 0];
      const [here, there] = all(n);
      return [[n, [there - here + gone, told]]];
    })
  );
};

/** What there is to tell its owner about each place, the worst first. */
export function omens(town: Place, haste: number) {
  const found = new Map<number, number[]>();
  for (const n of pits(town)) {
    const more = left(town, n);
    const level = rule(398, town.levels[n]);
    let stage = 0;
    if (isOver(town, n)) {
      stage = OVER;
    } else if (more / level <= rule(398, -1, 1)) {
      stage = 2;
    } else if (more <= rule(397, town.x, town.y, n) * rule(398, -1, 0)) {
      stage = 1;
    }
    if (stage > (town.dug[n]?.[1] ?? 0)) {
      found.set(stage, [...(found.get(stage) ?? []), n]);
    }
  }
  return [...found]
    .sort(([a], [b]) => b - a)
    .map(([stage, places]) => ({
      ends: places.map((n) => endOf(town, n, haste)),
      places,
      stage,
      works: places.map((n) => workAt(n, town.land)),
    }));
}
/** The same, once it has been told. */
export const heeded = (dug: Dug, places: number[], stage: number): Dug => ({
  ...dug,
  ...Object.fromEntries(places.map((n) => [n, [dug[n]?.[0] ?? 0, stage]])),
});
