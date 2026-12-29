// The mines and quarries of a town, which end some day: how long is left, what a
// better one changes and what to do later. How long each vein lasts is decided by
// reglas/vetas.blood, and the server tells when it ends as things are now.
import { workOf } from "./plano.js";

const GOLD = 2,
  STONE = 3;
const DAY = 86_400_000;
const MOST = 10;
/** Each work that ends, by its number. */
const NAMES = { 3: "mina", 4: "cantera" };
export const ends = (kind) => kind === GOLD || kind === STONE;
/** Whether the vein of a place has nothing left. */
export const isOver = (t, n) => t.minas?.[n] === 0;
/** Levels of a town, without those that are over an empty vein. */
export const manned = (t, levels = t.levels) =>
  t.minas ? levels.map((l, n) => (isOver(t, n) ? 0 : l)) : levels;
/** The same to choose what to build next: nothing more fits in those. */
export const pending = (t) =>
  t.minas ? t.levels.map((l, n) => (isOver(t, n) ? MOST + 1 : l)) : t.levels;

/** Real days of the vein of a place, and the part of it that is still there. */
export function life(rule, t, n, now, pace = 1) {
  const all = rule(397, t.x, t.y, n) / rule(398, t.levels[n]) / pace,
    left = Math.max(0, (t.minas?.[n] ?? 0) - now) / DAY;
  return { left, part: Math.min(1, left / all) };
}
/** What a better mine changes: until when it lasts once the work is done, in
 * real days, and how much more comes out of it in all. `gives` tells what each
 * level gives in an hour, and `days` what the work takes. */
export function better(rule, t, n, { days, gives, now, pace = 1 }) {
  const level = t.levels[n],
    { left } = life(rule, t, n, now, pace);
  if (left <= days) return { late: true };
  const rest = ((left - days) * rule(398, level)) / rule(398, level + 1),
    hours = 24 * pace;
  return {
    before: left,
    after: days + rest,
    more:
      hours * (gives(level) * days + gives(level + 1) * rest) -
      hours * gives(level) * left,
  };
}

export function mines(on) {
  const { clockTag, fmt, now, pace, rule, safe, tile } = on;
  const days = (n) =>
    n < 1.5 ? "menos de dos días" : `unos ${Math.round(n)} días`;
  /** What each level gives, and how long what is left would last with it. */
  function levels(t, n, left, gives) {
    const now = t.levels[n],
      from = Math.max(1, now),
      spends = (l) => rule()(398, l) / rule()(398, from);
    const rows = Array.from({ length: MOST - from + 1 }, (_, i) => from + i);
    return `<details class="tuck" data-fold="veta" ${on.open() ? "open" : ""}><summary>Qué da cada nivel</summary><p>Con más nivel se acaba un poco antes, pero en total sale mucho más. Con los peones completos:</p>${rows
      .map(
        (l) =>
          `<div class="step"><span>Nivel ${l}${l === now ? " (hoy)" : ""}<small>${days(left / spends(l))}</small></span><b>${fmt(gives(l))} por hora</b></div>`,
      )
      .join("")}</details>`;
  }
  /** Ways to get gold and stone when the ground has no more. */
  const instead = (t) =>
    `<p>De ahora en más, ese recurso sale del comercio: lo que te sobra lo cambiás en tu mercado, o lo vendés a otros caudillos y a las ciudades. También podés mandar gente a una veta del mapa.</p>
    <button class="go" data-site="${on.market}">${t.levels[on.market] ? "Ir al mercado" : "Hacer un mercado"}</button><p><button class="quiet" data-tab="mapa">Buscar una veta en el mapa</button></p>`;
  return {
    /** In the panel of a place. `gives` tells what each level gives in an hour. */
    panel(t, n, kind, gives) {
      if (!ends(kind)) return "";
      const level = t.levels[n];
      if (!level) {
        const all = rule()(397, t.x, t.y, n) / pace();
        return `<p>Esta veta da para ${days(all)} de trabajo. Con más nivel sale mucho más por hora, y se acaba un poco antes.</p>${levels(t, n, all, gives)}`;
      }
      if (isOver(t, n))
        return `<div class="step"><span>Veta</span><b>Agotada</b></div><p>Ya no da nada, y sus peones quedaron libres para otras obras.</p>${instead(t)}`;
      const { left, part } = life(rule(), t, n, now(), pace());
      return `<div class="step"><span>Queda en la veta<small>Se agota en ${clockTag(t.minas[n])}</small></span><b>${Math.max(1, Math.round(part * 100))} %</b></div>
        ${part <= 0.25 || left <= 3 ? `<p class="why">Queda poco. Después no da más nada: conviene tener un buen mercado y qué vender.</p>` : ""}${levels(t, n, left, gives)}`;
    },
    /** Before making it better. `price` is what it costs in all. */
    step(t, n, kind, { days: work, gives, price }) {
      if (!ends(kind) || !t.levels[n]) return "";
      const it = better(rule(), t, n, {
        days: work,
        gives,
        now: now(),
        pace: pace(),
      });
      if (it.late)
        return '<p class="why">La veta se agota antes de terminar la obra.</p>';
      const more = Math.round(it.more / 100) * 100,
        worth = it.more > price;
      return `<p${worth ? "" : ' class="why"'}>Saca más por hora y la gasta antes: duraría ${days(it.after)} en vez de ${Math.round(it.before)}. ${
        more > 0 ? `En total salen ${fmt(more)} más` : "En total no sale más"
      }${worth ? "" : ", menos de lo que cuesta la obra"}.</p>`;
    },
    /** Whether it can still be made better. */
    late: (t, n, work) =>
      t.levels[n] > 0 && life(rule(), t, n, now(), pace()).left <= work,
    /** What the ground of a free place promises. */
    prospect(x, y) {
      const here = rule()(397, x, y, -1) / pace();
      return `<p>Las minas y canteras se agotan. Las de esta tierra dan para ${days(here)} de trabajo${here * pace() > 100 ? ", de las que más duran" : ". En la sierra duran el doble"}.</p>`;
    },
    headline(r) {
      if (r.kind !== "mina") return undefined;
      const many = r.places?.length > 1,
        what = many
          ? r.works.every((w) => w === r.works[0])
            ? `${NAMES[r.works[0]]}s`
            : "minas y canteras"
          : r.works && NAMES[r.works[0]],
        where = safe(r.place ?? "");
      if (!r.stage) return "Las minas y las canteras se agotan";
      if (r.stage === 3)
        return many
          ? `Se agotaron ${r.places.length} ${what} de ${where}`
          : `Se agotó una ${what} de ${where}`;
      return many
        ? `Queda poco en ${r.places.length} ${what} de ${where}`
        : `Queda poco en una ${what} de ${where}`;
    },
    detail(r, towns) {
      if (r.kind !== "mina") return undefined;
      const line = (t, n) =>
        `<div class="line">${tile(workOf(n, t.land) === 3 ? "veta" : "cantera")}<span>${safe(t.name)}: ${NAMES[workOf(n, t.land)]} de nivel ${t.levels[n]}</span>${isOver(t, n) ? "<b>Agotada</b>" : clockTag(t.minas[n])}</div>`;
      if (!r.stage)
        return `<p>Cada mina y cada cantera tiene una veta, y cuando se acaba no da más nada. Las tuyas están enteras: empezaron a contar con este aviso. En la sierra duran el doble que en la pampa. La madera, los campos y el ganado no se agotan.</p>
          ${towns.flatMap((t) => Object.keys(t.minas ?? {}).map((n) => line(t, Number(n)))).join("")}
          <p>Después, el oro y la piedra salen del comercio o de las vetas del mapa. Te avisamos cuando quede un cuarto, y otra vez cuando falten pocos días.</p>`;
      const t = towns.find(({ id }) => id === r.town);
      const list = t ? r.places.map((n) => line(t, n)).join("") : "";
      return r.stage === 3
        ? `${list}<p>Sus peones quedaron libres. El oro y la piedra que te falten salen del comercio: cambiá lo que te sobra en el mercado, vendé a otros caudillos y a las ciudades, o mandá gente a una veta del mapa.</p>`
        : `${list}<p>Todavía hay tiempo. Subí el mercado para cambiar mejor, pensá en negocios que dejen oro y guardá piedra para lo que quieras levantar.</p>`;
    },
  };
}
