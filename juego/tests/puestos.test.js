import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { MANGRULLO, outposts, passers, PUESTO, tally } from "../src/puestos.js";

const on = {
  loot: (goods) => (goods.some(Boolean) ? `[${goods}]` : ""),
  tile: (icon) => `<${icon}>`,
};
const lines = (list) => passers(list, on).split('<div class="line">').slice(1);

test("El puesto cuenta quién pasó y por qué no pagó", () => {
  assert.match(passers([], on), /Todavía no pasó nadie/);
  assert.match(passers(undefined, on), /Todavía no pasó nadie/);
  const [carts, army, broke, free] = lines([
    { user: "Ana", cart: true, loot: [0, 40, 0, 0, 0] },
    { user: "Beto" },
    { user: "Ciro", cart: true, loot: [0, 0, 0, 0, 0] },
    { user: "<b>Dora", why: "dos" },
  ]);
  assert.match(carts, /<carreta>.*Carretas de Ana.*Dejaron.*\[0,40,0,0,0\]/);
  assert.match(army, /<jinete>.*Tropa de Beto.*Pagó el peaje/);
  assert.match(broke, /No tenían con qué pagar/);
  assert.match(free, /Gratis: ya pagó dos peajes/);
  assert(!free.includes("<b>Dora"));
});
test("Un chasqui no se distingue de quien vuelve a su casa", () => {
  const [line] = lines([{ why: "vuelve" }]);
  assert.match(line, /<jinete><span>Jinetes de paso/);
  assert.match(line, /volvían a su casa o llevaban noticias/);
});

const NOW = 1e12,
  MINUTE = 60_000;
/** The posta of the first of two towns, with somebody on the way. */
function posta({ marches = [], rides = [], riders = 0, towns } = {}) {
  const state = {
    marches,
    posts: [],
    rides,
    riders,
    towns: towns ?? [
      { id: 1, name: "La Merced", x: 10, y: 10, riders: 4 },
      { id: 2, name: "<b>Sauce", x: 50, y: 10, riders: 2 },
    ],
  };
  const camp = outposts({
    clockTag: (at) => `[${Math.round((at - NOW) / MINUTE)}]`,
    draft: {},
    town: () => state.towns[0],
    fmt: String,
    glances: {
      errand: () => ({ what: "2 chasquis", how: "Van a mirar con disimulo" }),
    },
    mark: (way) => `(${way})`,
    name: (x, y) => `${x}:${y}`,
    now: () => NOW,
    pace: () => 1,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    priceTag: () => "",
    rule: () => 4,
    short: () => "",
    span: String,
    state,
    tile: () => "",
  });
  const html = camp.stable({ ...state.towns[0], jobs: [], levels: [] });
  return {
    camp,
    html,
    rows: html.match(/<button class="line".*?<\/button>/g) ?? [],
  };
}
/** Somebody who left the first town some minutes ago, for a trip of an hour. */
const rider = (id, ago, more = {}) => ({
  id,
  kind: "chasqui",
  origin: 1,
  fx: 10,
  fy: 10,
  x: 30,
  y: 10,
  depart: NOW - ago * MINUTE,
  arrive: NOW + (60 - ago) * MINUTE,
  route: [10, 10, 0, 30, 10, 5000, 10, 10, 10_000],
  ...more,
});

test("La posta dice qué hace cada chasqui y cuánto le falta", () => {
  const { html, rows } = posta({
    riders: 1,
    marches: [
      rider(1, 10),
      rider(2, 40),
      rider(3, 15, { mira: "espiar", jinetes: 2 }),
      rider(4, 20, { orden: { x: 9, y: 9, to: "<i>Los Talas" } }),
      rider(5, 45, { orden: { x: 9, y: 9, to: "Los Talas" } }),
      rider(6, -30, { mail: true }),
      rider(7, 5, { x: 10, y: 10 }),
      rider(8, 1, { kind: "ataque" }),
    ],
    rides: [
      {
        arrive: NOW + MINUTE,
        depart: NOW - MINUTE,
        from: { back: true, x: 7, y: 7 },
        route: [40, 10, 0, 50, 10, 10_000],
      },
    ],
  });
  assert.equal(rows.length, 8, "nobody else is in the list");
  const row = (id) => rows.find((r) => r.includes(`data-trail="${id}"`));
  assert.match(
    row(1),
    /Chasqui a 30:10.*Va a mirar\. Llega en \[20\].*La Merced.*\[50\]/,
  );
  assert.match(row(2), /Vuelve con noticias.*\[20\]/);
  assert.match(row(3), /2 chasquis a 30:10.*con disimulo\. Llegan en \[15\]/);
  assert.match(row(4), /Lleva a tu tropa la orden de ir a &lt;i&gt;Los Talas/);
  assert.match(row(5), /Vuelve de llevar una orden/);
  assert.match(row(6), /Correo a .*Descansa\. Sale en \[30\]/);
  assert.match(row(7), /Vuelve sin haber llegado/);
  assert.match(rows[0], /Chasqui a 50:10.*Salió solo.*volviendo a 7:7.*\[1\]/);
  // La marca de cada uno dice lo mismo que el texto.
  const ways = [1, 2, 5, 6, 7].map((id) => row(id).match(/\((\w+)\)/)[1]);
  assert.deepEqual(ways, ["va", "vuelve", "vuelve", "espera", "vuelve"]);
  assert.match(rows[0], /\(llega\)/);
  assert.match(html, /Libres.*podés mandar 0<.*1 de 6/);
  assert(!html.includes("data-whistle"));
});
test("Hacer volver al que lleva una orden avisa que se cancela", () => {
  const orden = { x: 9, y: 9, to: "Los Talas" };
  const { camp } = posta({
    marches: [
      rider(1, 10),
      rider(4, 20, { orden }),
      rider(5, 45, { orden }),
      rider(7, 5, { x: 10, y: 10 }),
    ],
  });
  const card = (ago, more) => camp.errand(rider(4, ago, more));
  assert.match(card(20, { orden }), /Que vuelva.*la orden se cancela/s);
  assert.doesNotMatch(card(20), /se cancela/);
  // Al que ya vuelve no se le pide nada.
  assert.doesNotMatch(card(45, { orden }), /Que vuelva|se cancela/);
  assert.deepEqual(camp.press({ whistle: "4" }), [
    { op: "volver", march: 4 },
    "El chasqui vuelve y la orden queda cancelada.",
  ]);
  assert.equal(camp.press({ whistle: "1" })[1], "Le avisamos.");
});
test("Sin nadie en camino no hay lista, y con un solo pueblo no se lo nombra", () => {
  const towns = [{ id: 1, name: "La Merced", x: 10, y: 10, riders: 4 }];
  const calm = posta({ riders: 4, towns });
  assert.equal(calm.rows.length, 0);
  assert.doesNotMatch(calm.html, /En camino|La Merced/);
  assert.match(calm.html, /Libres<\/span><b>4 de 4/);
  assert.doesNotMatch(posta({ marches: [rider(1, 10)], towns }).html, /Es de/);
});
test("Tocar un renglón lleva adonde está ahora", () => {
  const ride = {
    arrive: NOW + MINUTE,
    depart: NOW - MINUTE,
    route: [40, 10, 0, 50, 10, 10_000],
  };
  const { camp, rows } = posta({
    marches: [rider(1, 15), rider(2, 45), rider(3, 60)],
    rides: [ride],
  });
  const at = (row) => camp.spot(row.match(/data-trail="([^"]+)"/)[1]);
  assert.deepEqual(rows.map(at), [null, [45, 10], [20, 10], [20, 10]]);
  assert.equal(camp.spot("99"), null);
});

test("Antes de levantar uno dice cuántos hay, cuántos puede haber y por qué", () => {
  const rule = rulebook(
    new WebAssembly.Module(
      readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
    ),
  );
  const limits = { mangrullo: [1, 2], puesto: [0, 1] };
  const watch = tally({ rule, kind: MANGRULLO, limits });
  assert.match(watch, /Mangrullos.*uno por cada 2 niveles.*Tenés 1 de 2</);
  assert.doesNotMatch(watch, /en camino/);
  const post = tally({ rule, kind: PUESTO, limits });
  assert.match(post, /Puestos.*uno por cada 4 niveles.*Tenés 0 de 1</);
  // What it says is what the rules do, at every level.
  for (const [kind, step] of [
    [MANGRULLO, 2],
    [PUESTO, 4],
  ])
    for (let level = 0; level <= 10; level++)
      assert.equal(rule(56, kind, level), Math.floor(level / step));
  // Those on their way are already counted.
  const going = (...kinds) =>
    tally({
      rule,
      kind: MANGRULLO,
      limits,
      marches: kinds.map((kind) => ({ kind })),
    });
  assert.match(going("mangrullo", "puesto"), /Cuenta el que va en camino/);
  assert.match(
    going("mangrullo", "mangrullo"),
    /Cuentan los 2 que van en camino/,
  );
  // An older server does not say it.
  assert.equal(tally({ rule, kind: MANGRULLO }), "");
});
