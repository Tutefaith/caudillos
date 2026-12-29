import { test } from "node:test";
import assert from "node:assert/strict";
import { crowd, guests, helpers } from "../src/auxilio.js";
import { roll } from "../src/reservas.js";

const guest = (o) => ({
  busy: false,
  id: 7,
  place: "Lejos",
  town: 1,
  troops: [8, 0, 4],
  until: 9000,
  user: "<Beto>",
  x: 3,
  y: 4,
  ...o,
});
const board = (state, draft = {}) =>
  guests({
    clockTag: (t) => `[${t}]`,
    draft,
    fmt: String,
    left: (t) => t,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    safe: (s) => s.replace(/</g, "&lt;"),
    state,
    tile: (name) => `(${name})`,
    wounded: () => "",
  });
const town = { id: 1, name: "Pueblo 1" };

test("La tropa se nombra como se habla", () => {
  assert.equal(crowd([1, 0, 0]), "1 lancero");
  assert.equal(crowd([3, 2, 1]), "3 lanceros, 2 fusileros y 1 jinete");
  assert.equal(crowd([0, 0, 0]), "");
});
test("La tropa de amigos se cuenta con la que viene", () => {
  const state = {
    auxilio: { aca: [guest(), guest({ town: 2 })], afuera: [] },
    incoming: [
      { ayuda: true, town: 1, troops: [1, 1, 0] },
      { ayuda: true, loot: [5], town: 1 },
    ],
  };
  assert.equal(helpers(state, town), 14);
  assert.equal(helpers({}, town), 0);
});
test("Cada lado ve la suya, y pregunta antes de mandarla de vuelta", () => {
  assert.equal(board({}).list(town), "");
  const state = {
    auxilio: { aca: [guest(), guest({ id: 8, town: 2 })], afuera: [guest()] },
  };
  const html = board(state).list(town);
  assert.match(html, /De &lt;Beto><small>8 lanceros y 4 jinetes/);
  assert.match(html, /Mandar de vuelta/);
  assert.match(html, /En Lejos, de &lt;Beto>/);
  assert.match(html, /Que vuelvan/);
  assert.doesNotMatch(html, /data-dismiss|data-lent="8"/);
  assert.match(board(state, { lent: 7 }).list(town), /data-dismiss="7"/);
  state.auxilio.aca[0].busy = true;
  state.auxilio.afuera = [];
  assert.match(board(state).list(town), /Están peleando/);
  assert.doesNotMatch(board(state).list(town), /button/);
});
test("Los partes dicen qué pasó de cada lado", () => {
  const { detail, headline, stood } = board({});
  const news = (o) => ({
    kind: "auxilio",
    place: "Lejos",
    side: 0,
    troops: [8, 0, 4],
    user: "Beto",
    ...o,
  });
  assert.equal(headline({ kind: "batalla" }), undefined);
  assert.equal(detail({ kind: "batalla" }), undefined);
  for (const que of ["llegada", "vuelta", "siguen", "batalla"])
    for (const side of [0, 1])
      for (const why of [
        "bando",
        "comida",
        "plazo",
        "pueblo",
        "sueldo",
        "volver",
      ]) {
        const r = news({ que, side, why, left: [0, 0, 1], until: 5 });
        assert.ok(headline(r).includes("Lejos"));
        assert.doesNotMatch(headline(r) + detail(r), /undefined|NaN/);
      }
  assert.match(
    detail(news({ que: "batalla", left: [2, 0, 0], horses: 1 })),
    /Quedan en pie 2 lanceros.*1 caballo de los caídos vuelve/,
  );
  assert.match(detail(news({ que: "vuelta", why: "comida" })), /sin comida/);
  assert.equal(stood({}), "");
  assert.match(stood({ lent: [12, 9] }), /12 soldados eran.*Cayeron 3/);
});
test("Los que están con amigos se cuentan en la tropa de uno", () => {
  const { lent, total } = roll({
    auxilio: { aca: [], afuera: [guest()] },
    marches: [],
    towns: [{ jobs: [], troops: [1, 1, 1, 0, 0] }],
  });
  assert.deepEqual(lent, [8, 0, 4, 0, 0]);
  assert.deepEqual(total, [9, 1, 5, 0, 0]);
});
