// What somebody has in all their towns together, and which of them can send
// what another one is missing for a work.
const FOOD = 0,
  GOLD = 2;
/** Hours of what a town spends that stay in it when another one asks. */
const KEEP = 24;
/** Towns that are offered at once. */
const MOST = 3;
/** Marches that leave their load where they arrive. */
const LADEN = ["comercio", "vuelta"];
const sum = (list) => list.reduce((a, b) => a + b, 0);
const add = (a, b) => a.map((n, r) => n + (b?.[r] ?? 0));

/** Loads of one's own, or bought, that are on their way to a town. */
export const inbound = (marches, incoming, t) => [
  ...marches.filter(
    (m) => LADEN.includes(m.kind) && m.x === t.x && m.y === t.y && sum(m.loot),
  ),
  ...incoming.filter((m) => m.town === t.id && sum(m.loot ?? [])),
];
/** What is still missing to pay a price, with what is about to arrive. */
export const missing = (price, stock, loads) => {
  const have = loads.reduce((all, m) => add(all, m.loot), stock);
  return price.map((v, r) => Math.max(0, Math.ceil(v - have[r])));
};
/** What a town can part with: nobody is left without bread or pay for a day. */
export const spare = (stock, rates) =>
  stock.map((v, r) =>
    Math.max(
      0,
      Math.floor(
        v - (r === FOOD || r === GOLD ? Math.max(0, -rates[r]) * KEEP : 0),
      ),
    ),
  );
/** What a town would send of what is missing, in the carts it has free. */
export function load(lack, has, carts) {
  let left = Math.floor(carts);
  return lack.map((v, r) => {
    const n = Math.min(v, has[r], left);
    left -= n;
    return n;
  });
}
/** Who can help, whoever sends everything first and then the closest. */
export const rank = (helpers) =>
  helpers
    .filter((h) => sum(h.goods))
    .sort((a, b) => b.whole - a.whole || a.seconds - b.seconds);

/** The panels. They know the board through what they are given. */
export function stores({
  cap,
  carts,
  clockTag,
  crossed,
  fmt,
  goods,
  hoard,
  pace,
  safe,
  span,
  state,
  tile,
  travel,
  wares,
}) {
  const towns = () => state().towns;
  const loads = (t) => inbound(state().marches, state().incoming ?? [], t);
  const nothing = () => goods.map(() => 0);
  const signed = (n) => {
    const r = Math.round(n * pace());
    return `${r < 0 ? "−" : "+"}${fmt(Math.abs(r))}/h`;
  };
  /** Everything there is, what comes in and what is on the road. */
  const total = () => ({
    stock: towns().reduce((all, t) => add(all, hoard(t)), nothing()),
    rates: towns().reduce((all, t) => add(all, t.rates), nothing()),
    road: towns()
      .flatMap(loads)
      .reduce((all, m) => add(all, m.loot), nothing()),
  });

  /** Who could send what a price is missing. */
  function helpers(t, price) {
    const lack = missing(price, hoard(t), loads(t));
    return rank(
      towns()
        .filter((o) => o !== t)
        .map((o) => {
          const send = load(lack, spare(hoard(o), o.rates), carts(o));
          return {
            town: o,
            goods: send,
            whole: send.every((n, r) => n === lack[r]),
            // The way is only looked for if there is something to carry.
            seconds: sum(send) ? travel([0], t.x, t.y, false, o) : 0,
            gates: sum(send) ? crossed() : [],
          };
        }),
    ).slice(0, MOST);
  }
  const parcel = (load) =>
    `<div class="party">${load.map((n, r) => (n ? `<span>${tile(goods[r])}${fmt(n)}</span>` : "")).join("")}</div>`;
  /** Offers to bring from other towns what a work is missing. */
  function bring(t, price) {
    if (towns().length < 2 || price.some((v) => v > cap(t))) return "";
    const stock = hoard(t);
    if (!price.some((v, r) => v > stock[r])) return "";
    const coming = loads(t).filter((m) =>
        m.loot.some((n, r) => n && price[r] > stock[r]),
      ),
      lack = missing(price, stock, loads(t));
    const road = coming.length
      ? `<p>${sum(lack) ? "Ya viene una parte en camino" : "Lo que falta ya está en camino"}. Llega en ${clockTag(Math.max(...coming.map((m) => m.arrive)))}.</p>`
      : "";
    if (!sum(lack)) return `<section class="bring">${road}</section>`;
    const found = helpers(t, price);
    if (found.length)
      return `<section class="bring"><h3>Traer lo que falta</h3>${road}${found
        .map(
          ({
            town,
            goods: send,
            seconds,
            whole,
            gates,
          }) => `<div class="offer"><div><b>${safe(town.name)}</b>${parcel(send)}${whole ? "" : "<small>Es una parte.</small>"}${gates.map((g) => `<small>Pasa por ${safe(g.name)}, que cobra ${g.asks} %.</small>`).join("")}</div>
          <button class="go" data-bring="${town.id}" data-price="${price}" aria-label="Traer desde ${safe(town.name)}">Traer <small>${span(seconds)}</small></button></div>`,
        )
        .join("")}</section>`;
    // Somebody has it, but nobody to take it.
    const stuck = towns().find(
      (o) => o !== t && sum(load(lack, spare(hoard(o), o.rates), Infinity)),
    );
    const why =
      stuck &&
      (stuck.levels[9]
        ? `En ${safe(stuck.name)} hay de lo que falta, pero sus carretas están ocupadas.`
        : `En ${safe(stuck.name)} hay de lo que falta. Con un mercado allá, lo podrías traer.`);
    return road || why
      ? `<section class="bring">${road}${why ? `<p>${why}</p>` : ""}</section>`
      : "";
  }

  /** The sum of all the towns, next to how everything goes. */
  function brief() {
    if (towns().length < 2) return "";
    const { stock } = total();
    return `<section><h3>En tus ${towns().length} pueblos</h3><button class="summed" data-everything aria-label="Ver los recursos de cada pueblo">${stock.map((n, r) => `<span title="${wares[r]}">${tile(goods[r])}<b>${fmt(n)}</b></span>`).join("")}</button></section>`;
  }
  /** What there is of a good in each town. */
  function shared(r) {
    if (towns().length < 2) return "";
    const { stock, rates, road } = total();
    return `<section><h3>En tus ${towns().length} pueblos</h3>${towns()
      .map(
        (t) =>
          `<button class="line" data-visit="${t.id}"><span>${safe(t.name)}<small>${signed(t.rates[r])}, entran ${fmt(cap(t))}</small></span><b>${fmt(hoard(t)[r])}</b></button>`,
      )
      .join("")}
      <div class="step total"><span>En total<small>${signed(rates[r])}</small></span><b>${fmt(stock[r])}</b></div>
      ${road[r] ? `<div class="step"><span>Además, en camino</span><b>${fmt(road[r])}</b></div>` : ""}
      <button class="quiet" data-everything>Ver todos los recursos</button></section>`;
  }
  /** Every good in every town. */
  function everything() {
    const { stock, rates, road } = total();
    const cells = (list, gain, full = () => false) =>
      `<tr>${list.map((n, r) => `<td class="${full(n) ? "full" : ""}">${fmt(n)}${gain ? `<small class="${gain[r] * pace() < -0.5 ? "falling" : ""}">${signed(gain[r])}</small>` : ""}</td>`).join("")}</tr>`;
    const name = (text) =>
      `<tr><th colspan="${goods.length}" scope="rowgroup">${text}</th></tr>`;
    return `<header>${tile("galpon")}<div><h2>Tus recursos</h2><small>Lo que hay en tus ${towns().length} pueblos.</small></div></header>
      <table class="stores"><thead><tr>${goods.map((g, r) => `<th scope="col" title="${wares[r]}" aria-label="${wares[r]}">${tile(g)}</th>`).join("")}</tr></thead>
      <tbody class="all">${name("En total")}${cells(stock, rates)}</tbody>
      ${sum(road) ? `<tbody>${name("Además, en camino")}${cells(road)}</tbody>` : ""}
      ${towns()
        .map(
          (t) =>
            `<tbody>${name(`<button data-visit="${t.id}">${safe(t.name)}</button>`)}${cells(hoard(t), t.rates, (n) => n >= cap(t))}</tbody>`,
        )
        .join("")}</table>
      <p>En amarillo, lo que ya no entra en el galpón. Para mandar de un pueblo a otro, usá el mercado.</p>`;
  }
  return { bring, brief, everything, helpers, shared };
}
