import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import {
  free,
  next,
  NOBODY_YET,
  ranks,
  respect,
  RUNGS,
} from "../src/respeto.js";

const engine = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(engine);
const town = { id: 7, name: "La <Aguada>", troops: [10, 4, 6, 1] };
/** The panels, with whatever somebody has earned. */
const panels = (respeto, more = {}) =>
  respect({
    clockTag: (t) => `<time>${t}</time>`,
    draft: {},
    face: () => "",
    fmt: (n) => String(Math.floor(n)),
    leader: () => "Ana <Paz>",
    merit: () => "",
    now: () => 1000,
    pace: () => 1,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    ready: () => true,
    rule,
    safe: (s) => s.replaceAll("<", "&lt;"),
    skill: () => "Logística",
    state: { respeto: { ...NOBODY_YET, ...respeto }, towns: [town] },
    status: () => "En La Aguada",
    tile: () => "",
    ...more,
  });

test("Cada escalón del respeto tiene su nombre", () => {
  const said = new Set();
  for (let v = 0; v <= 100; v++) said.add(RUNGS[rule(230, v)]);
  assert.deepEqual([...said], RUNGS);
  assert.deepEqual(next(rule, 0), { at: 25, men: 4, rung: 1 });
  assert.equal(next(rule, 90), undefined);
});
test("La partida no se cuenta con la tropa que se puede mandar sola", () => {
  const men = { 0: 4, 1: 2, 3: 1 };
  assert.deepEqual(ranks(men), [4, 0, 3]);
  assert.deepEqual(free(town, { men, town: 7 }), [6, 4, 3]);
  // While it is somewhere else, everybody in the town may go.
  assert.deepEqual(free(town, { men, town: 9 }), [10, 4, 6]);
  assert.deepEqual(
    free({ ...town, troops: [1, 0, 0, 0] }, { men, town: 7 }),
    [0, 0, 0],
  );
  // A world that has not been brought up to date yet says nothing about it.
  assert.deepEqual(free(town), [10, 4, 6]);
});
test("La ficha dice cuánto falta y no deja pasar texto ajeno", () => {
  for (const value of [0, 24.6, 25, 60, 85, 100]) {
    const html = panels({
      men: value ? { 0: 2, 1: 1 } : {},
      town: 7,
      value,
    }).card();
    assert.doesNotMatch(html, /undefined|NaN|<Paz>|<Aguada>|—/, `con ${value}`);
    assert(html.includes(RUNGS[rule(230, value)]));
  }
  assert.match(panels({ room: 0 }).card(), /todo lo que se puede por día/);
});
test("En el mundo rápido los plazos son la mitad", () => {
  const html = panels({}, { pace: () => 2 }).card();
  assert.match(html, /6 puntos cada 12 horas.*un punto cada 24 horas/s);
});
test("Con el caudillo se ofrece llevar la partida, y sin él se avisa", () => {
  const men = { 0: 2 };
  assert.match(
    panels({ men, town: 7 }, { draft: { hero: true } }).along(town),
    /name="partida" checked.*2 lanceros/,
  );
  assert.equal(panels({ men, town: 7 }).along(town), "");
  assert.match(panels({ men, town: 7 }).bound(town), /solo salen con/);
  assert.equal(panels({ men, town: 9 }).bound(town), "");
});
test("Para invitar a una nación se dice qué falta", () => {
  const friend = { until: 5000, value: 40 };
  const why = (respeto, bond = friend, more) =>
    panels(respeto, more).guests(bond, town).why;
  assert.match(why({ value: 90 }, { until: 0, value: 40 }), /tratado/);
  assert.match(why({ value: 90 }, { until: 5000, value: 0 }), /confían/);
  assert.match(why({ value: 40 }), /60 de respeto/);
  assert.match(why({ value: 90 }, friend, { ready: () => false }), /sano/);
  assert.match(why({ men: { 0: 2 }, town: 9, value: 90 }), /otro lado/);
  assert.match(why({ men: { 0: 12 }, town: 7, value: 90 }), /no entra/);
  assert.match(why({ asked: 9000, value: 90 }), /esperar/);
  assert.equal(why({ value: 90 }), "");
  assert.deepEqual(
    panels({ men: { 0: 10 }, town: 7, value: 90 }).guests(friend, town),
    { food: 50, many: 2, why: "" },
  );
});
test("El parte cuenta quién se sumó y cuánto respeto dio", () => {
  const { detail } = panels({});
  assert.equal(detail({}), "");
  assert.match(
    detail({ followers: 1, respect: 1 }),
    /Un bandolero se sumó.*1 punto /,
  );
  assert.match(
    detail({ followers: 3, respect: 1.5 }),
    /3 bandoleros.*1,5 puntos/,
  );
});
