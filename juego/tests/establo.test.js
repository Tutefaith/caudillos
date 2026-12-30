import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  about,
  arrivals,
  breeding,
  favour,
  spareFrom,
  grass,
  herdSlots,
  lostAnimals,
  STABLE,
  stable,
} from "../src/establo.js";
import { rulebook } from "../src/game.js";
import { ledger } from "../src/poblacion.js";
import { Life } from "../src/vida.js";

const module = new WebAssembly.Module(
  readFileSync(new URL("../../reglas/engine.wasm", import.meta.url)),
);
const rule = rulebook(module),
  sums = ledger(module);
const levels = (level) => {
  const all = new Array(33).fill(0);
  all.splice(0, 9, 3, 2, 2, 2, 2, 3, 3, 3, 0);
  all[STABLE] = level;
  return all;
};
const town = ([mares, horses, mules], more = {}) => ({
  id: 1,
  name: "Rincón",
  // Beside Córdoba, that is not known for any animal.
  x: rule(22, 5, 0),
  y: rule(22, 5, 1),
  land: [0, 1, 2, 3, 4, 4],
  levels: levels(2),
  gives: [300, 80, 60, 80, 0],
  meat: 0,
  sky: 1,
  res: [500, 500, 500, 500, 500],
  hands: [0, 0, 0, 0, 0],
  folk: [10, 10, 5, 5, 5, 5, 50, 30, 3, 2, ...new Array(10).fill(0)],
  people: 125,
  troops: [10, 4, 2, 0],
  mouths: 16,
  wagons: 0,
  rations: 0,
  wages: 0,
  room: 200,
  calm: 0,
  barred: 0,
  jobs: [],
  herd: { mares, horses, mules, owed: [0, 0, 0, 0], plan: [2, 1, 1] },
  ...more,
});
const words = (html) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const panel = (draft = {}) =>
  stable({
    draft: () => draft,
    fmt: (n) => String(Math.round(n)),
    market: () => true,
    pace: () => 1,
    rule: () => rule,
    span: (s) => `${Math.round(s / 3600)} h`,
    sums: () => sums,
    tile: (name) => `<i data-face="${name}"></i>`,
  });

test("Los animales comen pasto, y los que sobran comen del galpón", () => {
  const land = [0, 1, 2, 3, 4, 4];
  assert.equal(
    grass(rule, land),
    land.reduce((all, kind) => all + rule(270, kind), 0),
  );
  // Lots beyond the town give no more grass.
  assert.equal(grass(rule, [...land, 0, 0, 4]), grass(rule, land));
  const room = grass(rule, land),
    few = sums(town([10, 10, 10])),
    many = sums(town([room, 5, 5]));
  assert.equal(few.eaten.animals, 0);
  assert.equal(many.eaten.animals, 10 * rule(272));
  assert.ok(Math.abs(few.net[0] - many.net[0] - 10 * rule(272)) < 0.01);
  // A new rider takes one of those that were eating.
  const less = sums(town([room, 5, 5]), { recruits: [0, 0, 3, 0] });
  assert.equal(less.eaten.animals, 7 * rule(272));
});
test("Con más yeguas nacen más seguido, y si no nacen se sabe por qué", () => {
  const next = (herd, more) => {
    const t = town(herd, more);
    return breeding(rule, t, sums(t));
  };
  assert.ok(next([10, 5, 5]).hours > 1.9 * next([20, 5, 5]).hours * 0.99);
  assert.match(next([10, 5, 5], { levels: levels(0) }).why, /Sin un Establo/);
  assert.match(next([0, 5, 5]).why, /Sin yeguas/);
  assert.match(next([20, 20, 20]).why, /Está lleno/);
  assert.match(next([10, 60, 10], { gives: [70, 0, 60, 0, 0] }).why, /pasto/);
  assert.match(
    next([10, 60, 10], {
      gives: [0, 0, 60, 0, 0],
      res: [0, 0, 500, 0, 0],
    }).why,
    /Falta comida/,
  );
});
test("En el norte nacen más mulas, y la ventana lo dice", () => {
  const herd = [20, 5, 5],
    there = { x: rule(22, 8, 0), y: rule(22, 8, 1) };
  assert.equal(herdSlots(rule, town(herd)).at(-1), 0);
  assert.equal(
    herdSlots(rule, town(herd, there)).at(-1),
    rule(339, there.x, there.y),
  );
  assert.ok(rule(339, there.x, there.y) > 0);
  assert.match(words(panel().window(town(herd, there))), /Tierra de mulas/);
  assert.doesNotMatch(words(panel().window(town(herd))), /Tierra de/);
});
test("Cuándo llega el próximo de cada tipo sale de las mismas cuentas que las crías", () => {
  const sums = ledger(module);
  const next = (herd, more = {}) => {
    const t = town(herd, more);
    return arrivals(rule, t, sums(t));
  };
  const [mare, horse, mule] = next([12, 7, 5]);
  const pace = rule(273, 12) / 4;
  assert.ok(Math.abs(mare - 1 / (2 * pace)) < 1e-6);
  assert.ok(Math.abs(horse - 1 / pace) < 1e-6 && mule === horse);
  // Con pocos caballos también se amansan cimarrones.
  assert.ok(next([12, 2, 5])[1] < horse);
  // Sin crías no hay ninguna fecha.
  assert.deepEqual(next([0, 7, 5]), []);
  const said = words(panel().window(town([12, 7, 5])));
  assert.match(said, /No hay que domarlas/);
  assert.match(said, /Caballos El próximo, en \d+/);
});
test("Las crías se reparten de a una parte y siempre suman cuatro", () => {
  assert.deepEqual(favour([2, 1, 1], 1), [1, 2, 1]);
  assert.deepEqual(favour([0, 0, 4], 0), [1, 0, 3]);
  assert.deepEqual(favour([0, 4, 0], 1), [0, 4, 0]);
  let plan = [2, 1, 1];
  for (const k of [2, 2, 2, 0, 1, 1, 0]) {
    plan = favour(plan, k);
    assert.equal(plan[0] + plan[1] + plan[2], 4);
  }
});
test("Sacarle una cría a un animal se la da al que menos tiene", () => {
  assert.deepEqual(spareFrom([2, 1, 1], 0), [1, 2, 1]);
  assert.deepEqual(spareFrom([0, 1, 3], 2), [1, 1, 2]);
  assert.deepEqual(spareFrom([0, 0, 4], 0), [0, 0, 4]);
  const said = panel().window(town([12, 7, 5]));
  assert.equal(said.match(/data-less/g).length, 3);
});
test("La ventana dice cuántos hay, qué comen y para qué son las crías", () => {
  const html = words(panel().window(town([12, 7, 5], { mulesAway: 3 })));
  assert.match(html, /12 Yeguas .* 7 Caballos .* 5 Mulas y 3 de viaje/);
  assert.match(html, /Nace una cría .* cada 7 h/);
  assert.match(html, /Pasto .* para 40/);
  assert.doesNotMatch(html, /Comen del galpón/);
  assert.match(
    html,
    /De cada 4 que nacen: Yeguas .* 2 \+ Caballos .* 1 \+ Mulas .* 1/,
  );
  assert.match(
    words(panel().window(town([20, 20, 10]))),
    /Comen del galpón .* 20 por hora/,
  );
  const none = words(panel().window(town([4, 3, 2], { levels: levels(0) })));
  assert.match(none, /4 Yeguas/);
  assert.match(none, new RegExp(`llegan ${rule(276)} yeguas`));
  assert.doesNotMatch(none, /De cada 4/);
});
test("Para reclutar jinetes dice cuántos caballos hay o faltan", () => {
  const say = (n) => words(panel().mounts(town([0, 3, 0]), n));
  assert.match(say(2), /Tenés 3/);
  assert.match(say(4), /Te falta un caballo\./);
  assert.match(say(6), /Te faltan 3 caballos\./);
});
test("Los partes nombran a los animales que se perdieron", () => {
  assert.equal(lostAnimals([2, 0, 1]), "2 yeguas y 1 mula");
  assert.equal(lostAnimals([1, 3, 2]), "1 yegua, 3 caballos y 2 mulas");
  assert.equal(lostAnimals([0, 1, 0]), "1 caballo");
});
test("En el corral se ven más animales cuantos más hay, con un tope", () => {
  const seen = (herd, level = 2) => {
    const count = (o) =>
      new Life({
        ...{ id: 7, map: 1, troops: [8, 4, 2], hero: true, tint: [1, 1, 1] },
        ...{ busy: [], solid: [], levels: levels(level), herd: o },
      }).agents.filter((a) => a.kind === "caballo").length;
    return count(herd) - count(undefined);
  };
  const herd = (mares, horses, mules) => ({ mares, horses, mules });
  assert.equal(seen(herd(5, 5, 5), 0), 0);
  const [few, some, lots] = [
    seen(herd(2, 1, 0)),
    seen(herd(6, 4, 4)),
    seen(herd(100, 100, 100)),
  ];
  assert.ok(few >= 1 && some > few && lots > some && lots <= 9, `${lots}`);
});

test("Los tiempos de la cría se dicen como habla la gente", () => {
  assert.equal(about(5.95), "6 horas");
  assert.equal(about(1), "hora");
  assert.equal(about(0.5), "30 minutos");
  assert.equal(about(72), "3 días");
});
