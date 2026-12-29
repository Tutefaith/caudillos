// Where somebody new begins when they want to be close to their own faction.
// The place comes out of what the server knows, so the page is never told
// anything before founding: not even whether there was anybody to be close to.

interface Spot {
  x: number;
  y: number;
}
/** A town of somebody who plays: its faction, and whether it is the main one of
 * a caudillo who was around lately. */
export interface Settler extends Spot {
  faction: number;
  home: boolean;
}

/** The province where each faction begins when nobody of it is there yet: the
 * one that the game tells as theirs. */
export const HOMELAND = [1, 5, 1, 2, 10];
/** Among how many of the last ones to arrive a neighbour is looked for. They
 * are as strong as whoever begins now, and there is still land around them. */
const LAST = 20;
/** Cells within which others are company. */
const COMPANY = 10;
/** Cells within which a rival is too close, and what each one weighs. */
const [RIVAL, FEAR] = [6, 3];
/** So that nobody can tell how far the neighbour is. */
const WHIM = 8;

const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

/** Somebody of the faction with others of it around, or nobody. The bigger the
 * group the likelier, and somebody on their own hardly ever is. */
function neighbour(mates: Settler[], chance: () => number) {
  const last = mates.slice(-LAST);
  const company = last.map(
    (m) => mates.filter((o) => apart(o, m) <= COMPANY).length ** 2
  );
  let left = chance() * company.reduce((a, b) => a + b, 0);
  return (
    last.find((_, n) => {
      left -= company[n];
      return left < 0;
    }) ?? last.at(-1)
  );
}

/** The free place for somebody new of a faction. `towns` go from the oldest to
 * the newest, and `cradle` is the city of their homeland. */
export function amongKin<T extends Spot>(
  free: T[],
  towns: Settler[],
  faction: number,
  cradle: Spot,
  chance: () => number = Math.random
): T | undefined {
  const mate = neighbour(
    towns.filter((t) => t.home && t.faction === faction),
    chance
  );
  const [from, room] = mate ? [mate, 3] : [cradle, 5];
  const rivals = towns.filter((t) => t.faction !== faction);
  const places = free
    .map((place) => {
      const far = apart(place, from);
      const rank = far + chance() * WHIM + (far < room ? COMPANY : 0);
      return { place, rank };
    })
    .sort((a, b) => a.rank - b.rank);
  // Rivals only make a place worse, so nothing after the best one can beat it.
  let best = Number.POSITIVE_INFINITY;
  let spot: T | undefined;
  for (const { place, rank } of places) {
    if (rank >= best) {
      break;
    }
    const close = rivals.filter((t) => apart(t, place) <= RIVAL).length;
    if (rank + close * FEAR < best) {
      best = rank + close * FEAR;
      spot = place;
    }
  }
  return spot;
}
