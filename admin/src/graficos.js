// Figures, dates and the few kinds of chart of the panel. Every chart says its
// values with the mouse or the finger, and has them in writing too.
export { civs, safe } from "../../juego/src/game.js";

const whole = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }),
  tenth = new Intl.NumberFormat("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }),
  short = new Intl.NumberFormat("es-AR", {
    notation: "compact",
    maximumSignificantDigits: 3,
  });
export const fmt = (n) => whole.format(n ?? 0);
export const fine = (n) => tenth.format(n ?? 0);
export const brief = (n) =>
  Math.abs(n) < 10_000 ? fmt(n) : short.format(n).replace(/\s/g, " ");
export const share = (a, b) => (b ? Math.round((100 * a) / b) + " %" : "–");
export const count = (n, one, many) => `${fmt(n)} ${n === 1 ? one : many}`;

const DAY = 86_400_000,
  HERE = "America/Argentina/Buenos_Aires";
export const shift = (day, n) =>
  new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);
export const between = (from, to) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const when = (day) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const clock = (at) =>
  new Date(at).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: HERE,
  });
export const lapse = (ms) => {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${Math.max(1, min)} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h`;
  return count(Math.floor(min / 1440), "día", "días");
};
export const since = (ms) => (ms < 180_000 ? "ahora" : "hace " + lapse(ms));
/** Time played, from minutes. */
export const played = (min) =>
  min < 60
    ? `${fmt(min)} min`
    : `${fmt(Math.floor(min / 60))} h${min % 60 && min < 6000 ? ` ${min % 60} min` : ""}`;

/** Every day from one date to another, also those when nobody came. */
export function calendar(from, to, rows, blank = {}) {
  const known = new Map(rows.map((r) => [r.day, r])),
    list = [];
  for (let day = from; day <= to; day = shift(day, 1))
    list.push({ ...blank, ...known.get(day), day });
  return list;
}
/** A round top for the scale, never below four. */
export function ceiling(most) {
  if (most <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(most));
  return [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10]
    .map((k) => k * unit)
    .find((v) => v >= most);
}

/**
 * A figure next to the one of the period before, which began on `from`. It
 * only says something if everything was already being counted by then.
 */
export function versus(n, prior, { first, from, today, before }) {
  if (!first || first > from)
    return `se podrá comparar desde el ${when(shift(today, between(from, first || today)))}`;
  const diff = n - prior;
  if (!diff) return `igual que ${before}`;
  // A percentage of a handful of people says nothing.
  const step = prior >= 20 ? share(Math.abs(diff), prior) : fmt(Math.abs(diff));
  return `<strong>${diff > 0 ? "+" : "−"}${step}</strong> contra ${fmt(prior)} en ${before}`;
}
/** The week that ends today against the one before. */
export const weekly = (n, prior, m, first) =>
  versus(n, prior, {
    first,
    from: shift(m.today, -13),
    today: m.today,
    before: "los 7 días anteriores",
  });

export const stat = (label, value, note = "") =>
  `<div><small>${label}</small><b>${value}</b><span>${note}</span></div>`;
export const table = (heads, rows, kind = "") =>
  `<div class="sheet ${kind}"><table><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
/** What is behind a chart, in writing. The name keeps it open on refreshes. */
export const twin = (name, heads, rows) =>
  `<details data-fold="${name}"><summary>Ver como tabla</summary>${table(heads, rows)}</details>`;

/** Lying bars: name, value, note and what the value says if not itself. */
export function bars(rows, { most, written = fmt } = {}) {
  const top = most ?? Math.max(1, ...rows.map(([, n]) => n));
  return `<div class="bars">${rows
    .map(
      ([name, n, note = "", color = ""]) =>
        `<span>${name}</span><i>${n > 0 ? `<em style="width:${(100 * n) / top}%${color ? `;background:${color}` : ""}"></em>` : ""}</i><b>${written(n)}${note ? ` <small>${note}</small>` : ""}</b>`,
    )
    .join("")}</div>`;
}
export const legend = (names) =>
  `<span class="keys">${names.map((name, i) => `<span class="key"><i class="s${i}"></i>${name}</span>`).join("")}</span>`;

/**
 * Standing columns, one for each day, with one part for each series.
 * Days before `first` were not counted, which is not the same as nobody.
 */
export function columns(days, { series, tip, first = "", written = fmt }) {
  const total = (d) => series.reduce((n, key) => n + (d[key] ?? 0), 0),
    top = ceiling(Math.max(0, ...days.map(total)));
  return `<div class="plot"><u>${written(top)}</u><u>${written(top / 2)}</u><u>0</u>${days
    .map((d) =>
      d.day < first
        ? `<div class="blank" data-tip="${when(d.day)}\ntodavía no se contaba"></div>`
        : `<div data-tip="${when(d.day)}\n${tip(d)}">${series
            .map((key, i) =>
              d[key]
                ? `<i class="s${i}" style="height:${(100 * d[key]) / top}%"></i>`
                : "",
            )
            .reverse()
            .join("")}</div>`,
    )
    .join("")}</div>
    <div class="dates"><span>${when(days[0].day)}</span><span>${when(days[Math.floor(days.length / 2)].day)}</span><span>hoy</span></div>`;
}
/** From which day to draw: a month, or two weeks while there is no more. */
export const stretch = (m, first) => {
  const least = shift(m.today, -13);
  return !first || first > least ? least : first > m.month ? first : m.month;
};
