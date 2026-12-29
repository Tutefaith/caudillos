import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import { hearth, year } from "../src/lena.js";
import { arriving, ledger } from "../src/poblacion.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const [SUMMER, AUTUMN, WINTER] = [0, 1, 2];
/** The first day of the season in a time of the year. */
const during = (season) => {
  let day = 0.01;
  while (rule(380, day) !== season) day = rule(381, day);
  return day + 0.01;
};
const PEOPLE = [58, 60, 18, 20, 18, 18, 88, 96, 12, 12];
const town = (more = {}) => ({
  name: "Rincón",
  land: [0, 1, 2, 3, 4, 4],
  levels: [3, 4, 4, 4, 4, 5, 9, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  gives: [900, 400, 600, 400, 0],
  meat: 0,
  sky: 1,
  res: [500, 500, 500, 500, 500],
  hands: [0, 0, 0, 0, 0],
  people: PEOPLE.reduce((a, b) => a + b, 0),
  folk: [...PEOPLE, ...new Array(10).fill(0)],
  troops: [0, 0, 0, 0],
  mouths: 0,
  wagons: 0,
  rations: 0,
  wages: 0,
  room: 900,
  jobs: [],
  warm: 0,
  fire: [during(WINTER), 0],
  ...more,
});
/** The panels, on a day. The clocks tell how many hours are left. */
const panels = (day, now = 0) =>
  hearth({
    clockTag: (t) => `${(t - now) / 3.6e6} h`,
    day: () => day,
    fmt: (n) => String(Math.round(n)),
    goods: ["comida", "madera"],
    now: () => now,
    pace: () => 1,
    rule: () => rule,
    safe: (s) => s,
    span: (s) => `${Math.round(s / 3600)} h`,
    sums: () => sums,
    tile: (s) => s,
  });

test("La leña sale de la madera, y en invierno es más", () => {
  const winter = sums(town()),
    summer = sums(town({ fire: [during(SUMMER), 0] }));
  assert.ok(winter.burnt > 2 * summer.burnt && summer.burnt > 0);
  assert.equal(winter.net[1], winter.gross[1] - winter.burnt);
  assert.equal(winter.cold, 0);
  // The first ones, and those who are still spared, burn nothing.
  assert.equal(sums(town({ fire: [during(WINTER), 5] })).burnt, 0);
  assert.equal(sums(town({ fire: undefined })).burnt, 0);
  const few = PEOPLE.map((n) => Math.floor(n / 4));
  const small = town({
    folk: [...few, ...new Array(10).fill(0)],
    people: few.reduce((a, b) => a + b, 0),
  });
  assert.equal(sums(small).burnt, 0);
  // A town of its size never gives up more than a small part.
  assert.ok(winter.burnt < 0.1 * winter.gross[1]);
});
test("Sin leña viene gente más despacio, y nada más", () => {
  const bare = town({
      gives: [900, 0, 600, 400, 0],
      res: [500, 0, 500, 500, 500],
    }),
    [cold, warm] = [sums(bare), sums(town())];
  assert.deepEqual([cold.cold, cold.net[1], cold.burnt], [1, 0, 0]);
  assert.equal(cold.share, 1);
  const [slow, usual] = [
    arriving(rule, bare, cold),
    arriving(rule, town(), warm),
  ];
  assert.ok(slow.come < usual.come && slow.come > 0.7 * usual.come);
  assert.ok(slow.born < usual.born && slow.born > 0.7 * usual.born);
  assert.match(panels(during(WINTER)).note(bare), /Falta leña.*20 % menos/);
});
test("Se sabe cuándo cambia, y cuánto se va a gastar", () => {
  for (let day = 0; day < 90; day += 0.7) {
    const { hours, now, next, over } = year(rule, day);
    assert.ok(hours > 0 && next === (now + 1) % 4);
    if (!over) assert.equal(rule(380, day + hours / 24 + 1e-6), next);
    assert.equal(year(rule, day, 2).hours, hours / 2);
  }
  const autumn = panels(during(AUTUMN)).section(town());
  assert.match(autumn, /Es otoño\. En \d+ h llega el invierno y sube a 30 /);
  assert.match(panels(during(WINTER)).note(town()), /la primavera y baja a 13/);
  const spared = panels(during(WINTER), 0).note(town({ warm: 48 * 3.6e6 }));
  assert.match(spared, /Empieza en 48 h: en invierno serían 30 /);
  // Once it is over there is nothing else to wait for.
  assert.doesNotMatch(panels(95).note(town()), /llega/);
});
test("El parte avisa a cada pueblo antes de empezar", () => {
  const { detail, headline } = panels(during(WINTER));
  const news = { from: 96 * 3.6e6, kind: "lena" };
  assert.match(headline(news), /leña/);
  const said = detail(news, [town(), town({ name: "Chico", people: 90 })]);
  assert.match(said, /Empieza en 96 h/);
  assert.match(said, /Rincón: con la gente de hoy, 13 .* 30 en invierno/);
  assert.match(said, /Chico: hoy no gastaría/);
  assert.equal(detail({ kind: "otro" }, []), undefined);
});
