import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { HORSE, MULE } from "../src/establo.js";
import {
  amountOf,
  arranging,
  circles,
  clockOf,
  crammed,
  CONVOYS,
  DAILY,
  EVERY,
  haggling,
  KIN,
  loading,
  nextTime,
  OPENS,
  partners,
  proposals,
  reach,
  rhythm,
  room,
  shortfall,
  taking,
  within,
} from "../src/mercado.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
/** Somebody with a mercado at a level. */
const at = (level) => ({ levels: new Array(9).fill(0).concat(level) });
const has = [1000, 500, 200, 0, 300];

test("Los tratos abren en el nivel que dicen las reglas", () => {
  assert.equal(reach(rule, at(OPENS - 1), false), 0);
  assert(reach(rule, at(OPENS), false) > 0);
  assert.equal(reach(rule, at(OPENS), true), 2 * reach(rule, at(OPENS), false));
});
test("Se le ofrece a quien está cerca, y a la propia facción desde más lejos", () => {
  const far = reach(rule, at(3), false),
    towns = [
      { id: 1, x: far + 1, y: 0, faction: 0 },
      { id: 2, x: far + 1, y: 0, faction: 2 },
      { id: 3, x: 3, y: 0, faction: 0 },
      { id: 4, x: far * 2 + 1, y: 0, faction: 2 },
    ];
  assert.deepEqual(
    partners(rule, { ...at(3), x: 0, y: 0 }, towns, 2).map((t) => t.id),
    [3, 2],
  );
});
test("Los de la propia facción van aparte, y el elegido no se pierde", () => {
  const near = [1, 2, 3, 4, 5].map((id) => ({ id, faction: id % 2 }));
  const ids = (chosen, most) =>
    circles(near, 0, chosen, most).map((some) => some.map((t) => t.id));
  assert.deepEqual(ids(0), [
    [2, 4],
    [1, 3, 5],
  ]);
  assert.deepEqual(ids(KIN, 1), [[], [1]]);
  assert.deepEqual(ids(4, 1), [[4], [1]]);
});
test("La carga tiene que estar en el galpón y entrar en las carretas", () => {
  assert.equal(loading({ goods: [500, 0, 0, 0, 100], has, carts: 600 }), "");
  assert.match(
    loading({ goods: [0, 0, 0, 1, 0], has, carts: 600 }),
    /Tenés 0 de piedra/,
  );
  assert.match(
    loading({ goods: [700, 0, 0, 0, 0], has, carts: 600 }),
    /entran 600, y elegiste 700/,
  );
  assert.match(
    loading({ goods: [1, 0, 0, 0, 0], has, carts: 0 }),
    /Todas las carretas de tu mercado/,
  );
  const town = { levels: [1, 0, 0, 0, 0, 0, 0, 0, 0, 2] };
  assert.equal(room(rule, town, 9), rule(21, 2));
  assert.equal(room(rule, { ...town, carts: 40 }, 9), 40);
});
test("Lo que no entra dice de qué carretas habla y qué hacer", () => {
  const say = (o) => crammed({ carts: 10, load: 450, fleet: 600, ...o });
  assert.match(say({ need: "hacen falta" }), /entran 10, y hacen falta 450/);
  for (const text of [say(), say({ carts: 0 })])
    assert.match(text, /tu mercado.*vuelvan, retirá una oferta o ampliá/);
  // Si ni con todas entra, esperar no sirve.
  const never = say({ fleet: 300, need: "hacen falta", fixed: true });
  assert.match(never, /llevan 300, y hacen falta 450\. Ampliá el mercado/);
  assert.doesNotMatch(never, /vuelvan/);
  assert.match(say({ fleet: 300 }), /Mandá menos o ampliá/);
});
test("Un trato no pasa de dos a uno, para ningún lado", () => {
  const most = rule(50),
    deal = (given, asked, more) =>
      haggling({
        give: 0,
        given,
        ask: 4,
        asked,
        has,
        carts: 600,
        most,
        ...more,
      });
  assert.equal(deal(200, 400), "");
  assert.equal(deal(400, 200), "");
  assert.match(deal(200, 401), /hasta el doble de lo que das: 400/);
  assert.match(deal(401, 200), /por lo menos 201/);
  assert.match(deal(0, 200), /Poné cuánto/);
  assert.match(deal(200, NaN), /Poné cuánto/);
  assert.match(deal(200, 200, { ask: 0 }), /algo distinto/);
});
test("Los animales cuentan por lo que valen y no ocupan carretas", () => {
  const stock = [...has, 2, 6];
  const bid = (more) =>
    haggling({
      give: MULE,
      given: 4,
      ask: 2,
      asked: 600,
      has: stock,
      carts: 0,
      most: rule(50),
      worth: (kind) => rule(331, kind),
      ...more,
    });
  assert.equal(bid(), "");
  assert.match(bid({ given: 7, asked: 1000 }), /tenés 6 mulas/);
  assert.match(bid({ give: HORSE, given: 3, asked: 200 }), /tenés 2 caballos/);
  assert.match(bid({ asked: 1201 }), /hasta el doble de lo que das: 1\.200/);
  assert.match(bid({ asked: 299 }), /por lo menos 300/);
  // Gold for a mule: half of what it counts as is the least.
  const buy = { give: 2, ask: MULE, asked: 1, carts: 5000 };
  assert.equal(bid({ ...buy, given: 75 }), "");
  assert.match(bid({ ...buy, given: 74 }), /Por 1 mula .* 75 de oro/);
  assert.match(bid({ ...buy, given: 190, asked: 3 }), /das: 2 mulas/);
  assert.match(
    bid({ give: HORSE, given: 1, has: [...has, 0, 0] }),
    /cero caballos/,
  );
  assert.equal(amountOf(MULE, 1), "1 mula");
  assert.equal(amountOf(2, 1200), "1.200 de oro");
});
test("Con animales el mercado llega tres veces más lejos", () => {
  const near = reach(rule, at(OPENS), false);
  assert.equal(reach(rule, at(OPENS), false, true), rule(332) * near);
  const from = { ...at(OPENS), x: 0, y: 0 },
    other = { id: 9, x: 2 * near, y: 0, faction: 1 };
  assert.deepEqual(partners(rule, from, [other], 2), []);
  assert.equal(partners(rule, from, [other], 2, true).length, 1);
  // Whoever takes a deal gives the animals, and no store limits those they get.
  const offer = { give: MULE, given: 3, ask: HORSE, asked: 2 };
  const take = (horses) =>
    taking({ offer, has: [...has, horses, 0], carts: 0, space: 0 });
  assert.deepEqual(take(2), { stop: "", note: "" });
  assert.match(take(1).stop, /tenés 1 caballo\./);
});
test("Aceptar pide la mercadería y las carretas, y avisa si no entra", () => {
  const offer = { give: 3, given: 500, ask: 1, asked: 400 };
  assert.deepEqual(taking({ offer, has, carts: 600, space: 900 }), {
    stop: "",
    note: "",
  });
  assert.match(
    taking({ offer, has, carts: 600, space: 100 }).note,
    /entran solo 100/,
  );
  assert.match(
    taking({ offer, has, carts: 300, space: 900 }).stop,
    /entran 300, y este trato pide 400/,
  );
  assert.match(
    taking({ offer: { ...offer, asked: 501 }, has, carts: 600, space: 900 })
      .stop,
    /Tenés 500 de madera/,
  );
});
test("Las ofertas a mi nombre van primero, después las más cercanas", () => {
  const offers = [
    { id: 1, x: 9, y: 0, takers: [7], to: 0 },
    { id: 2, x: 2, y: 0, takers: [7], to: 0 },
    { id: 3, x: 12, y: 0, takers: [7], to: 7 },
    { id: 4, x: 1, y: 0, takers: [8], to: 0 },
    { id: 5, x: 1, y: 0, takers: [], to: 0, mine: true },
    { id: 6, x: 1, y: 0, takers: [], to: 8 },
    { id: 7, x: 5, y: 0, takers: [7], to: KIN },
  ];
  assert.deepEqual(
    within(offers, { id: 7, x: 0, y: 0 }).map((o) => o.id),
    [3, 2, 7, 1],
  );
  assert.deepEqual(
    proposals(offers, [{ id: 7 }, { id: 8 }]).map((o) => o.id),
    [3, 6],
  );
});
test("Un envío programado mira lo que entra por viaje y no el galpón", () => {
  const plan = (goods, already = 0) => arranging({ goods, most: 900, already });
  assert.equal(plan([0, 900, 0, 0, 0]), "");
  assert.match(plan([0, 900, 1, 0, 0]), /entran 900, y elegiste 901/);
  assert.match(plan([0, 1, 0, 0, 0], CONVOYS), /Cancelá uno/);
});
test("La hora elegida es la próxima vez que el reloj la marque", () => {
  const noon = new Date(2026, 11, 28, 12, 0, 0).getTime();
  const at = (clock) => new Date(nextTime(clock, noon));
  assert.deepEqual(
    [at("18:30").getDate(), at("18:30").getHours(), at("18:30").getMinutes()],
    [28, 18, 30],
  );
  assert.equal(at("07:05").getDate(), 29);
  assert.equal(at("12:00").getDate(), 29);
  assert.equal(nextTime("", noon), null);
  assert.equal(clockOf(at("07:05").getTime()), "07:05");
  assert.equal(EVERY.at(-1), DAILY);
  assert.equal(rhythm(1), "Cada hora");
  assert.equal(rhythm(6), "Cada 6 horas");
  assert.equal(rhythm(DAILY, at("07:05")), "Todos los días a las 07:05");
});
test("Cuenta si la última carreta salió con menos", () => {
  const last = (sent, why) =>
    shortfall({ loot: [0, 500, 0, 0, 100], sent, why });
  assert.equal(last(-1, ""), "");
  assert.equal(last(600, ""), "");
  assert.match(last(200, "galpon"), /salió con 200: no había más/);
  assert.match(last(200, "lleno"), /allá no entraba más/);
  assert.match(last(0, "carretas"), /no salió: faltaban carretas/);
});
