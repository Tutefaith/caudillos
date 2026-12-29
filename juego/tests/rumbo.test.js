import { test } from "node:test";
import assert from "node:assert/strict";
import { faceOf, marks, sorted, wayOf } from "../src/rumbo.js";

const A = { id: 1, x: 10, y: 10 },
  B = { id: 2, x: 20, y: 20 },
  C = { id: 3, x: 30, y: 30 },
  towns = [A, B, C];
const trip = (kind, from, to, more) => ({
  kind,
  origin: from.id,
  x: to.x,
  y: to.y,
  ...more,
});
const AWAY = { id: 9, x: 50, y: 50 };

test("Lo propio va, llega al pueblo que se mira, o vuelve", () => {
  const carts = trip("comercio", A, B);
  assert.equal(wayOf(carts, towns, A), "va");
  assert.equal(wayOf(carts, towns, B), "llega");
  assert.equal(wayOf(carts, towns, C), "va");
  // Las que pegaron la vuelta van hacia el pueblo de donde salieron.
  for (const here of towns)
    assert.equal(wayOf(trip("comercio", A, A), towns, here), "vuelve");
  assert.equal(wayOf(trip("vuelta", A, A), towns, B), "vuelve");
  assert.equal(wayOf(trip("ataque", A, AWAY), towns, A), "va");
  assert.equal(wayOf(trip("venta", A, AWAY), towns, A), "va");
  // Lo que se junta en un puesto no sale de ningún pueblo.
  assert.equal(wayOf(trip("comercio", { id: 0 }, B), towns, A), "llega");
});
test("Se distingue la tropa de las carretas, y de la tropa, la que más hay", () => {
  assert.equal(faceOf({ kind: "comercio", troops: [0, 0, 0] }), "carreta");
  assert.equal(faceOf({ kind: "ataque", troops: [3, 9, 2] }), "fusilero");
  assert.equal(
    faceOf({ kind: "vuelta", troops: [0, 0, 0], hero: 1 }),
    "jinete",
  );
  assert.equal(
    faceOf({ kind: "vuelta", troops: [0, 0, 0], hero: 0 }),
    "carreta",
  );
  // De lo ajeno solo se sabe si trae tropa.
  assert.equal(faceOf({}), "carreta");
});
test("Cada marca tiene su dibujo y su palabra, no solo un color", () => {
  const drawn = [],
    mark = marks((drawing) => (drawn.push(drawing), "<svg></svg>")),
    ways = ["ataca", "llega", "vuelve", "va", "espera"],
    said = ways.map((way) => mark(way).match(/unseen">([^<]+): </)[1]);
  assert.equal(new Set(drawn).size, ways.length);
  assert.equal(new Set(said).size, ways.length);
});
test("La lista junta lo que lleva el mismo rumbo, con el ataque primero", () => {
  const row = (way, at) => ({ way, at, html: `[${way}${at}]` });
  const html = sorted([
    row("va", 5),
    row("vuelve", 1),
    row("va", 2),
    row("ataca", 9),
  ]);
  assert.match(
    html,
    /Vienen a atacar.*>1<.*\[ataca9\].*Vuelven.*\[vuelve1\].*Van .*>2<.*\[va2\]\[va5\]/s,
  );
  assert.doesNotMatch(html, /Llegan/);
  assert.equal(sorted([]), "");
});
