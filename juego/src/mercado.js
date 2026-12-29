// Trading with other people: who is within reach, what fits in the carts and
// what is missing for a deal, in words.
import { wares } from "./game.js";
import { STORE, working } from "../../reglas/negocios.js";

const SHOP = 9;

export const OPENS = 3; // level of the market that starts making deals
export const KIN = -1; // an offer to nobody by name, only to one's own faction
export const CARTS = 0; // pace of the carts, for the rules
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(Math.floor(n));
const total = (goods) => goods.reduce((a, b) => a + b, 0);

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far a market can deal. Friends are reached from twice as far. */
export const reach = (rule, { levels, shops = [] }, friend) =>
  rule(49, levels[SHOP], friend ? 1 : 0) + working({ levels, shops }, STORE);
/** People a town can offer a deal to, the closest first. */
export function partners(rule, from, towns, faction) {
  return towns
    .map((t) => ({ ...t, far: distance(from, t) }))
    .filter((t) => t.far <= reach(rule, from, t.faction === faction))
    .sort((a, b) => a.far - b.far);
}
/** Those to choose from, friends apart: the closest and whoever is chosen. */
export function circles(near, faction, chosen, most = 60) {
  const some = near.filter((t, n) => n < most || t.id === chosen);
  return [
    some.filter((t) => t.faction === faction),
    some.filter((t) => t.faction !== faction),
  ];
}
/** Room left in the carts, also before the server says it. */
export const room = (rule, town, shop) =>
  town.carts ?? rule(21, town.levels[shop]);

/** What stops a load from leaving, or nothing. */
export function loading({ goods, has, carts, chosen = "elegiste" }) {
  const lack = goods.findIndex((v, r) => v > has[r]);
  if (lack >= 0)
    return `Tenés ${fmt(has[lack])} de ${wares[lack].toLowerCase()}.`;
  const load = total(goods);
  if (load > carts)
    return carts < 1
      ? "Todas tus carretas están en camino o en tratos."
      : `En las carretas libres entran ${fmt(carts)}, y ${chosen} ${fmt(load)}.`;
  return "";
}
/** What stops an offer from being made, or nothing. */
export function haggling({ give, given, ask, asked, has, carts, most }) {
  if (give === ask) return "Pedí algo distinto de lo que das.";
  if (!(given >= 1) || !(asked >= 1)) return "Poné cuánto das y cuánto pedís.";
  const load = wares.map((_, r) => (r === give ? given : 0));
  const stop = loading({ goods: load, has, carts });
  if (stop) return stop;
  if (asked > given * most)
    return `Podés pedir hasta el doble de lo que das: ${fmt(given * most)}.`;
  if (given > asked * most)
    return `Estás regalando. Pedí por lo menos ${fmt(Math.ceil(given / most))}.`;
  return "";
}
/** What stops somebody from taking an offer, or nothing. */
export function taking({ offer, has, carts, space }) {
  const goods = wares.map((_, r) => (r === offer.ask ? offer.asked : 0));
  const stop = loading({ goods, has, carts, chosen: "este trato pide" });
  if (stop) return { stop, note: "" };
  return {
    stop: "",
    note:
      space < offer.given
        ? `Ojo: hoy en tu galpón entran solo ${fmt(Math.max(0, space))}.`
        : "",
  };
}
/** Of some offers only how far they come from is known. */
const away = (o, town) => (o.x === null ? o.far : distance(o, town));
/** Offers for a town, those made to it by name first and then the closest. */
export function within(offers, town) {
  return offers
    .filter((o) => !o.mine && o.takers.includes(town.id))
    .sort(
      (a, b) =>
        (b.to === town.id) - (a.to === town.id) ||
        away(a, town) - away(b, town),
    );
}
/** Offers somebody made to one of my towns by name. */
export const proposals = (offers, towns) =>
  offers.filter((o) => !o.mine && towns.some((t) => t.id === o.to));

/** Hours between the loads that leave on their own. Zero is only once. */
export const EVERY = [0, 1, 2, 3, 4, 6, 8, 12, 24];
export const DAILY = 24;
export const CONVOYS = 5; // that each market may have
const two = (n) => String(n).padStart(2, "0");
/** An hour of the day as the clock of whoever is looking says it. */
export const clockOf = (t) => {
  const date = new Date(t);
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
};
/** Next time that clock says an hour, from a moment on. */
export function nextTime(clock, now) {
  const [h, m] = /^\d\d:\d\d/.test(clock) ? clock.split(":").map(Number) : [];
  if (h === undefined) return null;
  const date = new Date(now);
  date.setHours(h, m, 0, 0);
  if (date.getTime() <= now) date.setDate(date.getDate() + 1);
  return date.getTime();
}
export const rhythm = (every, at) =>
  every === DAILY
    ? `Todos los días a las ${clockOf(at)}`
    : every === 1
      ? "Cada hora"
      : `Cada ${every} horas`;
/** What stops some loads from being arranged, or nothing. What is in the store
 * now does not matter: each one takes what there is. */
export function arranging({ goods, most, already }) {
  if (already >= CONVOYS)
    return `Ya programaste ${CONVOYS} envíos desde este mercado. Cancelá uno para sumar otro.`;
  const load = total(goods);
  if (load > most)
    return `Por viaje entran ${fmt(most)}, y elegiste ${fmt(load)}.`;
  return "";
}
/** How the last one went, if it did not take everything. */
export function shortfall({ loot, sent, why }) {
  if (sent < 0 || sent >= total(loot)) return "";
  const cause =
    {
      carretas: "faltaban carretas libres",
      lleno: "allá no entraba más",
    }[why] ?? "no había más en el galpón";
  return sent
    ? `La última salió con ${fmt(sent)}: ${cause}.`
    : `La última no salió: ${cause}.`;
}
