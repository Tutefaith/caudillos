import { test } from "node:test";
import assert from "node:assert/strict";
import {
  asking,
  readNumber,
  remaining,
  sending,
  space,
  support,
} from "../src/apoyo.js";

const fmt = String;
const HOUR = 3_600_000;
const wares = ["Alimento", "Madera", "Oro", "Piedra", "Cueros"];

test("Los números se leen como los escribe la gente", () => {
  assert.equal(readNumber("1.500"), 1500);
  assert.equal(readNumber(" 300 "), 300);
  for (const wrong of ["", "-3", "0", "mil", "2,5"])
    assert.equal(readNumber(wrong), 0, wrong);
});
test("Dice por qué no se puede pedir o mandar", () => {
  const ask = (o) => asking({ n: 100, room: 500, left: 400, fmt, ...o });
  assert.equal(ask(), "");
  assert.match(ask({ n: 0 }), /cuánto/);
  assert.match(ask({ n: 401 }), /hasta 400 más/);
  assert.match(ask({ left: 0 }), /mañana/);
  assert.match(ask({ room: 50 }), /entran 50/);
  const send = (o) =>
    sending({ n: 100, lacks: 300, has: 200, carts: 150, fmt, ...o });
  assert.equal(send(), "");
  assert.match(send({ n: 301 }), /Falta menos: 300/);
  assert.match(send({ n: 201 }), /Tenés 200/);
  assert.match(send({ n: 151 }), /entran 150/);
  assert.match(send({ carts: 0 }), /ocupadas/);
});
test("El lugar cuenta lo que ya viene, y el plazo no corre a cada segundo", () => {
  assert.deepEqual(
    space(1000, [100, 990, 1200], [{ loot: [50, 50, 0] }]),
    [850, 0, 0],
  );
  assert.equal(remaining(47.9 * HOUR, 0), "Cierra en 47 horas");
  assert.equal(remaining(HOUR, 0), "Cierra en 1 hora");
  assert.equal(remaining(HOUR - 1, 0), "Cierra en menos de una hora");
});

const town = (id, stock) => ({ id, name: `Pueblo ${id}`, x: id, y: 0, stock });
const card = (o) => ({
  asked: 500,
  gave: [],
  id: "k",
  mine: false,
  open: true,
  place: "<Lejos>",
  sent: 200,
  until: 5 * HOUR,
  user: "Beto",
  what: 1,
  x: 9,
  y: 9,
  ...o,
});
function start(state, answer = () => true) {
  const sent = [];
  let looks = 0;
  const help = support({
    cap: () => 1000,
    carts: () => 600,
    fmt,
    goods: ["a", "m", "o", "p", "c"],
    hoard: (t) => t.stock,
    look: () => looks++,
    market: () => true,
    now: () => 0,
    safe: (s) => s.replace(/</g, "&lt;"),
    async send(order) {
      sent.push(order);
      return answer(order);
    },
    span: (s) => `${s} s`,
    state: () => state,
    tile: () => "",
    travel: () => 60,
    wares,
  });
  return { help, sent, looks: () => looks };
}
const world = (o) => ({
  apoyo: { left: 900, most: 1500, open: [] },
  marches: [],
  shield: 0,
  towns: [town(1, [0, 100, 0, 0, 0]), town(2, [0, 400, 0, 0, 0])],
  ...o,
});

test("Una tarjeta se busca una vez, y si no está lo dice", () => {
  const { help, looks } = start(world());
  help.want(["k", "x"]);
  assert.equal(looks(), 1);
  assert.match(help.card("k"), /Buscando/);
  help.learn([card()], ["k", "x"]);
  help.want(["k", "x"]);
  assert.equal(looks(), 1);
  assert.match(help.card("k"), /200 de 500 de madera/);
  assert.match(help.card("k"), /&lt;Lejos> \(9, 9\)/);
  assert.match(help.card("k"), /data-give="k"/);
  assert.match(help.card("x"), /ya no está/);
  help.learn([card({ mine: true })], ["k"]);
  assert.match(help.card("k"), /data-close="k"/);
  help.learn([card({ open: false, x: undefined })], ["k"]);
  assert.doesNotMatch(help.card("k"), /undefined|button/);
  // An answer about nothing does not erase what is known.
  help.learn(undefined, undefined);
  assert.match(help.card("k"), /Cerrado/);
});
test("Se manda desde el pueblo que más puede, o desde el elegido", async () => {
  const { help, sent } = start(world());
  help.learn([card()], ["k"]);
  assert.match(help.give("k"), /value="2" selected/);
  assert.match(help.give("k"), /value="300"/);
  assert.deepEqual(await help.help("k", "300"), { done: true });
  help.choose({ name: "from", value: "1" });
  assert.match((await help.help("k", "300")).stop, /Tenés 100/);
  assert.deepEqual(sent, [{ op: "apoyar", town: 2, pedido: "k", n: 300 }]);
  const young = start(world({ shield: 9 })).help;
  young.learn([card()], ["k"]);
  assert.match(young.give("k"), /principiante/);
});
test("El pedido sale con sus palabras, y sin amigos no se pide", async () => {
  const state = world();
  const { help, sent } = start(state, (order) => {
    if (order.op === "pedir")
      state.apoyo.open.push({
        ...card({ sent: 0, place: "Pueblo 1" }),
        town: 1,
      });
    return true;
  });
  assert.match(help.ask(0), /nadie más de tu facción/);
  assert.match(help.ask(2), /data-do="pedir"/);
  help.choose({ name: "what", value: "1" });
  assert.match((await help.plead("950")).stop, /900/);
  assert.deepEqual(await help.plead("500"), {
    aid: "k",
    text: "Necesito 500 de madera en Pueblo 1.",
  });
  assert.deepEqual(sent, [{ op: "pedir", town: 1, what: 1, n: 500 }]);
  assert.doesNotMatch(help.ask(2), /data-do="pedir"/);
  assert.match(help.ask(2), /data-tell="k"/);
});
