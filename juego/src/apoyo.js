// Asking the friends of a group for goods, and sending them. The chat only
// carries the key of each request: what is missing is told by the world.
import { inbound } from "./reservas.js";

const HOUR = 3_600_000;
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** A number written by hand, or 0 if it is not one. */
export const readNumber = (text) => {
  const n = Number(String(text).replace(/[\s.]/g, ""));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
};
/** How long a request stays open, without the seconds that would redraw it. */
export const remaining = (until, now) => {
  const hours = Math.floor((until - now) / HOUR);
  return hours < 1
    ? "Cierra en menos de una hora"
    : `Cierra en ${hours} ${hours === 1 ? "hora" : "horas"}`;
};
/** What fits in a store, besides what is on its way there. */
export const space = (cap, stock, loads) =>
  stock.map((v, r) =>
    Math.max(0, Math.floor(cap - v - sum(loads.map((m) => m.loot[r])))),
  );
/** What stops somebody from asking, or nothing. */
export function asking({ n, room, left, fmt }) {
  if (!n) return "Poné cuánto necesitás.";
  if (n > left)
    return left
      ? `Por hoy podés pedir hasta ${fmt(left)} más.`
      : "Por hoy ya pediste todo lo que se puede. Probá mañana.";
  if (n > room) return `En el galpón entran ${fmt(room)} más.`;
  return "";
}
/** What stops somebody from sending, or nothing. */
export function sending({ n, lacks, has, carts, fmt }) {
  if (!n) return "Poné cuánto mandar.";
  if (n > lacks) return `Falta menos: ${fmt(lacks)}.`;
  if (n > has) return `Tenés ${fmt(has)}.`;
  if (n > carts)
    return carts < 1
      ? "Todas tus carretas están ocupadas."
      : `En las carretas libres entran ${fmt(carts)}.`;
  return "";
}

/** The cards and the two forms. They know the world through what they are given. */
export function support({
  cap,
  carts,
  fmt,
  goods,
  hoard,
  look,
  market,
  now,
  safe,
  send,
  span,
  state,
  tile,
  travel,
  wares,
}) {
  let wanted = [], // keys of the requests in front
    known = new Map(),
    looked = new Set(), // those the world was already asked about
    chosen = {};
  const thing = (r) => wares[r].toLowerCase();
  const towns = () => state().towns;
  const plea = () => {
    const list = towns();
    return {
      town: list.find((t) => t.id === chosen.town) ?? list[0],
      what: chosen.what ?? 0,
    };
  };
  const helper = (card) => {
    const able = towns().filter(market);
    // The one that can send the most, unless another was chosen.
    const most = (t) => Math.min(hoard(t)[card.what], carts(t));
    const town =
      able.find((t) => t.id === chosen.from) ??
      [...able].sort((a, b) => most(b) - most(a))[0];
    return { able, town };
  };
  const facts = (card, t) => ({
    lacks: card.asked - card.sent,
    has: Math.floor(hoard(t)[card.what]),
    carts: Math.floor(carts(t)),
    fmt,
  });
  const free = (t) =>
    space(
      cap(t),
      hoard(t),
      inbound(state().marches, state().incoming ?? [], t),
    );
  const options = (list, on) =>
    list
      .map(
        ([id, name]) =>
          `<option value="${id}"${id === on ? " selected" : ""}>${safe(name)}</option>`,
      )
      .join("");
  const load = (what, n) => `${fmt(n)} de ${thing(what)}`;

  return {
    /** What to ask the world about, while a card is in front. */
    get wanted() {
      return wanted;
    },
    want(keys) {
      wanted = keys.slice(-30);
      if (wanted.some((k) => !looked.has(k))) look();
    },
    /** Keeps what the world said about those it was asked for. */
    learn(cards, asked = []) {
      if (!cards) return;
      for (const key of asked) {
        looked.add(key);
        known.delete(key);
      }
      for (const card of cards) known.set(card.id, card);
    },
    forget() {
      wanted = [];
      known = new Map();
      looked = new Set();
      chosen = {};
    },
    card(key) {
      const c = known.get(key);
      if (!c)
        return `<div class="aid"><small>${looked.has(key) ? "Este pedido ya no está." : "Buscando el pedido…"}</small></div>`;
      const done = c.sent >= c.asked;
      const status = done
        ? "Completo"
        : c.open
          ? remaining(c.until, now())
          : "Cerrado";
      return `<div class="aid${c.open ? "" : " over"}">${tile(goods[c.what])}<div><b>${fmt(c.sent)} de ${load(c.what, c.asked)}</b><i style="--va:${Math.min(1, c.sent / c.asked)}"></i><small>${c.open ? `${safe(c.place)} (${c.x}, ${c.y}). ` : ""}${status}.</small>${c.gave.length ? `<small>Mandaron: ${c.gave.map((g) => `${safe(g.user)} ${fmt(g.n)}`).join(", ")}.</small>` : ""}</div>${
        !c.open
          ? ""
          : c.mine
            ? `<button data-close="${c.id}">Cerrar</button>`
            : `<button class="yes" data-give="${c.id}">Mandar</button>`
      }</div>`;
    },
    /** The page to ask for something. `friends` are those who will read it. */
    ask(friends) {
      const { left, most, open } = state().apoyo ?? {};
      if (most === undefined) return "";
      const { town: t, what } = plea();
      const busy = open.some((o) => o.town === t.id);
      return `${
        friends
          ? busy
            ? ""
            : `<form data-do="pedir" class="plea"><label><span>Para</span><select name="town">${options(
                towns().map((o) => [o.id, o.name]),
                t.id,
              )}</select></label><label><span>Qué</span><select name="what">${options(
                wares.map((name, r) => [r, name]),
                what,
              )}</select></label><label><span>Cuánto</span><input name="n" inputmode="numeric" maxlength="7" autocomplete="off" enterkeyhint="done"></label><p class="why">En el galpón entran ${fmt(free(t)[what])} más. Por hoy podés pedir hasta ${fmt(left)}.</p><button>Pedir</button></form>`
          : `<p class="empty">En este grupo no hay nadie más de tu facción. Los pedidos son entre caudillos de la misma facción.</p>`
      }${
        busy && friends
          ? `<form class="plea"><label><span>Para</span><select name="town">${options(
              towns().map((o) => [o.id, o.name]),
              t.id,
            )}</select></label><p class="why">${safe(t.name)} ya tiene un pedido abierto. Cerralo para hacer otro.</p></form>`
          : ""
      }${
        open.length
          ? `<h3>Tus pedidos abiertos</h3>${open
              .map(
                (o) =>
                  `<p class="muted"><span>${load(o.what, o.asked)} para ${safe(o.place)}<small>Mandaron ${fmt(o.sent)}. ${remaining(o.until, now())}.</small></span>${friends ? `<button data-tell="${o.id}">Mostrar acá</button>` : ""}<button data-close="${o.id}">Cerrar</button></p>`,
              )
              .join("")}`
          : ""
      }${
        friends
          ? `<p class="empty">El pedido dice qué te falta, en qué pueblo y dónde queda. Lo leen solo los de tu facción que están en este grupo, y no muestra nada más del mapa. Entre todos te pueden mandar hasta ${fmt(most)} por día.</p>`
          : ""
      }`;
    },
    /** The page to answer a request. */
    give(key) {
      const c = known.get(key);
      if (!c?.open) return `<p class="empty">Este pedido ya no está.</p>`;
      if (state().shield > now())
        return `<p class="empty">Mientras dura tu protección de principiante podés pedir ayuda, pero no mandarla.</p>`;
      const { able, town: t } = helper(c);
      if (!t)
        return `<p class="empty">Para mandar carretas necesitás un mercado.</p>`;
      const f = facts(c, t),
        n = Math.max(0, Math.min(f.lacks, f.has, f.carts));
      return `<p>${safe(c.user)} pide ${thing(c.what)} para ${safe(c.place)}. ${f.lacks === 1 ? "Falta" : "Faltan"} ${fmt(f.lacks)}.</p>
        <form data-do="mandar" class="plea"><label><span>Desde</span><select name="from">${options(
          able.map((o) => [o.id, o.name]),
          t.id,
        )}</select></label><label><span>Cuánto</span><input name="n" inputmode="numeric" maxlength="7" autocomplete="off" enterkeyhint="done" value="${n || ""}"></label><p class="why">Tenés ${fmt(f.has)} y en las carretas libres entran ${fmt(f.carts)}. Tardan ${span(travel([0], c.x, c.y, false, t))}.</p><button>Mandar</button></form>
        <p class="empty">Es un regalo: no vuelve. Si en el camino cobran peaje, una parte queda ahí.</p>`;
    },
    /** Something was chosen in a form. */
    choose({ name, value }) {
      if (["town", "what", "from"].includes(name)) chosen[name] = Number(value);
    },
    /** Asks for what the form says. Gives back what to say in the group. */
    async plead(text) {
      const { town: t, what } = plea(),
        n = readNumber(text);
      const stop = asking({
        n,
        room: free(t)[what],
        left: state().apoyo.left,
        fmt,
      });
      if (stop) return { stop };
      if (!(await send({ op: "pedir", town: t.id, what, n }))) return {};
      return this.words(state().apoyo.open.find((o) => o.town === t.id)?.id);
    },
    words(key) {
      const o = state().apoyo.open.find((r) => r.id === key);
      return o
        ? {
            aid: o.id,
            text: `Necesito ${load(o.what, o.asked)} en ${o.place}.`,
          }
        : {};
    },
    async help(key, text) {
      const c = known.get(key),
        n = readNumber(text);
      if (!c?.open) return { stop: "Este pedido ya no está." };
      const { town: t } = helper(c);
      const stop = sending({ n, ...facts(c, t) });
      if (stop) return { stop };
      return {
        done: await send({ op: "apoyar", town: t.id, pedido: key, n }),
      };
    },
    close: (key) => send({ op: "desistir", pedido: key }),
  };
}
