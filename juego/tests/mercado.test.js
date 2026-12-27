import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import {
  haggling,
  loading,
  OPENS,
  partners,
  proposals,
  reach,
  room,
  taking,
  within,
} from "../src/mercado.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const has = [1000, 500, 200, 0, 300];

test("Los tratos abren en el nivel que dicen las reglas", () => {
  assert.equal(reach(rule, OPENS - 1, false), 0);
  assert(reach(rule, OPENS, false) > 0);
  assert.equal(reach(rule, OPENS, true), 2 * reach(rule, OPENS, false));
});
test("Se le ofrece a quien está cerca, y a la propia facción desde más lejos", () => {
  const far = reach(rule, 3, false),
    towns = [
      { id: 1, x: far + 1, y: 0, faction: 0 },
      { id: 2, x: far + 1, y: 0, faction: 2 },
      { id: 3, x: 3, y: 0, faction: 0 },
      { id: 4, x: far * 2 + 1, y: 0, faction: 2 },
    ];
  assert.deepEqual(
    partners(rule, { x: 0, y: 0 }, 3, towns, 2).map((t) => t.id),
    [3, 2],
  );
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
    /Todas tus carretas/,
  );
  const town = { levels: [1, 0, 0, 0, 0, 0, 0, 0, 0, 2] };
  assert.equal(room(rule, town, 9), rule(21, 2));
  assert.equal(room(rule, { ...town, carts: 40 }, 9), 40);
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
  ];
  assert.deepEqual(
    within(offers, { id: 7, x: 0, y: 0 }).map((o) => o.id),
    [3, 2, 1],
  );
  assert.deepEqual(
    proposals(offers, [{ id: 7 }, { id: 8 }]).map((o) => o.id),
    [3, 6],
  );
});
