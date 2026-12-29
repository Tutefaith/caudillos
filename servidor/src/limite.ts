import { rule } from "./motor";

// How many soldiers a caudillo may have among all their towns, and how many
// there are. A single town has no limit but its own men. Being over it costs
// nobody a soldier: no more are trained until some are missing. The numbers are
// in reglas/limite.blood.

/** A town, with everybody in arms who belongs to it, wherever they are. */
export interface Garrison {
  id: number;
  room: number;
  soldiers: number;
}
export interface Muster {
  /** Soldiers that may still be trained, or null if only the men count. */
  left: number | null;
  /** All that fit, or null with a single town. */
  most: number | null;
  /** What each town adds, the one that counts for all its men first. */
  parts: { n: number; town: number }[];
  used: number;
}

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** `adrift` are those who belong to a town that was lost, and `party` whoever
 * follows the caudillo, who are nobody's recruits. */
export function muster(
  towns: Garrison[],
  { adrift = 0, party = 0 } = {}
): Muster {
  const parts = [...towns]
    .sort((a, b) => b.room - a.room || a.id - b.id)
    .map(({ id, room }, n) => ({ n: rule(350, room, n), town: id }));
  const used = Math.max(0, sum(towns.map((t) => t.soldiers)) + adrift - party);
  if (towns.length < 2) {
    return { left: null, most: null, parts, used };
  }
  const most = sum(parts.map((p) => p.n));
  return { left: Math.max(0, most - used), most, parts, used };
}
/** Whether so many more can be trained, or why not. */
export function crowded({ left, most, used }: Muster, count: number) {
  if (left === null || count <= left) {
    return;
  }
  return left
    ? `Entre todos tus pueblos podés tener ${most} soldados y ya hay ${used}: podés sumar ${left} más.`
    : `Entre todos tus pueblos podés tener ${most} soldados y ya hay ${used}. Para entrenar más, ampliá las casas o licenciá a algunos.`;
}
