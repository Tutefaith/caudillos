// Which way whoever is on the road goes, told the same everywhere: in the list
// of the town, in the panels of the map and in the posta. Never only with a
// colour: each way has its own drawing and its own word. It only sorts what the
// board already knows.
import { ArrowDownLeft, ArrowUpRight, Clock, Swords, Undo2 } from "lucide";
import { CARTS } from "./encuentro.js";
import { homebound } from "./reservas.js";

/** The drawing, the word of one and the title of all of them. */
const WAYS = {
  ataca: [Swords, "Viene a atacar", "Vienen a atacar"],
  llega: [ArrowDownLeft, "Llega", "Llegan"],
  vuelve: [Undo2, "Vuelve", "Vuelven"],
  va: [ArrowUpRight, "Va", "Van"],
  espera: [Clock, "Descansa"],
};
const FACES = ["lancero", "fusilero", "jinete", "carreta", "canon"];

/** The way of one of one's own. What goes to the town on screen arrives, like
 * what comes from outside, though for the town that it left it goes. */
export function wayOf(m, towns, here) {
  if (m.kind === "vuelta" || homebound(m, towns)) return "vuelve";
  const to = towns.find((t) => t.x === m.x && t.y === m.y);
  return to && (to.id === here?.id || !towns.some((t) => t.id === m.origin))
    ? "llega"
    : "va";
}
/** What they look like: carts as on the map, and of soldiers the most common. */
export function faceOf({ hero, kind, troops = [] }) {
  const most = Math.max(...troops, 0);
  if (CARTS.has(kind) || (!most && !hero)) return "carreta";
  return most ? FACES[troops.indexOf(most)] : "jinete";
}
/** The mark at the start of a row. Whoever does not see it hears the word. */
export const marks = (icon) => (way) => {
  const [drawing, word] = WAYS[way];
  return `<i class="way ${way}" title="${word}">${icon(drawing, 20)}<b class="unseen">${word}: </b></i>`;
};
/** The rows of the list, each with its way, together with those that go the
 * same way. Within each one, the first to arrive goes first. */
export const sorted = (rows) =>
  Object.keys(WAYS)
    .map((way) => [
      way,
      rows.filter((r) => r.way === way).sort((a, b) => a.at - b.at),
    ])
    .filter(([, all]) => all.length)
    .map(
      ([way, all]) =>
        `<h4>${WAYS[way][2]} <small>${all.length}</small></h4>${all.map((r) => r.html).join("")}`,
    )
    .join("");
