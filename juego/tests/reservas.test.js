import { test } from "node:test";
import assert from "node:assert/strict";
import {
  homebound,
  inbound,
  load,
  missing,
  rank,
  recallable,
  roll,
  spare,
  stores,
} from "../src/reservas.js";

const levels = (market) => {
  const all = Array(17).fill(1);
  all[9] = market;
  return all;
};
const place = (id, name, res, more = {}) => ({
  id,
  name,
  x: id * 10,
  y: 0,
  res,
  rates: [0, 0, 0, 0, 0],
  carts: 1000,
  levels: levels(2),
  troops: [0, 0, 0, 0],
  jobs: [],
  ...more,
});
/** The panels over some towns, with the time as the distance. */
const depot = (towns, more = {}) =>
  stores({
    cap: () => 2000,
    carts: (t) => t.carts,
    clockTag: (t) => `<time>${t}</time>`,
    crossed: () => [],
    draft: () => ({ counter: more.view }),
    leader: () => "Ana Sosa",
    now: () => 100,
    fmt: (n) => String(Math.floor(n)),
    goods: ["alimento", "madera", "oro", "piedra", "cueros"],
    hoard: (t) => t.res,
    pace: () => 1,
    safe: (s) => s.replace(/</g, "&lt;"),
    span: (s) => `${s} s`,
    state: () => ({
      towns,
      marches: [],
      incoming: [],
      hero: { home: 1, healed: 0 },
      ...more,
    }),
    tile: (n) => `<i>${n}</i>`,
    travel: (_, x, y, hero, from) => Math.hypot(from.x - x, from.y - y),
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
  });
const price = [0, 300, 0, 200, 0];

test("Lo que falta descuenta lo que hay y lo que ya viene", () => {
  assert.deepEqual(
    missing(
      price,
      [0, 100.4, 0, 500, 0],
      [{ loot: [0, 50, 0, 0, 0] }, { loot: null }],
    ),
    [0, 150, 0, 0, 0],
  );
});
test("Cuenta las cargas que llegan a este pueblo y ninguna otra", () => {
  const t = { id: 1, x: 4, y: 5 },
    loot = [0, 9, 0, 0, 0];
  const marches = [
    { kind: "comercio", x: 4, y: 5, loot },
    { kind: "vuelta", x: 4, y: 5, loot },
    { kind: "vuelta", x: 4, y: 5, loot: [0, 0, 0, 0, 0] },
    { kind: "venta", x: 4, y: 5, loot },
    { kind: "comercio", x: 9, y: 5, loot },
  ];
  const incoming = [
    { town: 1, loot },
    { town: 2, loot },
  ];
  assert.equal(inbound(marches, incoming, t).length, 3);
});
test("Quien manda se queda con un día de comida y de sueldos", () => {
  assert.deepEqual(
    spare([1000, 1000, 100, 10.9, 0], [-10, -10, -10, 0, 0]),
    [760, 1000, 0, 10, 0],
  );
});
test("La carga no pasa de lo que entra en las carretas", () => {
  assert.deepEqual(
    load([0, 300, 0, 200, 0], [9, 250, 9, 900, 9], 400),
    [0, 250, 0, 150, 0],
  );
  assert.deepEqual(
    load([0, 300, 0, 0, 0], [0, 500, 0, 0, 0], 0),
    [0, 0, 0, 0, 0],
  );
});
test("Primero quien manda todo, después el más cercano", () => {
  const h = (id, whole, seconds, n = 5) => ({ id, whole, seconds, goods: [n] });
  assert.deepEqual(
    rank([
      h(1, false, 1),
      h(2, true, 90),
      h(3, true, 30),
      h(4, true, 0, 0),
    ]).map((o) => o.id),
    [3, 2, 1],
  );
});
test("La obra ofrece traer lo que falta de otro pueblo", () => {
  const here = place(1, "Rincón", [0, 100, 0, 0, 0]),
    all = place(3, "San <b>", [0, 900, 0, 900, 0]),
    part = place(2, "Paso", [0, 50, 0, 0, 0]);
  const d = depot([here, part, all]);
  assert.deepEqual(
    d.helpers(here, price).map((h) => [h.town.id, h.goods, h.seconds]),
    [
      [3, [0, 200, 0, 200, 0], 20],
      [2, [0, 50, 0, 0, 0], 10],
    ],
  );
  const html = d.bring(here, price);
  assert.match(html, /data-bring="3" data-price="0,300,0,200,0"/);
  assert.match(html, /San &lt;b>/);
  assert.equal(html.match(/Es una parte/g).length, 1);
});
test("No ofrece nada si alcanza, si no entra o si hay un solo pueblo", () => {
  const rich = place(1, "Rincón", [900, 900, 900, 900, 900]),
    poor = place(2, "Paso", [0, 0, 0, 0, 0]);
  assert.equal(depot([rich, poor]).bring(rich, price), "");
  assert.equal(depot([poor]).bring(poor, price), "");
  assert.equal(depot([poor, rich]).bring(poor, [0, 2001, 0, 0, 0]), "");
});
test("Dice por qué no se puede traer y qué ya está en camino", () => {
  const here = place(1, "Rincón", [0, 0, 0, 0, 0]),
    goods = [900, 900, 900, 900, 900];
  const none = place(2, "Paso", goods, { levels: levels(0), carts: 0 }),
    busy = place(2, "Paso", goods, { carts: 0 });
  assert.match(depot([here, none]).bring(here, price), /Con un mercado allá/);
  assert.match(depot([here, busy]).bring(here, price), /están ocupadas/);
  const marches = [{ kind: "comercio", x: 10, y: 0, loot: price, arrive: 77 }];
  const html = depot([here, busy], { marches }).bring(here, price);
  assert.match(html, /ya está en camino/);
  assert.doesNotMatch(html, /data-bring|ocupadas/);
});
test("La suma de los pueblos cierra en los tres lugares donde se ve", () => {
  const towns = [
    place(1, "Rincón", [100, 2000, 0, 0, 0], { rates: [-5, 10, 0, 0, 0] }),
    place(2, "Paso", [50, 30, 0, 0, 0], { rates: [20, 10, 0, 0, 0] }),
  ];
  const marches = [
    { kind: "comercio", x: 20, y: 0, loot: [0, 7, 0, 0, 0], arrive: 9 },
  ];
  const d = depot(towns, { marches });
  assert.match(d.brief(), /<b>150<\/b>.*<b>2030<\/b>/);
  assert.match(d.shared(1), /En total<small>\+20\/h<\/small><\/span><b>2030</);
  assert.match(d.shared(1), /en camino<\/span><b>7</);
  const all = d.everything();
  assert.match(all, /class="">150<small class="">\+15\/h/);
  assert.match(all, /class="falling">−5\/h/);
  assert.match(all, /class="full">2000/);
  assert.equal(depot([towns[0]]).brief() + depot([towns[0]]).shared(1), "");
});
const force = () => ({
  towns: [
    place(1, "Rincón", [0, 0, 0, 0, 0], {
      troops: [6, 2, 0, 1],
      jobs: [
        { kind: "tropa", what: 2, qty: 5 },
        { kind: "obra", what: 3, qty: 1 },
        { kind: "chasqui", what: 0, qty: 1 },
      ],
    }),
    place(2, "Paso", [0, 0, 0, 0, 0], { troops: [0, 0, 7, 0] }),
  ],
  marches: [
    { kind: "refuerzo", troops: [10, 0, 0, 0], hero: 0, x: 0, y: 0 },
    { kind: "comercio", troops: [0, 0, 0, 0], hero: 0, x: 0, y: 0 },
  ],
  posts: [{ troops: [3, 0, 0] }],
  battles: [
    { side: 0, troops: [0, 4, 0, 0] },
    { side: 1, troops: null },
  ],
});
test("La tropa se cuenta una sola vez, esté donde esté", () => {
  const all = roll(force());
  assert.deepEqual(all.total, [19, 6, 7, 1, 0]);
  assert.deepEqual(all.training, [5, 0, 0, 0, 0]);
  assert.deepEqual(
    [all.road, all.guard, all.fight],
    [
      [10, 0, 0, 0, 0],
      [3, 0, 0, 0, 0],
      [0, 4, 0, 0, 0],
    ],
  );
  const { towns, marches } = force();
  assert.deepEqual(roll({ towns, marches }).total, [16, 2, 7, 1, 0]);
});
test("La lista de tropa dice dónde está cada uno y con quién va el caudillo", () => {
  const { towns, ...rest } = force();
  const html = depot(towns, { ...rest, view: "tropa" }).everything();
  assert.match(html, /Tu tropa/);
  assert.match(html, /19<small>\+5<\/small>/);
  assert.match(html, /Rincón<\/button><small>Con Ana Sosa<\/small>/);
  for (const text of ["En camino", "De guardia", "En batalla"])
    assert(html.includes(text), text);
  assert.doesNotMatch(html, /Límite entre/);
  const tropa = { left: 0, most: 40, parts: [], used: 44 };
  assert.match(
    depot(towns, { ...rest, tropa, view: "tropa" }).everything(),
    /Límite entre todos tus pueblos.*44 de 40/s,
  );
  const calm = depot(towns, {
    view: "tropa",
    hero: { home: 2, healed: 200 },
  }).everything();
  assert.doesNotMatch(calm, /En camino|De guardia|En batalla/);
  assert.match(calm, /Paso<\/button><small>Con Ana Sosa, herido</);
  assert.match(depot(towns, rest).everything(), /Tus recursos/);
});
test("Vuelve lo propio que va, no lo vendido ni lo que ya viene", () => {
  const towns = [place(1, "Rincón", []), place(2, "Paso", [])];
  const cart = (more) => ({
    kind: "comercio",
    origin: 1,
    x: 20,
    y: 0,
    ...more,
  });
  for (const m of [
    cart(),
    cart({ kind: "abasto", x: 50 }),
    cart({ kind: "venta", x: 50, ayuda: true }),
    ...[
      "ataque",
      "refuerzo",
      "fundar",
      "mangrullo",
      "puesto",
      "persecucion",
    ].map((kind) => cart({ kind, origin: 9 })),
  ])
    assert.equal(recallable(m, towns), true, m.kind);
  for (const m of [
    cart({ x: 10 }), // on the way home
    cart({ origin: 0 }), // from an outpost or a house
    cart({ origin: 9 }), // its town was lost
    cart({ kind: "venta" }),
    cart({ kind: "vuelta" }),
    cart({ kind: "chasqui" }),
  ])
    assert.equal(recallable(m, towns), false, JSON.stringify(m));
  assert.equal(homebound(cart({ x: 10 }), towns), true);
  assert.equal(homebound(cart(), towns), false);
});
