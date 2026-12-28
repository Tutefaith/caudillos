// The score of the season: how many points each faction gathered with its cities,
// how long is left and who gave the most. The server counts and Blood says what
// each city is worth. It is only asked for when somebody opens it.
import { civs, safe } from "./game.js";

const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(n);
const few = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
const plural = (n, one, many) => `${few.format(n)} ${n === 1 ? one : many}`;
const TIMES = { 2: "el doble", 3: "el triple" };

/** How long some days are, in words and without seconds. */
export function lasting(days) {
  const hours = Math.floor(days * 24);
  if (hours < 1) return "menos de una hora";
  const [d, h] = [Math.floor(hours / 24), hours % 24];
  return [
    d && plural(d, "día", "días"),
    // Far away, the hours say nothing.
    h && d < 4 && plural(h, "hora", "horas"),
  ]
    .filter(Boolean)
    .join(" y ");
}
/** What the rules say about the season, in real days of this world. */
export function calendar({ day, pace = 1, rule }) {
  const end = rule(73),
    last = rule(72, rule(71, end) - 1),
    weights = [];
  for (let city = 1; rule(28, city); city++) weights.push(rule(28, city));
  return {
    caseros: (last - day) / pace,
    end: (end - day) / pace,
    final: (end - last) / pace,
    least: Math.min(...weights) * pace,
    most: Math.max(...weights) * pace,
    times: rule(76, last),
  };
}
/** Those with the same points share their place. */
export const places = (list) =>
  list.map((f) => 1 + list.filter((o) => o.points > f.points).length);

/** The whole panel. `mine` is the faction of whoever looks, `user` who they
 * are and `banner` draws the shield of a faction. */
export function scoreSheet(
  { caudillos, facciones },
  era,
  { banner, mine, user },
) {
  const c = calendar(era),
    pace = era.pace ?? 1,
    rank = places(facciones),
    times = TIMES[c.times] ?? `${c.times} veces más`;
  const left =
    c.end <= 0
      ? "<p class='left'><b>La temporada terminó.</b> El marcador ya no cambia.</p>"
      : `<dl class="left"><div><dt>${c.caseros > 0 ? "Caseros empieza en" : "Caseros"}</dt><dd>${c.caseros > 0 ? lasting(c.caseros) : "Ya empezó"}</dd></div><div><dt>La temporada termina en</dt><dd>${lasting(c.end)}</dd></div></dl>`;
  const rows = facciones
    .map(
      ({ cities, daily, faction, points }, n) =>
        `<tr${faction === mine ? ' class="mine"' : ""}><td>${rank[n]}</td><th scope="row"><span>${banner(faction)}<span>${civs[faction][0]}${faction === mine ? "<small>Tu facción</small>" : ""}</span></span></th><td><b>${fmt(points)}</b></td><td>${fmt(cities)}</td><td>${daily ? "+" + fmt(daily * pace) : "0"}</td></tr>`,
    )
    .join("");
  const best = caudillos
    .map(
      ({ faction, points, user: name }) =>
        `<li${name === user ? ' class="mine"' : ""}>${banner(faction)}<span>${safe(name)}<small>${civs[faction][0]}</small></span><b>${fmt(points)}</b></li>`,
    )
    .join("");
  return `${left}
    <table><thead><tr><th scope="col"><span class="unseen">Puesto</span></th><th scope="col">Facción</th><th scope="col">Puntos</th><th scope="col">Ciudades</th><th scope="col">Por día</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="how">Cada ciudad histórica le da a la facción que la gobierna de ${few.format(c.least)} a ${few.format(c.most)} puntos por día, según su importancia. ${c.final === 1 ? "El último día" : `Los últimos ${plural(c.final, "día", "días")}`}, desde Caseros, ${c.final === 1 ? "vale" : "valen"} ${times}.</p>
    <h2>Los que más puntos dieron</h2>
    ${best ? `<ol>${best}</ol>` : "<p>Todavía nadie sumó. Gobernar una ciudad histórica te pone en esta lista.</p>"}`;
}

/** `ask()` brings the score, and `era()` the moment of the world on screen. */
export function scoreboard({ ask, banner, era, me, modal }) {
  let asked = 0;
  return {
    async open() {
      const mine = ++asked;
      modal(
        "Marcador",
        "marcador",
        '<p role="status">Contando los puntos…</p>',
      );
      const sheet = document.querySelector("#dialog"),
        waiting = sheet.lastElementChild;
      let html;
      try {
        html = scoreSheet(await ask(), era(), { banner, ...me() });
      } catch (err) {
        html = `<p>${safe(err.message)}</p>`;
      }
      // Somebody closed it, or opened something else, while it was coming.
      if (mine === asked && waiting.isConnected && sheet.contains(waiting))
        waiting.outerHTML = html;
    },
  };
}
