// Storms: while one lasts over a province its roads are mud. What it takes from
// a way is decided by reglas/lluvia.blood, and the server does the same sum when
// somebody sets out, so the time that is seen before is the one they take.
const FORD = 2,
  CARTS = 0,
  FOOT = 2,
  GUNS = 3.5,
  HORSE = 4;

/** By how much a way of { cost, route } takes longer for the slowest of some
 * kinds of traveller, with a storm over a province. */
export function mud(rule, storm, kinds, { cost, route }) {
  if (!storm || !kinds.length) return 1;
  let under = 0,
    fords = 0;
  for (let n = 0; n < route.length; n += 3) {
    const [x, y, share] = route.slice(n, n + 3);
    if (rule(13, x, y) % 32 !== storm.province) continue;
    if (n) under += ((share - route[n - 1]) / 10_000) * cost;
    if (rule(52, x, y) === FORD) fords++;
  }
  return Math.max(...kinds.map((k) => rule(485, k, cost, under, fords)));
}

const percent = (times) => `${Math.round((times - 1) * 100)}\u00a0%`;
/** Why some ways take longer today, next to the time that they take. */
export const bogged = (most, name) =>
  most > 1.004
    ? `<p class="epoca">Hay temporal en ${name} y el camino está embarrado. Tardan hasta un ${percent(most)} más, y el tiempo que ves ya lo cuenta.</p>`
    : "";
/** What a storm does, for whoever lives there. */
export const effects = (rule) => {
  const [carts, foot, horse, guns] = [CARTS, FOOT, HORSE, GUNS].map((k) =>
    percent(rule(485, k, 1, 1, 0)),
  );
  return `Los que salen tardan más por el barro: las carretas hasta un ${carts}, a pie un ${foot}, a caballo un ${horse} y con cañones un ${guns}. Los que ya salieron y los que vuelven, igual que siempre. Las chacras y las vaquerías dan un ${percent(rule(486))} más de alimento.`;
};
