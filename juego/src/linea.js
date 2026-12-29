// The line of the season, from 1810 to 1852: where the world is, what already
// began, what rules now and how long is left. Of what comes it only says when.
import { effect, OVER } from "./epoca.js";
import { lasting } from "./marcador.js";

const YEARS = [1810, 1820, 1830, 1840, 1852];
const TIMES = { 2: "el doble de", 3: "el triple de" };

/** What a chapter changes until the end of the season, besides its own turn. */
export function lasts(rule, chapter) {
  const day = rule(72, chapter),
    worth = rule(76, day);
  if (day === rule(80, 0, 1))
    return "La facción que va primera ocupa el lugar de Rosas: a los suyos la pulpería les da más, y al resto, menos.";
  // Only the chapter with which it begins.
  if (worth > 1 && rule(76, rule(72, chapter - 1)) === 1)
    return `Las ciudades históricas dan ${TIMES[worth] ?? `${worth} veces más`} puntos.`;
  return "";
}

/** `at` goes from 0 to 1 and is measured in days of the season, not in years:
 * so the same stretch is always the same wait. */
export function timeline({ day, begun, pace = 1, reign, rule }) {
  const season = rule(73),
    all = rule(71, season),
    open = Math.min(begun, all),
    at = (d) => Math.min(1, Math.max(0, d / season)),
    wait = (d) => lasting(Math.max(0, d - day) / pace);
  /** The day when a year begins. */
  const arrives = (year) => {
    let [a, b] = [0, season];
    for (let i = 0; i < 30; i++) {
      const half = (a + b) / 2;
      rule(70, half) < year * 12 ? (a = half) : (b = half);
    }
    return b;
  };
  const marks = [],
    now = [];
  for (let n = rule(71, 0) - 1; n < all; n++)
    marks.push({ at: at(rule(72, n)), open: n < open });
  if (reign !== OVER) {
    const own = effect(rule, open - 1);
    if (own) now.push({ text: own, left: wait(rule(72, open)) });
    for (let n = 0; n < open; n++) {
      const text = lasts(rule, n);
      if (text) now.push({ text, left: wait(season) });
    }
  }
  return {
    today: at(day),
    marks,
    years: YEARS.map((year, i) => ({
      year,
      at: i ? (i < YEARS.length - 1 ? at(arrives(year)) : 1) : 0,
    })),
    now,
    /** The next one and the last one, if there are any. */
    next: open < all ? wait(rule(72, open)) : "",
    rest: Math.max(0, all - open - 1),
    last: open < all ? wait(rule(72, all - 1)) : "",
    over: reign === OVER,
  };
}
