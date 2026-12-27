// Trading with other people: who is within reach, what fits in the carts and
// what is missing for a deal, in words.
import { wares } from "./game.js";

export const OPENS = 3; // level of the market that starts making deals
export const CARTS = 0; // pace of the carts, for the rules
const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const fmt = (n) => number.format(Math.floor(n));
const total = (goods) => goods.reduce((a, b) => a + b, 0);

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** How far a market can deal. Friends are reached from twice as far. */
export const reach = (rule, level, friend) => rule(49, level, friend ? 1 : 0);
/** People a town can offer a deal to, the closest first. */
export function partners(rule, from, level, towns, faction) {
  return towns
    .map((t) => ({ ...t, far: distance(from, t) }))
    .filter((t) => t.far <= reach(rule, level, t.faction === faction))
    .sort((a, b) => a.far - b.far);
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
