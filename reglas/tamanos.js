// How big a settlement is, from the sum of the levels of its first ten places.
// The game draws it like this and the server tells when one of them changed.

/** From 0, a few houses, to 4, a metropolis. */
export const stageOf = (/** @type {number} */ size) =>
  [10, 25, 45, 70].filter((from) => size >= from).length;
/** How a place looks from afar: 0 a farmhouse, 1 a hamlet, 2 a village, 3 a town. */
export const looks = (/** @type {number} */ size = 0) =>
  Math.min(3, stageOf(size));
