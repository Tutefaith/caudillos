// The worlds one can play in. The server says which there are, how fast they go
// and since when people may enter; this browser remembers the last one it was
// in. Each world has its own towns, faction, chat and moment of history.
import { shield } from "./caudillo.js";
import { dateOf } from "./cronica.js";
import { civs } from "./game.js";

const KEY = "caudillos-mundo";
/** The one that whoever does not say which means. */
export const MAIN = "uno";

export const isOpen = ({ opens }, now = Date.now()) =>
  opens !== null && opens <= now;
/** The world to go to, or nothing if somebody still has to choose. */
export function chosen(worlds, kept, now) {
  const open = worlds.filter((w) => isOpen(w, now));
  return open.length > 1
    ? (open.find((w) => w.id === kept) ?? null)
    : (open[0] ?? null);
}
export function kept() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
export function keep(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
}
/** Where a world keeps its own things. The first one uses the names from when
 * there was no other. */
export const shelf = (id, store = () => localStorage) => {
  const name = (key) => (id === MAIN ? key : `${key}-${id}`);
  return {
    getItem: (key) => store().getItem(name(key)),
    setItem: (key, value) => store().setItem(name(key), value),
  };
};

const FAST = ["", "Velocidad normal", "El doble de rápido"];
const speed = (haste) => FAST[haste] ?? `${haste} veces más rápido`;
const fmt = (n) => n.toLocaleString("es-AR");
const many = (n, one, more) => `${fmt(n)} ${n === 1 ? one : more}`;
/** "sábado 3 de enero, 21:00", in the time of whoever reads it. */
export const opening = (at) =>
  new Date(at).toLocaleString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

/** One world to choose. `sign` is how it goes, if it is open and answered. */
export function door(world, { sign, rule, emblem, here, now }) {
  const { haste, id, name, opens } = world,
    // The days people live, which in a fast world are fewer than its season.
    lasts = Math.round(rule(73) / haste);
  const open = isOpen(world, now) || !!sign;
  const lines = open
    ? sign
      ? [
          `Día ${Math.min(lasts, Math.floor(sign.day / haste) + 1)} de ${lasts}. Van por ${dateOf(rule(70, sign.day))}.`,
          `${many(sign.people, "caudillo", "caudillos")}, ${fmt(sign.online)} en línea.`,
        ]
      : ["No responde. Probá de nuevo en un rato."]
    : [
        opens === null ? "Abre pronto." : `Abre el ${opening(opens)}.`,
        `Dura ${lasts} días.`,
      ];
  const mine = sign && sign.mine !== null && sign.mine !== undefined;
  return `<li${here ? ' aria-current="true"' : ""}>
    <div><h3>${name}</h3><small>${speed(haste)}</small></div>
    <p>${lines.join("<br>")}</p>
    ${mine ? `<p class="mine">${shield(sign.mine, emblem)}${civs[sign.mine][0]}</p>` : ""}
    ${sign ? `<button data-world="${id}"${mine || here ? ' class="primary"' : ""}>${here ? "Seguir acá" : "Entrar"}</button>` : ""}
  </li>`;
}
export const doors = (worlds, signs, rest) =>
  `<p>Cada mundo tiene sus pueblos, su historia y su charla. Tu cuenta y tu caudillo sirven en todos, y en cada uno podés elegir otra facción.</p>
  <ul class="doors">${worlds
    .map((w) =>
      door(w, {
        ...rest,
        here: w.id === rest.here,
        sign: signs.find((s) => s.id === w.id),
      }),
    )
    .join("")}</ul>`;
