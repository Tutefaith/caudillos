// Who is in the game right now, on top of everything else.
import {
  ceiling,
  civs,
  clock,
  count,
  fmt,
  lapse,
  safe,
  table,
} from "./graficos.js";

const PLACES = {
    batalla: "En una batalla",
    charla: "En la charla",
    mapa: "Mirando el mapa",
    partes: "Leyendo los partes",
    pueblo: "En su pueblo",
  },
  SLOT = 300_000,
  SLOTS = 288;
const place = (p) =>
  PLACES[p.where] ??
  (p.faction < 0 ? "Todavía sin caudillo" : "Entrando o en práctica");

/** How many there were every five minutes, since there is a count. */
export function curve(crowd, now, first) {
  const known = new Map(crowd.map((c) => [c.at, c])),
    last = Math.floor(now / SLOT) * SLOT;
  return Array.from({ length: SLOTS }, (_, i) => {
    const at = last - (SLOTS - 1 - i) * SLOT;
    // Nobody counts while there is nobody.
    return at < first ? null : { at, n: 0, phones: 0, ...known.get(at) };
  });
}

function day(data) {
  const first = data.peak?.since ?? data.crowd[0]?.at;
  if (!first)
    return `<p class="wait">La curva del día empieza con la primera cuenta, a los pocos minutos de que entre alguien.</p>`;
  const list = curve(data.crowd, data.now, first),
    seen = list.filter(Boolean),
    top = ceiling(Math.max(0, ...seen.map((c) => c.n))),
    from = SLOTS - seen.length,
    y = (n) => 100 - (100 * n) / top,
    points = seen.map((c, i) => `${from + i + 0.5} ${y(c.n)}`),
    peak = data.peak && list.findIndex((c) => c?.at === data.peak.at),
    hours = [0, 72, 144, 216].map((i) => list.at(-1).at - (287 - i) * SLOT);
  return `<div class="curve"><div class="field"><u>${top}</u><u>${top / 2}</u><u>0</u>
      <svg viewBox="0 0 ${SLOTS} 100" preserveAspectRatio="none" role="img" aria-label="Jugadores en línea en las últimas 24 horas">
        <path class="area" d="M${from + 0.5} 100L${points.join("L")}L${SLOTS - 0.5} 100Z"/><path class="line" d="M${points.join("L")}"/>
        ${list.map((c, i) => (c ? `<rect x="${i}" y="0" width="1" height="100" data-tip="${clock(c.at)}\n${count(c.n, "jugador", "jugadores")}${c.phones ? `, ${fmt(c.phones)} en celular` : ""}"/>` : "")).join("")}
      </svg>
      ${peak >= 0 && data.peak ? `<b class="dot" style="left:${(100 * (peak + 0.5)) / SLOTS}%;top:${y(data.peak.n)}%"></b>` : ""}</div>
    <div class="dates">${hours.map((at) => `<span>${clock(at)}</span>`).join("")}<span>ahora</span></div>
    ${from ? `<p class="note">Se cuenta desde el ${new Date(first).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })} a las ${clock(first)}.</p>` : ""}
    <details data-fold="curva"><summary>Ver por hora</summary>${table(
      ["Hora", "Más jugadores a la vez"],
      hourly(seen),
    )}</details></div>`;
}
function hourly(seen) {
  const hours = new Map();
  for (const c of seen) {
    const hour = Math.floor(c.at / 3_600_000) * 3_600_000;
    hours.set(hour, Math.max(hours.get(hour) ?? 0, c.n));
  }
  return [...hours].reverse().map(([at, n]) => [clock(at), fmt(n)]);
}

const FEW = 12;
/** Those who are here, the ones who have been the longest first. */
function list(data) {
  const all = [...data.people].sort((a, b) => a.apart - b.apart),
    write = (people) =>
      `<ul class="people">${people.map((p) => guest(p, data.now)).join("")}</ul>`;
  if (!all.length) return "";
  return `${write(all.slice(0, FEW))}${all.length > FEW ? `<details data-fold="gente"><summary>Ver a los otros ${fmt(all.length - FEW)}</summary>${write(all.slice(FEW))}</details>` : ""}`;
}
function guest(p, now) {
  const stay = now - (p.began ?? now);
  return `<li${p.apart ? ' class="apart"' : ""}><i class="f${p.faction}"></i><div><button data-who="${safe(p.name)}">${safe(p.name)}</button><small>${p.faction < 0 ? "Sin facción" : civs[p.faction][0]}${p.apart ? " · no suma" : ""}</small></div><div><span>${place(p)}</span><small>${p.mobile ? "Celular" : "Computadora"}${p.began ? (stay < 180_000 ? " · recién llega" : ` · desde hace ${lapse(stay)}`) : ""}</small></div></li>`;
}

export function onlinePage(data) {
  const players = data.people.filter((p) => !p.apart),
    phones = players.filter((p) => p.mobile).length,
    out = data.people.length - players.length;
  // The count of every five minutes may have missed the very best one.
  const best = Math.max(data.peak?.n ?? 0, players.length),
    record = best > (data.peak?.n ?? 0) || !data.peak;
  return `<div class="now">
    <div class="big"><b>${fmt(players.length)}</b><h2>en línea ahora</h2>
      <p>${players.length ? `${fmt(phones)} en celular y ${fmt(players.length - phones)} en computadora. ` : ""}${best ? `Pico de hoy: <strong>${fmt(best)}</strong>${record ? ", ahora mismo" : ` a las ${clock(data.peak.at)}`}.` : "Hoy todavía no entró nadie."}</p>
      <p class="note">Son cuentas con el juego abierto y a la vista: su página dio señales en los últimos ${data.span} minutos. ${out ? `No suma ${count(out, "cuenta tuya o de prueba", "cuentas tuyas o de prueba")}, que en la lista ${out === 1 ? "va marcada" : "van marcadas"}.` : "Tu cuenta y las de prueba no suman."}</p></div>
    ${day(data)}
    </div>
    ${list(data)}`;
}
