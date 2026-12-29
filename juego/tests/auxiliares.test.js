import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  alone,
  atEdge,
  auxiliaries,
  camped,
  homebound,
  isAllied,
} from "../src/auxiliares.js";
import { rulebook } from "../src/game.js";
import { NATIONS, they } from "../src/naciones.js";
import { appetite, fewer, outfit } from "../src/provisiones.js";

const rule = rulebook(
  new WebAssembly.Module(
    readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
  ),
);
const town = { id: 1, name: "<Pueblo>" };
const riders = (o) => ({
  busy: false,
  came: 8,
  hold: 4,
  n: 7,
  nation: 1,
  town: 1,
  ...o,
});
const board = (auxiliares, draft = {}) =>
  auxiliaries({
    clockTag: (t) => `[${t}]`,
    draft,
    fmt: String,
    now: () => 100,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule,
    safe: (s) => s.replace(/</g, "&lt;"),
    state: { auxiliares, pueblos: [{ id: 1, until: 900 }], towns: [town] },
    tile: (name) => `(${name})`,
  });
const bond = { spears: 0, until: 900, value: 60 };

test("Se pide con todo a la vista: cuántos, cuánto y qué los hace volver", () => {
  const { food, stop, text } = board().offer(1, bond, 100);
  assert.equal(food, rule(105, 100, 1));
  assert.equal(stop, "");
  assert.match(text, /^8 jinetes suyos pelean con vos/);
  for (const why of [/vence o se rompe/, /sin comida/, /cae la mitad/])
    assert.match(text, why);
});
test("Lo que impide pedirlos se dice con palabras", () => {
  const stop = (p, mine) => board(mine).offer(1, { ...bond, ...p }, 20).stop;
  assert.match(stop({ until: 100 }), /hace falta un tratado/);
  assert.match(stop({ value: 49 }), /no confían/);
  assert.match(stop({ spears: 500 }), /esperar \[500\]/);
  assert.match(stop({}, riders()), /Ya tenés auxiliares de los ranqueles/);
});
test("Las naciones que no acompañaron a nadie no mandan jinetes", () => {
  const sends = NATIONS.flatMap((o, n) =>
    o && board().offer(n, bond, 20) ? [n] : [],
  );
  assert.deepEqual(sends, [1, 2, 3, 4, 5, 8, 10, 14]);
});
test("Salen con un ejército del pueblo donde están, y nunca solos", () => {
  assert.equal(camped({ auxiliares: riders() }, town), 7);
  assert.equal(camped({ auxiliares: riders({ busy: true }) }, town), 0);
  assert.equal(camped({ auxiliares: riders({ town: 0 }) }, town), 0);
  assert.equal(camped({}, town), 0);
  assert.equal(board(riders({ town: 2 })).along(town, 9, true), "");
  assert.doesNotMatch(
    board(riders()).along(town, 9, true),
    /checked|class="why"/,
  );
  const going = board(riders(), { auxiliares: true });
  assert.match(going.along(town, 9, true), /checked.*7 auxiliares de los ran/s);
  assert.match(going.along(town, 9, true), /Si quedan 4 o menos/);
  assert.match(going.along(town, 6, true), /mandá al menos 7 soldados/);
  assert.doesNotMatch(going.along(town, 1), /class="why"/);
  assert.equal(alone(rule, 7, 6), true);
  assert.equal(alone(rule, 7, 7) || alone(rule, 0, 0), false);
});
test("El pueblo muestra quiénes son, y pregunta antes de despedirlos", () => {
  assert.equal(board().list(town), "");
  const html = board(riders()).list(town);
  assert.match(html, /&lt;Pueblo>/);
  assert.match(html, /De los ranqueles<small>Quedan 7 de 8/);
  assert.match(html, /\[900\]/);
  assert.match(html, /quedan 4 o menos/);
  assert.doesNotMatch(html, /data-thanks="volver"/);
  assert.match(
    board(riders(), { thanks: true }).list(town),
    /data-thanks="volver"/,
  );
  assert.doesNotMatch(board(riders({ busy: true })).list(town), /data-thanks/);
  assert.match(board(riders({ town: 0 })).list(town), /Andan con tu ejército/);
});
test("Los partes dicen por qué se fueron y qué costó la batalla", () => {
  const { detail, headline, stood } = board();
  const r = { kind: "auxiliares", n: 5, nation: 2, place: "<b>" };
  assert.equal(
    headline(r),
    `Los auxiliares de ${they(2)} se volvieron a su tierra`,
  );
  assert.equal(headline({ kind: "malon", nation: 2 }), undefined);
  assert.equal(detail({ kind: "batalla" }), undefined);
  for (const why of ["comida", "pueblo", "roto", "tratado", "volver"])
    assert.match(detail({ ...r, why }), /^<p>Eran 5 jinetes\. [A-Z]/, why);
  assert.match(detail({ ...r, why: "comida" }), /En &lt;b>/);
  assert.equal(stood({}), "");
  const mine = { away: true, left: 4, n: 8, nation: 1 };
  assert.match(
    stood({ allied: [mine, null] }),
    /^<p>8 .*Cayeron 4, y eso enfría el trato\. Los demás se volvieron/,
  );
  assert.match(
    stood({ allied: [null, { ...mine, away: false, left: 8 }] }),
    /^<p>Del otro lado, .*No cayó ninguno\.<\/p>$/,
  );
});
test("Comen en el camino como cualquier jinete", () => {
  assert.equal(appetite(rule, [10, 0, 0], 0, 3), appetite(rule, [10, 0, 3]));
  const alike = outfit(rule, [40, 0, 0], 8, false, 0, 8);
  assert.ok(alike.food > outfit(rule, [40, 0, 0], 8, false).food);
  assert.equal(alike.people, outfit(rule, [40, 0, 0], 8, false).people);
  const stock = { food: alike.food, mules: alike.mules - 1 };
  const some = fewer(rule, {
    allied: 8,
    chosen: [40, 0, 0],
    hours: 8,
    more: false,
    party: [0, 0, 0],
    stock,
  });
  assert.ok(some[0] < 40);
  assert.ok(outfit(rule, some, 8, false, 0, 8).mules <= stock.mules);
});
test("En la batalla se los reconoce, y los que se van no caen", () => {
  const w = Array(48).fill(0);
  [w[0], w[11], w[24], w[35]] = [4, -4, 4, -3];
  assert.ok(homebound(w, 0) && isAllied(w, 0));
  assert.ok(!homebound(w, 24) && isAllied(w, 24));
  w[24] = 5;
  assert.ok(!isAllied(w, 24));
  assert.ok(atEdge({ x: -36, z: 12 }) && atEdge({ x: 12, z: 28 }));
  assert.ok(!atEdge({ x: 10, z: -10 }));
});
