import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { rulebook } from "../src/game.js";
import {
  arriving,
  household,
  jobsFor,
  ledger,
  recruitable,
  roomAt,
  shortages,
} from "../src/poblacion.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`);
/** Works of level 2 for the four goods, which need 16 villagers. */
const town = (more = {}) => ({
  id: 1,
  name: "Rincón",
  land: [0, 1, 2, 3, 4, 4],
  levels: [3, 2, 2, 2, 2, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  gives: [100, 80, 60, 80, 0],
  meat: 0,
  sky: 1,
  res: [500, 500, 500, 500, 500],
  hands: [0, 0, 0, 0, 0],
  people: 30,
  troops: [10, 4, 2, 0],
  mouths: 16,
  rations: 0,
  wages: 0,
  room: 80,
  calm: 0,
  jobs: [],
  ...more,
});

test("Las cuentas del pueblo cierran", () => {
  const s = sums(town());
  assert.deepEqual([s.needed, s.covered, s.idle, s.share], [16, 16, 14, 1]);
  assert.deepEqual(s.gross, [100, 80, 60, 80, 0]);
  const eaten = 10 * rule(7, 2) + 4 * rule(7, 3) + 2 * rule(7, 4);
  assert.deepEqual(s.eaten, { people: 15, troops: eaten });
  assert.equal(s.paid.troops, 18);
  near(s.net[0], 100 - 15 - eaten);
  near(s.net[2], 60 - 18);
});
test("Conchabar rinde más, cuesta oro y no puede con quien no está", () => {
  const t = town();
  assert.equal(jobsFor(rule, t, 0), 4);
  assert.equal(jobsFor(rule, t, 4), 0);
  const s = sums(t, { hands: [4, 0, 0, 0, 0] });
  assert.equal(s.gross[0], 150);
  assert.equal(s.paid.hands, 4 * rule(87, 1));
  assert.equal(s.idle, 10);
  // Sixteen look after the works, so there are only two left.
  assert.equal(
    sums(town({ people: 18 }), { hands: [4, 0, 0, 0, 0] }).hands[0],
    2,
  );
  // Asking what would happen changes nothing.
  assert.deepEqual(t, town());
});
test("Reclutar saca aldeanos y se sabe qué se pierde", () => {
  const t = town();
  assert.equal(recruitable(rule, t, 2), 25);
  assert.equal(recruitable(rule, t, 5), 5);
  assert.equal(recruitable(rule, town({ people: 3 }), 2), 0);
  const s = sums(t, { recruits: [22, 0, 0, 0] });
  assert.deepEqual([s.people, s.covered, s.share], [8, 8, rule(85, 8, 16)]);
  assert.equal(s.gross[1], 80 * s.share);
  assert.equal(s.paid.troops, 18 + 22);
  // Those who are still training will have to be paid too.
  const training = town({ jobs: [{ kind: "tropa", what: 4, qty: 3 }] });
  assert.equal(sums(training).paid.troops, 18);
  assert.equal(sums(training, { training: true }).paid.troops, 24);
});
test("Llega gente mientras haya lugar y qué comer", () => {
  const come = (more) => {
    const t = town(more);
    return arriving(rule, t, sums(t));
  };
  assert.equal(come(), rule(83, 80));
  assert.equal(come({ people: 64 }), 0);
  assert.equal(come({ people: 62 }), 2);
  assert.equal(come({ rations: 70 }), 0);
  // Those who are needed to work the land always come.
  assert.equal(come({ rations: 90, people: 14 }), 2);
  assert.equal(come({ rations: 200, res: [0, 0, 9, 0, 0] }), 0);
  assert.equal(
    roomAt(rule, town(), 6, 4) - roomAt(rule, town(), 6, 3) > 0,
    true,
  );
});
test("Avisa lo que se gasta de más y cuánto dura", () => {
  assert.deepEqual(shortages(sums(town()), [500, 0, 500]), []);
  const [gold, ...rest] = shortages(sums(town({ wages: 92 })), [500, 0, 500]);
  assert.deepEqual([gold.good, gold.hours, rest.length], [2, 10, 0]);
});

const panels = (t, { pace = 1, shield = 0 } = {}) =>
  household({
    clockTag: (at) => `<time>${at}</time>`,
    fmt: (n) => String(Math.floor(n)),
    goods: ["alimento", "madera", "oro", "piedra", "cueros"],
    has: (o, r) => o.res[r],
    icon: "",
    now: () => 1000,
    pace: () => pace,
    plural: (n, one, many) => `${n} ${n === 1 ? one : many}`,
    rule: () => rule,
    safe: (text) => text.replaceAll("<", "&lt;"),
    span: (s) => `${Math.round(s / 3600)} h`,
    state: () => ({ shield }),
    sums: () => sums,
    tile: () => "",
    wares: ["Alimento", "Madera", "Oro", "Piedra", "Cueros"],
    works: [0, 1, 2, 3, 4].map(() => ({
      the: "las obras",
      at: "en las obras",
      many: true,
    })),
  });
const words = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1");

test("Antes de reclutar dice lo que cuesta y lo que se pierde", () => {
  const t = town(),
    { toll } = panels();
  assert.equal(
    words(toll(t, 2, 1)),
    "Come 2 de alimento y cobra 1 de oro por hora.",
  );
  assert.match(
    words(toll(t, 2, 22)),
    /Van a faltar 8 peones: el pueblo va a producir un 3\d % menos/,
  );
  assert.match(
    words(toll(town({ hands: [4, 0, 0, 0, 0] }), 2, 12)),
    /2 conchabados dejan su trabajo/,
  );
  assert.match(
    words(toll(town({ wages: 40 }), 4, 4)),
    /El oro va a quedar en −6 por hora/,
  );
  assert.match(words(toll(t, 5, 1)), /^Se lleva 5 aldeanos\. Come/);
});
test("El desglose del oro y del alimento dice lo que entra y lo que se paga", () => {
  const t = town({ hands: [4, 0, 0, 0, 0] }),
    { account, census, crew } = panels();
  const gold = words(account(t, 2));
  assert.match(gold, /Dan las obras \+60/);
  assert.match(
    gold,
    /Cobran los conchabados −16 Cobra la tropa −18 Queda por hora \+26/,
  );
  const food = words(account(t, 0));
  assert.match(
    food,
    /Dan las obras \+100 Suman los conchabados \+50 Comen los aldeanos −15 Come la tropa −\d+/,
  );
  assert.match(
    words(census(t)),
    /46 habitantes en Rincón\. Hay lugar para 80\./,
  );
  assert.match(words(crew(t, 0)), /Peones en las obras 4 de 4/);
  assert.match(
    words(crew(t, 0)),
    /4 de 4 Dan 50 de alimento más por hora\. Cobran 16 de oro/,
  );
  assert.equal(crew(t, 4), "");
  // A world that goes faster says what comes in by the hour of the clock.
  assert.match(
    words(panels(t, { pace: 4 }).account(t, 2)),
    /Queda por hora \+104/,
  );
});
test("La alarma respeta los días de gracia y no molesta de más", () => {
  const poor = { wages: 92 },
    { alarm } = panels();
  assert.equal(alarm(town()), "");
  assert.match(
    words(alarm(town(poor))),
    /no alcanza el oro.*se acaba en 10 h\. Cuando no quede, la tropa se va yendo/,
  );
  // With stores for many days it can wait, except while there is time to change.
  const rich = town({ ...poor, res: [9000, 0, 9000, 0, 0] });
  assert.equal(alarm(rich), "");
  assert.match(
    words(alarm({ ...rich, calm: 5000 })),
    /Hasta dentro de 5000 no se va nadie/,
  );
  assert.match(alarm({ ...town(poor), name: "<b>" }, true), /&lt;b>/);
});
