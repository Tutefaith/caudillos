// How often to paint. Every picture spared is heat the machine does not make.
export const GRAPHICS = [
  ["Completos", "60 cuadros por segundo"],
  ["Livianos", "30 cuadros y menos detalle"],
  [
    "Mínimos",
    "10 cuadros en el pueblo y 20 en batalla, para que el equipo no haga ruido",
  ],
];
/** Ms without touching anything before the town takes it easy. */
export const NAP = 20_000;
export const NAPPING = 95;

// Screens go from 60 to 240 Hz. These limits keep each of them at an even
// pace: a little less than what the picture should last.
/** Least ms between pictures of a town. `level` is one of the graphics. */
export function townPace({ level, busy, lively, idle }) {
  // A moving camera takes every beat it can get.
  if (busy) return [5, 26, 45][level];
  if (level === 2 || idle > NAP) return NAPPING;
  if (level) return 26;
  // A quiet village needs half the pictures. Somebody at it needs them all,
  // and so do figures that really move.
  return lively || idle < 3000 ? 10.5 : 26;
}
/** Least ms between pictures of a battle, which never rests. */
export const battlePace = (level, quick) => [quick ? 5 : 10.5, 26, 45][level];
/** What a picture may take at that pace. */
export const budgetOf = (pace) =>
  pace < 26 ? 16.7 : pace < 45 ? 33.4 : pace < NAPPING ? 50 : 100;

/** Reads what was kept: a level somebody chose, or the one the game took by
 * itself, which is tried again a week later. */
export function keptLevel(kept, now) {
  if (/^[012]$/.test(kept)) return { level: Number(kept), chosen: true };
  const since = now - Number(kept.split("auto:")[1]);
  return { level: since < 7 * 864e5 ? 1 : 0, chosen: false };
}
