// What each level of the comandancia brings, read from the rules, so whoever
// wonders whether it is worth going on finds the answer where they ask it.
const LODGE = 1,
  OUTPOST = 2,
  CART = 5,
  TOP = 10,
  /** Every so many levels, room for one more settlement. */
  REACH = 5;

/** What opens at a level. `works` are the names of the buildings and `trades`
 * those of the shops, by their numbers in the rules, and a few may be missing.
 * What a faster work or more room gives is told apart: that comes with every
 * level. */
export function opens(rule, level, { trades, works }) {
  const more = (what) => what(level) - what(level - 1);
  const named = (names, from) =>
    names.flatMap((name, n) => (name && rule(from, n) === level ? [name] : []));
  return [
    ...named(works, 19),
    ...named(trades, 304),
    ...(more((l) => rule(300, l)) ? ["otro lugar en las afueras"] : []),
    ...(more((l) => rule(56, LODGE, l)) ? ["un mangrullo más en el mapa"] : []),
    ...(more((l) => rule(56, OUTPOST, l)) ? ["un puesto de avanzada más"] : []),
    ...(level >= rule(10, CART) && level % REACH === 0
      ? ["fundar otro pueblo"]
      : []),
  ];
}
/** The levels still ahead that open something, the next one first. */
export function ahead(rule, level, names) {
  const list = [];
  for (let l = level + 1; l <= TOP; l++) {
    const what = opens(rule, l, names);
    if (what.length) list.push({ level: l, what });
  }
  return list;
}
const listed = (all) =>
  all.length > 1 ? `${all.slice(0, -1).join(", ")} y ${all.at(-1)}` : all[0];
/** The list in the panel of the comandancia. */
export function openings(rule, level, names) {
  const all = ahead(rule, level, names),
    // Big towns can be pounded with cannons, and small ones cannot.
    spared = [1, 2, 3, 4, 5, 6, 7, 8, 9, TOP].find((l) => rule(314, l));
  if (!all.length) return "";
  return `<section class="ahead"><h3>Qué abre al subirla</h3><dl>${all
    .map(
      ({ level: l, what }) =>
        `<div><dt>Nivel ${l}</dt><dd>${listed(what)}</dd></div>`,
    )
    .join(
      "",
    )}</dl><p>Cada nivel también acelera las obras y da lugar para más gente.${level < spared ? ` Desde el nivel ${spared}, eso sí, te pueden atacar con cañones.` : ""}</p></section>`;
}
