import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { better, isOver, life, manned, mines, pending } from "../src/minas.js";
import { jobsFor, ledger, peonsFor, roomAt } from "../src/poblacion.js";
import { nextPlace, placesOf } from "../src/tierra.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module);
const DAY = 86_400_000;
const [GOLD, STONE] = [2, 3];
const [MINE, QUARRY] = [3, 4];
const NOW = 1_000_000;
const [x, y] = (() => {
  for (let j = 100; ; j++)
    for (let i = 20; i < rule(23, 0); i++)
      if (rule(24, i, j) && rule(397, i, j, -1) === 70) return [i, j];
})();
const all = (n, level) => rule(397, x, y, n) / rule(398, level);
const town = (more = {}) => ({
  id: 1,
  name: "Rincón",
  x,
  y,
  land: [0, 1, 2, 3, 4, 4],
  levels: [5, 4, 4, 5, 4, 5, 5, 1, 0, 3, 0, 0, 0, 0, 0, 0, 0],
  gives: [900, 400, 260, 190, 0],
  meat: 0,
  sky: 1,
  res: [500, 500, 500, 500, 500],
  hands: [0, 0, 0, 0, 0],
  people: 200,
  folk: [28, 30, 9, 10, 9, 9, 45, 48, 6, 6, ...new Array(10).fill(0)],
  troops: [0, 0, 0, 0],
  mouths: 0,
  wagons: 0,
  rations: 0,
  wages: 0,
  room: 400,
  jobs: [],
  minas: {
    [MINE]: NOW + all(MINE, 5) * DAY,
    [QUARRY]: NOW + all(QUARRY, 4) * DAY,
  },
  ...more,
});
const spent = (more) =>
  town({ minas: { [MINE]: 0, [QUARRY]: NOW + DAY }, ...more });
const panels = (pace = 1) =>
  mines({
    clockTag: (t) => `${Math.round((t - NOW) / DAY)} d`,
    fmt: (n) => String(Math.round(n)),
    market: 9,
    now: () => NOW,
    open: () => false,
    pace: () => pace,
    rule: () => rule,
    safe: (s) => s,
    tile: (s) => s,
  });
const gives = (l) => rule(3, GOLD, l, 9);

test("Una mina entera dura semanas, y en el mundo rápido la mitad", () => {
  const { left, part } = life(rule, town(), MINE, NOW);
  assert.ok(part > 0.99 && left > 38 && left < 56);
  const quick = town({ minas: { [MINE]: NOW + (all(MINE, 5) * DAY) / 2 } });
  const it = life(rule, quick, MINE, NOW, 2);
  assert.ok(Math.abs(it.part - 1) < 0.01 && Math.abs(it.left - left / 2) < 0.1);
});

test("Subir de nivel saca más en total, y se dice cuánto antes se agota", () => {
  const it = better(rule, town(), MINE, { days: 0.5, gives, now: NOW });
  assert.ok(it.after < it.before && it.after > 0.88 * it.before);
  assert.ok(it.more > 20_000);
  const said = panels().step(town(), MINE, GOLD, {
    days: 0.5,
    gives,
    price: 900,
  });
  assert.match(said, /en vez de/);
  assert.doesNotMatch(said, /menos de lo que cuesta/);
  // Con poco por delante no paga lo que cuesta, y al final ni se empieza.
  const last = town({ minas: { [MINE]: NOW + 2 * DAY } });
  assert.match(
    panels().step(last, MINE, GOLD, { days: 1, gives, price: 9000 }),
    /menos de lo que cuesta/,
  );
  assert.match(
    panels().step(last, MINE, GOLD, { days: 3, gives, price: 900 }),
    /antes de terminar/,
  );
  assert.ok(panels().late(last, MINE, 3) && !panels().late(last, MINE, 1));
  // Una chacra no tiene nada de esto.
  assert.equal(panels().step(town(), 1, 0, { days: 1, gives, price: 9 }), "");
  assert.equal(panels().panel(town(), 1, 0), "");
});

test("La tabla dice cuánto da y cuánto dura cada nivel, y subir rinde más en total", () => {
  for (let l = 1; l < 10; l++)
    assert.ok(
      gives(l + 1) / rule(398, l + 1) > gives(l) / rule(398, l),
      `nivel ${l + 1}`,
    );
  const said = panels().panel(town(), MINE, GOLD, gives);
  assert.match(said, /Nivel 5 \(hoy\)/);
  assert.match(said, new RegExp(`Nivel 10.*${Math.round(gives(10))} por hora`));
  assert.doesNotMatch(said, /Nivel 4/);
  // Los días de otro nivel son los mismos que da la regla para lo que queda.
  const { left } = life(rule, town(), MINE, NOW);
  const ten = Math.round((left * rule(398, 5)) / rule(398, 10));
  assert.match(said, new RegExp(`Nivel 10<small>unos ${ten} días`));
  const fresh = town({ levels: town().levels.with(MINE, 0), minas: {} });
  assert.match(panels().panel(fresh, MINE, GOLD, gives), /Nivel 1<small>/);
});
test("Agotada no pide peones ni conchabados, y la gente tiene el mismo lugar", () => {
  const before = town(),
    after = spent();
  assert.ok(
    isOver(after, MINE) &&
      !isOver(before, MINE) &&
      !isOver(town({ minas: undefined }), MINE),
  );
  assert.equal(manned(after)[MINE], 0);
  assert.equal(peonsFor(rule, after, GOLD), 0);
  assert.equal(jobsFor(rule, after, GOLD), 0);
  assert.equal(peonsFor(rule, after, STONE), peonsFor(rule, before, STONE));
  assert.equal(roomAt(rule, after, 6, 5), roomAt(rule, before, 6, 5));
  const sums = ledger(module);
  assert.equal(
    sums(before).needed - sums(after).needed,
    peonsFor(rule, before, GOLD),
  );
  // Y el juego deja de proponerla.
  const land = [0, 1, 2, 3, 2, 4];
  const lots = spent({ land });
  const second = placesOf(GOLD, land)[1];
  assert.equal(nextPlace(GOLD, land, lots.levels), second);
  const both = spent({
    land,
    levels: lots.levels.map((l, n) => (n === MINE ? l : 7)),
  });
  assert.equal(nextPlace(GOLD, land, both.levels), MINE);
  assert.equal(nextPlace(GOLD, land, pending(both)), second);
});

test("La ficha y los partes dicen qué pasa y qué se puede hacer", () => {
  const { detail, headline, panel, prospect } = panels();
  assert.match(panel(town(), MINE, GOLD, gives), /100 %/);
  assert.doesNotMatch(panel(town(), MINE, GOLD, gives), /Queda poco/);
  const over = panel(spent(), MINE, GOLD, gives);
  assert.match(over, /Agotada/);
  assert.match(over, /data-site="9">Ir al mercado/);
  assert.match(
    panel(spent({ levels: town().levels.with(9, 0) }), MINE, GOLD, gives),
    /Hacer un mercado/,
  );
  assert.match(prospect(x, y), /En la sierra duran el doble/);
  const news = { kind: "mina", place: "Rincón", town: 1 };
  assert.match(headline({ kind: "mina", stage: 0 }), /se agotan/);
  assert.equal(
    headline({ ...news, places: [MINE], stage: 3, works: [3] }),
    "Se agotó una mina de Rincón",
  );
  assert.equal(
    headline({ ...news, places: [3, 4], stage: 1, works: [3, 4] }),
    "Queda poco en 2 minas y canteras de Rincón",
  );
  assert.match(
    detail({ ...news, places: [MINE], stage: 3, works: [3] }, [spent()]),
    /mercado/,
  );
  assert.match(
    detail({ kind: "mina", stage: 0 }, [town()]),
    /cantera de nivel 4/,
  );
  // Un pueblo que ya no es suyo no rompe nada.
  assert.match(
    detail({ ...news, places: [MINE], stage: 1, works: [3] }, []),
    /tiempo/,
  );
  assert.equal(headline({ kind: "veta" }), undefined);
});
