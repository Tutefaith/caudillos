// How the game is doing: who comes, who comes back, where people give up, how
// they arrive and how well it runs.
import {
  bars,
  between,
  calendar,
  columns,
  count,
  fmt,
  legend,
  played,
  safe,
  share,
  shift,
  since,
  stat,
  stretch,
  table,
  twin,
  versus,
  weekly,
  when,
} from "./graficos.js";

const PLACES = {
  "pueblo:0": "Pueblo · computadora",
  "pueblo:1": "Pueblo · celular",
  "batalla:0": "Batalla · computadora",
  "batalla:1": "Batalla · celular",
};
const LEVELS = ["Completos", "Livianos", "Mínimos"];

/** Of those whose day has already ended, how many were back that day. */
export function returned(cohorts, today, after) {
  let [n, back] = [0, 0];
  for (const c of cohorts)
    if (shift(c.day, after) < today) {
      n += c.n;
      back += c[`d${after}`];
    }
  return { n, back };
}

function cohorts(m) {
  const spans = [1, 3, 7],
    cell = (c, after) => {
      if (shift(c.day, after) >= m.today) return '<td class="soon">·</td>';
      const back = c[`d${after}`];
      return `<td style="--heat:${c.n ? Math.round((100 * back) / c.n) : 0}%"><b>${share(back, c.n)}</b> <small>${fmt(back)} de ${fmt(c.n)}</small></td>`;
    },
    sums = spans.map((after) => returned(m.cohorts, m.today, after)),
    rows = (list) =>
      list
        .map(
          (c) =>
            `<tr><th scope="row">${when(c.day)}</th><td>${fmt(c.n)}</td>${spans.map((a) => cell(c, a)).join("")}</tr>`,
        )
        .join(""),
    head = `<thead><tr><th scope="col">Llegaron el</th><th scope="col">Nuevos</th>${spans.map((n) => `<th scope="col">${n === 1 ? "Al otro día" : `A los ${n} días`}</th>`).join("")}</tr></thead>`;
  if (!m.cohorts.length)
    return `<h3>Quiénes vuelven</h3><p class="wait">Todavía no se registró nadie desde que se mide.</p>`;
  return `<h3>Quiénes vuelven</h3><div class="sheet heat"><table>${head}<tbody><tr class="all"><th scope="row">Todos</th><td>${fmt(m.cohorts.reduce((n, c) => n + c.n, 0))}</td>${sums
    .map(({ n, back }) =>
      n
        ? `<td><b>${share(back, n)}</b> <small>${fmt(back)} de ${fmt(n)}</small></td>`
        : '<td class="soon">faltan días</td>',
    )
    .join("")}</tr>${rows(m.cohorts.slice(0, 7))}</tbody></table>${
    m.cohorts.length > 7
      ? `<details data-fold="vuelven"><summary>Ver los días anteriores</summary><table>${head}<tbody>${rows(m.cohorts.slice(7))}</tbody></table></details>`
      : ""
  }</div><p class="note">Cuentas de los últimos 30 días, por el día en que se registraron: cuántas entraron justo ese día después. Un punto es un día que todavía no terminó.</p>`;
}

export function growthPage(m) {
  const { people: p } = m,
    first = p.since,
    days = calendar(stretch(m, first), m.today, m.days, {
      active: 0,
      fresh: 0,
      minutes: 0,
      played: 0,
      orders: 0,
      mobile: 0,
    }).map((d) => ({ ...d, old: d.active - d.fresh })),
    today = days.at(-1),
    week = days.slice(-7),
    sum = (key) => week.reduce((n, d) => n + d[key], 0),
    before = calendar(shift(m.today, -13), shift(m.today, -7), m.days, {
      fresh: 0,
    }).reduce((n, d) => n + d.fresh, 0);
  return `<h2>Cómo viene</h2>
    <div class="stats">
      ${stat("Jugaron hoy", fmt(p.day), first && first < m.today ? `ayer, el día entero: ${fmt(p.yesterday)}` : "primer día que se mide")}
      ${stat("En 7 días", fmt(p.week), weekly(p.week, p.weekBefore, m, first))}
      ${stat("En 30 días", fmt(p.month), versus(p.month, p.monthBefore, { first, from: m.start, today: m.today, before: "los 30 anteriores" }))}
      ${stat("Nuevos en 7 días", fmt(sum("fresh")), weekly(sum("fresh"), before, m, first))}
      ${stat("Tiempo por jugador", sum("active") ? played(Math.round(sum("minutes") / sum("active"))) : "–", "por día jugado, 7 días")}
    </div>
    <p class="note">Jugar es entrar con una cuenta. Los períodos incluyen hoy, que todavía no terminó. Hay ${count(p.accounts, "cuenta", "cuentas")} en total, ${fmt(p.today)} de hoy${p.apart ? `, sin contar ${count(p.apart, "tuya o de prueba", "tuyas o de prueba")}` : ""}.${first ? ` Se mide desde el ${when(first)}.` : ""}</p>
    <h3>Jugadores por día</h3>
    ${legend(["Ya tenían cuenta", "Llegaron ese día"])}
    ${columns(days, {
      series: ["old", "fresh"],
      first: first ?? "",
      tip: (d) =>
        `${count(d.active, "jugador", "jugadores")}, ${fmt(d.fresh)} de ese día\n${fmt(d.played)} dieron órdenes\n${fmt(d.mobile)} en celular\n${played(d.minutes)} entre todos`,
    })}
    ${twin(
      "dias",
      ["Día", "Jugadores", "Nuevos", "Dieron órdenes", "En celular", "Tiempo"],
      days
        .filter((d) => d.active)
        .reverse()
        .map((d) => [
          when(d.day),
          fmt(d.active),
          fmt(d.fresh),
          fmt(d.played),
          share(d.mobile, d.active),
          played(d.minutes),
        ]),
    )}
    ${today ? cohorts(m) : ""}`;
}

const STEPS = {
  cuenta: ["Crean la cuenta", ""],
  caudillo: ["Crean su caudillo", "no crean su caudillo"],
  pueblo: ["Fundan un pueblo", "no fundan un pueblo"],
  obra: ["Levantan una obra", "no levantan ninguna obra"],
  tropa: ["Entrenan tropa", "no entrenan tropa"],
  ataque: ["Atacan a alguien", "nunca atacan"],
};
/** Between which two steps most people stay. */
export function leak(steps) {
  let worst = null;
  for (let i = 1; i < steps.length; i++) {
    const lost = steps[i - 1].n - steps[i].n;
    if (lost > (worst?.lost ?? 0))
      worst = { lost, of: steps[i - 1].n, step: steps[i].step };
  }
  return worst;
}
function path(title, { back, steps }) {
  const all = steps[0].n,
    worst = leak(steps);
  if (!all)
    return `<section><h3>${title}</h3><p class="wait">Nadie se registró en estos días.</p></section>`;
  return `<section><h3>${title}</h3>
    <ol class="funnel">${steps
      .map((s, i) => {
        const lost = i ? steps[i - 1].n - s.n : 0;
        return `<li${worst?.step === s.step ? ' class="worst"' : ""}><span>${STEPS[s.step][0]}</span><b>${fmt(s.n)} <small>${share(s.n, all)}</small></b><i><em style="width:${(100 * s.n) / all}%"></em></i>${lost > 0 ? `<small>${count(lost, "se queda", "se quedan")} antes</small>` : ""}</li>`;
      })
      .join("")}</ol>
    <p>${worst ? `Donde más se pierde: <strong>${fmt(worst.lost)} de ${fmt(worst.of)}</strong> ${STEPS[worst.step][1]}.` : "No se quedó nadie en el camino."}</p>
    <p>${back.due ? `Volvieron otro día <strong>${fmt(back.n)} de ${fmt(back.due)}</strong> (${share(back.n, back.due)}).` : "Para saber quiénes vuelven falta que pase un día."}</p></section>`;
}
export function funnelPage(m) {
  const door = m.tallies.find((t) => t.what === "puerta"),
    { since: from } = m.world;
  return `<h2>Hasta dónde llegan los nuevos</h2>
    <div class="pair">${path("Los de los últimos 7 días", m.funnel.week)}${path("Los de los últimos 30 días", m.funnel.month)}</div>
    <p class="note">Cada paso cuenta cuentas distintas que lo dieron alguna vez.${from ? ` Lo hecho antes del ${when(from)} se dedujo de lo que quedaba en el mundo, así que puede faltar algún ataque viejo.` : ""} ${door ? `La página se abrió ${count(door.n, "vez", "veces")} sin sesión en los últimos 7 días: son visitas, no personas, y por eso no es el primer paso.` : ""}</p>`;
}

/** Which links bring people, and how many of those stay. */
export function originsPage(m) {
  const rows = m.origins ?? [],
    help =
      "Para armar uno, sumá <b>?de=</b> y un nombre al final de la dirección, como <b>caudillos.xyz/?de=x-video</b>. Lleva minúsculas, números y guiones, y empieza a contar solo.";
  if (!rows.some((r) => r.link))
    return `<h2>De dónde llegan</h2><p class="wait">Todavía no llegó nadie por un link con nombre.</p><p class="note">${help}</p>`;
  return `<h2>De dónde llegan</h2>${table(
    ["Link", "Llegaron", "Cuentas", "Siguen a la semana"],
    rows.map((r) => [
      r.link ? safe(r.link) : "Sin link",
      r.link ? fmt(r.came) : "–",
      fmt(r.joined) + (r.link && r.came ? ` · ${share(r.joined, r.came)}` : ""),
      r.due
        ? `${fmt(r.stayed)} de ${fmt(r.due)} · ${share(r.stayed, r.due)}`
        : r.joined
          ? "faltan días"
          : "–",
    ]),
  )}<p class="note">Llegaron: navegadores que abrieron el link sin tener la sesión abierta. Cuentas: se registraron. Siguen a la semana: jugaron siete días después de registrarse, o más tarde. ${help}</p>`;
}

/** What is behind each message. Every browser says the same thing in its own
 * words, and the first cause that fits is the one. */
const CAUSES = [
  [
    "La conexión se cortó",
    /no se pudo conectar|load failed|failed to fetch|networkerror|network (error|connection)|dynamically imported module|importing a module/i,
    true,
  ],
  [
    "De otra página o de una extensión",
    /^script error|resizeobserver|extension/i,
    true,
  ],
  ["El navegador no dejó arrancar las reglas", /webassembly|out of memory/i],
  [
    "Las reglas se cortaron",
    /unreachable|out of bounds|call stack|divide|integer overflow|indirect call/i,
  ],
  [
    "Faltaba un dato",
    /cannot (read|set) propert|is not an object|is (undefined|null|not a function|not iterable|not defined)|null is not|undefined is not/i,
  ],
  ["Una imagen no cargó", /imagebitmap|lámina|image|decode/i],
  ["La placa de video", /webgl|shader|texture/i],
];
export function causes(errors, traces = []) {
  const groups = new Map();
  for (const e of errors) {
    const [name, , outside = false] = CAUSES.find(([, sign]) =>
      sign.test(e.text),
    ) ?? ["Otros"];
    const g = groups.get(name) ?? {
      name,
      outside,
      n: 0,
      last: 0,
      texts: [],
      traces: [],
    };
    groups.set(name, g);
    g.n += e.n;
    g.last = Math.max(g.last, e.last);
    g.texts.push(e);
    g.traces.push(...traces.filter((t) => t.text === e.text));
  }
  return [...groups.values()].sort((a, b) => b.n - a.n);
}
function faultList(m) {
  const all = causes(m.errors, m.traces),
    write = (list) =>
      list
        .map(
          (g) =>
            `<details data-fold="error ${safe(g.name)}"><summary>${safe(g.name)} · <b>${fmt(g.n)}</b> <small>${since(m.now - g.last)}</small></summary>${table(
              ["Qué pasó", "Veces", "Última"],
              g.texts.map((e) => [
                safe(e.text),
                fmt(e.n),
                since(m.now - e.last),
              ]),
              "words",
            )}${
              g.traces.length
                ? table(
                    ["Dónde", "Veces"],
                    g.traces
                      .slice(0, 40)
                      .map((t) => [
                        `${safe([t.scene, t.spot].filter(Boolean).join(" · ") || "Sin lugar")}<br><small>${safe([t.version || "sin versión", t.browser].filter(Boolean).join(" · "))}</small>`,
                        fmt(t.n),
                      ]),
                    "words",
                  )
                : '<p class="note">Todavía sin lugar ni versión: se anotan desde el 29 dic.</p>'
            }</details>`,
        )
        .join(""),
    sum = (list) => list.reduce((n, g) => n + g.n, 0),
    ours = all.filter((g) => !g.outside),
    theirs = all.filter((g) => g.outside);
  return `${ours.length ? `<h4 class="causes">Del juego: ${fmt(sum(ours))}</h4>${write(ours)}` : ""}${
    theirs.length
      ? `<h4 class="causes">De la conexión o de afuera: ${fmt(sum(theirs))}</h4>${write(theirs)}`
      : ""
  }`;
}

export function healthPage(m) {
  const { faults } = m,
    first = m.people.since,
    shots = m.speed.reduce((n, s) => n + s.n, 0),
    pings = [...(m.pings ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    levels = m.graphics ?? [],
    seen = levels.reduce((n, g) => n + g.n, 0),
    phones = m.days
      .filter((d) => between(d.day, m.today) < 7)
      .reduce((a, d) => [a[0] + d.mobile, a[1] + d.active], [0, 0]);
  return `<h2>Cómo anda</h2>
    <div class="pair"><section>
    <h3>Errores, 7 días</h3>
    <p><b class="mid">${fmt(faults?.n)}</b> <small>${weekly(faults?.n ?? 0, faults?.prior ?? 0, m, first)}</small></p>
    ${faultList(m)}
    <h3>Cuánto tarda en responder el servidor</h3>
    ${
      pings.length
        ? `${bars(
            pings.map((p) => [
              when(p.name),
              p.ping,
              count(p.n, "muestra", "muestras"),
            ]),
            { written: (n) => `${fmt(n)} ms` },
          )}<p class="note">El valor del medio de cada día, medido en el navegador de los jugadores.</p>`
        : `<p class="wait">Las primeras muestras llegan a los cinco minutos de juego.</p>`
    }
    </section><section>
    <h3>Qué tan fluido va</h3>
    ${
      shots
        ? `${table(
            ["Dónde", "Cuadros por segundo", "En lo peor", "Van mal"],
            [...m.speed]
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((s) => [
                PLACES[s.name] ?? safe(s.name),
                `${fmt(s.fps)} de ${fmt(s.cap)}`,
                fmt(s.low),
                `${share(s.slow, s.n)} de ${fmt(s.n)}`,
              ]),
          )}<p class="note">Van mal las muestras que no llegan a cuatro quintos de los cuadros posibles.${m.machines.length ? ` Placas con más problemas: ${m.machines.map((g) => `${safe(g.name)} (${fmt(g.fps)} de ${fmt(g.cap)})`).join(", ")}.` : ""}</p>`
        : `<p class="wait">Las primeras muestras llegan a los cinco minutos de juego.</p>`
    }
    <h3>Gráficos que usan</h3>
    ${
      seen
        ? bars(
            LEVELS.map((name, i) => {
              const n = levels.find((g) => g.name === String(i))?.n ?? 0;
              return [name, n, share(n, seen)];
            }),
          ) + `<p class="note">En muestras de juego de los últimos 7 días.</p>`
        : `<p class="wait">Se cuenta desde esta versión del juego. Todavía no hay muestras.</p>`
    }
    <h3>En qué juegan</h3>
    <p>${phones[1] ? `<b class="mid">${share(phones[0], phones[1])}</b> en celular, el resto en computadora, sobre ${count(phones[1], "día jugado", "días jugados")} en la semana.` : "Todavía no hay visitas."}</p>
    </section></div>`;
}
